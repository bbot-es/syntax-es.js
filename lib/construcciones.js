'use strict';

// Reglas de construcción aplicadas una vez delimitados los ámbitos oracionales.
// Se distinguen propuestas sustentadas por concordancia y lecturas alternativas.
module.exports=(clauses,t,g,text)=>{
  const f=g.funciones,e=g.estructura;
  const agrees=(a,b)=>['numero','genero'].every(k=>!a[k]||!b[k]||['comun','invariable'].includes(a[k])||['comun','invariable'].includes(b[k])||a[k]===b[k]);
  const selectSubject=(c,n,regla,extra={})=>{
    c.sujeto={...structuredClone(n),tipo:'expreso',regla,candidatos:[],...extra};
    c.complementos=c.complementos.filter(x=>!(x.inicio>=n.inicio&&x.fin<=n.fin));
  };
  let previousMatrix=null;
  for(const c of clauses){
    const p=c.predicado;if(!p)continue;
    const head=p.verbos[0],main=p.nucleo,lemmas=main.analisis.map(a=>a.lema);
    const owns=i=>c.ambito?c.ambito.tokens.includes(i):t[i].inicio>=c.inicio&&t[i].fin<=c.fin;
    const nonPersonal=head.analisis.every(a=>['infinitivo','participio','gerundio'].includes(a.mode));
    const bare=c.gruposNominales.filter(n=>!n.preposicion&&n.start>main.indice&&
      !f.circunstanciales.some(r=>r.funcion==='circunstancial_tiempo'&&r.lemas.includes(n.nucleo.lema)));
    if(nonPersonal&&c.sujeto.tipo==='omitido')c.sujeto={tipo:'omitido',candidatos:[],regla:'sujeto_no_expresado_en_forma_no_personal'};
    if(c.tipo==='absoluta'){
      const gerundWithoutSubjectFrame=head.analisis.some(a=>a.mode==='gerundio')&&
        !lemmas.some(v=>[...f.sujetoPospuesto,...f.semicopulas,...g.impersonales].includes(v));
      const matches=bare.filter(n=>head.analisis.some(a=>a.mode==='gerundio'||agrees(a,n.rasgos)));
      if(gerundWithoutSubjectFrame){
        c.tipo='gerundial_adjunta';c.dependencia.tipo=c.tipo;
        c.construccion={tipo:'gerundio',estado:'parcial',regla:'gerundio_sin_evidencia_de_sujeto_propio'};
      }else if(matches.length===1){selectSubject(c,matches[0],'sujeto_propio_construccion_absoluta');c.construccion={tipo:head.analisis[0].mode,estado:'propuesta'};}
      else c.advertencias.push({codigo:'sujeto_absoluto_no_resuelto',candidatos:matches.map(x=>x.texto)});
    }
    const infinitive=clauses.find(x=>x.dependencia?.clausula===c.indice&&x.tipo==='infinitiva_completiva');
    if(infinitive&&['omitido','no_determinado'].includes(c.sujeto.tipo)&&lemmas.some(v=>e.controlSujeto.includes(v))){
      const subjects=bare.filter(n=>head.analisis.some(a=>a.persona===3&&a.numero===n.rasgos.numero));
      if(subjects.length===1)selectSubject(c,subjects[0],'sujeto_pospuesto_con_complemento_oracional');
    }
    if(infinitive&&lemmas.some(v=>e.controlSujeto.includes(v))&&infinitive.sujeto.tipo==='omitido'){
      infinitive.sujeto={tipo:'controlado',referenciaClausula:c.indice,referenciaFuncion:'sujeto',regla:'control_del_sujeto_en_infinitiva',candidatos:[]};
    }
    if(c.tipo==='temporal'&&lemmas.some(v=>f.sujetoPospuestoTemporal[v]?.includes(bare[0]?.nucleo.lema))&&c.sujeto.tipo==='omitido'&&bare.length===1&&
      head.analisis.some(a=>a.persona===3&&a.numero===bare[0].rasgos.numero)){
      selectSubject(c,bare[0],'alternancia_intransitiva_concordancia',{alternativas:[{funcion:'complemento_directo',sujeto:'omitido'}]});
    }
    if(lemmas.some(v=>f.semicopulas.includes(v))){
      for(const i of t.keys())if(owns(i)&&i>main.indice&&!c.gruposNominales.some(n=>i>=n.start&&i<=n.end)){
        const adj=t[i].analisis.filter(a=>a.type==='adjetivo');
        if(adj.length){
          const concordant=!c.sujeto.rasgos||adj.some(a=>agrees(a,c.sujeto.rasgos));
          c.complementos.push({texto:text.slice(t[i].inicio,t[i].fin),inicio:t[i].inicio,fin:t[i].fin,funcion:concordant?'atributo':'no_resuelta',regla:'semicopula_y_concordancia',estado:'propuesta'});
          p.tipo='semicopulativo';
        }
      }
    }
    // El dativo puede coexistir con un CD oracional, delimitado en la fase anterior.
    if(lemmas.some(v=>f.dativos.includes(v))&&c.complementos.some(x=>x.funcion==='complemento_directo')){
      for(const x of c.complementos)if(x.funcion==='no_resuelta'&&f.cliticosAmbiguos.includes(x.forma)){
        x.funcion='complemento_indirecto';x.regla='dativo_con_objeto_oracional';delete x.alternativas;
      }
    }
    const se=c.complementos.find(x=>x.forma==='se');
    if(se&&se.funcion==='no_resuelta'){
      const pronominal=lemmas.some(v=>f.pronominales.includes(v))||head.analisis.some(a=>f.movimientoPronominal.includes(a.lema));
      const thirdSingular=head.analisis.some(a=>a.persona===3&&a.numero==='singular');
      const thirdPlural=head.analisis.some(a=>a.persona===3&&a.numero==='plural');
      const transitivo=lemmas.some(v=>f.transitivos.includes(v));
      const hasSubject=c.sujeto.tipo==='expreso';
      if(pronominal){
        se.funcion='marca_pronominal';se.regla='construccion_pronominal_lexica';delete se.alternativas;
        c.analisisSe={tipo:'pronominal',estado:'propuesta',regla:se.regla};
        if(head.analisis.some(a=>f.movimientoPronominal.includes(a.lema))){
          head.analisis=head.analisis.filter(a=>f.movimientoPronominal.includes(a.lema));
          for(const v of p.verbos)if(v.enlace==='perifrasis_temporal'){
            v.enlace='movimiento_finalidad';v.alternativas=['perifrasis_temporal'];
          }
        }
      }else if(!hasSubject&&transitivo&&bare.length===1&&head.analisis.some(a=>a.persona===3&&a.numero===bare[0].rasgos.numero)){
        selectSubject(c,bare[0],'concordancia_pasiva_refleja',{papel:'paciente'});
        p.voz='pasiva_refleja';se.funcion='marca_pasiva_refleja';se.regla='se_transitivo_concordancia_paciente';delete se.alternativas;
        c.analisisSe={tipo:'pasiva_refleja',estado:thirdSingular?'ambiguo':'propuesta',regla:se.regla,
          ...(thirdSingular?{alternativas:[{tipo:'impersonal',sujeto:'impersonal',grupo:bare[0].texto,funcion:'complemento_directo'}]}:{})};
      }else if(!hasSubject&&thirdSingular&&!bare.length&&(transitivo||lemmas.some(v=>f.seImpersonalIntransitivos.includes(v)))){
        c.sujeto={tipo:'impersonal',candidatos:[],regla:'se_tercera_singular_sin_paciente_concordado'};
        p.voz='impersonal';se.funcion='marca_impersonal';se.regla='se_tercera_singular_sin_paciente_concordado';delete se.alternativas;
        c.analisisSe={tipo:'impersonal',estado:'propuesta',regla:se.regla};
      }else if(!hasSubject&&transitivo&&bare.length===1&&(thirdSingular||thirdPlural)){
        c.analisisSe={tipo:'no_resuelto',estado:'ambiguo',regla:'concordancia_se_no_resuelta'};
        c.advertencias.push({codigo:'concordancia_se_no_resuelta',grupo:bare[0].texto});
      }
      if(c.analisisSe?.estado==='propuesta')c.advertencias=c.advertencias.filter(x=>x.codigo!=='construccion_con_se');
    }
    // Una PP adyacente a un SN no identifica por sí sola su punto de inserción.
    for(const x of c.complementos){
      if(!f.adjuncionAmbigua.includes(x.preposicion))continue;
      const previous=c.gruposNominales.find(n=>n.end===x.start-1);
      if(previous)x.adjuncion={estado:'ambigua',regla:'pp_adyacente_a_grupo_nominal',candidatos:[
        {tipo:'predicado',clausula:c.indice},{tipo:'grupo_nominal',inicio:previous.inicio,fin:previous.fin,texto:previous.texto}]};
    }
    if(!c.dependencia){
      if(previousMatrix){
        const between=text.slice(previousMatrix.fin,c.inicio);
        c.enlaceDiscurso={clausula:previousMatrix.indice,tipo:g.coordinantes.some(w=>new RegExp(`\\b${w}\\b`,'u').test(between))?'coordinacion':'yuxtaposicion',regla:'sucesion_de_matrices'};
      }
      previousMatrix=c;
    }
    // Rehacer segmentos tras resolver sujetos pospuestos y pacientes.
    const indices=Array.from(t.keys()).filter(i=>owns(i)&&!t[i].analisis.some(a=>a.type==='signo')&&
      !(c.sujeto.tipo==='expreso'&&i>=c.sujeto.start&&i<=c.sujeto.end));
    const segments=[];
    for(const i of indices){const last=segments.at(-1);if(last&&last.end===i-1){last.end=i;last.fin=t[i].fin;last.texto=text.slice(last.inicio,last.fin);}else segments.push({start:i,end:i,inicio:t[i].inicio,fin:t[i].fin,texto:t[i].texto});}
    p.segmentos=segments;p.texto=segments.map(s=>s.texto).join(' … ');
    if(segments.length){p.inicio=segments[0].inicio;p.fin=segments.at(-1).fin;}
    c.complementos.sort((a,b)=>(a.inicio??0)-(b.inicio??0));
    c.funcionesPendientes=c.complementos.filter(x=>x.funcion==='no_resuelta').map(x=>({texto:x.texto,inicio:x.inicio,fin:x.fin,alternativas:x.alternativas||[]}));
  }
};
