'use strict';

// Analizador parcial por reglas: devuelve evidencia y límites, nunca una operación.
module.exports = (result,g,resolveFunctions) => {
  const tokens=result.tokens.map((t,index)=>({...t,index})), text=result.Original;
  const has=(t,type)=>t?.analisis.some(a=>a.type===type);
  const span=(start,end)=>({texto:text.slice(tokens[start].inicio,tokens[end].fin),inicio:tokens[start].inicio,fin:tokens[end].fin});
  const nominalTypes=['articulo','determinante','numero'];
  const isNumber=t=>Object.hasOwn(g.numerales,t?.normalizada||'') || /^\d+(?:[.,]\d+)?$/.test(t?.texto||'');
  const finite = i => {
    const t=tokens[i], prev=tokens[i-1];
    if (!t || g.temporales.includes(t.normalizada)) return [];
    // «Está lista» no contiene dos verbos finitos: conserva esa ambigüedad en morfología.
    let adjectivalHead=i-1;
    while(adjectivalHead>=0&&has(tokens[adjectivalHead],'adverbio'))adjectivalHead--;
    if((has(t,'adjetivo')||t.analisis.some(a=>a.mode==='participio'))&&tokens[adjectivalHead]?.analisis.some(a=>a.type==='verbo'&&[...g.copulas,...g.funciones.predicativos].includes(a.lema)))return [];
    const next=tokens[i+1];
    if ([...nominalTypes,'preposicion'].some(type=>has(t,type)) &&
      ['articulo','determinante','sustantivo','pronombre','adverbio'].some(type=>has(next,type))) return [];
    if (has(t,'sustantivo') && (g.introducenNominal.some(type=>has(prev,type)) || isNumber(prev))) return [];
    return t.analisis.filter(a=>a.type==='verbo'&&['indicativo','subjuntivo','imperativo'].includes(a.mode));
  };
  const sentences=[]; let start=0;
  for(let i=0;i<tokens.length;i++) {
    const word=tokens[i].normalizada;
    const split=g.separadores.includes(word) || (word===','&&tokens.slice(i+1,i+4).some(t=>finite(t.index).length)) ||
      (g.coordinantes.includes(word)&&tokens.slice(i+1,i+4).some(t=>finite(t.index).length));
    if(split){if(i>start)sentences.push([start,i-1,word]);start=i+1;}
  }
  if(start<tokens.length)sentences.push([start,tokens.length-1,'']);
  const quantities=[];
  const numberAt=i=>{
    const t=tokens[i];
    if(!t)return null;
    if(Object.hasOwn(g.numerales,t.normalizada))return g.numerales[t.normalizada];
    if(/^\d+(?:[.,]\d+)?$/.test(t.texto)){const n=Number(t.texto.replace(',','.'));if(Number.isFinite(n)&&Math.abs(n)<=Number.MAX_SAFE_INTEGER)return n;}
    return null;
  };
  const clauses=sentences.map(([begin,end,delimiter],clauseIndex)=>{
    // Una interjección inicial ante un predicado es un elemento discursivo,
    // no el sujeto nominal homógrafo («hola necesito…»).
    // Con determinante («el hola») conserva su lectura nominal.
    const interjections=[];
    for(let i=begin;i<=end&&has(tokens[i],'interjeccion');i++) {
      if(!tokens.slice(i+1,end+1).some(t=>finite(t.index).length))break;
      interjections.push({...span(i,i),indice:i,tipo:'interjeccion',regla:'interjeccion_inicial_ante_predicado'});
    }
    const discourseIndices=new Set(interjections.map(t=>t.indice));
    const nominal=[];
    for(let i=begin;i<=end;i++) {
      if(discourseIndices.has(i)||nominal.some(n=>i>=n.start&&i<=n.end))continue;
      const t=tokens[i], noun=t.analisis.find(a=>a.type==='sustantivo');
      const tonic=t.analisis.find(a=>a.type==='pronombre'&&(g.sujetosTonicos.includes(t.normalizada)||g.estructura.pronombresNominales.includes(a.mode)));
      if(!noun&&!tonic)continue;
      if(noun&&has(t,'adjetivo')&&tokens[i-1]?.analisis.some(a=>a.type==='verbo'&&g.copulas.includes(a.lema)))continue;
      // Una forma como «reserva una cita» también tiene lectura verbal.
      if(noun&&finite(i).length&&nominalTypes.some(type=>has(tokens[i+1],type))&&!(nominalTypes.some(type=>has(tokens[i-1],type))))continue;
      let left=i,right=i;
      let determinerSeen=false;
      while(left>begin&&[...nominalTypes,'adjetivo'].some(type=>has(tokens[left-1],type))&&!nominal.some(n=>n.end===left-1)){
        if(determinerSeen&&has(tokens[left-1],'adjetivo')&&!has(tokens[left-1],'determinante'))break;
        determinerSeen ||= nominalTypes.some(type=>has(tokens[left-1],type));left--;
      }
      while(right<end&&has(tokens[right+1],'adjetivo')&&!finite(right+1).length)right++;
      const evidence=tonic||noun;
      const determiner=tokens.slice(left,i).flatMap(x=>x.analisis).find(a=>['articulo','determinante'].includes(a.type));
      nominal.push({...span(left,right),start:left,end:right,nucleo:{...span(i,i),indice:i,lema:evidence.lema||t.normalizada},
        rasgos:{persona:evidence.persona||3,...(evidence.numero?{numero:evidence.numero}:{}),...((evidence.genero||determiner?.genero)?{genero:evidence.genero||determiner.genero}:{})},tipo:tonic?'pronombre':'nominal',
        preposicion:has(tokens[left-1],'preposicion')?(g.contracciones[tokens[left-1].normalizada]||tokens[left-1].normalizada):null});
    }
    const candidates=[];
    for(let i=begin;i<=end;i++) {
      const verbs=finite(i);
      if(verbs.length&&!nominal.some(n=>n.start<=i&&n.end>=i&&n.start<i))candidates.push({index:i,verbs});
    }
    // Un sustantivo ante otro verbo finito puede ser sujeto, no otro predicado.
    // Imperativo con destinatario enclítico seguido de un grupo nominal final:
    // «dame trabajo», «proporcióname ayuda». La lectura verbal homógrafa del
    // objeto se conserva en morfología, pero no cuenta como otra orden.
    // No cruza separadores ni absorbe un segundo predicado con complemento.
    const nominalObject=c=>nominal.some(n=>n.nucleo.indice===c.index&&n.end===end&&
      candidates.some(v=>v.index===n.start-1&&v.verbs.some(a=>a.mode==='imperativo'&&a.encliticos?.length)));
    const filtered=candidates.filter(c=>!nominalObject(c)).filter(c=>!has(tokens[c.index],'sustantivo')||
      (!candidates.some(next=>next.index>c.index&&next.index<=c.index+3&&!tokens[next.index].analisis.some(a=>a.type==='sustantivo'&&a.fuente==='lexico'))&&
      !candidates.some(prev=>prev.index<c.index&&tokens[c.index].analisis.some(a=>a.type==='sustantivo'&&a.fuente==='lexico'))));
    const nonPersonal=result.cabezaNoPersonal;
    const first=Number.isInteger(nonPersonal)&&nonPersonal>=begin&&nonPersonal<=end?
      {index:nonPersonal,verbs:tokens[nonPersonal].analisis.filter(a=>a.type==='verbo'&&['infinitivo','gerundio','participio'].includes(a.mode))}:filtered[0];
    const warnings=[];
    const unknown=tokens.slice(begin,end+1).filter(t=>!t.reconocida&&!isNumber(t));
    if(unknown.length)warnings.push({codigo:'lexico_desconocido',palabras:unknown.map(t=>t.texto)});
    const clauseSpan=span(begin,end);
    const question=delimiter==='?'||tokens.slice(begin,end+1).some(t=>t.texto==='¿'||t.analisis.some(a=>a.mode==='interrogativo'));
    const negatives=tokens.slice(begin,end+1).filter(t=>g.negaciones.includes(t.normalizada));
    const verbs=[]; let groupEnd=first?.index;
    if(first){
      verbs.push({...span(first.index,first.index),indice:first.index,analisis:first.verbs});
      let previous=first,rounds=0;
      while(previous&&rounds++<4){
        let match;
        for(const rule of g.gruposVerbales){
          if(!previous.verbs.some(v=>rule.lemas.includes(v.lema)))continue;
          let pos=previous.index+1;
          while(pos<=end&&g.cliticos.includes(tokens[pos].normalizada))pos++;
          if(!rule.enlace.every((w,k)=>tokens[pos+k]?.normalizada===w))continue;
          pos+=rule.enlace.length;
          const alternatives=tokens[pos]?.analisis.filter(a=>a.type==='verbo'&&a.mode===rule.forma)||[];
          if(alternatives.length){match={index:pos,verbs:alternatives,tipo:rule.tipo};break;}
        }
        if(!match)break;
        verbs.push({...span(match.index,match.index),indice:match.index,analisis:match.verbs,enlace:match.tipo});
        groupEnd=match.index;previous=match;
      }
    }
    const main=verbs.at(-1);
    if(filtered.length>1)warnings.push({codigo:'varios_verbos_finitos',indices:filtered.map(c=>c.index)});
    const subordinates=tokens.slice(begin,end+1).filter(t=>g.subordinantes.includes(t.normalizada)&&!(first&&t.index>first.index&&t.index<groupEnd));
    if(subordinates.length)warnings.push({codigo:'subordinacion_no_resuelta',palabras:subordinates.map(t=>t.texto)});
    if(tokens.slice(begin,end+1).some(t=>t.normalizada==='se'))warnings.push({codigo:'construccion_con_se'});
    let subject={tipo:first?'omitido':'no_determinado',candidatos:[]};
    if(first){
      const agreement=nominal.filter(n=>n.end<first.index&&!n.preposicion&&first.verbs.some(v=>v.persona===n.rasgos.persona&&v.numero===n.rasgos.numero));
      const before=nominal.filter(n=>n.end<first.index&&!n.preposicion);
      const impersonal=first.verbs.some(v=>g.impersonales.includes(v.lema)||(v.lema==='haber'&&verbs.length===1));
      if(impersonal)subject={tipo:'impersonal',candidatos:[]};
      else if(agreement.length===1)subject={...agreement[0],tipo:'expreso',regla:'concordancia_persona_numero',candidatos:[]};
      else if(agreement.length>1) {subject={tipo:'ambiguo',candidatos:agreement};warnings.push({codigo:'sujeto_ambiguo'});}
      else if(before.length){subject={tipo:'no_determinado',candidatos:before};warnings.push({codigo:'concordancia_no_resuelta'});}
      else if(unknown.some(t=>t.index<first.index)){
        subject={tipo:'no_determinado',candidatos:[]};warnings.push({codigo:'sujeto_pendiente_por_lexico'});
      }
      else subject={tipo:'omitido',candidatos:[...new Map(first.verbs.map(v=>[`${v.persona}:${v.numero}`,{persona:v.persona,numero:v.numero}])).values()]};
    }
    // Un participio auxiliar o infinitivo verbal no es a la vez un SN homógrafo.
    const verbIndices=new Set(verbs.map(v=>v.indice));
    const nominalGroups=nominal.filter(n=>!verbIndices.has(n.nucleo.indice));
    const complements=nominalGroups.filter(n=>n.start!==subject.start||n.end!==subject.end).map(n=>({
      ...n,funcion:n.preposicion?'grupo_preposicional':'grupo_nominal',
      ...(first&&n.start>groupEnd?{dependencia:'candidata_del_predicado'}:{})
    }));
    for(let i=begin;i<=end;i++){
      let value=numberAt(i);if(value===null)continue;
      const from=i;let last=i;
      if(value>=30&&value<=90&&value%10===0&&tokens[i+1]?.normalizada==='y'){
        const units=numberAt(i+2);if(units>0&&units<10){value+=units;last=i+2;}
      }
      const next=tokens[last+1], noun=next?.analisis.find(a=>a.type==='sustantivo');
      if(noun)quantities.push({...span(from,last),valor:value,unidad:{...span(last+1,last+1),lema:noun.lema||next.normalizada},clausula:clauseIndex,regla:'numeral_ante_sustantivo'});
      i=last;
    }
    let modality=question?'pregunta':!first?'fragmento':'enunciado';
    if(!question&&!negatives.length&&subject.tipo!=='expreso'&&first?.verbs.some(v=>v.mode==='imperativo'))modality='peticion';
    if(!question&&first?.verbs.some(v=>g.peticion.includes(v.lema)&&v.persona===1&&v.mode==='indicativo'))modality='peticion';
    if(main?.analisis.some(v=>v.tiempo&&/Pretérito|Preterito|Indefinido/.test(v.tiempo)))modality='relato';
    if(verbs.some(v=>v.enlace==='tiempo_compuesto'))modality='relato';
    const predicate=first?{...span(first.index,end),tipo:first.verbs.some(v=>g.copulas.includes(v.lema))&&verbs.length===1?'nominal':'verbal',
      verbos:verbs,nucleo:main,negaciones:negatives.map(t=>span(t.index,t.index))}:null;
    if(negatives.length&&main&&negatives.some(t=>t.index>main.indice))warnings.push({codigo:'alcance_negacion_no_resuelto'});
    const clause={...clauseSpan,indice:clauseIndex,modalidad:modality,polaridad:negatives.length?'negativa':'afirmativa',
      sujeto:subject,predicado:predicate,interjecciones:interjections,gruposNominales:nominalGroups,complementos:complements,
      estado:!first?'fragmento':warnings.length?'parcial':'analizado',advertencias:warnings};
    if(resolveFunctions)resolveFunctions({clause,tokens,begin,end,grammar:g,text});
    return clause;
  });
  const quoted=/[«»“”"“]/u.test(text);
  return {version:g.version,alcance:'parcial',clausulas:clauses,cantidades:quantities,desambiguacion:result.desambiguacion||[],
    advertencias:quoted?[{codigo:'texto_citado'}]:[],
    cobertura:{tokens:tokens.length,desconocidos:result.desconocidas.length}};
};
