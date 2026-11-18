'use strict';

// Relaciones léxicas: no sustituye palabras ni convierte candidatos en órdenes.
module.exports=(result,thesaurus,rules)=>{
  if(!thesaurus)return {version:rules.version,estado:'deshabilitado',palabras:[],locuciones:[],aplicacionAutomatica:false};
  const normalized=s=>s.normalize('NFC').toLocaleLowerCase('es');
  const selected=new Map();
  for(const d of result.sintaxis?.desambiguacion||[])selected.set(d.indice,d.seleccionadas);
  const collect=(word,readings)=>{
    const queries=new Map(),misses=[];
    const append=(entry,reading,match)=>{
      if(!entry)return;
      const key=normalized(entry.palabra);
      if(!queries.has(key))queries.set(key,{entry,lecturas:[],coincidencias:new Set()});
      const q=queries.get(key);q.coincidencias.add(match);
      if(!q.lecturas.some(a=>a.categoria===reading.categoria&&a.lema===reading.lema))q.lecturas.push(reading);
    };
    for(const a of readings){
      const reading={categoria:a.type,lema:a.lema||normalized(word)};
      // La forma conserva sentidos lexicalizados del plural, además de su lema.
      append(thesaurus.consulta(word),reading,'forma');
      if(a.lema&&normalized(a.lema)!==normalized(word))append(thesaurus.consulta(a.lema),reading,'lema');
      if(a.forma&&a.coincidencia==='sin_tilde')append(thesaurus.consulta(a.forma),reading,'forma_morfologica_sin_tilde');
      if(!thesaurus.consulta(word)&&!thesaurus.consulta(reading.lema)&&!(a.forma&&thesaurus.consulta(a.forma))&&!misses.some(x=>x.categoria===reading.categoria&&x.lema===reading.lema))misses.push(reading);
    }
    const senses=[];let excluded=0;
    for(const {entry,lecturas,coincidencias} of queries.values())entry.acepciones.forEach((a,i)=>{
      const category=rules.categoriasTesauro[a.categoria]||null;
      const compatible=category?lecturas.filter(x=>x.categoria===category):lecturas;
      if(!compatible.length){excluded++;return;}
      senses.push({entrada:entry.palabra,grupo:i+1,categoriaOriginal:a.categoria,categoria:category,
        lecturas:structuredClone(compatible),coincidencias:[...coincidencias],
        estado:'candidatos_sin_desambiguar',sinonimos:[...a.sinonimos]});
    });
    return {estado:senses.length?'candidatos':queries.size?'sin_acepcion_compatible':'sin_entrada',
      lemas:[...new Set(readings.map(a=>a.lema||normalized(word)))],acepciones:senses,sinEntrada:misses,
      ...(excluded?{acepcionesDescartadasPorCategoria:excluded}:{})};
  };
  const words=[];
  for(const [i,t] of result.tokens.entries()){
    const readings=(selected.get(i)||t.analisis).filter(a=>rules.categoriasConsulta.includes(a.type));
    if(!readings.length)continue;
    words.push({texto:t.texto,inicio:t.inicio,fin:t.fin,indice:i,...collect(t.texto,readings)});
  }
  const phrases=[];
  for(let i=0;i<result.tokens.length;i++){
    const parts=[];
    for(let j=i;j<Math.min(result.tokens.length,i+thesaurus.maxWords);j++){
      const t=result.tokens[j];if(!/^[\p{L}\p{M}]+$/u.test(t.texto))break;
      parts.push(t.normalizada);if(parts.length<2)continue;
      const entry=thesaurus.consulta(parts.join(' '));if(!entry)continue;
      phrases.push({texto:result.Original.slice(result.tokens[i].inicio,t.fin),inicio:result.tokens[i].inicio,fin:t.fin,
        estado:'candidatos',entrada:entry.palabra,acepciones:entry.acepciones.map((a,n)=>({grupo:n+1,categoriaOriginal:a.categoria,
          categoria:rules.categoriasTesauro[a.categoria]||null,estado:'candidatos_sin_desambiguar',sinonimos:[...a.sinonimos]}))});
    }
  }
  return {version:rules.version,estado:'candidatos_sin_desambiguar',fuente:structuredClone(thesaurus.source),
    palabras:words,locuciones:phrases,aplicacionAutomatica:false};
};
