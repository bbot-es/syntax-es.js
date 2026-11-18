'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const M=require('../index.js'),m=new M({rqu:require});
const extensions=[{crear:['añadir','agregar']}];
const custom=rows=>rows.filter(r=>r.ampliacion);

test('La entrada palabra:sinónimos amplía el cálculo manteniendo el tesauro común',()=>{
  const a=m.analisis('crear una línea'),base=a.sinonimos('crear')[0];
  const row=custom(a.sinonimos(extensions))[0];
  assert.equal(row.texto,'crear');assert.deepEqual(row.acepciones,base.acepciones);
  assert.deepEqual(row.ampliacion.candidatos[0].sinonimos,['añadir','agregar']);
  assert.equal(row.ampliacion.candidatos[0].entrada,'crear');
  assert.equal(row.ampliacion.candidatos[0].fuente,'ampliacion_tesauro');
  assert.deepEqual(a.sinonimos('crear')[0],row);
  assert.deepEqual(JSON.parse(JSON.stringify(a.resultado())),a.resultado());
});
test('La ampliación reconoce el lema y admite varias entradas en un objeto',()=>{
  const rows=custom(m.analisis('Creamos una línea y anulamos otra').sinonimos([{crear:['añadir'],anular:['cancelar']}]));
  assert.deepEqual(rows.map(r=>r.texto),['Creamos','anulamos']);
  assert.deepEqual(rows.map(r=>r.ampliacion.candidatos[0].entrada),['crear','anular']);
});
test('Ampliaciones admiten palabras nuevas y locuciones sin atravesar puntuación',()=>{
  const off=new M({rqu:require,tesauroArchivo:false});
  const rows=custom(off.analisis('dar de alta zxqplm').sinonimos([{'dar de alta':['registrar']},{zxqplm:['producto propio']}]));
  assert.deepEqual(rows.map(r=>r.texto),['dar de alta','zxqplm']);
  assert.deepEqual(custom(off.analisis('dar, de alta').sinonimos([{'dar de alta':['registrar']}])),[]);
  const a=off.analisis('Creamos');a.sinonimos(extensions);assert.equal(a.sinonimos('crear')[0].texto,'Creamos');
});
test('La ampliación es de la consulta: no modifica entrada, otras frases ni cachés',()=>{
  const ext=structuredClone(extensions),a=m.analisis('crear'),rows=a.sinonimos(ext);
  ext[0].crear.push('MUTACION_ENTRADA');rows[0].ampliacion.candidatos[0].sinonimos.push('MUTACION_SALIDA');
  assert.deepEqual(a.sinonimos('crear')[0].ampliacion.candidatos[0].sinonimos,['añadir','agregar']);
  assert.equal(custom(m.analisis('crear').sinonimos()).length,0);
  assert.equal(custom(new M({rqu:require}).analisis('crear').sinonimos()).length,0);
  assert.deepEqual(custom(a.sinonimos([{crear:['incorporar']}]))[0].ampliacion.candidatos[0].sinonimos,['incorporar']);
  assert.equal(custom(a.sinonimos([])).length,0);
  a.sinonimos(extensions);a.sintactico();assert.equal(custom(a.sinonimos()).length,0);
});
test('No invierte entradas ni expande sinónimos transitivamente',()=>{
  assert.equal(custom(m.analisis('añadir').sinonimos(extensions)).length,0);
  const row=custom(m.analisis('crear').sinonimos([{crear:['añadir']},{añadir:['agregar']}]))[0];
  assert.deepEqual(row.ampliacion.candidatos[0].sinonimos,['añadir']);
  const groups=custom(m.analisis('crear').sinonimos([{crear:['añadir']},{crear:['inventar']}]))[0].ampliacion;
  assert.equal(groups.estado,'ambiguo');assert.equal(groups.candidatos.length,2);
});
test('Vacíos, duplicados y entradas inválidas tienen un comportamiento explícito',()=>{
  assert.equal(custom(m.analisis('crear').sinonimos([{}, {crear:[]}])).length,0);
  const row=custom(m.analisis('CREAR').sinonimos([{' crear ':[' añadir ','AÑADIR','crear','agregar']}]))[0];
  assert.deepEqual(row.ampliacion.candidatos[0].sinonimos,['añadir','agregar']);
  for(const bad of [[null],[['crear','añadir']],[{crear:'añadir'}],[{crear:['']}],[{' ':['añadir']}],[{crear:[,]}],[new Date()]]){
    assert.throws(()=>m.analisis('crear').sinonimos(bad),/invalid_synonym_extension_entry/);
  }
});
test('Las ampliaciones no cambian la sintaxis, negación ni intención',()=>{
  const a=m.analisis('No quiero crear una línea').sintactico(),before=a.resultado();
  a.sinonimos(extensions);assert.deepEqual(a.sintaxis,before.sintaxis);assert.deepEqual(a.tokens,before.tokens);
  assert.equal(a.semantica.aplicacionAutomatica,false);
  assert.deepEqual(m.analisis(a.Original).contextual().interpretacion,a.contextual().interpretacion);
});
test('La ampliación externa convive con el adaptador empresarial sin requerirlo',()=>{
  const profile=require('../examples/semantica.empresa.json'),model=new M({rqu:require,semanticaEmpresa:profile});
  const context={empresaId:profile.empresaId,ambito:'pedido.lineas'};
  const a=model.analisis('crear').semantico(context),row=custom(a.sinonimos(extensions))[0];
  assert.equal(row.equivalencias.conceptos[0],'incorporar_linea');
  assert.deepEqual(row.ampliacion.candidatos[0].sinonimos,['añadir','agregar']);
  const plain=m.analisis('crear').semantico({},extensions);assert.equal(plain.semantica.empresa.estado,'sin_configuracion');
  assert.equal(plain.semantica.ampliacion.relaciones.length,1);
});
