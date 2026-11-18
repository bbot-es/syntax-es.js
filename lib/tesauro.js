'use strict';

// Datos independientes, cargados solo cuando se solicita análisis semántico.
module.exports=({fs,archivo})=>{
  const data=JSON.parse(fs.readFileSync(archivo,'utf8'));
  if(!data||!Array.isArray(data.entradas)||!data.source||typeof data.source!=='object'||Array.isArray(data.source))throw TypeError('syntax.invalid_thesaurus');
  const normalize=s=>s.normalize('NFC').toLocaleLowerCase('es').trim().replace(/\s+/gu,' ');
  const entries=new Map();let groups=0,maxWords=1,phrases=0;
  for(const entry of data.entradas){
    if(!entry||typeof entry.palabra!=='string'||!entry.palabra.trim()||!Array.isArray(entry.acepciones))throw TypeError('syntax.invalid_thesaurus_entry');
    const key=normalize(entry.palabra);
    if(entries.has(key))throw TypeError('syntax.duplicate_thesaurus_entry');
    for(const sense of entry.acepciones){
      if(!sense||typeof sense.categoria!=='string'||!Array.isArray(sense.sinonimos)||sense.sinonimos.some(x=>typeof x!=='string'||!x.trim()))throw TypeError('syntax.invalid_thesaurus_sense');
    }
    entries.set(key,entry);groups+=entry.acepciones.length;
    const count=key.split(' ').length;if(count>1)phrases++;maxWords=Math.max(maxWords,count);
  }
  return {consulta:word=>entries.get(normalize(word)),source:structuredClone(data.source),
    stats:{entradas:entries.size,acepciones:groups,locuciones:phrases},maxWords};
};
