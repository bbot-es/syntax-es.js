'use strict';

// La entrada es una ampliación léxica de esta llamada, seleccionada desde fuera.
module.exports=(result,extensions,resolve)=>{
  if(!Array.isArray(extensions))throw TypeError('syntax.invalid_synonym_extensions');
  const string=s=>typeof s==='string'&&s.trim().length>0;
  const clean=s=>s.normalize('NFC').trim().replace(/\s+/gu,' ');
  const norm=s=>clean(s).toLocaleLowerCase('es');
  const rules=[];
  for(const entry of extensions){
    if(!entry||typeof entry!=='object'||Array.isArray(entry)||
      ![Object.prototype,null].includes(Object.getPrototypeOf(entry)))throw TypeError('syntax.invalid_synonym_extension_entry');
    for(const [word,values] of Object.entries(entry)){
      if(!string(word)||!Array.isArray(values)||Array.from(values).some(s=>!string(s)))throw TypeError('syntax.invalid_synonym_extension_entry');
      const unique=new Map();
      for(const value of values)if(norm(value)!==norm(word)&&!unique.has(norm(value)))unique.set(norm(value),clean(value));
      if(!unique.size)continue;
      const head=clean(word);
      rules.push({id:`extension_${rules.length+1}`,entrada:head,terminos:[head],
        sinonimos:[...unique.values()],fuente:'ampliacion_tesauro'});
    }
  }
  const relaciones=resolve(result,rules);
  return {estado:!rules.length?'sin_ampliacion':relaciones.length?'candidatos':'sin_coincidencias',relaciones};
};
