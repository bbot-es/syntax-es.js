'use strict';

const dictionaries = new Map();
const allowedTypes = new Set(['articulo','pronombre','preposicion','adjetivo','verbo','adverbio','conjuncion','numero','sustantivo','determinante','interjeccion']);
const unique = rows => [...new Map(rows.map(row=>[JSON.stringify(row),row])).values()];

class Sintaxis {
  #data; #lexicon = new Map(); #rqu; #cache; #grammar; #profile; #shared; #thesaurusFile; #semanticRules; #companySemantics; #companySemanticsFile;
  constructor(options = {}) {
    if (typeof options === 'string') options = {lang:options};
    if (!options || typeof options !== 'object' || Array.isArray(options)) throw TypeError('syntax.invalid_options');
    if (options.lang && options.lang !== 'es') throw Error('syntax.language_not_supported');
    this.#rqu = options.rqu === undefined ? require : options.rqu;
    if (typeof this.#rqu !== 'function') throw TypeError('syntax.invalid_loader');
    const version = this.#rqu(`${__dirname}/package.json`).version;
    if (typeof version !== 'string' || !version) throw Error('syntax.invalid_version');
    const folder = options.dictionaryFolder || __dirname;
    const cache = dictionaries;
    if (options.reload === true) cache.delete(folder);
    if (!cache.has(folder)) {
      const build = this.#rqu(`${__dirname}/lib/dictionary.js`);
      const data = build({fs:this.#rqu('node:fs'), folder});
      if (cache.size >= 4) cache.delete(cache.keys().next().value);
      cache.set(folder, {data, words:new Map()});
    }
    const shared = cache.get(folder);
    this.#shared=shared;
    this.#thesaurusFile=options.tesauroArchivo??`${__dirname}/diccionary/sinonimos/thesaurus.es.json`;
    if(this.#thesaurusFile!==false&&(typeof this.#thesaurusFile!=='string'||!this.#thesaurusFile.trim()))throw TypeError('syntax.invalid_thesaurus_file');
    if(options.semanticaEmpresa!==undefined&&options.semanticaEmpresaArchivo!==undefined)throw TypeError('syntax.company_semantics_sources_conflict');
    this.#companySemantics=options.semanticaEmpresa===undefined?null:structuredClone(options.semanticaEmpresa);
    this.#companySemanticsFile=options.semanticaEmpresaArchivo;
    if(this.#companySemanticsFile!==undefined&&(typeof this.#companySemanticsFile!=='string'||!this.#companySemanticsFile.trim()))throw TypeError('syntax.invalid_company_semantics_file');
    this.#data = shared.data; this.#cache = shared.words;
    this.lang = 'es'; this.version = version;
    const fs = this.#rqu('node:fs');
    this.#semanticRules=JSON.parse(fs.readFileSync(`${__dirname}/rules/semantica.es.json`,'utf8'));
    this.#grammar = {...JSON.parse(fs.readFileSync(`${__dirname}/rules/gramatica.es.json`,'utf8')), ...structuredClone(options.gramatica || {})};
    this.#profile = structuredClone(options.perfil || {});
    if (!this.#profile || typeof this.#profile!=='object' || Array.isArray(this.#profile)) throw TypeError('syntax.invalid_profile');
    if (this.#profile.intenciones!==undefined&&!Array.isArray(this.#profile.intenciones)) throw TypeError('syntax.invalid_intents');
    const ids=new Set();
    for(const intent of this.#profile.intenciones||[]) {
      if(!intent||typeof intent.id!=='string'||!intent.id||ids.has(intent.id))throw TypeError('syntax.invalid_intent');
      ids.add(intent.id);
      for(const key of ['verbos','conceptos','expresiones','camposRequeridos','excluyeVerbos'])
        if(intent[key]!==undefined&&(!Array.isArray(intent[key])||intent[key].some(v=>typeof v!=='string'||!v||['__proto__','constructor','prototype'].includes(v))))throw TypeError('syntax.invalid_intent_terms');
    }
    this.maxLength = options.maxLength ?? 8192;
    this.maxTokens = options.maxTokens ?? 512;
    for (const limit of [this.maxLength,this.maxTokens]) if (!Number.isSafeInteger(limit) || limit < 1 || limit > 65536) throw RangeError('syntax.invalid_limit');
    if (options.lexico !== undefined && !Array.isArray(options.lexico)) throw TypeError('syntax.invalid_lexicon');
    for (const entry of options.lexico || []) {
      if (!entry || typeof entry.forma !== 'string' || !/^[\p{L}\p{M}]+$/u.test(entry.forma) || !allowedTypes.has(entry.type)) throw TypeError('syntax.invalid_lexicon_entry');
      const form = this.#data.lower(entry.forma);
      const data = {type:entry.type, fuente:'lexico'};
      for (const field of ['lema','genero','numero','mode','persona']) {
        if (typeof entry[field] === 'string' || typeof entry[field] === 'number') data[field] = entry[field];
      }
      if (!this.#lexicon.has(form)) this.#lexicon.set(form, []);
      this.#lexicon.get(form).push(data);
    }
  }
  static clearCache() { dictionaries.clear(); }
  static numeral(options={}) { const rqu=options.rqu??require;return rqu(`${__dirname}/numeral.js`)({...options,rqu}); }
  get estadisticas() { return {...this.#data.stats, cachePalabras:this.#cache.size,
    tesauro:{cargado:!!this.#shared.tesauros?.has(this.#thesaurusFile),...this.#shared.tesauros?.get(this.#thesaurusFile)?.stats}}; }

  #semantics(result,context,extensions) {
    let data=null;
    if(this.#thesaurusFile!==false){
      this.#shared.tesauros ||= new Map();
      if(!this.#shared.tesauros.has(this.#thesaurusFile)){
        const load=this.#rqu(`${__dirname}/lib/tesauro.js`);
        data=load({fs:this.#rqu('node:fs'),archivo:this.#thesaurusFile});
        if(this.#shared.tesauros.size>=4)this.#shared.tesauros.delete(this.#shared.tesauros.keys().next().value);
        this.#shared.tesauros.set(this.#thesaurusFile,data);
      }
      data=this.#shared.tesauros.get(this.#thesaurusFile);
    }
    const output=this.#rqu(`${__dirname}/lib/semantica.js`)(result,data,this.#semanticRules);
    // El fichero de empresa se relee: las ediciones administrativas se aplican
    // en la siguiente consulta sin contaminar la caché del diccionario común.
    const company=this.#companySemanticsFile?JSON.parse(this.#rqu('node:fs').readFileSync(this.#companySemanticsFile,'utf8')):this.#companySemantics;
    const resolve=this.#rqu(`${__dirname}/lib/equivalencias.js`);
    output.empresa=this.#rqu(`${__dirname}/lib/semantica-empresa.js`)(result,company,context,resolve);
    output.ampliacion=this.#rqu(`${__dirname}/lib/ampliacion-tesauro.js`)(result,extensions,resolve);
    if(output.estado==='deshabilitado'&&(output.empresa.relaciones.length||output.ampliacion.relaciones.length))output.estado='candidatos_externos';
    return output;
  }

  #verbs(word, loose = false) {
    const d = this.#data, map = loose?d.rootsLoose:d.roots, rows = [];
    const target = loose?d.fold(word):word;
    for (let length = 0; length <= target.length; length++) {
      const root = target.slice(0,length), rest = target.slice(length);
      for (const verb of map.get(root) || []) for (const item of verb.suffixes) {
        if ((loose?item.loose:item.suffix) === rest) rows.push({type:'verbo', lema:verb.lema, ...item.tag, fuente:'diccionario',
          ...(loose?{coincidencia:'sin_tilde', forma:verb.root+item.suffix}:{})});
      }
    }
    if (loose) {
      for (const {form,entry} of d.irregularLoose.get(target) || []) rows.push({...entry, coincidencia:'sin_tilde', forma:form});
    } else rows.push(...d.irregular.get(word) || []);
    return rows;
  }
  #base(word, accents = true) {
    if (this.#cache.has(word)) return this.#cache.get(word);
    const d = this.#data;
    let rows = [...d.lexical.get(word) || [], ...this.#verbs(word)];
    if (!rows.length && accents && d.fold(word) === word) {
      rows = [...(d.lexicalLoose.get(word) || []).map(({form,entry})=>({...entry, coincidencia:'sin_tilde', forma:form})), ...this.#verbs(word,true)];
    }
    rows = unique(rows);
    if (this.#cache.size >= 2048) this.#cache.delete(this.#cache.keys().next().value);
    this.#cache.set(word, rows);
    return rows;
  }
  #enclitics(word) {
    const single = ['me','te','se','nos','os','lo','la','los','las','le','les'];
    const groups = single.map(p=>[p]);
    for (const first of ['me','te','se','nos','os']) for (const second of ['lo','la','los','las']) groups.push([first,second]);
    const rows = [];
    for (const group of groups) {
      const suffix = group.join('');
      if (!word.endsWith(suffix) || word.length <= suffix.length) continue;
      const base = word.slice(0,-suffix.length);
      const roots = [base];
      // Al unir nos/os al imperativo pueden desaparecer s/d: sentémonos, sentaos.
      if (group[0] === 'nos') roots.push(`${base}s`);
      if (group[0] === 'os') roots.push(`${base}d`);
      for (const root of roots) {
        const verbs = unique([...this.#verbs(root), ...this.#verbs(this.#data.fold(root),true)]);
        for (const verb of verbs) {
          if (!['imperativo','infinitivo','gerundio'].includes(verb.mode)) continue;
          if (root !== base && (verb.mode !== 'imperativo' || verb.numero !== 'plural' || verb.persona !== (group[0] === 'nos'?1:2))) continue;
          const {coincidencia, forma, ...entry} = verb;
          rows.push({...entry, formaBase:forma || root, encliticos:group});
        }
      }
    }
    return unique(rows);
  }
  #participles(word) {
    const rows=[];
    for(const rule of this.#grammar.flexionParticipios || []) {
      if(!word.endsWith(rule.sufijo)||word.length<=rule.sufijo.length)continue;
      const base=word.slice(0,-rule.sufijo.length)+rule.base;
      for(const verb of this.#verbs(base).filter(a=>a.mode==='participio'))rows.push({...verb,
        genero:rule.genero,numero:rule.numero,formaBase:base,regla:'flexion_participio'});
    }
    return rows;
  }
  analisis(text) {
    if (typeof text !== 'string') throw TypeError('syntax.text_required');
    if (text.length > this.maxLength) throw RangeError('syntax.text_too_long');
    const Analisis = this.#rqu(`${__dirname}/lib/analisis.js`);
    return new Analisis({text, morphology:(value,options)=>this.morfologico(value,options),
      numeral:(value,sale,options)=>this.#rqu(`${__dirname}/numeral.js`)({...options,rqu:this.#rqu}).analizar(value,sale),
      correction:(value,language,exceptions)=>this.#rqu(`${__dirname}/lib/corrector.js`)(value,language,exceptions),
      syntax:result=>this.#rqu(`${__dirname}/lib/estructura.js`)(this.#rqu(`${__dirname}/lib/desambiguacion.js`)(result,this.#grammar),this.#grammar,this.#rqu(`${__dirname}/lib/syntax.js`),this.#rqu(`${__dirname}/lib/funciones.js`),this.#rqu(`${__dirname}/lib/construcciones.js`)),
      semantics:(result,context,extensions)=>this.#semantics(result,context,extensions),
      context:(result,context)=>this.#rqu(`${__dirname}/lib/context.js`)(result,context,this.#profile,this.#grammar)});
  }
  analizar(text) { return this.analisis(text); }
  morfologico(text, options = {}) {
    if (typeof text !== 'string') throw TypeError('syntax.text_required');
    if (text.length > this.maxLength) throw RangeError('syntax.text_too_long');
    if (!options || typeof options !== 'object' || Array.isArray(options)) throw TypeError('syntax.invalid_options');
    const matches = [...text.matchAll(/[\p{L}\p{M}]+|\d+(?:[.,]\d+)?|[^\s]/gu)];
    if (matches.length > this.maxTokens) throw RangeError('syntax.too_many_tokens');
    const tokens = matches.map(match=>{
      const original = match[0], normalizada = this.#data.lower(original);
      const punctuation = !/[\p{L}\p{M}\p{N}]/u.test(original);
      let analyses;
      if (punctuation) analyses = [{type:'signo', forma:original}];
      else if (/^\d+(?:[.,]\d+)?$/u.test(original)) {
        const value = Number(original.replace(',','.'));
        analyses = [{type:'numero', literal:original, ...(Number.isFinite(value) && Math.abs(value)<=Number.MAX_SAFE_INTEGER?{value}:{}), fuente:'literal'}];
      }
      else {
        const lexicon = this.#lexicon.get(normalizada) || [];
        const participles=this.#participles(normalizada);
        const base=this.#base(normalizada).filter(a=>!(a.mode==='participio'&&participles.some(p=>p.lema===a.lema)));
        const numeral=Object.hasOwn(this.#grammar.numerales,normalizada)?[{type:'numero',value:this.#grammar.numerales[normalizada],fuente:'gramatica'}]:[];
        analyses = unique([...base, ...lexicon, ...this.#enclitics(normalizada), ...participles, ...numeral]);
      }
      analyses = analyses.filter(row=>options[row.type] !== false);
      return {texto:original, normalizada, inicio:match.index, fin:match.index+original.length,
        analisis:structuredClone(analyses), reconocida:analyses.length>0, ambigua:analyses.length>1};
    });
    const locuciones = [];
    for (let start = 0; start < tokens.length; start++) for (const phrase of this.#data.phrases) {
      if (options[phrase.entry.type] === false || start+phrase.words.length>tokens.length) continue;
      if (phrase.words.every((word,i)=>tokens[start+i].normalizada===word)) {
        const end = start+phrase.words.length-1;
        locuciones.push({texto:text.slice(tokens[start].inicio,tokens[end].fin), inicio:tokens[start].inicio, fin:tokens[end].fin,
          analisis:structuredClone(phrase.entry)});
      }
    }
    const morfologia = tokens.filter(t=>/[\p{L}\p{M}\p{N}]/u.test(t.texto)).map(token=>{
      if (!token.analisis.length) return token.normalizada;
      return {[token.normalizada]:token.analisis.length === 1?structuredClone(token.analisis[0]):structuredClone(token.analisis)};
    });
    return {lang:this.lang, version:this.version, Original:text, morfologia, tokens, locuciones,
      desconocidas:[...new Set(tokens.filter(t=>!t.reconocida).map(t=>t.texto))]};
  }
}
module.exports = Sintaxis;
