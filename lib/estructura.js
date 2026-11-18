'use strict';

// Dependencias entre cláusulas. Los nodos poseen tokens, no frases memorizadas.
// Un segundo verbo finito sin nexo cierra la subordinada y devuelve el control
// a su matriz: esto permite sujetos relativos con completivas anidadas.
module.exports=(input,g,analyzeSimple,resolveFunctions,resolveConstructions)=>{
  const t=input.tokens, text=input.Original, e=g.estructura;
  const finite=i=>(t[i]?.analisis||[]).filter(a=>a.type==='verbo'&&['indicativo','subjuntivo','imperativo'].includes(a.mode));
  const has=(i,type)=>t[i]?.analisis.some(a=>a.type===type);
  const word=i=>t[i]?.normalizada;
  const isFinite=i=>finite(i).length&&!g.temporales.includes(word(i))&&
    !(['articulo','determinante','numero','preposicion'].some(type=>has(i,type))&&['articulo','determinante','sustantivo','pronombre','adverbio'].some(type=>has(i+1,type)));
  const range=(a,b)=>({texto:text.slice(t[a].inicio,t[b].fin),inicio:t[a].inicio,fin:t[b].fin});
  const meaningful=i=>!['signo'].some(type=>has(i,type));
  const nonFinite=(i,mode)=>(t[i]?.analisis||[]).filter(a=>a.type==='verbo'&&a.mode===mode);
  const linkAt=(i,list)=>list.find(r=>r.palabras.every((w,j)=>word(i+j)===w));
  const nextFinite=(a,b)=>{for(let i=a;i<=b;i++){if(isFinite(i))return i;if(['.',';','!','?'].includes(word(i)))break;}return -1;};
  const hasNexus=t.some(x=>['que',...Object.keys(e.adjuntos),...e.nexosComo].includes(x.normalizada));
  const nonPersonalStructure=t.some((_,i)=>{
    const link=linkAt(i,e.infinitivas);
    return (link&&nonFinite(i+link.palabras.length,'infinitivo').length)||
      (e.absolutas.some(mode=>nonFinite(i,mode).length)&&t.slice(i+1).some(x=>x.normalizada===','))||
      t[i].analisis.some(a=>e.controlSujeto.includes(a.lema));
  });
  if((!hasNexus||t.filter((_,i)=>isFinite(i)).length<2)&&!nonPersonalStructure){
    const simple=analyzeSimple(input,g,resolveFunctions);
    if(resolveConstructions)resolveConstructions(simple.clausulas,t,g,text);
    return simple;
  }
  const nodes=[];
  const depthLimit=Number.isSafeInteger(e.maxProfundidad)?Math.min(64,Math.max(1,e.maxProfundidad)):32;
  const groupAt=(i,end,mode=null)=>{
    const group=[{index:i,analisis:mode?nonFinite(i,mode):finite(i)}];let previous=group[0];
    for(let round=0;round<4;round++){
      let match;
      for(const rule of g.gruposVerbales){
        if(!previous.analisis.some(a=>rule.lemas.includes(a.lema)))continue;
        let k=previous.index+1;while(k<=end&&g.cliticos.includes(word(k)))k++;
        if(!rule.enlace.every((w,j)=>word(k+j)===w))continue;
        k+=rule.enlace.length;
        const readings=(t[k]?.analisis||[]).filter(a=>a.type==='verbo'&&a.mode===rule.forma);
        if(k<=end&&readings.length){match={index:k,analisis:readings,enlace:rule.tipo};break;}
      }
      if(!match)break;group.push(match);previous=match;
    }
    return group;
  };
  const nextPredicate=(a,b)=>{
    let i=a;while(i<=b&&(g.cliticos.includes(word(i))||g.negaciones.includes(word(i))||g.sujetosTonicos.includes(word(i))))i++;
    return isFinite(i)?i:-1;
  };
  const parse=(begin,end,kind,parent,intro=[],depth=0,mode=null)=>{
    const n={id:nodes.length,tipo:kind,padre:parent?.id??null,begin,end:begin-1,own:[],intro,children:[],group:[],notas:[],modoNoPersonal:mode};nodes.push(n);
    if(parent)parent.children.push(n.id);
    if(depth>=depthLimit){n.notas.push({codigo:'limite_profundidad'});return {node:n,next:begin};}
    let i=begin;
    while(i<=end){
      const w=word(i), head=n.group[0];
      if(['.',';','!','?'].includes(w))break;
      if(w===','){
        if(head&&mode)break;
        const next=i+1;
        if(head&&kind!=='principal'&&(nextPredicate(next,end)>=0||has(next,'articulo')||Object.hasOwn(e.adjuntos,word(next))))break;
        i++;continue;
      }
      // Al cerrar una completiva, el adjunto posterior puede pertenecer a la matriz.
      if(head&&kind==='completiva'&&Object.hasOwn(e.adjuntos,w)&&!e.interrogativosSi.some(v=>head.analisis.some(a=>a.lema===v)))break;
      let afterCoord=i+1;while(word(afterCoord)===',')afterCoord++;
      if(g.coordinantes.includes(w)&&head&&(nextPredicate(afterCoord,end)>=0||
        (kind==='principal'&&linkAt(afterCoord,e.infinitivas))||
        (kind!=='principal'&&word(i+1)===word(intro.at(-1)))))break;
      let childKind=null, link=[i], childBegin=i+1, antecedente=null;
      let childMode=null, relativePrep=null;
      const articleRelative=e.articulosRelativo.includes(w)&&word(i+1)==='que';
      const coordinated=n.children.length?nodes[n.children.at(-1)]:null;
      const locution=linkAt(i,e.locuciones), infinitiveLink=linkAt(i,e.infinitivas);
      const previous=n.own.at(-1);
      const nominalAntecedent=previous!==undefined&&(has(previous,'sustantivo')||t[previous].analisis.some(a=>a.type==='pronombre'&&e.pronombresNominales.includes(a.mode)));
      const absoluteMode=!head&&!mode&&n.own.every(j=>!meaningful(j)||g.coordinantes.includes(word(j)))&&e.absolutas.find(m=>nonFinite(i,m).length);
      const comma=t.findIndex((x,j)=>j>i&&x.normalizada===',');
      if(absoluteMode&&comma>i&&t.slice(i+1,comma).some(x=>x.analisis.some(a=>a.type==='sustantivo'))){
        childKind='absoluta';childMode=absoluteMode;link=[];childBegin=i;
      }else if(locution){
        childKind=locution.tipo;link=locution.palabras.map((_,j)=>i+j);childBegin=i+link.length;
      }else if(infinitiveLink&&nonFinite(i+infinitiveLink.palabras.length,'infinitivo').length){
        childKind=infinitiveLink.tipo;childMode='infinitivo';link=infinitiveLink.palabras.map((_,j)=>i+j);childBegin=i+link.length;
      }else if(head&&nonFinite(i,'infinitivo').length&&n.group.at(-1).analisis.some(a=>e.controlSujeto.includes(a.lema))){
        childKind='infinitiva_completiva';childMode='infinitivo';link=[];childBegin=i;
      }else if(has(i,'preposicion')&&e.articulosRelativo.includes(word(i+1))&&word(i+2)==='que'&&nominalAntecedent){
        childKind='relativa';relativePrep=w;antecedente=previous;link=[i,i+1,i+2];childBegin=i+3;
      }else if(has(i,'preposicion')&&word(i+1)==='que'){
        childKind='completiva';link=[i,i+1];childBegin=i+2;
      }else if(g.coordinantes.includes(w)&&word(i+1)==='que'&&coordinated&&['completiva','relativa'].includes(coordinated.tipo)){
        childKind=coordinated.tipo;link=[i,i+1];childBegin=i+2;antecedente=coordinated.antecedente??null;
      }else if(articleRelative){childKind='relativa_semilibre';link=[i,i+1];childBegin=i+2;}
      else if(w==='que'){
        if(nominalAntecedent&&!n.group.some(v=>v.index===previous)){
          childKind='relativa';antecedente=previous;
        }else childKind='completiva';
      }else if(Object.hasOwn(e.adjuntos,w)){
        childKind=w==='si'&&n.group.at(-1)?.analisis.some(a=>e.interrogativosSi.includes(a.lema))?'interrogativa_indirecta':e.adjuntos[w];
      }else if(e.nexosComo.includes(w)&&!isFinite(i)&&nextFinite(i+1,end)>=0){
        if(!head&&n.own.every(j=>!meaningful(j))){
          if(w==='cómo'){n.interrogativo=i;n.own.push(i);i++;continue;}
          childKind='como_inicial';
        }else childKind='modal';
      }
      if(childKind&&(childMode||nextFinite(childBegin,end)>=0)){
        const childEnd=childKind==='absoluta'?comma-1:end;
        const child=parse(childBegin,childEnd,childKind,n,link,depth+1,childMode);
        if(child.next<=childBegin){n.notas.push({codigo:'subordinacion_no_resuelta',indice:i});n.own.push(i++);continue;}
        if(antecedente!==null)child.node.antecedente=antecedente;
        if(relativePrep)child.node.preposicionRelativo=relativePrep;
        n.end=child.node.end;i=child.next;continue;
      }
      if(isFinite(i)||(i===begin&&mode)){
        if(head)break;
        n.group=groupAt(i,end,i===begin?mode:null);
        const last=n.group.at(-1).index;
        for(let j=i;j<=last;j++)n.own.push(j);
        i=last+1;n.end=last;continue;
      }
      // No absorber en la hija los clíticos/negación del siguiente predicado.
      if(head&&(g.cliticos.includes(w)||g.negaciones.includes(w)||g.sujetosTonicos.includes(w))&&nextPredicate(i,end)>=0)break;
      n.own.push(i);n.end=i;i++;
    }
    while(n.end>=begin&&has(n.end,'signo'))n.end--;
    return {node:n,next:i};
  };
  let cursor=0;
  while(cursor<t.length){
    while(cursor<t.length&&(has(cursor,'signo')||g.coordinantes.includes(word(cursor))))cursor++;
    if(cursor>=t.length)break;
    const parsed=parse(cursor,t.length-1,'principal',null);
    cursor=Math.max(cursor+1,parsed.next);
  }
  // «como + oración», sin una apódosis posterior, permite lectura interrogativa
  // conversacional aun sin signos/tilde. Conservar la lectura causal incompleta.
  for(const n of nodes){
    if(n.tipo!=='principal'||n.group.length)continue;
    const child=nodes[n.children[0]];
    if(child?.tipo==='como_inicial'){
      n.group=child.group;n.own=child.own;n.children=[...child.children,...n.children.slice(1)];n.end=Math.max(n.end,child.end);n.interrogativo=child.intro[0];
      n.notas.push({codigo:'lectura_interrogativa_propuesta',alternativas:['causal_sin_matriz_explicita']});
      for(const id of n.children)nodes[id].padre=n.id;
      child.omit=true;
    }
  }
  const active=nodes.filter(n=>!n.omit&&n.group.length), mapping=new Map(active.map((n,i)=>[n.id,i]));
  if(!active.length)return analyzeSimple(input,g,resolveFunctions);
  const clauses=[], quantities=[];
  const remap=(value,indices,seen=new WeakSet())=>{
    if(!value||typeof value!=='object'||seen.has(value))return;
    seen.add(value);
    for(const [key,item] of Object.entries(value)){
      if(['indice','start','end','verbo'].includes(key)&&Number.isInteger(item)&&indices[item]!==undefined)value[key]=indices[item];
      else if(item&&typeof item==='object')remap(item,indices,seen);
    }
  };
  for(const n of active){
    const indices=n.own.filter(i=>!has(i,'signo')&&i!==n.interrogativo);
    const scoped=indices.map(i=>{
      const token=structuredClone(t[i]);
      if(n.padre!==null)token.analisis=token.analisis.filter(a=>a.mode!=='imperativo');
      return token;
    });
    const parsed=analyzeSimple({...input,tokens:scoped,desconocidas:scoped.filter(x=>!x.reconocida).map(x=>x.texto),desambiguacion:[],
      ...(n.modoNoPersonal?{cabezaNoPersonal:indices.indexOf(n.group[0].index)}:{})},g,resolveFunctions);
    const c=parsed.clausulas[0];
    if(!c)continue;
    remap(c,indices);c.indice=mapping.get(n.id);c.id=`c${c.indice}`;
    c.texto=text.slice(t[n.begin].inicio,t[Math.max(n.begin,n.end)].fin);c.inicio=t[n.begin].inicio;c.fin=t[Math.max(n.begin,n.end)].fin;
    c.tipo=n.tipo==='como_inicial'?'causal':n.tipo;
    c.dependencia=n.padre===null?null:{clausula:mapping.get(n.padre)??null,tipo:c.tipo,nexo:n.intro.length?range(n.intro[0],n.intro.at(-1)):null,regla:'subordinacion_y_limite_de_predicado'};
    c.ambito={tokens:indices};
    c.advertencias=c.advertencias.filter(w=>!['subordinacion_no_resuelta','varios_verbos_finitos'].includes(w.codigo)).concat(n.notas);
    if(n.interrogativo!==undefined){c.modalidad='pregunta';c.interrogativo={...range(n.interrogativo,n.interrogativo),regla:'adverbio_modal_interrogativo'};}
    else if(n.padre===null&&(word(n.begin-1)==='¿'||word(n.end+1)==='?'))c.modalidad='pregunta';
    else if(n.padre!==null)c.modalidad='enunciado';
    if(c.predicado){
      const owned=indices.filter(i=>!(c.sujeto.tipo==='expreso'&&i>=c.sujeto.start&&i<=c.sujeto.end));
      const segments=[];
      for(const i of owned){const prev=segments.at(-1);if(prev&&prev.end===i-1){prev.end=i;Object.assign(prev,range(prev.start,i));}else segments.push({...range(i,i),start:i,end:i});}
      c.predicado.segmentos=segments;c.predicado.texto=segments.map(s=>s.texto).join(' … ');
    }
    for(const q of parsed.cantidades)quantities.push({...q,clausula:c.indice});
    c.estado='parcial';clauses.push(c);
  }
  const clause=n=>clauses.find(c=>c.indice===mapping.get(n.id));
  const relativeTargets=n=>[n,...(n.group.at(-1)?.analisis.some(a=>e.puentesRelativos.includes(a.lema))?
    n.children.filter(id=>nodes[id].tipo==='completiva').flatMap(id=>relativeTargets(nodes[id])):[])];
  for(const n of [...active].sort((a,b)=>(a.tipo==='completiva'?-1:0)-(b.tipo==='completiva'?-1:0))){
    const c=clause(n);if(!c)continue;
    const parent=n.padre===null?null:clause(nodes[n.padre]);
    if(!parent)continue;
    if(['completiva','interrogativa_indirecta','infinitiva_completiva'].includes(c.tipo)){
      const parentLemmas=parent.predicado?.nucleo.analisis.map(a=>a.lema)||[];
      const prep=has(n.intro[0],'preposicion')?word(n.intro[0]):null;
      const role=prep&&parentLemmas.some(v=>g.funciones.regimen[v]?.includes(prep))?'complemento_de_regimen':
        !prep&&parentLemmas.some(v=>e.completivos.includes(v)||e.interrogativosSi.includes(v))?'complemento_directo':'no_resuelta';
      parent.complementos.push({...range(n.intro[0]??n.begin,n.end),funcion:role,tipo:'subordinada_sustantiva',clausula:c.indice,regla:'valencia_verbal_completiva',estado:'propuesta'});
      c.dependencia.funcion=role;
      if(role==='no_resuelta')c.advertencias.push({codigo:'valencia_subordinada_no_resuelta'});
    }else if(c.tipo==='relativa_semilibre'||c.tipo==='relativa'){
      const first=n.intro[0], end=n.end, before=first<parent.predicado?.verbos[0].indice;
      if(c.tipo==='relativa_semilibre'&&c.sujeto.tipo==='impersonal'&&word(first)==='el'){
        c.tipo='sustantiva_con_articulo';c.dependencia.tipo=c.tipo;
        c.dependencia.funcion=before?'sujeto':'complemento_directo';
        if(before)parent.sujeto={...range(first,end),start:first,end,tipo:'expreso',estructura:'subordinada_sustantiva',clausula:c.indice,rasgos:{persona:3,numero:'singular'},regla:'nominalizacion_oracion_impersonal',candidatos:[]};
        else parent.complementos.push({...range(first,end),funcion:'complemento_directo',clausula:c.indice,regla:'nominalizacion_oracion_impersonal',estado:'propuesta'});
        continue;
      }
      const antecedent=n.antecedente!==undefined?{...range(n.antecedente,n.antecedente),indice:n.antecedente}:null;
      c.antecedente=antecedent||{...range(first,first),tipo:'implicito',rasgos:{persona:3,numero:['los','las'].includes(word(first))?'plural':'singular'}};
      if(c.tipo==='relativa_semilibre'&&before){
        const number=c.antecedente.rasgos.numero;
        if(parent.predicado.verbos[0].analisis.some(a=>a.persona===3&&a.numero===number)){
          parent.sujeto={...range(first,end),start:first,end,tipo:'expreso',estructura:'relativa_semilibre',clausula:c.indice,rasgos:{persona:3,numero:number},regla:'relativa_nominal_concordancia_matriz',candidatos:[]};
          c.dependencia.funcion='sujeto';
        }
      }else if(c.tipo==='relativa'&&antecedent){
        c.dependencia.funcion='modificador_nominal';
        if(parent.sujeto.tipo==='expreso'&&antecedent.indice>=parent.sujeto.start&&antecedent.indice<=parent.sujeto.end){
          Object.assign(parent.sujeto,range(parent.sujeto.start,end),{end});
        }
      }else c.dependencia.funcion='grupo_nominal_por_resolver';
      const candidates=[];
      for(const target of relativeTargets(n)){
        const targetClause=clause(target);if(!targetClause?.predicado)continue;
        const number=c.antecedente.rasgos?.numero||t[n.antecedente]?.analisis.find(a=>a.type==='sustantivo')?.numero;
        const readings=targetClause.predicado.verbos[0].analisis;
        if(!n.preposicionRelativo&&targetClause.sujeto.tipo==='omitido'&&readings.some(a=>a.persona===3&&(!number||a.numero===number)))candidates.push({clausula:targetClause.indice,funcion:'sujeto'});
        const lemmas=targetClause.predicado.nucleo.analisis.map(a=>a.lema);
        if(n.preposicionRelativo){
          if(lemmas.some(v=>g.funciones.regimen[v]?.includes(n.preposicionRelativo)))candidates.push({clausula:targetClause.indice,funcion:'complemento_de_regimen'});
        }else if(lemmas.some(v=>g.funciones.transitivos.includes(v))&&!targetClause.complementos.some(x=>x.funcion==='complemento_directo'))candidates.push({clausula:targetClause.indice,funcion:'complemento_directo'});
      }
      c.enlaceRelativo={regla:'relativo_con_hueco_argumental',estado:candidates.length===1?'propuesta':'ambiguo',candidatos:candidates};
      if(candidates.length===1){
        const target=clauses.find(x=>x.indice===candidates[0].clausula);
        if(candidates[0].funcion==='sujeto'){
          const number=c.antecedente.rasgos?.numero||t[n.antecedente]?.analisis.find(a=>a.type==='sustantivo')?.numero;
          target.sujeto={tipo:'relativo',texto:range(first,n.intro.at(-1)).texto,referenciaClausula:c.indice,rasgos:{persona:3,...(number?{numero:number}:{})},regla:'dependencia_relativa_argumental',candidatos:[]};
          target.predicado.verbos[0].analisis=target.predicado.verbos[0].analisis.filter(a=>a.persona===3);
        }else target.complementos.push({...range(n.preposicionRelativo?first:n.intro.at(-1),n.intro.at(-1)),funcion:candidates[0].funcion,referenciaClausula:c.indice,regla:'hueco_relativo_argumental',estado:'propuesta'});
      }else c.advertencias.push({codigo:'funcion_relativa_no_univoca',candidatos:candidates});
    }else if(c.tipo==='condicional'){
      c.dependencia.funcion='adjunto';
      if(parent.modalidad==='pregunta')c.dependencia={...c.dependencia,tipo:'causal_argumentativa',regla:'si_con_interrogativa_matriz',alternativas:['condicional']};
    }else if(c.tipo==='modal'){
      c.dependencia={...c.dependencia,funcion:'adjunto_modo',regla:'como_ante_oracion_modal',alternativas:['comparativa']};
    }else if(['temporal','absoluta',...e.infinitivas.map(r=>r.tipo)].includes(c.tipo)){
      c.dependencia.funcion='adjunto';
    }
  }
  if(resolveConstructions)resolveConstructions(clauses,t,g,text);
  for(const c of clauses){
    if(c.sujeto.estructura&&c.predicado){
      const finite=c.predicado.verbos[0], features=c.sujeto.rasgos;
      const agreed=finite.analisis.filter(a=>a.persona===features.persona&&a.numero===features.numero);
      if(agreed.length){finite.analisis=agreed;if(c.modalidad==='peticion'&&features.persona===3)c.modalidad='enunciado';}
    }
    c.complementos.sort((a,b)=>(a.inicio??0)-(b.inicio??0));
    c.funcionesPendientes=c.complementos.filter(x=>x.funcion==='no_resuelta').map(x=>({texto:x.texto,inicio:x.inicio,fin:x.fin,alternativas:x.alternativas||[]}));
    if(c.dependencia&&c.dependencia.clausula===null)c.advertencias.push({codigo:'matriz_no_resuelta'});
  }
  const unresolved=nodes.filter(n=>!n.omit&&!n.group.length&&n.own.some(meaningful));
  return {version:g.version,alcance:'parcial',clausulas:clauses,cantidades:quantities,desambiguacion:input.desambiguacion||[],
    dependencias:clauses.filter(c=>c.dependencia).map(c=>({origen:c.dependencia.clausula,destino:c.indice,...c.dependencia})),
    advertencias:[...(unresolved.length?[{codigo:'estructura_sin_predicado',fragmentos:unresolved.map(n=>range(n.begin,Math.max(n.begin,n.end)))}]:[]),...(/[«»“”"]/.test(text)?[{codigo:'texto_citado'}]:[])],
    cobertura:{tokens:t.length,desconocidos:input.desconocidas.length}};
};
