'use strict';

// Funciones sintácticas sobre grupos ya analizados. Las valencias viven en JSON.
// Cada asignación expresa una hipótesis y su evidencia; no ejecuta operaciones.
module.exports=({clause:c,tokens,begin,end,grammar:g,text})=>{
  if(!c.predicado)return;
  const f=g.funciones, p=c.predicado, verbs=p.verbos, main=p.nucleo;
  const lemmas=[...new Set(main.analisis.map(a=>a.lema))];
  const is=list=>lemmas.some(v=>list.includes(v));
  const has=(i,type)=>tokens[i]?.analisis.some(a=>a.type===type);
  const slice=(a,b)=>({texto:text.slice(tokens[a].inicio,tokens[b].fin),inicio:tokens[a].inicio,fin:tokens[b].fin,start:a,end:b});
  const agree=(a,b)=>!!a&&!!b&&(!a.numero||!b.numero||a.numero==='invariable'||b.numero==='invariable'||a.numero===b.numero)&&
    (!a.genero||!b.genero||a.genero==='comun'||b.genero==='comun'||a.genero===b.genero);
  const hypothesis=(item,funcion,regla,extra={})=>({...item,funcion,estado:'propuesta',regla,...extra});
  const passive=verbs.some(v=>v.enlace==='pasiva_perifrastica');
  p.voz=passive?'pasiva':'no_determinada';
  const groups=structuredClone(c.gruposNominales);
  const nominalChildren=new Set();
  // «Una lista de servicios»: dependencia nominal. Conserva la posible adjunción
  // al verbo porque la preposición por sí sola no prueba la dependencia.
  for(let i=1;i<groups.length;i++){
    const child=groups[i], parent=groups[i-1];
    const regime=lemmas.some(v=>(f.regimen[v]||[]).includes(child.preposicion));
    if(f.modificadoresNombre.includes(child.preposicion)&&child.start===parent.end+2&&!regime){
      parent.modificadores ||= [];
      parent.modificadores.push(hypothesis({...child,...slice(child.start-1,child.end)},'complemento_del_nombre','adyacencia_nombre_de_nombre',
        {alternativas:['adjunto_del_predicado']}));
      nominalChildren.add(child.start);
    }
  }
  const allGroups=groups.filter(n=>!nominalChildren.has(n.start)).map(n=>{
    const last=n.modificadores?.at(-1)?.end;
    return last===undefined?n:{...n,...slice(n.start,last)};
  });
  if(c.sujeto.tipo==='expreso'){
    const expanded=allGroups.find(n=>n.start===c.sujeto.start);
    if(expanded)c.sujeto={...c.sujeto,...expanded,tipo:'expreso'};
  }
  if(['omitido','no_determinado'].includes(c.sujeto.tipo)&&(is(f.sujetoPospuesto)||is(f.experimentante)||passive)){
    const subjects=allGroups.filter(n=>n.start>main.indice&&!n.preposicion&&verbs[0].analisis.some(v=>v.persona===n.rasgos.persona&&v.numero===n.rasgos.numero));
    if(subjects.length===1)c.sujeto={...subjects[0],tipo:'expreso',regla:'concordancia_sujeto_pospuesto',candidatos:[]};
    else if(subjects.length>1){c.sujeto={tipo:'ambiguo',candidatos:subjects};c.advertencias.push({codigo:'sujeto_ambiguo'});}
  }
  const inSubject=i=>c.sujeto.tipo==='expreso'&&i>=c.sujeto.start&&i<=c.sujeto.end;
  const complements=[];
  const bare=allGroups.filter(n=>!inSubject(n.start)&&n.start>main.indice&&!n.preposicion&&!g.temporales.includes(tokens[n.nucleo.indice].normalizada)&&
    !f.circunstanciales.some(r=>r.funcion==='circunstancial_tiempo'&&r.preposiciones.includes('')&&r.lemas.includes(n.nucleo.lema)));
  for(const n of allGroups){
    if(inSubject(n.start))continue;
    const item=n.preposicion?{...n,...slice(n.start-1,n.end)}:n;
    const temporal=f.circunstanciales.find(r=>r.preposiciones.includes(n.preposicion||'')&&r.lemas.includes(n.nucleo.lema));
    let match;
    if(n.start<=main.indice)match=hypothesis(item,'no_resuelta','grupo_preverbal_sin_dependencia');
    else if(temporal)match=hypothesis(item,temporal.funcion,'preposicion_y_lexico_circunstancial');
    else if(passive&&n.preposicion==='por')match=hypothesis(item,'complemento_agente','pasiva_ser_participio_por');
    else if(lemmas.some(v=>(f.regimen[v]||[]).includes(n.preposicion)))match=hypothesis(item,'complemento_de_regimen','valencia_verbal_preposicion');
    else if(p.tipo==='nominal'&&!n.preposicion)match=hypothesis(item,'atributo','copula_grupo_nominal');
    else if(!passive&&is(f.transitivos)&&!n.preposicion&&bare.length===1)match=hypothesis(item,'complemento_directo','valencia_transitiva_grupo_nominal');
    else if(!passive&&n.preposicion==='a'&&is(f.directoPersonal))match=hypothesis(item,'complemento_directo','valencia_transitiva_a_personal');
    else if(n.preposicion==='a'&&is(f.dativos)&&bare.length===1)match=hypothesis(item,'complemento_indirecto','valencia_dativa_con_objeto_directo');
    else if(n.preposicion==='a'&&is(f.experimentante))match=hypothesis(item,'complemento_indirecto','valencia_experimentante');
    else match=hypothesis(item,'no_resuelta','sin_valencia_concluyente',{alternativas:n.preposicion?['complemento_de_regimen','adjunto']:['sujeto_pospuesto','complemento_directo']});
    complements.push(match);
  }
  const occupied=i=>inSubject(i)||complements.some(n=>i>=n.start&&i<=n.end)||verbs.some(v=>v.indice===i);
  // Adjetivos predicativos/atributos: no confundir con los adjetivos internos de un SN.
  for(let i=main.indice+1;i<=end;i++){
    if(occupied(i)||has(i-1,'preposicion'))continue;
    const adjectives=tokens[i].analisis.filter(a=>a.type==='adjetivo'||a.mode==='participio');
    if(!adjectives.length)continue;
    const matching=c.sujeto.rasgos?adjectives.filter(a=>agree(a,c.sujeto.rasgos)):adjectives;
    if(p.tipo==='nominal'||is(f.predicativos)){
      const role=p.tipo==='nominal'?'atributo':'complemento_predicativo';
      const left=has(i-1,'adverbio')?i-1:i;
      complements.push(hypothesis(slice(left,i),matching.length?role:'no_resuelta',matching.length?(c.sujeto.rasgos?'concordancia_adjetivo_sujeto':'construccion_adjetiva_sujeto_omitido'):'concordancia_no_resuelta',
        {analisis:adjectives,referencia:'sujeto',...(matching.length?{}:{alternativas:[role]})}));
      if(!matching.length)c.advertencias.push({codigo:'concordancia_atributiva_no_resuelta',indice:i});
    }
  }
  for(let i=begin;i<=end;i++){
    if(occupied(i)||complements.some(n=>i>=n.start&&i<=n.end))continue;
    for(const rule of f.circunstanciales){
      if(!rule.adverbios?.includes(tokens[i].normalizada)&&!(rule.funcion==='circunstancial_tiempo'&&g.temporales.includes(tokens[i].normalizada)))continue;
      const prep=has(i-1,'preposicion')?i-1:i;
      complements.push(hypothesis(slice(prep,i),rule.funcion,'lexico_adverbial'));break;
    }
  }
  // Clíticos proclíticos y enclíticos; «me/te/se» no se resuelven como CI por defecto.
  const clitics=[];
  for(const verb of verbs){
    let i=verb.indice-1;
    const before=[];
    while(i>=begin&&g.cliticos.includes(tokens[i].normalizada)&&!inSubject(i)&&!complements.some(n=>i>=n.start&&i<=n.end)){
      before.unshift({...slice(i,i),forma:tokens[i].normalizada});i--;
    }
    clitics.push(...before);
    const endings=[...new Map(verb.analisis.filter(a=>a.encliticos?.length).map(a=>[a.encliticos.join(','),a.encliticos])).values()];
    if(endings.length===1){
      let offset=verb.fin-endings[0].join('').length;
      for(const form of endings[0]){clitics.push({texto:text.slice(offset,offset+form.length),inicio:offset,fin:offset+form.length,forma:form,enclitico:true,verbo:verb.indice});offset+=form.length;}
    }
  }
  const directClitic=clitics.some(a=>f.cliticosDirectos.includes(a.forma));
  for(const item of [...new Map(clitics.map(a=>[`${a.inicio}:${a.fin}`,a])).values()]){
    let role='no_resuelta',rule='clitico_ambiguo',alternatives=[];
    if(f.cliticosDirectos.includes(item.forma)){
      role=p.tipo==='nominal'?'atributo':'complemento_directo';rule='clitico_acusativo';
    }else if(f.cliticosIndirectos.includes(item.forma)){
      if(is(f.directoPersonal)){alternatives=['complemento_directo','complemento_indirecto'];rule='posible_leismo';}
      else {role='complemento_indirecto';rule='clitico_dativo';}
    }else if(directClitic&&(item.forma==='se'||f.cliticosAmbiguos.includes(item.forma))){role='complemento_indirecto';rule='combinacion_clitico_dativo_acusativo';}
    else if(is(f.experimentante)){role='complemento_indirecto';rule='clitico_experimentante';}
    else if(f.cliticosAmbiguos.includes(item.forma)&&is(f.dativos)&&bare.length===1){role='complemento_indirecto';rule='dativo_con_objeto_directo';}
    else if(f.cliticosAmbiguos.includes(item.forma)&&is(f.transitivosClitico||[])&&bare.length===0){role='complemento_directo';rule='clitico_con_valencia_transitiva';}
    else alternatives=['complemento_directo','complemento_indirecto','construccion_pronominal'];
    complements.push(hypothesis(item,role,rule,alternatives.length?{alternativas:alternatives}:{}));
  }
  // El sujeto pospuesto queda fuera del predicado. Conservamos segmentos y posiciones.
  const segments=[];let start=null;
  for(let i=begin;i<=end+1;i++){
    const belongs=i<=end&&!inSubject(i)&&!['signo'].some(t=>has(i,t));
    if(belongs&&start===null)start=i;
    if(!belongs&&start!==null){segments.push(slice(start,i-1));start=null;}
  }
  p.segmentos=segments;
  if(segments.length){p.texto=segments.map(s=>s.texto).join(' … ');p.inicio=segments[0].inicio;p.fin=segments.at(-1).fin;}
  c.complementos=complements.sort((a,b)=>a.inicio-b.inicio);
  c.gruposNominales=allGroups;
  c.funcionesPendientes=complements.filter(n=>n.funcion==='no_resuelta').map(n=>({texto:n.texto,inicio:n.inicio,fin:n.fin,alternativas:n.alternativas||[]}));
  if(c.funcionesPendientes.length||c.advertencias.length)c.estado='parcial';
};
