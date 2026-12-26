'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Syntax=require('../index.js'),motor=new Syntax();
const run=text=>motor.analisis(text).morfologico().sintactico().resultado();
test('Imperativo con enclítico y objeto nominal final no inventa otro verbo (#2)',()=>{
 for(const text of ['proporcioname ayuda','proporcióname ayuda','facilitame ayuda','dame ayuda','dame trabajo','ofréceme ayuda','dame ayuda urgente']){
  const r=run(text),c=r.sintaxis.clausulas[0];
  assert.equal(c.modalidad,'peticion',text);
  assert.ok(!c.advertencias.some(w=>w.codigo==='varios_verbos_finitos'),text);
  assert.equal(c.predicado.verbos.length,1,text);
  assert.ok(c.gruposNominales.length>0,text);
  const object=c.gruposNominales.at(-1),token=r.tokens[object.nucleo.indice];
  assert.ok(token.analisis.some(a=>a.type==='sustantivo'),text);
  assert.ok(token.analisis.some(a=>a.type==='verbo'),text);
  assert.equal(r.Original.slice(object.inicio,object.fin),object.texto);
 }
});
test('No absorbe otra orden, delimitadores ni negación (#2)',()=>{
 for(const text of ['dame ayuda y cambia el idioma','proporcióname ayuda. Cambia el idioma'])
  assert.ok(run(text).sintaxis.clausulas.length>=2,text);
 const c=run('ayuda al cliente').sintaxis.clausulas[0];
 assert.equal(c.predicado.nucleo.texto,'ayuda');
 assert.equal(run('no me proporciones ayuda').sintaxis.clausulas[0].polaridad,'negativa');
 assert.ok(run('dame ayuda al cliente').sintaxis.clausulas[0].advertencias.some(w=>w.codigo==='varios_verbos_finitos'));
 assert.ok(run('dame corre').sintaxis.clausulas[0].advertencias.some(w=>w.codigo==='varios_verbos_finitos'));
});
