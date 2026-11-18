'use strict';

// Grupos aportados por el llamador: conserva sentidos, rangos y posibles conflictos.
module.exports=(result,rules)=>{
  const norm=s=>s.normalize('NFC').toLocaleLowerCase('es').trim();
  const selected=new Map();for(const d of result.sintaxis?.desambiguacion||[])selected.set(d.indice,d.seleccionadas);
  const readings=i=>selected.get(i)||result.tokens[i]?.analisis||[];
  const groups=new Map();
  for(const rule of rules){
    for(const term of rule.terminos){
      const parts=norm(term).split(/\s+/u);
      for(let i=0;i<=result.tokens.length-parts.length;i++){
        const agrees=parts.every((part,j)=>{
          const t=result.tokens[i+j];if(t.analisis.some(a=>a.type==='signo'))return false;
          return norm(t.texto)===part||readings(i+j).some(a=>a.lema&&norm(a.lema)===part);
        });
        if(!agrees)continue;
        if(rule.categorias&&!parts.some((_,j)=>readings(i+j).some(a=>rule.categorias.includes(a.type))))continue;
        const start=result.tokens[i].inicio,end=result.tokens[i+parts.length-1].fin,key=`${start}:${end}`;
        if(!groups.has(key))groups.set(key,{texto:result.Original.slice(start,end),inicio:start,fin:end,
          clausula:result.sintaxis?.clausulas.find(c=>c.ambito?c.ambito.tokens.includes(i):start>=c.inicio&&end<=c.fin)?.indice??null,
          candidatos:[]});
        const row=groups.get(key);
        if(!row.candidatos.some(x=>x.regla===rule.id))row.candidatos.push({regla:rule.id,concepto:rule.concepto??null,termino:term,
          ...(rule.entrada?{entrada:rule.entrada}:{}),fuente:rule.fuente,
          sinonimos:rule.sinonimos?[...rule.sinonimos]:[...new Set(rule.terminos.filter(t=>norm(t)!==norm(term)))]});
      }
    }
  }
  const rows=[...groups.values()].sort((a,b)=>a.inicio-b.inicio||b.fin-a.fin);
  const sense=x=>JSON.stringify(x.concepto?['concepto',x.concepto]:['grupo',x.regla]);
  return rows.map(row=>{
    const concepts=[...new Set(row.candidatos.map(x=>x.concepto).filter(Boolean))];
    const senses=new Set(row.candidatos.map(sense));
    const overlap=rows.some(other=>other!==row&&other.inicio<row.fin&&other.fin>row.inicio&&other.candidatos.some(x=>!senses.has(sense(x))));
    return {...row,estado:senses.size>1||overlap?'ambiguo':concepts.length?'propuesta':'candidatos_sin_desambiguar',conceptos:concepts,
      regla:'grupo_de_equivalencias',...(overlap?{solapamientoAmbiguo:true}:{})};
  });
};
