'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const Syntax=require('../index'),numeral=Syntax.numeral();
test('numeral independiente y ligero, sin process.app, diccionario ni red',()=>{
 const output=execFileSync(process.execPath,['-e',`
 Object.defineProperty(process,'app',{get(){throw Error('BitBot no permitido');}});
 global.fetch=()=>{throw Error('red no permitida');};
 const n=require('./numeral')();
 console.log(JSON.stringify({value:n.parse('tres docenas y media').quantity,heavy:Object.keys(require.cache).some(p=>/dictionary.js|nspell|tesauro.js/.test(p))}));
 `],{cwd:`${__dirname}/..`,encoding:'utf8'});
 assert.deepEqual(JSON.parse(output),{value:42,heavy:false});
});
test('cardinales, género, apócope, decimales y fracciones exactas',()=>{
 for(const [text,want] of [['veintitrés',23],['veintiuna',21],['treinta y un',31],['ciento treinta y dos',132],['quinientas treinta y dos',532],['dos mil tres',2003],['un millón',1000000],['dos millones treinta y dos',2000032],['tres y medio',3.5],['0,22',.22],['1/4',.25],['0.000001',.000001],['cero',0]])assert.equal(numeral.scalar(text),want,text);
 for(const text of ['dos y tres','cien uno','treinta y veinte','ciento','1/0','1/3','0.0000001','-2','Infinity','dos millón','un millones','9007199254740992'])assert.equal(numeral.scalar(text),null,text);
});
test('medidas generales y cantidades compuestas conservan exactitud',()=>{
 for(const [text,want,unit] of [['tres docenas y media',42,'unidad'],['media docena',6,'unidad'],['medio litro',.5,'litro'],['tres cuartos de litro',.75,'litro'],['220 cc',.22,'litro'],['dos kilos y medio',2.5,'kilogramo']]){
  const value=numeral.parse(text);assert.equal(value.quantity,want,text);assert.equal(value.unit,unit,text);
 }
 assert.deepEqual(numeral.parse(''),{status:'missing'});
 assert.equal(numeral.parse('0.000001 ml').status,'invalid');
});
test('vaso sale del artículo, sin suponer 220 ml ni filtrar entre empresas',()=>{
 const chocolate={unit:'litro',measures:[{aliases:['vaso','vasos'],factor:.22}]};
 assert.equal(numeral.parse('vaso').status,'invalid');
 assert.equal(numeral.parse('tres vasos',chocolate).quantity,.66);
 assert.equal(numeral.parse('tres vasos',{...chocolate,measures:[{aliases:['vasos'],factor:.25}]}).quantity,.75);
 assert.equal(numeral.parse('tres vasos',chocolate).quantity,.66);
 const extension=Syntax.numeral({language:{numbers:{pizca:.1}}});assert.equal(extension.scalar('pizca'),.1);assert.equal(numeral.scalar('pizca'),null);
});
test('medidas contradictorias mantienen la ambigüedad y configuraciones inválidas fallan',()=>{
 const ambiguous={measures:[{aliases:['vaso'],factor:.22},{aliases:['vaso'],factor:.25}]};
 assert.equal(numeral.parse('un vaso',ambiguous).status,'ambiguous');
 assert.equal(numeral.analizar('un vaso',ambiguous)[0].cantidades[0].estado,'ambigua');
 assert.throws(()=>numeral.parse('un vaso',{measures:[{aliases:['vaso'],factor:0}]}),/invalid_measure_factor/);
 assert.throws(()=>Syntax.numeral({language:{numbers:{tres:NaN}}}),/invalid_numeral_value/);
});
test('matriz por frases, varias cantidades y posiciones del texto original',()=>{
 const text='Quiero tres bocadillos y medio litro de chocolate. Añade dos docenas y media de churros.';
 const rows=new Syntax().analizar(text).morfologico().numeral();
 assert.equal(rows.length,2);assert.deepEqual(rows.map(r=>r.cantidades.map(n=>n.valor)),[[3,.5],[30]]);
 for(const phrase of rows){assert.equal(text.slice(phrase.inicio,phrase.fin),phrase.texto);for(const n of phrase.cantidades)assert.equal(text.slice(n.inicio,n.fin),n.texto);}
 assert.equal(rows[0].cantidades[1].unidad,'litro');
 rows[0].cantidades[0].valor=99;assert.equal(new Syntax().analizar(text).numeral()[0].cantidades[0].valor,3);
});
test('decimales no parten frases; fechas, horas, negativos y fracciones inválidas no se convierten en cantidades',()=>{
 const rows=numeral.analizar('Pon 0.5 litros y 0,25 kilos; 13/11/2026 a las 10:30. Quita -2 y 1/3. Hola.');
 assert.deepEqual(rows.map(r=>r.cantidades.map(n=>n.valor)),[[.5,.25],[],[],[]]);
 assert.throws(()=>numeral.analizar('x'.repeat(8193)),/text_too_long/);
});
test('numeral respeta la etapa corrector y usa sus posiciones, sin alterar el análisis previo',()=>{
 const phrase=new Syntax().analizar('quiero treees churros').corrector('es',['treees']);
 const before=phrase.resultado();phrase.numeral();assert.deepEqual(phrase.resultado(),before);
 assert.equal(new Syntax().analizar('tres docenas y media').numeral()[0].cantidades[0].valor,42);
});
