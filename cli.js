#!/usr/bin/env node
'use strict';
// Consola independiente; no requiere una aplicación anfitriona.
const rqu = require;
const fs = rqu('node:fs');
const readline = rqu('node:readline/promises');
const Sintaxis = rqu('./index.js');
const args = process.argv.slice(2);
if(args.includes('--version')){console.log(rqu('./package.json').version);process.exit(0);}
if(args.includes('--help')){
  console.log('syntax-es [--corregir] [--excepcion nombre] [--sintaxis] [--verbos] [--json] "frase"\n'+
    'Sin frase abre la consola interactiva. /salir termina. Las dudas se conservan en correccion.\n'+
    '--sustantivos --adjetivos --pronombres --sujetos --predicados --complementos\n'+
    '--semantica --sinonimos --escenario fichero --lexico fichero --version');process.exit(0);
}
const options = {rqu};
let json = false;
let syntax = false, semantics=false, selector, scenario, memory, correction=false;
const exceptions=[];
const words = [];
for (let i=0;i<args.length;i++) {
  if (args[i] === '--json') json = true;
  else if(args[i]==='--corregir')correction=true;
  else if(args[i]==='--excepcion'){
    if(!args[i+1]||args[i+1].startsWith('--'))throw Error('Falta el término después de --excepcion');
    exceptions.push(args[++i]);
  }
  else if (args[i] === '--sintaxis') syntax = true;
  else if (args[i] === '--semantica') semantics = true;
  else if (args[i] === '--sinonimos') selector='sinonimos';
  else if (['--verbos','--sustantivos','--adjetivos','--pronombres','--sujetos','--predicados','--complementos'].includes(args[i])) selector=args[i].slice(2);
  else if (args[i] === '--escenario') {
    if (!args[i+1]) throw Error('Falta el fichero después de --escenario');
    scenario=JSON.parse(fs.readFileSync(args[++i],'utf8'));
    options.perfil=scenario.perfil;
    syntax=true;
  }
  else if (args[i] === '--lexico') {
    if (!args[i+1]) throw Error('Falta el fichero después de --lexico');
    options.lexico = JSON.parse(fs.readFileSync(args[++i],'utf8'));
  } else if(args[i].startsWith('--')) throw Error(`Opción desconocida: ${args[i]}`);
  else words.push(args[i]);
}
const started = performance.now();
const model = new Sintaxis(options);
const loadMs = performance.now()-started;
const show = text => {
  const start = performance.now(), result = model.analizar(text);
  if(correction)result.corrector('es',exceptions);
  result.morfologico();
  if(syntax)result.sintactico();
  if(semantics)result.semantico();
  if(scenario){result.contextual({...scenario.contexto,estado:memory});memory=result.interpretacion.estado;}
  const selected=selector?result[selector]():result;
  const elapsed = performance.now()-start;
  if (json||selector) console.log(JSON.stringify(selector&&correction?
    {seleccion:selected,correccion:result.correccion}:selected,null,2));
  else {
    if(correction){
      console.log(`Texto analizado: ${result.TextoAnalizado}`);
      console.log(`Corrección: ${result.correccion.estado}`);
      if(result.correccion.requiereRevision)console.log('Dudas pendientes:',JSON.stringify(result.correccion));
    }
    console.table(result.tokens.map(t=>({palabra:t.texto,
      categorias:[...new Set(t.analisis.map(a=>a.type))].join(' / ') || 'desconocida',
      lemas:[...new Set(t.analisis.map(a=>a.lema).filter(Boolean))].join(' / '),
      pronombres:[...new Set(t.analisis.flatMap(a=>a.encliticos || []))].join(' + '),
      alternativas:t.analisis.length})));
    if(syntax)for(const c of result.sintaxis.clausulas){
      console.log(`Sujeto: ${c.sujeto.texto||c.sujeto.tipo} · Predicado: ${c.predicado?.texto||'sin verbo finito'} · ${c.estado}`);
      console.table(c.complementos.map(x=>({texto:x.texto,funcion:x.funcion,regla:x.regla})));
      if(c.advertencias.length)console.log('Advertencias:',c.advertencias);
    }
    if(scenario)console.log(JSON.stringify(result.interpretacion,null,2));
    if(semantics)console.log(JSON.stringify(result.semantica,null,2));
    console.log(`${elapsed.toFixed(2)} ms · Análisis parcial; las propuestas no ejecutan operaciones.`);
    if (result.desconocidas.length) console.log(`Sin identificar: ${result.desconocidas.join(', ')}`);
  }
};
if (words.length) show(words.join(' '));
else (async()=>{
  if (!json) console.log(`syntax-es.js ${model.version} · carga ${loadMs.toFixed(0)} ms · Escribe una frase; /salir termina.`);
  const input = readline.createInterface({input:process.stdin, output:process.stdout, terminal:process.stdin.isTTY});
  if (process.stdin.isTTY) input.setPrompt('Frase> ');
  if (process.stdin.isTTY) input.prompt();
  for await (const line of input) {
    if (line.trim() === '/salir') break;
    if (line.trim()) { try { show(line); } catch (e) { console.error(e.message); } }
    if (process.stdin.isTTY) input.prompt();
  }
  input.close();
})().catch(e=>{console.error(e.message);process.exitCode=1;});
