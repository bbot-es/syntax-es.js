'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const Syntax=require('../index.js');
const model=new Syntax();

test('La librería funciona sin process.app y no carga el corrector al analizar',()=>{
  const output=execFileSync(process.execPath,['-e',`
    Object.defineProperty(process,'app',{get(){throw Error('dependencia de BitBot');}});
    const Syntax=require('./index.js');
    const model=new Syntax();
    model.analizar('quiero cambiar').morfologico().sintactico();
    console.log(JSON.stringify({loaded:Object.keys(require.cache).some(p=>p.includes('/nspell/'))}));
  `],{cwd:`${__dirname}/..`,encoding:'utf8'});
  assert.equal(JSON.parse(output).loaded,false);
});
test('analizar es alias compatible y verbos sigue devolviendo una matriz',()=>{
  const original=model.analisis('quiero cambiar').morfologico().resultado();
  assert.deepEqual(model.analizar('quiero cambiar').morfologico().resultado(),original);
  assert.ok(Array.isArray(model.analizar('quiero cambiar').verbos()));
  assert.throws(()=>new Syntax({rqu:null}),/invalid_loader/);
});
test('La etapa corrector es encadenable y conserva original y cambios',()=>{
  const text='quiero aistir el proximo sabado a las 8';
  const phrase=model.analizar(text);
  assert.equal(phrase.corrector(),phrase);
  const result=phrase.morfologico().sintactico().resultado();
  assert.equal(result.Original,text);
  assert.equal(result.TextoAnalizado,'quiero asistir el próximo sábado a las 8');
  assert.equal(result.posicionesReferidasA,'TextoAnalizado');
  assert.equal(result.correccion.estado,'corregido');
  assert.equal(result.correccion.requiereRevision,false);
  assert.equal(result.correccion.cambios.length,3);
  assert.ok(phrase.verbos().some(t=>t.analisis.some(a=>a.lema==='asistir')));
});
test('Un idioma no soportado no transforma el estado de la frase',()=>{
  const phrase=model.analizar('quiero aistir').morfologico();const before=phrase.resultado();
  assert.throws(()=>phrase.corrector('fr'),/corrector_language_not_supported/);
  assert.deepEqual(phrase.resultado(),before);
  assert.equal(model.analizar('aistir').corrector('es-ES').TextoAnalizado,'asistir');
});
test('Palabras válidas y pares diacríticos nunca se cambian automáticamente',()=>{
  const text='pesas anulo quiero pilates el él tu tú si sí de dé ano año publico público';
  const phrase=model.analizar(text).corrector();
  assert.equal(phrase.TextoAnalizado,text);
  assert.equal(phrase.correccion.cambios.length,0);
});
test('Varias sugerencias quedan pendientes sin escoger la primera',()=>{
  const phrase=model.analizar('quiero reservr').corrector();
  assert.equal(phrase.TextoAnalizado,'quiero reservr');
  assert.equal(phrase.correccion.requiereRevision,true);
  const doubt=phrase.correccion.dudas[0];
  assert.ok(doubt.candidatos.includes('reservar'));
  assert.ok(doubt.candidatos.length>1);
  assert.ok(doubt.candidatos.length<=5);
  assert.ok(doubt.totalCandidatos>=doubt.candidatos.length);
  assert.equal(doubt.truncado,doubt.totalCandidatos>doubt.candidatos.length);
});
test('Las excepciones de una llamada no contaminan diccionarios ni otras frases',()=>{
  const exceptions=['aistir'];
  assert.equal(model.analizar('quiero aistir').corrector('es',exceptions).TextoAnalizado,'quiero aistir');
  assert.equal(model.analizar('quiero aistir').corrector().TextoAnalizado,'quiero asistir');
  assert.equal(new Syntax().analizar('quiero aistir').corrector().TextoAnalizado,'quiero asistir');
  assert.deepEqual(exceptions,['aistir']);
});
test('Una excepción compuesta protege sus palabras con mayúsculas o minúsculas',()=>{
  const text='quiero aistir proximo';
  assert.equal(model.analizar(text).corrector('es',['AISTIR PROXIMO']).TextoAnalizado,text);
});
test('Excepciones inválidas se rechazan antes de modificar el análisis',()=>{
  for(const exceptions of [null,{},[''],[2],Array(257).fill('x'),['a'.repeat(121)]])
    assert.throws(()=>model.analizar('aistir').corrector('es',exceptions),/invalid_correction_exceptions/);
});
test('URLs, email, identificadores, menciones y fragmentos de código se conservan',()=>{
  const text='reserva https://bbot.es/aistir correo@reservr.es ABC123 @reservr `aistir`';
  assert.equal(model.analizar(text).corrector().TextoAnalizado,text);
});
test('Marcas, siglas y nombres interiores no se reescriben',()=>{
  const text='quiero Benitez y GimGim en AEAT';
  assert.equal(model.analizar(text).corrector().TextoAnalizado,text);
});
test('Unicode y desplazamientos corresponden al texto analizado',()=>{
  const input='💪 quiero aistir el proximo sa\u0301bado';
  const phrase=model.analizar(input).corrector().morfologico().sintactico();
  const result=phrase.resultado();
  for(const token of result.tokens)
    assert.equal(result.TextoAnalizado.slice(token.inicio,token.fin),token.texto);
  for(const change of result.correccion.cambios){
    assert.equal(input.slice(change.inicio,change.fin),change.original);
    assert.equal(result.TextoAnalizado.slice(change.inicioCorregido,change.finCorregido),change.texto);
  }
  assert.equal(phrase.Original,input);
  assert.ok(phrase.TextoAnalizado.includes('sa\u0301bado'));
});
test('Las posiciones de las dudas incorporan las correcciones anteriores',()=>{
  const phrase=model.analizar('quiero aistir y reservr').corrector();
  const doubt=phrase.correccion.dudas[0];
  assert.equal(phrase.TextoAnalizado.slice(doubt.inicioCorregido,doubt.finCorregido),'reservr');
  assert.equal(phrase.Original.slice(doubt.inicio,doubt.fin),'reservr');
  assert.equal(doubt.inicioCorregido,doubt.inicio+1);
});
test('Corregir después de analizar invalida sintaxis, semántica y contexto',()=>{
  const phrase=model.analizar('quiero aistir').morfologico().sintactico().semantico().contextual({});
  assert.ok(phrase.resultado().sintaxis);
  phrase.corrector();
  const result=phrase.resultado();
  for(const key of ['tokens','sintaxis','semantica','interpretacion'])assert.equal(result[key],undefined);
  assert.ok(phrase.verbos().some(t=>t.analisis.some(a=>a.lema==='asistir')));
});
test('Repetir corrector vuelve al original y reemplaza sus excepciones',()=>{
  const phrase=model.analizar('quiero aistir').corrector().morfologico();
  assert.equal(phrase.TextoAnalizado,'quiero asistir');
  phrase.corrector('es',['aistir']);
  assert.equal(phrase.TextoAnalizado,'quiero aistir');
  assert.equal(phrase.correccion.cambios.length,0);
  phrase.corrector();
  assert.equal(phrase.TextoAnalizado,'quiero asistir');
});
test('Morfología repetida conserva la corrección sin duplicarla',()=>{
  const phrase=model.analizar('quiero aistir').corrector().morfologico();
  const correction=phrase.correccion;
  phrase.morfologico().sintactico();
  assert.deepEqual(phrase.correccion,correction);
  assert.equal(phrase.resultado().Original,'quiero aistir');
});
test('Las salidas de corrección son copias, no acceso al estado compartido',()=>{
  const phrase=model.analizar('quiero reservr').corrector();
  const result=phrase.resultado();result.correccion.dudas[0].candidatos[0]='corrupto';
  const correction=phrase.correccion;correction.dudas[0].candidatos.push('corrupto');
  assert.ok(!phrase.correccion.dudas[0].candidatos.includes('corrupto'));
  assert.ok(!model.analizar('quiero reservr').corrector().correccion.dudas[0].candidatos.includes('corrupto'));
});
test('Desconocidas y límites de búsqueda se hacen visibles',()=>{
  const result=model.analizar('zxqplm '.repeat(10)).corrector().correccion;
  assert.equal(result.estado,'pendiente');assert.equal(result.requiereRevision,true);
  assert.equal(result.desconocidas.length,8);assert.equal(result.omitidas.length,2);
  assert.equal(model.analizar('x'.repeat(25)).corrector().correccion.omitidas[0].motivo,'palabra_larga');
  assert.throws(()=>model.analizar('x'.repeat(8193)),/text_too_long/);
});
test('Frase vacía y puntuación no inventan cambios',()=>{
  for(const text of ['', '… ¡! 🙂']){
    const result=model.analizar(text).corrector().resultado();
    assert.equal(result.TextoAnalizado,text);assert.equal(result.correccion.estado,'sin_cambios');
  }
});
test('Consola JSON mantiene las dudas incluso al pedir solo verbos',()=>{
  const output=execFileSync(process.execPath,['cli.js','--corregir','--verbos','quiero reservr'],{cwd:`${__dirname}/..`,encoding:'utf8'});
  const result=JSON.parse(output);assert.ok(Array.isArray(result.seleccion));
  assert.equal(result.correccion.requiereRevision,true);
  assert.equal(execFileSync(process.execPath,['cli.js','--version'],{cwd:`${__dirname}/..`,encoding:'utf8'}).trim(),model.version);
});


test('Los enclíticos conservan verbo y pronombres aunque Hunspell no los incluya',()=>{
  for(const word of ['ponme','ponle','ponlos','ponlas','ponnos','dame','añádeme','quítame','tráemelo','pónmelo','dándoselo','sentémonos','sentaos','deme']){
    const result=model.analizar(word).corrector().correccion;
    assert.equal(result.texto,word,word);assert.equal(result.dudas.length,0,word);assert.equal(result.cambios.length,0,word);
    assert(model.analizar(word).verbos().some(v=>v.analisis.some(a=>a.encliticos?.length)),word);
  }
  for(const [word,wanted] of [['añademe','añádeme'],['quitame','quítame'],['ponmelo','pónmelo'],['ponmé','ponme'],['traemelo','tráemelo'],['dandomelo','dándomelo'],['darmelo','dármelo'],['sentemonos','sentémonos'],['reirme','reírme']]){
    const result=model.analizar(word).corrector().correccion;
    assert.equal(result.texto,wanted,word);assert.equal(result.dudas.length,0,word);
  }
  const text='ponme tres docenas y media de churritos calentititos';
  assert.equal(model.analizar(text).corrector('es',['churritos calentititos']).TextoAnalizado,text);
  assert.equal(model.analizar('zxqponme').corrector().correccion.desconocidas.length,1);
});
