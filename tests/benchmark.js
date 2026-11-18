'use strict';
const Syntax=require('../index.js');
const fs=require('node:fs');
const start=performance.now(), model=new Syntax({rqu:require,lexico:require('../examples/lexico.reservas.json')});
const loadMs=performance.now()-start;
const phrases=['dame una lista de servicios','Quiero una cita de pesas para mañana por la tarde','quiero cambiar mi cita','dámela',
  'ponme dos citas','avísame diez minutos antes','ni hoy ni mañana','aquí y después','él reserva el servicio','yo soy cliente',
  'me pones 30 docenas de churritos fritos','las citas son importantes'];
const rows=phrases.map(text=>{const t=performance.now();const result=model.morfologico(text);return {text,ms:performance.now()-t,result};});
const warm=[];
for(let i=0;i<1000;i++){const t=performance.now();model.morfologico(phrases[i%phrases.length]);warm.push(performance.now()-t);}
warm.sort((a,b)=>a-b);
const result={version:model.version,node:process.version,loadMs,stats:model.estadisticas,
  warm:{samples:warm.length,medianMs:warm[500],p95Ms:warm[950]},heapMB:process.memoryUsage().heapUsed/1048576,rows};
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2));
console.log(JSON.stringify({...result,rows:rows.map(({text,ms,result:r})=>({text,ms,unknown:r.desconocidas}))},null,2));
