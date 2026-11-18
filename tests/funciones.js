'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),M=require('../index.js');
const m=new M({rqu:require});
const run=s=>m.analisis(s).sintactico();
const roles=s=>run(s).complementos().map(x=>[x.texto,x.funcion]);
test('CD y CI por valencia, incluyendo a personal; no se deducen solo de a/para',()=>{
 assert.deepEqual(roles('El monitor da una cita al cliente'),[['una cita','complemento_directo'],['al cliente','complemento_indirecto']]);
 assert.deepEqual(roles('Veo al cliente'),[['al cliente','complemento_directo']]);
 assert.ok(roles('Reserva dos citas para el cliente').some(([t,f])=>t==='para el cliente'&&f==='no_resuelta'));
});
test('Sujeto pospuesto por concordancia y construcción verbal, no por primera posición',()=>{
 for(const s of ['Llegan los clientes','Hoy llegan los clientes'])assert.equal(run(s).sujetos()[0].texto,'los clientes');
 const x=run('Me gustan los libros');assert.equal(x.sujetos()[0].texto,'los libros');
 assert.equal(x.predicados()[0].texto,'Me gustan');assert.equal(x.complementos('complemento_indirecto')[0].texto,'Me');
});
test('Régimen depende del verbo; la misma preposición puede quedar sin resolver',()=>{
 assert.deepEqual(roles('El cliente confía en la monitora'),[['en la monitora','complemento_de_regimen']]);
 assert.ok(roles('El cliente mira en la monitora').some(([,f])=>f==='no_resuelta'));
});
test('Atributos y predicativos respetan concordancia y no se confunden con CD',()=>{
 assert.deepEqual(roles('La clienta está lista'),[['lista','atributo']]);
 assert.deepEqual(roles('Los clientes llegan cansados'),[['cansados','complemento_predicativo']]);
 assert.ok(run('Los clientes llegan cansados').sintaxis.clausulas[0].advertencias.length===0);
 const c=run('Las clientas están contentos').sintaxis.clausulas[0];
 assert.equal(c.complementos[0].funcion,'no_resuelta');assert.ok(c.advertencias.some(x=>x.codigo==='concordancia_atributiva_no_resuelta'));
 assert.equal(run('Estoy cansado').complementos()[0].funcion,'atributo');
});
test('Pasiva con sujeto paciente y agente; estar + participio no se etiqueta pasiva',()=>{
 const a=run('La cita fue cancelada por la monitora');assert.equal(a.sujetos()[0].texto,'La cita');
 assert.equal(a.predicados()[0].voz,'pasiva');assert.equal(a.complementos('complemento_agente')[0].texto,'por la monitora');
 const b=run('La cita está cancelada');assert.notEqual(b.predicados()[0].voz,'pasiva');assert.equal(b.complementos()[0].funcion,'atributo');
});
test('Clíticos conservan posiciones; leísmo y reflexividad no se resuelven a ciegas',()=>{
 const x=run('Dámela');assert.deepEqual(x.complementos().map(a=>[a.texto,a.funcion]),[['me','complemento_indirecto'],['la','complemento_directo']]);
 for(const c of x.complementos())assert.equal(x.Original.slice(c.inicio,c.fin),c.texto);
 assert.equal(run('Le veo').complementos()[0].regla,'posible_leismo');
 assert.equal(run('Ella se lava').complementos()[0].funcion,'no_resuelta');
 assert.equal(run('Lo es').complementos()[0].funcion,'atributo');
});
test('Dependencia nominal y contracciones conservan la preposición y alternativas',()=>{
 const x=run('Quiero una lista de servicios').complementos('complemento_directo')[0];
 assert.equal(x.texto,'una lista de servicios');assert.equal(x.modificadores[0].funcion,'complemento_del_nombre');
 assert.ok(x.modificadores[0].alternativas.includes('adjunto_del_predicado'));
 assert.equal(run('La cita del cliente fue cancelada').sujetos()[0].texto,'La cita del cliente');
});
test('Tiempo, lugar y modo no absorben cualquier grupo preposicional',()=>{
 assert.ok(roles('El niño juega en el parque').some(([t,f])=>t==='en el parque'&&f==='circunstancial_lugar'));
 assert.ok(roles('El monitor entrega un libro al niño mañana').some(([t,f])=>t==='mañana'&&f==='circunstancial_tiempo'));
 assert.ok(roles('El niño juega bien').some(([t,f])=>t==='bien'&&f==='circunstancial_modo'));
});
test('Rasgos nominales, pronombres posesivos y participios flexionados',()=>{
 for(const [word,gender,number] of [['mía','femenino','singular'],['suyas','femenino','plural']]){
   assert.ok(m.analisis(word).pronombres()[0].analisis.some(a=>a.mode==='posesivo'&&a.genero===gender&&a.numero===number));
 }
 assert.ok(m.analisis('reservadas').verbos()[0].analisis.some(a=>a.mode==='participio'&&a.genero==='femenino'&&a.numero==='plural'));
 assert.ok(m.analisis('felices').adjetivos()[0].analisis.some(a=>a.genero==='comun'&&a.numero==='plural'));
 assert.equal(m.analisis('clientas').sustantivos()[0].analisis[0].genero,'femenino');
});
test('Las nuevas funciones dependen de reglas externas y los selectores aíslan la salida',()=>{
 const grammar=require('../rules/gramatica.es.json');
 const other=new M({rqu:require,gramatica:{funciones:{...grammar.funciones,regimen:{}}}});
 assert.equal(other.analisis('Confío en la monitora').complementos()[0].funcion,'no_resuelta');
 const x=run('La clienta está lista'),a=x.complementos();a[0].texto='roto';assert.equal(x.complementos()[0].texto,'lista');
 for(const c of x.complementos())assert.equal(c.estado,'propuesta');
});
