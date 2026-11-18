'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),Sintaxis=require('../index.js');
const lexicon=require('../examples/lexico.reservas.json');
const m=new Sintaxis({rqu:require,lexico:lexicon});
const run=t=>m.analisis(t).morfologico().sintactico();
test('La cadena es un objeto propio, con resultados serializables y selectores de arrays',()=>{
  const x=m.analisis('ponme dos citas');assert.equal(x.morfologico(),x);assert.equal(x.sintactico(),x);
  assert.ok(Array.isArray(x.morfologia));assert.ok(Array.isArray(x.verbos()));assert.ok(Array.isArray(x.pronombres()));
  assert.deepEqual(JSON.parse(JSON.stringify(x)),x.resultado());
  assert.ok(x.verbos()[0].analisis.some(v=>v.lema==='poner'&&v.encliticos?.includes('me')));
});
test('Selectores conservan ambigüedades, posiciones y no mutan la matriz principal',()=>{
  const x=run('yo quiero cambiar mi cita'),list=x.verbos();
  assert.ok(list.some(v=>v.texto==='cita'));
  for(const v of list)assert.equal(x.Original.slice(v.inicio,v.fin),v.texto);
  list[0].analisis[0].lema='roto';assert.ok(!x.verbos().some(v=>v.analisis.some(a=>a.lema==='roto')));
  assert.ok(x.sustantivos().some(v=>v.texto==='cita'));
});
test('Frases independientes sobre un motor compartido conservan sus etapas',()=>{
  const a=run('yo quiero una cita'),b=run('las citas son importantes');
  assert.equal(a.Original,'yo quiero una cita');assert.equal(b.Original,'las citas son importantes');
  a.morfologico();assert.equal(a.sintaxis,undefined);assert.ok(b.sintaxis);
});
test('Sujeto explícito por concordancia; predicado y cantidad vinculada al sustantivo',()=>{
  const x=run('El cliente reserva dos citas'),c=x.sintaxis.clausulas[0];
  assert.equal(c.sujeto.tipo,'expreso');assert.equal(c.sujeto.texto,'El cliente');
  assert.equal(c.predicado.texto,'reserva dos citas');assert.equal(c.modalidad,'enunciado');
  assert.equal(x.cantidades()[0].valor,2);assert.equal(x.cantidades()[0].unidad.lema,'cita');
});
test('Sujeto omitido no se confunde con una oración impersonal',()=>{
  const a=run('quiero una cita').sintaxis.clausulas[0];
  assert.equal(a.sujeto.tipo,'omitido');assert.ok(a.sujeto.candidatos.some(c=>c.persona===1));
  const b=run('hay dos citas').sintaxis.clausulas[0];assert.equal(b.sujeto.tipo,'impersonal');
});
test('La lectura nominal evita verbos falsos en artículos, preposiciones y productos',()=>{
  const c=run('Yo quiero una cita de pesas para mañana por la tarde').sintaxis.clausulas[0];
  assert.equal(c.sujeto.tipo,'expreso');assert.equal(c.sujeto.texto,'Yo');
  assert.deepEqual(c.predicado.verbos.map(v=>v.texto),['quiero']);assert.deepEqual(c.advertencias,[]);
  assert.deepEqual(run('Quiero pesas mañana').sintaxis.clausulas[0].advertencias,[]);
});
test('Grupos verbales conservan infinitivo y distinguen tiempo compuesto',()=>{
  const a=run('quiero cambiar mi cita').sintaxis.clausulas[0];
  assert.equal(a.predicado.nucleo.texto,'cambiar');assert.equal(a.predicado.nucleo.enlace,'complemento_infinitivo');
  const b=run('he reservado una cita').sintaxis.clausulas[0];assert.equal(b.predicado.nucleo.enlace,'tiempo_compuesto');
});
test('Negación por cláusula y pregunta conservan su modalidad',()=>{
  const c=run('no quiero cancelar, quiero cambiar mi cita').sintaxis.clausulas;
  assert.equal(c.length,2);assert.equal(c[0].polaridad,'negativa');assert.equal(c[1].polaridad,'afirmativa');
  assert.equal(run('¿Puedo cancelar mi cita?').sintaxis.clausulas[0].modalidad,'pregunta');
});
test('Fragmentos, desconocidos y concordancia no resuelta permanecen explícitos',()=>{
  assert.equal(run('la lista de servicios').sintaxis.clausulas[0].estado,'fragmento');
  assert.ok(run('el zxqplm quiere una cita').sintaxis.clausulas[0].advertencias.some(w=>w.codigo==='lexico_desconocido'));
  assert.ok(run('los clientes quiere una cita').sintaxis.clausulas[0].advertencias.some(w=>w.codigo==='concordancia_no_resuelta'));
});
test('Cantidades decimales y compuestas quedan asociadas a su unidad',()=>{
  assert.equal(run('quiero 2,5 horas').cantidades()[0].valor,2.5);
  assert.equal(run('quiero treinta y dos sesiones').cantidades()[0].valor,32);
  assert.deepEqual(run('a las seis').cantidades(),[]);
});
test('Reglas de gramática configurables y sin imports directos en módulos de proceso',()=>{
  const other=new Sintaxis({rqu:require,gramatica:{peticion:[]}});
  assert.equal(other.analisis('quiero una cita').sintactico().sintaxis.clausulas[0].modalidad,'enunciado');
  for(const f of ['analisis','syntax','context'])assert.ok(!/\brequire\s*\(/.test(fs.readFileSync(`${__dirname}/../lib/${f}.js`,'utf8')));
});
