'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const beforeString=Object.getOwnPropertyNames(String.prototype);
const beforeArray=Object.getOwnPropertyNames(Array.prototype);
const Sintaxis=require('../index.js');
const lexico=require('../examples/lexico.reservas.json');
const model=new Sintaxis({rqu:require,lexico});
const analyse=text=>model.analisis(text).morfologico();
const token=(text,word)=>analyse(text).tokens.find(t=>t.texto===word);
const has=(t,query)=>t.analisis.some(row=>Object.entries(query).every(([k,v])=>row[k]===v));

test('Carga los 9245 verbos originales sin extender prototipos',()=>{
  assert.equal(model.estadisticas.verbos,9245);
  assert.deepEqual(Object.getOwnPropertyNames(String.prototype),beforeString);
  assert.deepEqual(Object.getOwnPropertyNames(Array.prototype),beforeArray);
});
test('La API conocida mantiene texto original y morfologia',()=>{
  const result=analyse('¡Quiero una cita!');
  assert.equal(result.Original,'¡Quiero una cita!');
  assert.equal(result.lang,'es');
  assert.equal(result.morfologia.length,3);
  for(const t of result.tokens)assert.equal(result.Original.slice(t.inicio,t.fin),t.texto);
});
test('Regresión: ni hoy ni mañana no rompe el análisis',()=>{
  const result=analyse('ni hoy ni mañana');
  assert.ok(has(result.tokens[0],{type:'conjuncion'}));
  assert.ok(has(result.tokens[1],{type:'adverbio',mode:'tiempo'}));
  assert.ok(has(result.tokens[3],{type:'adverbio',mode:'tiempo'}));
});
test('Regresión: los adverbios salen del diccionario correcto',()=>{
  for(const word of ['aquí','después','antes','hoy','mañana']) assert.ok(has(token(word,word),{type:'adverbio'}),word);
});
test('Regresión: adjetivos latin1 ahora se leen en UTF-8',()=>{
  const t=token('rápida','rápida');
  assert.ok(has(t,{type:'adjetivo',genero:'femenino',numero:'singular'}));
});
test('Distingue él/el y tú/tu sin perder tildes ni la ñ',()=>{
  assert.ok(has(token('él','él'),{type:'pronombre'}));
  assert.ok(!has(token('él','él'),{type:'articulo'}));
  assert.ok(has(token('el','el'),{type:'articulo'}));
  assert.ok(!has(token('el','el'),{type:'pronombre'}));
  assert.ok(has(token('tú','tú'),{type:'pronombre'}));
  assert.ok(has(token('tu','tu'),{type:'determinante'}));
  assert.equal(token('mañana','mañana').normalizada,'mañana');
  assert.equal(token('año','año').normalizada,'año');
});
test('Tolera tildes omitidas únicamente como coincidencia explícita',()=>{
  const t=token('despues','despues');
  assert.ok(has(t,{type:'adverbio',coincidencia:'sin_tilde',forma:'después'}));
  const plain=analyse('ano').tokens[0];
  assert.ok(!has(plain,{type:'sustantivo',lema:'año'}));
});
test('Recupera infinitivos y lemas de verbos irregulares',()=>{
  for(const [word,lema] of [['cambiar','cambiar'],['quiero','querer'],['soy','ser'],['eres','ser'],['voy','ir'],['pones','poner'],['he','haber']]) {
    assert.ok(has(token(word,word),{type:'verbo',lema}),`${word} → ${lema}`);
  }
  assert.ok(has(token('cambiar','cambiar'),{type:'verbo',mode:'infinitivo'}));
  assert.ok(has(token('quiero','quiero'),{persona:1,numero:'singular',tiempo:'Presente'}));
});
test('Separa gerundio de participio sin inventar persona gramatical',()=>{
  assert.ok(has(token('cambiando','cambiando'),{mode:'gerundio',lema:'cambiar'}));
  const participles=token('cambiado','cambiado').analisis.filter(a=>a.mode==='participio');
  assert.ok(participles.some(a=>a.lema==='cambiar'));
  assert.ok(participles.every(a=>a.persona===undefined));
});
test('Analiza pronombres unidos al verbo y conserva las posibles formas',()=>{
  const cases=[['dame','dar',['me']],['dámela','dar',['me','la']],['ponme','poner',['me']],['avísame','avisar',['me']],
    ['reservarla','reservar',['la']],['cámbiamela','cambiar',['me','la']],['dímelo','decir',['me','lo']],['hazlo','hacer',['lo']]];
  for(const [word,lema,parts] of cases) {
    assert.ok(token(word,word).analisis.some(a=>a.type==='verbo'&&a.lema===lema&&JSON.stringify(a.encliticos)===JSON.stringify(parts)),word);
  }
});
test('Conserva ambigüedades de lista, cita, pesas y mañana',()=>{
  for(const [word,types] of [['lista',['sustantivo','adjetivo']],['cita',['sustantivo','verbo']],['pesas',['sustantivo','verbo']],['mañana',['sustantivo','adverbio']]]) {
    const t=token(word,word); assert.equal(t.ambigua,true);
    for(const type of types)assert.ok(has(t,{type}),`${word}: ${type}`);
  }
});
test('Imperativos con pérdida de s/d y sufijos no permitidos',()=>{
  assert.ok(token('sentémonos','sentémonos').analisis.some(a=>a.lema==='sentar'&&a.formaBase==='sentemos'&&a.encliticos[0]==='nos'));
  assert.ok(token('sentaos','sentaos').analisis.some(a=>a.lema==='sentar'&&a.formaBase==='sentad'&&a.encliticos[0]==='os'));
  assert.equal(token('quierome','quierome').reconocida,false);
});
test('No mezcla público/publico, sí/si ni dé/de',()=>{
  assert.ok(!has(token('público','público'),{lema:'publicar'}));
  assert.ok(has(token('publico','publico'),{lema:'publicar'}));
  assert.ok(has(token('sí','sí'),{type:'adverbio',mode:'afirmacion'}));
  assert.ok(!has(token('si','si'),{type:'adverbio',mode:'afirmacion'}));
  assert.ok(has(token('dé','dé'),{lema:'dar'}));
  assert.ok(!has(token('de','de'),{lema:'dar'}));
});
test('Palabras descompuestas Unicode mantienen posiciones y categorías',()=>{
  const text='e\u0301l quiere una cita'; const first=analyse(text).tokens[0];
  assert.equal(first.normalizada,'él'); assert.equal(text.slice(first.inicio,first.fin),first.texto);
  assert.ok(has(first,{type:'pronombre'}));
});
test('Reconoce negación y conjunciones como palabras, no como acciones',()=>{
  assert.ok(has(token('no quiero anular la cita','no'),{type:'adverbio',mode:'negacion'}));
  assert.ok(analyse('para que me avises').locuciones.some(l=>l.texto==='para que'&&l.analisis.type==='conjuncion'));
});
test('Numerales y decimales conservan valor sin sumar unidades',()=>{
  assert.ok(has(token('dos','dos'),{type:'numero',value:2}));
  assert.ok(has(token('2,5','2,5'),{type:'numero',value:2.5}));
  assert.ok(has(token('docenas','docenas'),{type:'numero',value:12}));
  assert.ok(!has(token('litro','litro'),{type:'numero'}));
  const huge='9'.repeat(400),a=token(huge,huge).analisis[0];
  assert.equal(a.literal,huge); assert.equal(a.value,undefined);
});
test('Vocabulario desconocido sigue desconocido, no se inventa un sustantivo',()=>{
  const result=analyse('el zxqplm');
  assert.deepEqual(result.desconocidas,['zxqplm']);
  assert.equal(result.tokens[1].analisis.length,0);
});
test('Léxico de empresa aislado de otras instancias y del diccionario común',()=>{
  const custom=new Sintaxis({rqu:require,lexico:[{forma:'zxqplm',lema:'zxqplm',type:'sustantivo'}]});
  const general=new Sintaxis({rqu:require});
  assert.equal(custom.morfologico('zxqplm').tokens[0].reconocida,true);
  assert.equal(general.morfologico('zxqplm').tokens[0].reconocida,false);
});
test('Un consumidor no puede cambiar el diccionario modificando el resultado',()=>{
  const first=analyse('quiero'); first.tokens[0].analisis[0].lema='corrupto';
  assert.ok(has(token('quiero','quiero'),{lema:'querer'}));
  assert.ok(!has(token('quiero','quiero'),{lema:'corrupto'}));
});
test('Las opciones filtran categorías sin perder otras lecturas',()=>{
  const t=model.morfologico('cita',{verbo:false}).tokens[0];
  assert.ok(has(t,{type:'sustantivo'})); assert.ok(!has(t,{type:'verbo'}));
});
test('Límites de entrada y estructura impiden trabajo sin límite',()=>{
  assert.throws(()=>model.analisis(null),/text_required/);
  assert.throws(()=>model.analisis('a'.repeat(8193)),/text_too_long/);
  assert.throws(()=>analyse('a '.repeat(513)),/too_many_tokens/);
  assert.throws(()=>new Sintaxis({rqu:require,lang:'en'}),/language_not_supported/);
  assert.throws(()=>new Sintaxis({rqu:require,lexico:[{forma:'x y',type:'sustantivo'}]}),/invalid_lexicon_entry/);
});
test('El cargador BitBot funciona sin importaciones directas en el motor',()=>{
  const previous=process.app;
  try{process.app={u:{rqu:require}}; const native=new Sintaxis('es'); assert.ok(native.morfologico('hola').tokens[0].reconocida);}
  finally{if(previous===undefined)delete process.app;else process.app=previous;}
  for(const file of ['index.js','lib/dictionary.js'])assert.ok(!/\brequire\s*\(/.test(fs.readFileSync(`${__dirname}/../${file}`,'utf8')));
});
test('Corpus de conversación: frases completas sin excepciones',()=>{
  for(const text of ['dame una lista de servicios','Quiero una cita de pesas para mañana por la tarde','quiero cambiar mi cita',
    'ponme dos citas','avísame diez minutos antes','él reserva el servicio','yo soy cliente',
    'me pones 30 docenas de churritos fritos','las citas son importantes','¡Hola! ¿Qué servicios tenéis?',
    'no quiero cancelar, quiero cambiar','quiero la cita para el martes a las 9:00']) {
    assert.ok(analyse(text).tokens.length>0,text);
  }
});
