'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Syntax=require('../index.js'),motor=new Syntax({rqu:require});
const run=text=>motor.analisis(text).morfologico().sintactico().resultado();
test('Interjección inicial conserva el predicado y no inventa un sujeto',()=>{
 for(const text of ['Hola necesito cambiar de idioma a es','hola quiero cambiar el idioma']){
  const r=run(text),c=r.sintaxis.clausulas[0];
  assert.equal(c.sujeto.tipo,'omitido');assert.equal(c.predicado.nucleo.texto,'cambiar');
  assert.equal(c.interjecciones.length,1);assert.ok(!c.advertencias.some(w=>w.codigo==='concordancia_no_resuelta'));
  assert.equal(r.Original.slice(c.interjecciones[0].inicio,c.interjecciones[0].fin),c.interjecciones[0].texto);
 }
});
test('Saludo no elimina negación ni varias peticiones',()=>{
 assert.equal(run('hola no quiero cambiar el idioma').sintaxis.clausulas[0].polaridad,'negativa');
 assert.ok(run('hola quiero cambiar el idioma y quiero cancelar mi cita').sintaxis.clausulas.length>1);
});
test('Interjección nominalizada y concordancia incorrecta conservan sus evidencias',()=>{
 const c=run('el hola es breve').sintaxis.clausulas[0];
 assert.equal(c.interjecciones.length,0);assert.ok(c.gruposNominales.some(g=>g.nucleo.texto==='hola'));
 assert.ok(run('los clientes quiere una cita').sintaxis.clausulas[0].advertencias.some(w=>w.codigo==='concordancia_no_resuelta'));
 assert.equal(run('hola').sintaxis.clausulas[0].estado,'fragmento');
});

test('Una palabra sin categoría interjección no se descarta como saludo',()=>{
 const c=run('ay necesito cambiar el idioma').sintaxis.clausulas[0];
 assert.equal(c.interjecciones.length,0);assert.ok(c.advertencias.some(w=>w.codigo==='concordancia_no_resuelta'));
});
