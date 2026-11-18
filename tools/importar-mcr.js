'use strict';
// Utilidad de mantenimiento, fuera de la carga del motor. Recibe una copia local
// del recurso fijado en diccionary/Sustantivos.mcr.json; nunca descarga datos.
const load=process.app?.u?.rqu?name=>process.app.u.rqu(name):module.require.bind(module);
const fs=load('node:fs'),crypto=load('node:crypto');
const destination=`${__dirname}/../diccionary/Sustantivos.mcr.json`;
const metadata=JSON.parse(fs.readFileSync(destination,'utf8'));
if(!process.argv[2])throw Error('Uso: node tools/importar-mcr.js /ruta/wn-data-spa.tab');
const raw=fs.readFileSync(process.argv[2]);
if(crypto.createHash('sha256').update(raw).digest('hex')!==metadata.sha256Origen)throw Error('El recurso no corresponde a la revisión fijada');
const nouns=new Set();
for(const line of raw.toString('utf8').split(/\r?\n/u)){
 const [id,type,lemma,...extra]=line.split('\t');
 if(!extra.length&&id?.endsWith('-n')&&type==='spa:lemma'&&/^[a-záéíóúüñ]+$/u.test(lemma))nouns.add(lemma);
}
metadata.lemas=[...nouns].sort();
fs.writeFileSync(destination,JSON.stringify(metadata,null,2)+'\n');
console.log(`${metadata.lemas.length} lemas nominales importados; fuente y licencia conservadas.`);
