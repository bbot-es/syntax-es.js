'use strict';

// Selección contextual de lecturas; la matriz morfológica original queda intacta.
module.exports=(result,g)=>{
  const tokens=structuredClone(result.tokens), decisions=[];
  const has=(i,type)=>tokens[i]?.analisis.some(a=>a.type===type);
  const finite=i=>tokens[i]?.analisis.some(a=>a.type==='verbo'&&['indicativo','subjuntivo','imperativo'].includes(a.mode));
  const select=(i,keep,regla)=>{
    const t=tokens[i], selected=t.analisis.filter(keep);
    if(selected.length&&selected.length!==t.analisis.length){
      decisions.push({indice:i,texto:t.texto,inicio:t.inicio,fin:t.fin,regla,seleccionadas:structuredClone(selected),descartadas:t.analisis.filter(a=>!keep(a))});
      t.analisis=selected;
    }
  };
  for(let i=0;i<tokens.length;i++){
    const t=tokens[i], w=t.normalizada;
    // Los posesivos tónicos pueden ser atributos/predicativos. No convertir
    // su homografía verbal en una nueva oración («lo que tengas mío»).
    const possessive=a=>a.type==='pronombre'&&a.mode==='posesivo';
    const previous=tokens[i-1];
    const adjacent=previous&&!/[.,;:!?\n]/u.test((result.TextoAnalizado||result.Original||'').slice(previous.fin,t.inicio));
    if(t.analisis.some(possessive)&&adjacent&&previous.analisis.some(a=>a.type==='verbo'&&
        [...g.copulas,...(g.funciones.posesivosPredicativos||[])].includes(a.lema)))
      select(i,possessive,'posesivo_tras_verbo_predicativo');
    if(w==='lo'&&finite(i+1))select(i,a=>a.type==='pronombre','clitico_neutro_ante_verbo');
    const functional=['articulo','determinante','preposicion','pronombre','numero','conjuncion','adverbio'].some(type=>has(i,type));
    const nominalUse=(has(i-1,'articulo')||has(i-1,'determinante'))&&!has(i+1,'sustantivo');
    if(functional&&!nominalUse)select(i,a=>!(a.type==='sustantivo'&&a.origen==='MCR'),'categoria_funcional_en_contexto');
    let nominalHead=i+1;while(has(nominalHead,'adjetivo')||has(nominalHead,'determinante'))nominalHead++;
    if(has(i,'determinante')&&(['sustantivo','pronombre','articulo'].some(type=>has(i+1,type))||has(nominalHead,'sustantivo')))select(i,a=>a.type==='determinante','determinante_ante_grupo_nominal');
    if(has(i,'adverbio')&&tokens[i-1]?.analisis.some(a=>a.type==='verbo'&&['indicativo','participio','infinitivo'].includes(a.mode))&&!nominalUse){
      select(i,a=>a.type==='adverbio','adverbio_inmediatamente_posverbal');
    }
    if(has(i,'sustantivo')&&finite(i)&&!t.analisis.some(a=>a.type==='verbo'&&['infinitivo','gerundio','participio'].includes(a.mode))&&tokens[i-1]?.analisis.some(a=>a.type==='verbo'&&a.mode==='infinitivo'&&g.funciones.transitivos.includes(a.lema))){
      select(i,a=>a.type!=='verbo','nombre_tras_infinitivo_transitivo');
    }
    if(has(i,'adjetivo')&&has(i+1,'sustantivo')&&(has(i-1,'articulo')||has(i-1,'determinante')))select(i,a=>a.type!=='sustantivo','adjetivo_ante_nucleo_nominal');
    if(g.estructura.palabrasFuncionales.includes(w)&&t.analisis.some(a=>a.type!=='verbo'))select(i,a=>a.type!=='verbo','palabra_funcional_en_estructura');
    // Un determinante admite adjetivos entre él y el núcleo nominal.
    let j=i-1;while(j>=0&&has(j,'adjetivo')&&!has(j,'articulo')&&!has(j,'determinante'))j--;
    if(has(i,'sustantivo')&&(['articulo','determinante','preposicion','numero'].some(type=>has(j,type)))){
      select(i,a=>a.type!=='verbo'||!['indicativo','subjuntivo','imperativo'].includes(a.mode),'entorno_grupo_nominal');
    }
    if(has(i,'adjetivo')&&tokens[i-1]?.analisis.some(a=>a.type==='verbo'&&[...g.copulas,...g.funciones.predicativos,...g.funciones.semicopulas].includes(a.lema))){
      select(i,a=>a.type!=='sustantivo'&&!(a.type==='verbo'&&['indicativo','subjuntivo','imperativo'].includes(a.mode)),'construccion_adjetiva_predicativa');
    }
    if(g.estructura.nexosComo.includes(w)){
      let k=i+1;
      while(k<tokens.length&&(g.cliticos.includes(tokens[k].normalizada)||g.negaciones.includes(tokens[k].normalizada)||g.sujetosTonicos.includes(tokens[k].normalizada)))k++;
      if(finite(k))select(i,a=>a.type!=='verbo'&&a.type!=='sustantivo','nexo_ante_predicado');
    }
    if(finite(i)){
      let k=i-1;while(k>=0&&(g.cliticos.includes(tokens[k].normalizada)||has(k,'adverbio'))&&!g.negaciones.includes(tokens[k].normalizada))k--;
      if(g.negaciones.includes(tokens[k]?.normalizada))select(i,a=>a.mode!=='imperativo','negacion_excluye_imperativo_afirmativo');
    }
  }
  return {...result,tokens,desambiguacion:decisions};
};
