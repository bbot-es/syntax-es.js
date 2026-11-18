'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),M=require('../index.js');
const corpus=require('./fixtures/complejas.json'),m=new M({rqu:require});
const run=s=>m.analisis(s).sintactico().resultado();
const sample=id=>run(corpus.find(x=>x.id===id).texto);
const clauses=id=>sample(id).sintaxis.clausulas;
const byHead=(cs,w)=>cs.find(c=>c.predicado?.verbos[0].texto.toLowerCase()===w);
const comp=(c,text)=>c.complementos.find(x=>x.texto===text);

test('Anidación con modalidad y tiempo compuesto conserva ámbitos y valencias',()=>{
  const cs=clauses('anidadas');assert.equal(cs.length,6);
  assert.deepEqual(cs[1].predicado.verbos.map(x=>x.texto),['hubiera','podido','soportar']);
  assert.deepEqual(cs[1].predicado.verbos.slice(1).map(x=>x.enlace),['tiempo_compuesto','perifrasis_modal']);
  assert.equal(cs[1].dependencia.tipo,'interrogativa_indirecta');
  assert.equal(comp(cs[2],'me').funcion,'complemento_indirecto');
  assert.equal(cs[3].sujeto.texto,'todo aquello por lo que habíamos luchado durante tantos años');
  assert.equal(cs[3].analisisSe.tipo,'pronominal');
  assert.deepEqual(cs.map(c=>c.polaridad),['negativa','afirmativa','afirmativa','afirmativa','afirmativa','afirmativa']);
});
test('Relativo preposicional enlaza su antecedente y el régimen verbal',()=>{
  const cs=clauses('anidadas'),r=cs[4];
  assert.equal(r.antecedente.texto,'aquello');assert.equal(r.dependencia.nexo.texto,'por lo que');
  assert.deepEqual(r.enlaceRelativo.candidatos,[{clausula:4,funcion:'complemento_de_regimen'}]);
  assert.equal(comp(r,'por lo que').funcion,'complemento_de_regimen');
  assert.equal(comp(r,'durante tantos años').funcion,'circunstancial_tiempo');
  assert.equal(r.sujeto.candidatos[0].persona,1);assert.equal(r.sujeto.candidatos[0].numero,'plural');
  assert.equal(cs[5].predicado.nucleo.texto,'dejar');assert.equal(comp(cs[5],'rastro').funcion,'complemento_directo');
  assert.equal(cs[5].dependencia.clausula,3);
});
test('Se impersonal, pasiva refleja plural y alternativa singular quedan diferenciados',()=>{
  const cs=clauses('se');assert.equal(cs.length,4);
  assert.equal(cs[0].analisisSe.tipo,'impersonal');assert.equal(cs[0].sujeto.tipo,'impersonal');
  assert.equal(cs[1].analisisSe.tipo,'pasiva_refleja');assert.equal(cs[1].analisisSe.estado,'ambiguo');
  assert.equal(cs[1].analisisSe.alternativas[0].tipo,'impersonal');
  assert.equal(cs[2].analisisSe.tipo,'pasiva_refleja');assert.equal(cs[2].sujeto.texto,'los informes');
  assert.equal(cs[2].sujeto.papel,'paciente');assert.ok(!cs[2].complementos.some(x=>x.funcion==='complemento_directo'));
  assert.equal(comp(cs[1],'les').funcion,'complemento_indirecto');
});
test('De que de régimen y antes de que temporal conservan la locución completa',()=>{
  const cs=clauses('se');
  assert.equal(cs[1].dependencia.nexo.texto,'de que');assert.equal(cs[1].dependencia.funcion,'complemento_de_regimen');
  assert.equal(cs[3].dependencia.nexo.texto,'antes de que');assert.equal(cs[3].dependencia.tipo,'temporal');
  assert.equal(cs[3].sujeto.texto,'el plazo');assert.ok(cs[3].sujeto.alternativas.length);
  assert.equal(comp(cs[0],'con antelación').funcion,'circunstancial_tiempo');
});
test('La PP de los prismáticos conserva dos puntos de adjunción',()=>{
  const cs=clauses('adjuntos'),pp=comp(cs[0],'con unos prismáticos');
  assert.equal(cs[0].sujeto.texto,'El detective');assert.equal(comp(cs[0],'al sospechoso').funcion,'complemento_directo');
  assert.equal(pp.adjuncion.estado,'ambigua');assert.deepEqual(pp.adjuncion.candidatos.map(x=>x.tipo),['predicado','grupo_nominal']);
  assert.equal(pp.adjuncion.candidatos[1].texto,'sospechoso');
  assert.equal(cs[1].antecedente.texto,'prismáticos');assert.equal(comp(cs[1],'que').funcion,'complemento_directo');
  assert.equal(cs[1].sujeto.tipo,'omitido','no inventar quién compró los prismáticos');
  assert.ok(!cs.some(c=>c.tipo==='aposicion'));
});
test('Narración: cuatro matrices, dos infinitivas adjuntas y una completiva',()=>{
  const cs=clauses('narracion'),roots=cs.filter(x=>!x.dependencia);
  assert.equal(cs.length,7);assert.deepEqual(roots.map(c=>c.predicado.verbos[0].texto),['Llegó','abrió','dejó','fue']);
  assert.ok(roots.every(c=>c.sujeto.tipo==='omitido'));
  assert.equal(comp(byHead(cs,'abrió'),'la puerta').funcion,'complemento_directo');
  assert.equal(comp(byHead(cs,'dejó'),'las llaves').funcion,'complemento_directo');
  const check=byHead(cs,'comprobar'),heard=byHead(cs,'había');
  assert.equal(check.dependencia.clausula,byHead(cs,'fue').indice);
  assert.equal(heard.dependencia.clausula,check.indice);assert.equal(heard.sujeto.texto,'nadie');
  assert.equal(roots[1].enlaceDiscurso.tipo,'yuxtaposicion');assert.equal(roots[3].enlaceDiscurso.tipo,'coordinacion');
  assert.equal(byHead(cs,'fue').analisisSe.tipo,'pronominal');
  assert.equal(byHead(cs,'fue').predicado.verbos[1].enlace,'movimiento_finalidad');
});
test('Absolutas participial y gerundial mantienen sujetos propios y atributo',()=>{
  const cs=clauses('absolutas');assert.equal(cs.length,4);assert.equal(cs[0].sujeto.texto,'los socios');
  assert.equal(cs[1].tipo,'absoluta');assert.equal(cs[1].sujeto.texto,'la reunión');
  assert.deepEqual(cs[2].predicado.verbos.map(x=>x.texto),['habiendo','quedado']);
  assert.equal(cs[2].sujeto.texto,'los puntos principales del acuerdo');assert.equal(comp(cs[2],'claros').funcion,'atributo');
  assert.equal(cs[3].sujeto.tipo,'controlado');assert.equal(cs[3].sujeto.referenciaClausula,0);
  assert.equal(comp(cs[3],'el contrato').funcion,'complemento_directo');assert.equal(comp(cs[3],'esa misma tarde').funcion,'circunstancial_tiempo');
});
test('Variantes léxicas, número y posición generalizan las construcciones nuevas',()=>{
  const a=run('Terminadas las reuniones, salieron los socios.').sintaxis.clausulas;
  assert.equal(a[1].sujeto.texto,'las reuniones');assert.equal(a[1].sujeto.rasgos.numero,'plural');
  const b=run('Habiendo llegado los clientes, decidieron los monitores abrir la sala.').sintaxis.clausulas;
  assert.equal(b[1].sujeto.texto,'los clientes');assert.equal(b[0].sujeto.texto,'los monitores');
  assert.equal(b[2].sujeto.tipo,'controlado');assert.equal(comp(b[2],'la sala').funcion,'complemento_directo');
  for(const s of ['Los socios decidieron firmar el contrato.','Decidió firmar el contrato.','Decidieron las socias firmar las cartas esta misma noche.']){
    const cs=run(s).sintaxis.clausulas;assert.equal(cs[1].sujeto.tipo,'controlado',s);
    assert.ok(cs[1].complementos.some(x=>x.funcion==='complemento_directo'),s);
  }
});
test('Infinitivas prepuestas y pospuestas funcionan sin otra subordinada finita',()=>{
  const cs=run('Salió sin hacer ruido.').sintaxis.clausulas;
  assert.equal(cs.length,2);assert.equal(cs[1].dependencia.tipo,'infinitiva_modal');
  assert.equal(comp(cs[1],'ruido').funcion,'complemento_directo');
  const bs=run('Tras comprobar que nadie estaba, salió.').sintaxis.clausulas;
  assert.equal(bs[0].predicado.nucleo.texto,'salió');assert.equal(bs[1].dependencia.clausula,0);assert.equal(bs[2].dependencia.clausula,1);
});
test('La regla se no convierte a personal en sujeto paciente ni fuerza concordancia inválida',()=>{
  const passive=run('Se entregaron las cartas.').sintaxis.clausulas[0];assert.equal(passive.predicado.voz,'pasiva_refleja');
  const personal=run('Se vio a los clientes.').sintaxis.clausulas[0];assert.equal(personal.sujeto.tipo,'impersonal');
  assert.equal(comp(personal,'a los clientes').funcion,'complemento_directo');
  const singular=run('Se entregó la carta.').sintaxis.clausulas[0];assert.equal(singular.analisisSe.estado,'ambiguo');
  const mismatch=run('Se entregó los informes.').sintaxis.clausulas[0];assert.equal(mismatch.analisisSe.tipo,'no_resuelto');
  assert.ok(mismatch.advertencias.some(x=>x.codigo==='concordancia_se_no_resuelta'));
  assert.equal(comp(run('Ella se lava.').sintaxis.clausulas[0],'se').funcion,'no_resuelta');
});
test('Tarde adverbio y tarde verbo se seleccionan por su contexto',()=>{
  const a=run('Llegó tarde.');assert.equal(a.sintaxis.clausulas.length,1);assert.equal(comp(a.sintaxis.clausulas[0],'tarde').funcion,'circunstancial_tiempo');
  const b=run('Quiero que tarde menos.');assert.equal(b.sintaxis.clausulas[1].predicado.nucleo.analisis[0].lema,'tardar');
  assert.ok(a.tokens.find(t=>t.normalizada==='tarde').analisis.some(x=>x.lema==='tardar'),'morfología original intacta');
  assert.ok(!run('El libro terminado, llegó.').sintaxis.clausulas.some(c=>c.tipo==='absoluta'));
});
test('Los cinco análisis conservan posiciones, ámbitos disjuntos y referencias acíclicas',()=>{
  for(const {texto} of corpus){
    const r=run(texto),cs=r.sintaxis.clausulas;assert.deepEqual(JSON.parse(JSON.stringify(r)),r);
    const owned=new Set();
    for(const c of cs){
      assert.equal(texto.slice(c.inicio,c.fin),c.texto);
      for(const i of c.ambito.tokens){assert.ok(!owned.has(i),`${texto}: token ${i}`);owned.add(i);}
      for(const v of c.predicado.verbos){assert.equal(r.tokens[v.indice].texto,v.texto);assert.ok(c.ambito.tokens.includes(v.indice));}
      for(const item of [c.sujeto,...c.complementos,...c.predicado.segmentos,c.dependencia?.nexo].filter(x=>x?.inicio!==undefined))assert.equal(texto.slice(item.inicio,item.fin),item.texto);
      let current=c;const seen=new Set();while(current.dependencia){assert.ok(!seen.has(current.indice));seen.add(current.indice);current=cs.find(x=>x.indice===current.dependencia.clausula);assert.ok(current);}
    }
    assert.deepEqual(r.desconocidas,[]);
  }
});
test('La narrativa compleja nunca habilita operaciones de negocio',()=>{
  for(const {texto} of corpus){const r=m.analisis(texto).contextual().resultado();assert.equal(r.interpretacion.ejecutar,false);}
});
test('Un objeto de gerundio no se convierte en sujeto de una absoluta',()=>{
  const cs=run('Habiendo firmado el contrato, salió el cliente.').sintaxis.clausulas;
  const c=cs.find(x=>x.predicado.nucleo.texto==='firmado');assert.equal(c.tipo,'gerundial_adjunta');
  assert.equal(comp(c,'el contrato').funcion,'complemento_directo');assert.notEqual(c.sujeto.tipo,'expreso');
  const bad=run('Terminados la reunión, salieron los socios.').sintaxis.clausulas.find(x=>x.tipo==='absoluta');
  assert.notEqual(bad.sujeto.tipo,'expreso');assert.ok(bad.advertencias.some(x=>x.codigo==='sujeto_absoluto_no_resuelto'));
});
test('Selección de PP y locuciones usa configuración externa y archivos sin require',()=>{
  const fs=require('node:fs'),g=require('../rules/gramatica.es.json');
  const custom=new M({rqu:require,gramatica:{funciones:{...g.funciones,adjuncionAmbigua:[]}}});
  const cs=custom.analisis(corpus[2].texto).sintactico().sintaxis.clausulas;
  assert.equal(comp(cs[0],'con unos prismáticos').adjuncion,undefined);
  for(const file of ['construcciones','estructura','desambiguacion','syntax','funciones']){
    const source=fs.readFileSync(`${__dirname}/../lib/${file}.js`,'utf8');assert.ok(!/\brequire\s*\(/.test(source));
    for(const {texto} of corpus)assert.ok(!source.includes(texto));
  }
});
