'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os');
const M=require('../index.js'),profile=require('../examples/semantica.empresa.json');
const engine=new M({rqu:require,semanticaEmpresa:profile});
const run=(s,ambito='pedido.lineas',empresaId=profile.empresaId)=>engine.analisis(s).semantico({empresaId,ambito}).semantica;
test('Crear y añadir comparten concepto solo en el ámbito configurado',()=>{
  for(const s of ['crear una línea','añadir una línea','agregamos una línea']){
    const x=run(s);assert.equal(x.empresa.relaciones[0].conceptos[0],'incorporar_linea');assert.equal(x.aplicacionAutomatica,false);
  }
  assert.equal(run('crear un cliente','clientes').empresa.relaciones[0].conceptos[0],'crear_cliente');
  assert.equal(run('añadir un cliente','pedido.cliente').empresa.relaciones[0].conceptos[0],'asociar_cliente_existente');
  assert.deepEqual(run('añadir un cliente','clientes').empresa.relaciones,[]);
});
test('Empresa y ámbito explícitos: sin contexto, otra empresa u otro ámbito no aplica reglas',()=>{
  assert.equal(engine.analisis('añadir').semantico().semantica.empresa.estado,'contexto_requerido');
  const other=run('añadir','pedido.lineas','OTRA');assert.equal(other.empresa.estado,'empresa_no_coincidente');assert.deepEqual(other.empresa.relaciones,[]);
  assert.deepEqual(run('añadir','agenda').empresa.relaciones,[]);
  assert.throws(()=>engine.analisis('añadir').semantico(null),/invalid_semantic_context/);
});
test('Reglas explícitas no se expanden con sinónimos generales y mantienen negación',()=>{
  assert.deepEqual(run('incorporar una línea').empresa.relaciones,[]);
  const a=engine.analisis('No quiero añadir una línea').sintactico(),before=a.sintaxis;
  a.semantico({empresaId:profile.empresaId,ambito:'pedido.lineas'});assert.deepEqual(a.sintaxis,before);assert.equal(a.sintaxis.clausulas[0].polaridad,'negativa');
  assert.equal(a.semantica.empresa.relaciones[0].clausula,0);assert.equal(a.semantica.aplicacionAutomatica,false);
});
test('Equivalencias de varias palabras y conflictos conservan evidencia',()=>{
  assert.equal(run('dar de alta un cliente','clientes').empresa.relaciones[0].texto,'dar de alta');
  const p=structuredClone(profile);p.reglas.push({...p.reglas[0],id:'otro-concepto',concepto:'concepto_distinto'});
  const r=new M({rqu:require,semanticaEmpresa:p}).analisis('añadir una línea').semantico({empresaId:p.empresaId,ambito:'pedido.lineas'}).semantica;
  assert.equal(r.empresa.relaciones[0].estado,'ambiguo');assert.equal(r.empresa.relaciones[0].conceptos.length,2);
  assert.equal(r.aplicacionAutomatica,false);
});
test('El fichero de empresa se puede actualizar sin recrear el motor',()=>{
  const folder=fs.mkdtempSync(`${os.tmpdir()}/syntax-company-`),file=`${folder}/semantica.json`;
  try{
    const p=structuredClone(profile);fs.writeFileSync(file,JSON.stringify(p));
    const model=new M({rqu:require,semanticaEmpresaArchivo:file,tesauroArchivo:false});
    const ask=()=>model.analisis('añadir una línea').semantico({empresaId:p.empresaId,ambito:'pedido.lineas'}).semantica;
    assert.equal(ask().empresa.relaciones.length,1);
    p.version=2;p.reglas[0].activo=false;fs.writeFileSync(file,JSON.stringify(p));
    assert.equal(ask().empresa.version,2);assert.equal(ask().empresa.relaciones.length,0);
    fs.writeFileSync(file,'{');assert.throws(ask);assert.doesNotThrow(()=>model.analisis('añadir').sintactico());
  }finally{fs.rmSync(folder,{recursive:true,force:true});}
});
test('Un término y una locución solapados no resuelven conceptos contradictorios',()=>{
  const p=structuredClone(profile);p.reglas.push({id:'dar',ambito:'clientes',concepto:'otro',terminos:['dar']});
  const r=new M({rqu:require,semanticaEmpresa:p}).analisis('dar de alta un cliente').semantico({empresaId:p.empresaId,ambito:'clientes'}).semantica;
  assert.equal(r.empresa.relaciones.length,2);
  for(const row of r.empresa.relaciones){assert.equal(row.estado,'ambiguo');assert.equal(row.solapamientoAmbiguo,true);}
});
test('Los perfiles no contaminan otras empresas ni aceptan reglas duplicadas',()=>{
  const p=structuredClone(profile);p.empresaId='EMPRESA-OTRA';p.reglas[0].concepto='otro';
  const other=new M({rqu:require,semanticaEmpresa:p});p.reglas[0].concepto='MUTACION';
  const r=other.analisis('añadir').semantico({empresaId:'EMPRESA-OTRA',ambito:'pedido.lineas'}).semantica;
  assert.equal(r.empresa.relaciones[0].conceptos[0],'otro');assert.equal(run('añadir').empresa.relaciones[0].conceptos[0],'incorporar_linea');
  assert.throws(()=>new M({rqu:require,semanticaEmpresa:profile,semanticaEmpresaArchivo:'x'}),/sources_conflict/);
  const disabled={...profile,activo:false};
  assert.equal(new M({rqu:require,semanticaEmpresa:disabled}).analisis('añadir').semantico({empresaId:profile.empresaId,ambito:'pedido.lineas'}).semantica.empresa.estado,'deshabilitado');
  assert.throws(()=>new M({rqu:require,semanticaEmpresa:{...profile,activo:'false'}}).analisis('añadir').semantico(),/invalid_company_semantics/);
  p.reglas.push(p.reglas[0]);assert.throws(()=>new M({rqu:require,semanticaEmpresa:p}).analisis('añadir').semantico(),/invalid_company_semantics_rule/);
});
