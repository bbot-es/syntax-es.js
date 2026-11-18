'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os');
const M=require('../index.js'),m=new M({rqu:require});

test('Sinónimos: conjugaciones y plurales se consultan por sus lemas',()=>{
  const a=m.analisis('Quiero anular mis citas').semantico();
  assert.deepEqual(a.sinonimos().map(x=>x.texto),['Quiero','anular','citas']);
  const querer=a.sinonimos('querer')[0];assert.ok(querer.acepciones.some(s=>s.sinonimos.includes('desear')));
  assert.ok(querer.acepciones.every(s=>s.entrada==='querer'&&s.coincidencias.includes('lema')));
  const cita=a.sinonimos('cita')[0];assert.deepEqual(cita.lemas,['cita']);
  assert.ok(cita.acepciones.some(s=>s.sinonimos.includes('encuentro')));
  assert.ok(a.sinonimos('ANULAR')[0].acepciones.some(s=>s.sinonimos.includes('cancelar')));
});
test('Acepciones separadas: cita bibliográfica y encuentro no se fusionan',()=>{
  const c=m.analisis('La cita').sinonimos('cita')[0];assert.equal(c.acepciones.length,3);
  const ref=c.acepciones.find(s=>s.sinonimos.includes('referencia'));
  assert.ok(!ref.sinonimos.includes('encuentro'));assert.equal(ref.categoria,null);
  assert.ok(c.acepciones.every(s=>s.estado==='candidatos_sin_desambiguar'));
});
test('La forma plural lexicalizada pesas conserva su entrada particular',()=>{
  const c=m.analisis('las pesas').sinonimos('pesas')[0];
  assert.ok(c.acepciones.some(s=>s.entrada==='pesas'&&s.sinonimos.includes('mancuerna')));
});
test('Consulta local de locuciones conserva rangos y no cruza puntuación',()=>{
  const s='Estoy A GUSTO aquí',a=m.analisis(s).semantico().semantica;
  const p=a.locuciones.find(x=>x.entrada==='a gusto');assert.ok(p);assert.equal(s.slice(p.inicio,p.fin),p.texto);
  assert.ok(p.acepciones.some(x=>x.sinonimos.includes('a voluntad')));
  assert.ok(!m.analisis('Estoy a, gusto aquí').semantico().semantica.locuciones.some(x=>x.entrada==='a gusto'));
});
test('No hay expansión transitiva, sustitución ni alteración de sintaxis o negación',()=>{
  const a=m.analisis('No quiero anular mis citas').sintactico(),before=a.resultado();a.semantico();
  assert.deepEqual(a.tokens,before.tokens);assert.deepEqual(a.sintaxis,before.sintaxis);assert.equal(a.Original,before.Original);
  assert.equal(a.semantica.aplicacionAutomatica,false);
  assert.ok(a.sinonimos('anular')[0].acepciones.every(x=>x.entrada==='anular'));
  const direct=m.analisis('anular').sinonimos('anular')[0];assert.equal(direct.acepciones.length,5);
});
test('El resultado semántico es serializable, está aislado y se invalida al reanalizar',()=>{
  const a=m.analisis('quiero una cita').semantico(),r=a.resultado();assert.deepEqual(JSON.parse(JSON.stringify(r)),r);
  const first=a.sinonimos();first[0].acepciones[0].sinonimos.push('ALTERADO');assert.ok(!JSON.stringify(a.sinonimos()).includes('ALTERADO'));
  const b=m.analisis('quiero una cita').semantico();assert.deepEqual(a.sinonimos(),b.sinonimos());
  a.sintactico();assert.equal(a.semantica,undefined);a.sinonimos();assert.ok(a.semantica);
  a.morfologico();assert.equal(a.semantica,undefined);
  assert.throws(()=>a.sinonimos(3),/selector/);
});
test('Léxico ausente y vacíos no se rellenan con sinónimos inventados',()=>{
  assert.deepEqual(m.analisis('').sinonimos(),[]);
  const custom=new M({rqu:require,lexico:[{forma:'zxqplm',type:'sustantivo',lema:'zxqplm'}]});
  const row=custom.analisis('el zxqplm').sinonimos('zxqplm')[0];assert.equal(row.estado,'sin_entrada');assert.deepEqual(row.acepciones,[]);
});
test('Categorías explícitas del tesauro filtran sin asignar las que faltan',()=>{
  const folder=fs.mkdtempSync(`${os.tmpdir()}/syntax-thesaurus-`),file=`${folder}/tesauro.json`;
  try{
    fs.writeFileSync(file,JSON.stringify({source:{id:'prueba'},entradas:[{palabra:'cita',acepciones:[{categoria:'(f.)',sinonimos:['encuentro']},{categoria:'(tr.)',sinonimos:['convocar']},{categoria:'-',sinonimos:['referencia']}]}]}));
    const model=new M({rqu:require,tesauroArchivo:file}),c=model.analisis('la cita').sinonimos('cita')[0];
    assert.deepEqual(c.acepciones.map(a=>a.sinonimos[0]),['encuentro','referencia']);
    assert.equal(c.acepcionesDescartadasPorCategoria,1);assert.equal(c.acepciones[1].categoria,null);
  }finally{fs.rmSync(folder,{recursive:true,force:true});}
});
test('Tesauro diferido, compartido por fichero y desactivable',()=>{
  const folder=fs.mkdtempSync(`${os.tmpdir()}/syntax-thesaurus-`),file=`${folder}/tesauro.json`;let reads=0;
  const loader=name=>name==='node:fs'?{...fs,readFileSync:(p,...args)=>{if(p===file)reads++;return fs.readFileSync(p,...args);}}:require(name);
  try{
    fs.writeFileSync(file,JSON.stringify({source:{id:'prueba'},entradas:[{palabra:'cita',acepciones:[{categoria:'-',sinonimos:['encuentro']}]}]}));
    const a=new M({rqu:loader,tesauroArchivo:file});a.analisis('la cita').sintactico();assert.equal(reads,0);assert.equal(a.estadisticas.tesauro.cargado,false);
    a.analisis('la cita').sinonimos();assert.equal(reads,1);assert.equal(a.estadisticas.tesauro.cargado,true);
    new M({rqu:loader,tesauroArchivo:file}).analisis('la cita').sinonimos();assert.equal(reads,1);
    const off=new M({rqu:loader,tesauroArchivo:false}).analisis('la cita').semantico();assert.equal(off.semantica.estado,'deshabilitado');assert.deepEqual(off.sinonimos(),[]);
    const missing=new M({rqu:require,tesauroArchivo:`${folder}/no-existe.json`});assert.doesNotThrow(()=>missing.analisis('la cita').sintactico());assert.throws(()=>missing.analisis('la cita').semantico(),/ENOENT/);
  }finally{fs.rmSync(folder,{recursive:true,force:true});}
});
test('Procedencia y grupos del recurso se mantienen sin presentarlos como equivalencias universales',()=>{
  const a=m.analisis('servicio').semantico().semantica;assert.equal(a.fuente.commit,'cf67981ae1b2b9c4dfdb20affbf6d3d6bbae0b1d');
  assert.equal(a.fuente.license,'LGPL-2.1');assert.equal(m.estadisticas.tesauro.entradas,21846);assert.equal(m.estadisticas.tesauro.acepciones,44406);
  assert.ok(a.palabras[0].acepciones.some(x=>x.sinonimos.includes('wáter (NoRAE)')),'las marcas originales no se eliminan');
});
test('La consulta de sinónimos no cambia decisiones del contexto',()=>{
  const config=require('../examples/contexto.gimnasio.json');const engine=new M({rqu:require,perfil:config.perfil,lexico:require('../examples/lexico.reservas.json')});
  const ctx={...config.contexto,ahora:'2026-11-11T17:00:00Z'};
  for(const text of ['No quiero cancelar mi cita','Quiero una cita de pesas para mañana por la tarde']){
    const a=engine.analisis(text).contextual(ctx).interpretacion;
    const b=engine.analisis(text).semantico().contextual(ctx).interpretacion;assert.deepEqual(b,a);assert.equal(b.ejecutar,false);
  }
});
