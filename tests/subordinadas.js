'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),M=require('../index.js');
const m=new M({rqu:require});
const run=s=>m.analisis(s).sintactico().resultado();
const heads=r=>r.sintaxis.clausulas.map(c=>c.predicado?.verbos[0]?.texto.toLowerCase());
const phrase='como quieres que te quiera, si el que quiero que me quiera, no me quiere como quiero que me quiera';

test('La frase del usuario conserva siete predicados y dependencias anidadas',()=>{
 const r=run(phrase),cs=r.sintaxis.clausulas;
 assert.deepEqual(heads(r),['quieres','quiera','quiere','quiero','quiera','quiero','quiera']);
 assert.equal(cs[0].modalidad,'pregunta');assert.equal(cs[0].sujeto.candidatos[0].persona,2);
 assert.equal(cs[2].sujeto.texto,'el que quiero que me quiera');
 assert.equal(cs[2].polaridad,'negativa');assert.equal(cs.filter(c=>c.polaridad==='negativa').length,1);
 assert.equal(cs[2].dependencia.tipo,'causal_argumentativa');assert.ok(cs[2].dependencia.alternativas.includes('condicional'));
 assert.deepEqual(cs[3].enlaceRelativo.candidatos,[{clausula:4,funcion:'sujeto'}]);
 assert.equal(cs[4].sujeto.referenciaClausula,3);assert.equal(cs[4].predicado.verbos[0].analisis[0].persona,3);
 assert.equal(cs[5].dependencia.tipo,'modal');assert.equal(cs[5].dependencia.clausula,2);
 assert.ok(cs.every(c=>c.modalidad!=='peticion'));
 assert.ok(r.tokens[0].analisis.some(a=>a.lema==='comer'),'morfología conserva alternativas');
 assert.equal(r.sintaxis.dependencias.length,6);
});
test('Mismas dependencias con signos, tildes, mayúsculas y sin comas',()=>{
 for(const s of [phrase.replaceAll(',',''),'¿Cómo'+phrase.slice(4)+'?',phrase.toUpperCase()]){
  const r=run(s);assert.deepEqual(heads(r),['quieres','quiera','quiere','quiero','quiera','quiero','quiera'],s);
  assert.equal(r.sintaxis.clausulas[0].modalidad,'pregunta');
  assert.equal(r.sintaxis.clausulas[2].sujeto.estructura,'relativa_semilibre');
 }
});
test('La regla relativa con dependencia distante admite otros verbos y número',()=>{
 for(const [s,verb,number] of [
 ['El que deseo que me ame no me ama','ama','singular'],
 ['La que espero que venga no viene','viene','singular'],
 ['Los que creo que vienen no llegan','llegan','plural'],
 ['Las que pienso que llegan trabajan','trabajan','plural']]){
  const r=run(s),c=r.sintaxis.clausulas.find(c=>c.predicado?.verbos[0].texto===verb);
  assert.equal(c?.sujeto.estructura,'relativa_semilibre',s);assert.equal(c.sujeto.rasgos.numero,number,s);
  const rel=r.sintaxis.clausulas.find(c=>c.tipo==='relativa_semilibre');
  assert.equal(rel.enlaceRelativo.estado,'propuesta',s);
 }
});
test('Las completivas y sus sujetos permanecen separados',()=>{
 const cs=run('Yo creo que tú deseas que ella venga').sintaxis.clausulas;
 assert.deepEqual(cs.map(c=>c.predicado?.verbos[0].texto),['creo','deseas','venga']);
 assert.deepEqual(cs.map(c=>c.sujeto.texto),['Yo','tú','ella']);
 assert.deepEqual(cs.slice(1).map(c=>c.dependencia.clausula),[0,1]);
 assert.ok(cs.slice(1).every(c=>c.modalidad==='enunciado'));
});
test('Una relativa modifica el nombre sin robar el verbo a la matriz',()=>{
 const cs=run('El cliente que viene quiere reservar una cita').sintaxis.clausulas;
 assert.equal(cs.length,2);assert.equal(cs[0].sujeto.texto,'El cliente que viene');
 assert.deepEqual(cs[0].predicado.verbos.map(v=>v.texto),['quiere','reservar']);
 assert.equal(cs[0].complementos.find(c=>c.funcion==='complemento_directo').texto,'una cita');
 assert.equal(cs[1].sujeto.tipo,'relativo');
});
test('Negación e imperativo: la homografía de quiere no convierte una afirmación en orden',()=>{
 const c=run('No me quiere').sintaxis.clausulas[0];
 assert.equal(c.modalidad,'enunciado');assert.ok(c.predicado.verbos[0].analisis.every(a=>a.mode!=='imperativo'));
 assert.equal(c.complementos.find(x=>x.texto==='me').funcion,'complemento_directo');
 const cs=run('Quiero que no me quiera').sintaxis.clausulas;
 assert.equal(cs[0].polaridad,'afirmativa');assert.equal(cs[1].polaridad,'negativa');
});
test('Como conserva la lectura verbal donde corresponde',()=>{
 assert.equal(run('Como pan').sintaxis.clausulas[0].predicado.nucleo.analisis[0].lema,'comer');
 const r=run('Como llueve, no salgo');assert.equal(heads(r)[0],'salgo');
 assert.equal(r.sintaxis.clausulas.find(c=>c.predicado?.nucleo.texto==='llueve').dependencia.tipo,'causal');
});
test('Si condicional y si interrogativo indirecto tienen distinta dependencia',()=>{
 const a=run('Si llueve, no salgo');assert.equal(a.sintaxis.clausulas[1].dependencia.tipo,'condicional');
 const b=run('Me preguntó si vendría');assert.equal(b.sintaxis.clausulas[1].dependencia.tipo,'interrogativa_indirecta');
});
test('El artículo que precede que no convierte un hecho impersonal en persona',()=>{
 const cs=run('El que llueva me preocupa').sintaxis.clausulas;
 assert.equal(cs[0].sujeto.estructura,'subordinada_sustantiva');
 assert.equal(cs[1].tipo,'sustantiva_con_articulo');assert.equal(cs[1].sujeto.tipo,'impersonal');
});
test('Los huecos no se inventan si hay sujeto explícito y objeto completo',()=>{
 const cs=run('El que yo creo que ella me quiere viene').sintaxis.clausulas;
 const rel=cs.find(c=>c.tipo==='relativa_semilibre');
 assert.equal(rel.enlaceRelativo.estado,'ambiguo');assert.deepEqual(rel.enlaceRelativo.candidatos,[]);
});
test('La gramática se configura y no contiene las frases de prueba',()=>{
 const fs=require('node:fs');for(const file of ['estructura','desambiguacion','syntax','funciones']){
  const s=fs.readFileSync(`${__dirname}/../lib/${file}.js`,'utf8');assert.ok(!s.includes(phrase));assert.ok(!/\brequire\s*\(/.test(s));
 }
 const g=require('../rules/gramatica.es.json');
 const custom=new M({rqu:require,gramatica:{estructura:{...g.estructura,interrogativosSi:[]}}});
 assert.equal(custom.analisis('Preguntó si vendría').sintactico().sintaxis.clausulas[1].dependencia.tipo,'condicional');
});
test('Posiciones, jerarquía sin ciclos y serialización en análisis anidados',()=>{
 for(const s of [phrase,'El cliente que viene quiere reservar una cita','Yo creo que tú deseas que ella venga']){
  const r=run(s);assert.deepEqual(JSON.parse(JSON.stringify(r)),r);
  const cs=r.sintaxis.clausulas;
  for(const c of cs){
   assert.equal(s.slice(c.inicio,c.fin),c.texto);
   if(c.dependencia)assert.equal(s.slice(c.dependencia.nexo.inicio,c.dependencia.nexo.fin),c.dependencia.nexo.texto);
   for(const co of c.complementos)if(co.inicio!==undefined)assert.equal(s.slice(co.inicio,co.fin),co.texto);
   for(const v of c.predicado?.verbos||[])assert.equal(r.tokens[v.indice].texto,v.texto);
   let node=c;const seen=new Set();while(node?.dependencia){assert.ok(!seen.has(node.indice));seen.add(node.indice);node=cs.find(x=>x.indice===node.dependencia.clausula);assert.ok(node);}
  }
 }
});
test('Un sujeto con léxico desconocido no se afirma omitido',()=>{
 const c=run('El zxqplm desea que vengas').sintaxis.clausulas[0];assert.equal(c.sujeto.tipo,'no_determinado');
});
test('Léxico nominal general, concordancia y procedencia conservada',()=>{
 const r=run('La heroica ciudad dormía la siesta');assert.equal(r.sintaxis.clausulas[0].sujeto.texto,'La heroica ciudad');
 assert.ok(r.tokens.find(t=>t.normalizada==='ciudad').analisis.some(a=>a.type==='sustantivo'&&a.origen==='MCR'));
 const c=run('En las calles no había ruido').sintaxis.clausulas[0];assert.equal(c.predicado.nucleo.texto,'había');assert.equal(c.sujeto.tipo,'impersonal');
});
test('Límites y entradas de nexos incompletos no provocan recursión infinita',()=>{
 const words=['que','si','como','quiero','quiera','no','me','el',',','viene','yo'];let seed=31;
 for(let n=0;n<180;n++){
  const s=Array.from({length:3+n%20},()=>{seed=(seed*1664525+1013904223)>>>0;return words[seed%words.length];}).join(' ');
  assert.doesNotThrow(()=>JSON.stringify(run(s)),s);
 }
 assert.doesNotThrow(()=>run('Creo que '.repeat(100)+'viene'));
});
test('El relativo admite CD distante y no impone siempre un sujeto',()=>{
 const cs=run('La carta que quiero que leas llegó').sintaxis.clausulas;
 const rel=cs.find(c=>c.tipo==='relativa');assert.deepEqual(rel.enlaceRelativo.candidatos,[{clausula:2,funcion:'complemento_directo'}]);
 assert.equal(cs[0].sujeto.texto,'La carta que quiero que leas');
 assert.equal(cs[2].sujeto.candidatos[0].persona,2);
});
test('El sujeto relativo positivo tampoco se interpreta como orden',()=>{
 const c=run('El que deseo que venga me quiere').sintaxis.clausulas[0];
 assert.equal(c.modalidad,'enunciado');assert.equal(c.sujeto.estructura,'relativa_semilibre');
 assert.ok(c.predicado.verbos[0].analisis.every(a=>a.persona===3));
});
test('La pregunta matriz no se pierde al separar una subordinada',()=>{
 const cs=run('¿Quieres que venga?').sintaxis.clausulas;assert.equal(cs[0].modalidad,'pregunta');assert.equal(cs[1].modalidad,'enunciado');
});
test('Completivas coordinadas dependen de la misma matriz',()=>{
 const cs=run('Quiero que el cliente venga y que la clienta llame').sintaxis.clausulas;
 assert.deepEqual(cs.map(c=>c.predicado?.nucleo.texto),['Quiero','venga','llame']);
 assert.deepEqual(cs.slice(1).map(c=>c.dependencia.clausula),[0,0]);
 assert.deepEqual(cs.slice(1).map(c=>c.sujeto.texto),['el cliente','la clienta']);
});
