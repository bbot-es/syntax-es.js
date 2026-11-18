'use strict';
// Conversión reproducible local. Conserva el recurso original bajo LGPL 2.1.
const load=process.app?.u?.rqu?name=>process.app.u.rqu(name):module.require.bind(module);
const fs=load('node:fs'),crypto=load('node:crypto');
const folder=`${__dirname}/../diccionary/sinonimos`;
const raw=fs.readFileSync(process.argv[2]||`${folder}/th_es_v2.dat`);
const sha256=crypto.createHash('sha256').update(raw).digest('hex');
if(sha256!=='ee0b7ad7dfede636aa5d5509cbbcbab59bef4cb8cbdff01f9528b15bd139b889')throw Error('syntax.thesaurus_source_mismatch');
const lines=raw.toString('latin1').trimEnd().split(/\r?\n/u);
if(lines.shift()!=='ISO8859-1')throw Error('syntax.thesaurus_encoding_mismatch');
const entradas=[];
for(let i=0;i<lines.length;){
  const header=lines[i++].split('|');
  if(header.length!==2||!header[0]||!/^\d+$/u.test(header[1]))throw Error('syntax.thesaurus_invalid_header');
  const acepciones=[];
  for(let n=0;n<Number(header[1]);n++){
    if(i>=lines.length)throw Error('syntax.thesaurus_incomplete');
    const [categoria,...sinonimos]=lines[i++].split('|');
    if(!categoria||!sinonimos.length||sinonimos.some(s=>!s))throw Error('syntax.thesaurus_invalid_sense');
    acepciones.push({categoria,sinonimos});
  }
  entradas.push({palabra:header[0],acepciones});
}
const source={url:'https://github.com/sbosio/rla-es',commit:'cf67981ae1b2b9c4dfdb20affbf6d3d6bbae0b1d',sha256,
  license:'LGPL-2.1',originalEncoding:'ISO8859-1',conversion:'ISO8859-1 a UTF-8; cabeceras y grupos conservados sin expandir ni desambiguar'};
fs.writeFileSync(process.argv[3]||`${folder}/thesaurus.es.json`,JSON.stringify({source,entradas},null,2));
console.log(`${entradas.length} entradas; original, grupos y procedencia conservados.`);
