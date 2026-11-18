'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),M=require('../index.js');
const m=new M({rqu:require});
test('La regla CD/CI generaliza al combinar léxico, flexión y negación (64 variantes)',()=>{
 let cases=0;
 for(const subject of ['El monitor','La clienta','Los monitores','Las clientas'])
 for(const verb of [['entrega','entregan'],['envía','envían']])
 for(const object of ['un libro','dos cartas'])
 for(const receiver of ['al niño','a las clientas'])
 for(const negative of [false,true]){
  const plural=subject.startsWith('Los')||subject.startsWith('Las');
  const sentence=`${subject} ${negative?'no ':''}${verb[+plural]} ${object} ${receiver}`;
  const x=m.analisis(sentence).sintactico();
  assert.equal(x.sujetos()[0].texto,subject,sentence);
  assert.equal(x.complementos('complemento_directo')[0]?.texto,object,sentence);
  assert.equal(x.complementos('complemento_indirecto')[0]?.texto,receiver,sentence);
  assert.equal(x.sintaxis.clausulas[0].polaridad,negative?'negativa':'afirmativa',sentence);
  cases++;
 }
 assert.equal(cases,64);
});
test('Posiciones y serialización sobreviven a entradas combinadas sin contexto empresarial',()=>{
 const words=['yo','ni','se','las','niñas','son','mañana','citas','reservadas','a','para','¿','?',',','y','él','mía','9'];
 let seed=1729;
 for(let n=0;n<180;n++){
  const parts=[];for(let i=0;i<1+n%12;i++){seed=(seed*1664525+1013904223)>>>0;parts.push(words[seed%words.length]);}
  const s=parts.join(' '),r=m.analisis(s).sintactico();
  for(const token of r.tokens)assert.equal(s.slice(token.inicio,token.fin),token.texto);
  for(const c of r.complementos())assert.equal(s.slice(c.inicio,c.fin),c.texto);
  assert.doesNotThrow(()=>JSON.stringify(r));
 }
});
