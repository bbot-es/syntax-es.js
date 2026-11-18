'use strict';

// Adaptador opcional del perfil empresarial. El cálculo de equivalencias es genérico.
module.exports=(result,profile,context,resolve)=>{
  if(profile==null)return {estado:'sin_configuracion',relaciones:[]};
  const string=s=>typeof s==='string'&&s.trim().length>0;
  if(typeof profile!=='object'||Array.isArray(profile)||!string(profile.empresaId)||!Number.isSafeInteger(profile.version)||profile.version<1||!Array.isArray(profile.reglas)||(profile.activo!==undefined&&typeof profile.activo!=='boolean'))throw TypeError('syntax.invalid_company_semantics');
  const ids=new Set();
  for(const r of profile.reglas){
    if(!r||!string(r.id)||ids.has(r.id)||!string(r.ambito)||!string(r.concepto)||!Array.isArray(r.terminos)||!r.terminos.length||r.terminos.some(t=>!string(t))||
      (r.activo!==undefined&&typeof r.activo!=='boolean')||(r.categorias!==undefined&&(!Array.isArray(r.categorias)||!r.categorias.length||r.categorias.some(t=>!string(t)))))throw TypeError('syntax.invalid_company_semantics_rule');
    ids.add(r.id);
  }
  if(!string(context.empresaId)||!string(context.ambito))return {estado:'contexto_requerido',relaciones:[]};
  if(context.empresaId!==profile.empresaId)return {estado:'empresa_no_coincidente',relaciones:[]};
  if(profile.activo===false)return {estado:'deshabilitado',relaciones:[]};
  const rules=profile.reglas.filter(r=>r.activo!==false&&r.ambito===context.ambito).map(r=>({...r,fuente:'perfil_empresa'}));
  const relaciones=resolve(result,rules);
  return {estado:relaciones.length?'candidatos':'sin_coincidencias',empresaId:profile.empresaId,version:profile.version,ambito:context.ambito,relaciones};
};
