'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Sintaxis=require('../index.js'),example=require('../examples/contexto.gimnasio.json');
const m=new Sintaxis({rqu:require,perfil:example.perfil,lexico:require('../examples/lexico.reservas.json')});
const ctx={...example.contexto,ahora:'2026-11-11T17:00:00Z'};
const run=(t,extra={})=>m.analisis(t).morfologico().sintactico().contextual({...ctx,...extra}).interpretacion;
test('La solicitud extrae producto, fecha, franja y pide la hora',()=>{
 const r=run('quiero una cita de pesas para mañana por la tarde');
 assert.equal(r.campos.producto,'LAB-PESAS');assert.equal(r.campos.fecha,'2026-11-12');assert.equal(r.campos.franja,'tarde');
 assert.deepEqual(r.pendientes,['hora']);assert.equal(r.ejecutar,false);assert.equal(r.decision,'aclarar');
});
test('Cambiar servicio conserva fecha y franja; la hora completa la petición',()=>{
 const a=run('quiero una cita de pesas para mañana por la tarde');
 const b=run('mejor cardio',{estado:a.estado});assert.equal(b.campos.producto,'LAB-CARDIO');assert.equal(b.campos.fecha,'2026-11-12');
 const c=run('a las seis',{estado:b.estado});assert.equal(c.campos.hora,'18:00');assert.equal(c.decision,'propuesta');assert.equal(c.ejecutar,false);
});
test('Hora ambigua, imposible o contradictoria con la franja no produce propuesta',()=>{
 const a=run('reserva pesas mañana a las seis');assert.ok(a.incidencias.some(i=>i.codigo==='hora_ambigua'));assert.equal(a.decision,'aclarar');
 for(const s of ['reserva pesas mañana a las 25','reserva pesas mañana a las 19:75','reserva pesas mañana a las 09:00 por la tarde'])assert.equal(run(s).decision,'aclarar',s);
});
test('Expresiones de mañana distinguen día y franja; fechas inválidas se detectan',()=>{
 const a=run('reserva pesas mañana por la mañana a las nueve');assert.equal(a.campos.fecha,'2026-11-12');assert.equal(a.campos.hora,'09:00');
 const b=run('reserva pesas por la mañana');assert.equal(b.campos.fecha,undefined);
 const c=run('reserva pesas el martes de la próxima semana');assert.equal(c.campos.fecha,'2026-11-17');
 assert.equal(run('reserva pesas el 31/02/2026').decision,'aclarar');
});
test('Día civil calculado por zona horaria, no por fecha UTC del servidor',()=>{
 const r=run('reserva pesas mañana',{ahora:'2026-07-11T23:30:00Z'});assert.equal(r.campos.fecha,'2026-07-13');
});
test('Negación, preguntas y textos citados no se convierten en acción',()=>{
 assert.equal(run('no quiero cancelar mi cita').decision,'peticion_negada');
 assert.equal(run('¿puedo cancelar mi cita?').decision,'consulta');
 assert.equal(run('dijo "cancela mi cita"').decision,'aclarar');
});
test('Las referencias ordinales consultan solo las opciones de ese cliente',()=>{
 const a=run('reserva pesas mañana');a.estado.pendiente='hora';a.estado.opciones=[{campo:'hora',valor:'17:00'},{campo:'hora',valor:'18:00'}];
 assert.equal(run('la segunda',{estado:a.estado}).campos.hora,'18:00');
 assert.equal(run('2',{estado:a.estado}).campos.hora,'18:00');
 assert.ok(!run('2',{estado:a.estado}).incidencias.some(i=>i.codigo==='hora_ambigua'));
 assert.equal(run('9',{estado:a.estado}).decision,'aclarar');
 assert.equal(run('la segunda',{estado:a.estado,clienteId:'OTRO'}).decision,'aclarar');
});
test('Deshabilitar intención y cambiar datos invalida las confirmaciones pendientes',()=>{
 const a=run('reserva pesas mañana a las 18:00');a.estado.propuesta={id:'OLD',revision:a.estado.revision,expira:Date.parse(ctx.ahora)+60000};
 assert.equal(run('sí',{estado:a.estado,habilitadas:{[a.estado.intencion]:false}}).decision,'aclarar');
 for(const text of ['a las 19:75','el 31/02/2026','zxqpplm']){
  const b=run(text,{estado:a.estado});assert.equal(b.decision,'aclarar');assert.equal(b.estado.propuesta,null);
  assert.equal(run('sí',{estado:b.estado}).decision,'aclarar');
 }
});
test('Deseo más infinitivo no duplica intenciones y un relato no es una orden',()=>{
 assert.equal(run('quiero reservar pesas mañana').intenciones.length,1);
 assert.equal(run('quiero cancelar mi cita').intenciones.length,1);
 assert.equal(run('he reservado pesas').decision,'relato');
});
test('Un sí exige propuesta vigente y revisión coincidente; nunca ejecuta una operación',()=>{
 assert.equal(run('sí').decision,'aclarar');
 const a=run('reserva pesas mañana a las 18:00');
 a.estado.propuesta={id:'LAB-PROPUESTA',revision:a.estado.revision,expira:Date.parse(ctx.ahora)+60000};
 const b=run('sí',{estado:a.estado});assert.equal(b.decision,'confirmacion_recibida');assert.equal(b.confirmacion.id,'LAB-PROPUESTA');assert.equal(b.ejecutar,false);
 assert.equal(run('sí',{estado:b.estado}).decision,'aclarar');
 a.estado.propuesta.revision--;assert.equal(run('sí',{estado:a.estado}).decision,'aclarar');
});
test('Datos nuevos invalidan una propuesta previa y hora al cambiar producto o fecha',()=>{
 const a=run('reserva pesas mañana a las 18:00');a.estado.propuesta={id:'OLD',revision:a.estado.revision,expira:Date.parse(ctx.ahora)+60000};
 const b=run('mejor cardio',{estado:a.estado});assert.equal(b.estado.propuesta,null);assert.equal(b.campos.hora,undefined);
 assert.equal(run('sí',{estado:b.estado}).decision,'aclarar');
});
test('Aislamiento por empresa, cliente y caducidad; no muta la memoria recibida',()=>{
 const a=run('reserva pesas mañana'),before=JSON.stringify(a.estado);
 for(const extra of [{empresaId:'OTRA'},{clienteId:'OTRO'},{ahora:'2026-11-11T18:00:00Z'}])assert.equal(run('a las seis',{estado:a.estado,...extra}).estado,null);
 assert.equal(JSON.stringify(a.estado),before);
});
test('Catálogo respeta usoAutomatico, nombres largos y ambigüedad',()=>{
 assert.equal(run('reserva consulta privada mañana').campos.producto,undefined);
 assert.equal(run('reserva técnica de pesas mañana').campos.producto,'LAB-PESAS');
 const r=run('reserva pesas y cardio mañana');assert.equal(r.decision,'aclarar');assert.ok(r.incidencias.some(i=>i.codigo==='producto_ambiguo'));
});
test('Las intenciones salen de reglas de datos; sin perfil no se inventan',()=>{
 const r=run('dame una lista de servicios');assert.ok(r.intenciones.some(i=>i.id==='servicios.listar'));
 const bare=new Sintaxis({rqu:require}).analisis('dame una lista de servicios').contextual(ctx).interpretacion;
 assert.deepEqual(bare.intenciones,[]);assert.equal(bare.decision,'aclarar');
 assert.equal(run('reserva pesas mañana',{rol:'administrador'}).decision,'fuera_de_ambito');
});
