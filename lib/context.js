'use strict';

// Interpreta datos y devuelve una propuesta. No persiste memoria ni llama a servicios.
module.exports=(analysis,ctx,profile,g)=>{
  if(!ctx||typeof ctx!=='object'||Array.isArray(ctx))throw TypeError('syntax.invalid_context');
  if(ctx.catalogo!==undefined&&!Array.isArray(ctx.catalogo))throw TypeError('syntax.invalid_catalogue');
  const norm=s=>String(s||'').normalize('NFC').toLocaleLowerCase('es');
  const words=s=>norm(s).match(/[\p{L}\p{M}\p{N}]+/gu)||[];
  const input=words(analysis.Original), normalized=input.join(' ');
  const contains=(text,phrase)=>` ${words(text).join(' ')} `.includes(` ${words(phrase).join(' ')} `);
  const includes=phrase=>contains(normalized,phrase);
  const now=ctx.ahora===undefined?Date.now():new Date(ctx.ahora).getTime();
  if(!Number.isFinite(now))throw Error('syntax.invalid_reference_time');
  const issues=[],entities={},intentions=[];
  const allowed=(profile.intenciones||[]).filter(i=>typeof i.id==='string'&&ctx.habilitadas?.[i.id]!==false);
  const sameOwner=!!ctx.empresaId&&!!ctx.clienteId&&ctx.estado?.empresaId===ctx.empresaId&&ctx.estado?.clienteId===ctx.clienteId;
  const live=sameOwner&&Number.isFinite(ctx.estado?.expira)&&ctx.estado.expira>now&&ctx.estado.actualizado<=now;
  const previous=live?ctx.estado:null;
  if(ctx.estado&&!live)issues.push({codigo:sameOwner?'contexto_caducado':'contexto_otro_interlocutor'});
  const safeFields=new Set(allowed.flatMap(i=>i.camposRequeridos||[]).concat(['producto','fecha','hora','franja','cantidad']));
  const fields={};
  if(previous)for(const [k,v] of Object.entries(previous.campos||{}))if(safeFields.has(k))fields[k]=structuredClone(v);
  const output={intenciones:intentions,entidades:entities,incidencias:issues,decision:'sin_interpretacion',ejecutar:false,pendientes:[],
    estado:previous?{...structuredClone(previous),revision:(previous.revision||0)+1,actualizado:now,propuesta:null}:null};
  if(ctx.rol&&ctx.rol!=='cliente'){output.decision='fuera_de_ambito';issues.push({codigo:'solo_clientes'});return output;}
  const clauses=analysis.sintaxis.clausulas;
  const dangerous=analysis.sintaxis.advertencias.length||analysis.sintaxis.dependencias?.length||clauses.some(c=>c.advertencias.some(a=>['varios_verbos_finitos','subordinacion_no_resuelta','construccion_con_se','alcance_negacion_no_resuelto'].includes(a.codigo)));
  const concept=(text,key)=>(profile.conceptos?.[key]||[]).some(p=>contains(text,p));
  for(const rule of allowed){
    for(const clause of clauses){
      const lemmas=clause.predicado?.verbos.flatMap(v=>v.analisis.map(a=>a.lema))||[];
      if((rule.excluyeVerbos||[]).some(v=>lemmas.includes(v)))continue;
      const verbs=(rule.verbos||[]).filter(v=>lemmas.includes(v));
      const expressions=(rule.expresiones||[]).filter(e=>contains(clause.texto,e));
      const concepts=(rule.conceptos||[]).filter(k=>concept(clause.texto,k));
      const conceptsMatch=!(rule.conceptos||[]).length||concepts.length===rule.conceptos.length;
      if((verbs.length&&conceptsMatch)||expressions.length||(!rule.verbos?.length&&rule.conceptos?.length&&conceptsMatch)){
        intentions.push({id:rule.id,clausula:clause.indice,polaridad:clause.polaridad,modalidad:clause.modalidad,
          evidencias:{verbos:verbs,expresiones:expressions,conceptos:concepts},regla:rule.id});
      }
    }
  }
  const affirmative=g.afirmaciones.some(p=>words(p).join(' ')===normalized);
  const negative=g.rechazos.some(p=>words(p).join(' ')===normalized);
  if(affirmative||negative){
    const proposal=previous?.propuesta;
    if(proposal&&proposal.id&&Number.isFinite(proposal.expira)&&proposal.expira>now&&proposal.revision===previous.revision&&allowed.some(i=>i.id===previous.intencion)){
      output.decision=affirmative?'confirmacion_recibida':'rechazo_recibido';
      output.confirmacion={id:proposal.id,revision:proposal.revision,aceptada:affirmative};
      output.estado={...structuredClone(previous),revision:previous.revision+1,actualizado:now,propuesta:null};
    }else {output.decision='aclarar';issues.push({codigo:'sin_propuesta_vigente'});}
    return output;
  }
  const positive=[...new Set(intentions.filter(i=>i.polaridad==='afirmativa').map(i=>i.id))];
  const negated=intentions.filter(i=>i.polaridad==='negativa');
  let intent=positive.length===1?positive[0]:null;
  if(positive.length>1){issues.push({codigo:'varias_intenciones',candidatos:positive});output.decision='aclarar';return output;}
  if(negated.length&&!intent){output.decision='peticion_negada';return output;}
  if(dangerous){output.decision='aclarar';issues.push({codigo:'estructura_ambigua'});return output;}
  if(clauses.some(c=>c.modalidad==='relato')){output.decision='relato';return output;}
  if(intent&&intent!==previous?.intencion)for(const key of Object.keys(fields))delete fields[key];
  const products=[];
  const catalogue=(ctx.catalogo||[]).filter(p=>p.usoAutomatico===true&&p.activo!==false&&typeof p.id==='string');
  for(const p of catalogue){
    for(const alias of [p.nombre,...p.aliases||[]].filter(x=>typeof x==='string'&&x.trim())){
      const terms=words(alias);
      for(let i=0;i<=input.length-terms.length;i++)if(terms.every((w,j)=>input[i+j]===w))products.push({id:p.id,alias,inicio:i,fin:i+terms.length});
    }
  }
  const matches=products.filter(a=>!products.some(b=>b.fin-b.inicio>a.fin-a.inicio&&b.inicio<=a.inicio&&b.fin>=a.fin));
  const covered=matches.flatMap(m=>words(m.alias));
  const unknown=analysis.desconocidas.filter(w=>!covered.includes(norm(w)));
  if(unknown.length)issues.push({codigo:'lexico_no_resuelto',palabras:unknown});
  const ids=[...new Set(matches.map(p=>p.id))];
  if(ids.length===1)entities.producto=ids[0];
  if(ids.length>1){
    const sep=input.findIndex(w=>g.destinoCambio.includes(w));
    const targets=[...new Set(matches.filter(m=>m.inicio>sep).map(m=>m.id))];
    const sources=[...new Set(matches.filter(m=>m.fin<=sep).map(m=>m.id))];
    const selected=allowed.find(i=>i.id===intent);
    if(selected?.permiteCambioProducto&&sep>=0&&targets.length===1&&sources.length===1){entities.producto=targets[0];entities.productoAnterior=sources[0];}
    else issues.push({codigo:'producto_ambiguo',candidatos:ids});
  }
  // Las fechas se calculan desde el día civil de la empresa, incluso cerca de medianoche.
  const timezone=ctx.zonaHoraria||'UTC';
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(now));
  const part=k=>parts.find(p=>p.type===k).value;
  const today=`${part('year')}-${part('month')}-${part('day')}`, base=Date.parse(`${today}T12:00:00Z`);
  const dateFromOffset=offset=>new Date(base+offset*86400000).toISOString().slice(0,10);
  const validDate=(y,m,d)=>{const n=new Date(Date.UTC(y,m-1,d,12));return n.getUTCFullYear()===y&&n.getUTCMonth()===m-1&&n.getUTCDate()===d;};
  let dateText=normalized;
  const periods=g.tiempo.franjas.filter(p=>p.expresiones.some(includes));
  if(periods.length===1)entities.franja=periods[0].id;
  if(periods.length>1)issues.push({codigo:'franja_ambigua'});
  for(const period of g.tiempo.franjas)for(const phrase of period.expresiones)dateText=` ${dateText} `.replaceAll(` ${words(phrase).join(' ')} `,' ').trim();
  const dateCandidates=[];
  const explicit=[...analysis.Original.matchAll(/\b(\d{4})-(\d{2})-(\d{2})\b|\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/gu)];
  for(const m of explicit){const [y,mon,d]=m[1]?[+m[1],+m[2],+m[3]]:[+m[6],+m[5],+m[4]];if(validDate(y,mon,d))dateCandidates.push(`${y}-${String(mon).padStart(2,'0')}-${String(d).padStart(2,'0')}`);else issues.push({codigo:'fecha_invalida',texto:m[0]});}
  const relative=Object.entries(g.tiempo.diasRelativos).filter(([term])=>contains(dateText,term));
  const longest=relative.filter(([term])=>!relative.some(([other])=>other!==term&&contains(other,term)));
  longest.forEach(([,offset])=>dateCandidates.push(dateFromOffset(offset)));
  const weekday=new Date(base).getUTCDay();
  for(const [term,day] of Object.entries(g.tiempo.diasSemana))if(contains(dateText,term)){
    const nextWeek=g.tiempo.semanaSiguiente.some(p=>contains(dateText,p));
    const delta=nextWeek?7-((weekday+6)%7)+((day+6)%7):(day-weekday+7)%7||7;
    dateCandidates.push(dateFromOffset(delta));
  }
  const dates=[...new Set(dateCandidates)];
  if(dates.length===1)entities.fecha=dates[0];
  if(dates.length>1)issues.push({codigo:'fecha_ambigua',candidatos:dates});
  const numeric=w=>Object.hasOwn(g.numerales,w)?g.numerales[w]:/^\d+$/.test(w||'')?Number(w):null;
  const selection=input.length===1?(numeric(input[0])??g.ordinales[input[0]]):
    input.length===2&&g.introducenOrdinal.includes(input[0])?g.ordinales[input[1]]:null;
  const selecting=!!selection&&!!previous?.opciones?.length;
  const times=[];
  for(const m of analysis.Original.matchAll(/\b(\d{1,2}):(\d{2})\b/gu)){
    const h=+m[1],min=+m[2];if(h>23||min>59)issues.push({codigo:'hora_invalida',texto:m[0]});else times.push({h,min,explicita:true});
  }
  for(const intro of g.tiempo.introHora){
    const prefix=words(intro);
    for(let i=0;i<input.length-prefix.length;i++)if(prefix.every((w,j)=>input[i+j]===w)){
      const h=numeric(input[i+prefix.length]);if(h===null)continue;
      // El formato HH:mm ya fue leído con sus minutos; no duplicarlo como HH:00.
      if(times.some(t=>t.h===h))continue;
      let min=0;
      const tail=input.slice(i+prefix.length+1).join(' ');
      for(const [suffix,amount] of Object.entries(g.tiempo.fraccionesHora))if(tail.startsWith(suffix))min=amount;
      if(h>23)issues.push({codigo:'hora_invalida',texto:String(h)});else times.push({h,min,explicita:false});
    }
  }
  const awaiting=previous?.pendiente;
  if(!selecting&&!times.length&&awaiting==='hora'&&input.length===1&&numeric(input[0])!==null){const h=numeric(input[0]);if(h<=23)times.push({h,min:0,explicita:false});else issues.push({codigo:'hora_invalida'});}
  const period=g.tiempo.franjas.find(p=>p.id===(entities.franja||fields.franja));
  const possible=[];
  for(const t of times){
    let hours=t.explicita||t.h>12||t.h===0?[t.h]:[t.h%12,t.h%12+12];
    for(const h of hours){const minutes=(h*60+t.min+1440)%1440, hour=Math.floor(minutes/60);if(period&&(hour<period.desde||hour>=period.hasta))continue;possible.push(`${String(hour).padStart(2,'0')}:${String(minutes%60).padStart(2,'0')}`);}
  }
  const uniqueTimes=[...new Set(possible)];
  if(uniqueTimes.length===1)entities.hora=uniqueTimes[0];
  else if(uniqueTimes.length>1)issues.push({codigo:'hora_ambigua',candidatos:uniqueTimes});
  else if(times.length)issues.push({codigo:'hora_fuera_de_franja'});
  const quantities=analysis.sintaxis.cantidades.filter(q=>(profile.unidadesCantidad||[]).includes(q.unidad.lema));
  if(quantities.length===1)entities.cantidad=quantities[0].valor;
  if(quantities.length>1)issues.push({codigo:'cantidad_ambigua'});
  // Las referencias ordinales solo consultan la lista que se ofreció a este interlocutor.
  if(selecting){
    const option=previous.opciones[selection-1];
    if(option&&safeFields.has(option.campo)&&option.campo===previous.pendiente)entities[option.campo]=structuredClone(option.valor);
    else issues.push({codigo:'opcion_fuera_de_lista'});
  }
  const evidence=Object.keys(entities).length>0;
  if(!intent&&previous?.intencion&&allowed.some(i=>i.id===previous.intencion)&&(evidence||issues.some(i=>/^(hora|fecha|franja|producto|cantidad)_/.test(i.codigo))))intent=previous.intencion;
  if(!intent){output.decision='aclarar';issues.push({codigo:'intencion_no_resuelta'});return output;}
  const rule=allowed.find(i=>i.id===intent);
  if(intent!==previous?.intencion)for(const key of Object.keys(fields))delete fields[key];
  for(const field of ['hora','fecha','franja','producto','cantidad'])if(issues.some(i=>i.codigo.startsWith(`${field}_`))){delete fields[field];delete entities[field];if(['producto','fecha','franja'].includes(field))delete fields.hora;}
  if(Object.hasOwn(entities,'producto')&&fields.producto&&entities.producto!==fields.producto)delete fields.hora;
  if(Object.hasOwn(entities,'fecha')&&fields.fecha&&entities.fecha!==fields.fecha)delete fields.hora;
  if(Object.hasOwn(entities,'franja')&&fields.franja!==entities.franja)delete fields.hora;
  for(const [k,v] of Object.entries(entities))if(safeFields.has(k))fields[k]=v;
  output.pendientes=(rule.camposRequeridos||[]).filter(k=>fields[k]===undefined||fields[k]===null||fields[k]==='');
  if(!intentions.length)intentions.push({id:intent,origen:'contexto',evidencias:{campos:Object.keys(entities)}});
  const isQuestion=intentions.some(i=>i.modalidad==='pregunta');
  const hasError=issues.some(i=>!['contexto_caducado','contexto_otro_interlocutor'].includes(i.codigo));
  const declarative=intentions.some(i=>i.modalidad==='enunciado')&&!intentions.some(i=>i.modalidad==='peticion');
  output.decision=isQuestion?'consulta':declarative?'enunciado':hasError||output.pendientes.length?'aclarar':'propuesta';
  const ttl=Number.isSafeInteger(profile.memoriaMs)&&profile.memoriaMs>0?Math.min(profile.memoriaMs,86400000):600000;
  if(ctx.empresaId&&ctx.clienteId)output.estado={empresaId:ctx.empresaId,clienteId:ctx.clienteId,intencion:intent,campos:fields,
    revision:(previous?.revision||0)+1,actualizado:now,expira:now+ttl,pendiente:output.pendientes[0]||null,propuesta:null};
  output.campos=fields;
  return output;
};
