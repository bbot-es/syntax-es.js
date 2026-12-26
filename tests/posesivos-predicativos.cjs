'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Syntax=require('../index.js'),motor=new Syntax();
const run=text=>motor.analisis(text).morfologico().sintactico().resultado();
test('Posesivos predicativos no abren una cláusula verbal homógrafa',()=>{
 for(const text of ['todo lo que tengas mío','todo lo que tengas mio','lo que tengas mía','eso es mío','eso es mio']){
  const r=run(text);
  assert.ok(!r.sintaxis.clausulas.some(c=>c.predicado?.nucleo?.analisis.some(a=>a.lema==='miar')),text);
  assert.ok(r.tokens.at(-1).analisis.some(a=>a.lema==='miar'), 'conservar morfología: '+text);
  assert.ok(r.sintaxis.desambiguacion.some(d=>d.regla==='posesivo_tras_verbo_predicativo'),text);
 }
});
test('Conserva el verbo miar y respeta separación de oraciones',()=>{
 for(const text of ['yo mío','yo mio','el gato mía','tengo. Mío']){
  assert.ok(run(text).sintaxis.clausulas.some(c=>c.predicado?.nucleo?.analisis.some(a=>a.lema==='miar')),text);
 }
});
test('Petición coordinada conserva sus verbos y la relativa sin inventar miar',()=>{
 const r=run('quiero que me olvides y borres todo lo que tengas mio');
 assert.deepEqual(r.sintaxis.clausulas.map(c=>c.predicado.nucleo.analisis.find(a=>a.type==='verbo').lema),['querer','olvidar','borrar','tener']);
});
