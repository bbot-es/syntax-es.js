'use strict';

// Una instancia por frase: las etapas y el contexto nunca se guardan en el motor compartido.
module.exports = class Analisis {
  #text; #original; #correction; #corrected; #morphology; #syntax; #context; #semantics; #numeral; #result; #semanticContext={};
  constructor({text,morphology,syntax,context,semantics,correction,numeral}) {
    this.#text=text; this.#original=text; this.#correction=correction;
    this.#morphology=morphology; this.#syntax=syntax; this.#context=context; this.#semantics=semantics;
    this.#numeral=numeral;
    this.#result={Original:text};
  }
  corrector(idioma='es',excepciones=[]) {
    // Siempre parte del original: una nueva llamada no acumula cambios ni excepciones.
    const correction=this.#correction(this.#original,idioma,excepciones);
    this.#corrected=correction;
    this.#text=correction.texto;
    this.#result={Original:this.#text};
    this.#semanticContext={};
    return this;
  }
  morfologico(options={}) { this.#result=this.#morphology(this.#text,options); this.#semanticContext={}; return this; }
  sintactico() {
    if (!this.#result.tokens) this.morfologico();
    this.#result.sintaxis=this.#syntax(structuredClone(this.#result));
    delete this.#result.interpretacion;
    delete this.#result.semantica;
    this.#semanticContext={};
    return this;
  }
  semantico(contexto={},extensiones=[]) {
    if(!contexto||typeof contexto!=='object'||Array.isArray(contexto))throw TypeError('syntax.invalid_semantic_context');
    if(!Array.isArray(extensiones))throw TypeError('syntax.invalid_synonym_extensions');
    if(!this.#result.sintaxis)this.sintactico();
    this.#result.semantica=this.#semantics(structuredClone(this.#result),structuredClone(contexto),structuredClone(extensiones));
    this.#semanticContext=structuredClone(contexto);
    return this;
  }
  sinonimos(palabra,contexto) {
    if(Array.isArray(palabra)){
      this.semantico(contexto===undefined?this.#semanticContext:contexto,palabra);
      palabra=undefined;
    }else if(contexto!==undefined)throw TypeError('syntax.synonym_context_requires_extensions');
    if(palabra!==undefined&&typeof palabra!=='string')throw TypeError('syntax.synonym_selector_required');
    if(!this.#result.semantica)this.semantico();
    const normalize=s=>s.normalize('NFC').toLocaleLowerCase('es');
    const rows=structuredClone(this.#result.semantica.palabras),company=this.#result.semantica.empresa;
    const rowFor=relation=>{
      let row=rows.find(x=>x.inicio===relation.inicio&&x.fin===relation.fin);
      if(!row){
        const token=this.#result.tokens.find(t=>t.inicio===relation.inicio&&t.fin===relation.fin);
        row={texto:relation.texto,inicio:relation.inicio,fin:relation.fin,
          lemas:[...new Set((token?.analisis||[]).map(a=>a.lema).filter(Boolean))],acepciones:[],estado:'candidatos_externos'};
        rows.push(row);
      }
      return row;
    };
    for(const relation of company?.relaciones||[]){
      rowFor(relation).equivalencias={empresaId:company.empresaId,ambito:company.ambito,...structuredClone(relation)};
    }
    for(const relation of this.#result.semantica.ampliacion?.relaciones||[]){
      rowFor(relation).ampliacion=structuredClone(relation);
    }
    rows.sort((a,b)=>a.inicio-b.inicio||b.fin-a.fin);
    return rows.filter(x=>palabra===undefined||normalize(x.texto)===normalize(palabra)||x.lemas.some(l=>normalize(l)===normalize(palabra)));
  }
  contextual(context={}) {
    if (!this.#result.sintaxis) this.sintactico();
    this.#result.interpretacion=this.#context(structuredClone(this.#result),structuredClone(context));
    return this;
  }
  #category(type) {
    if (!this.#result.tokens) this.morfologico();
    return this.#result.tokens.filter(t=>t.analisis.some(a=>a.type===type)).map(t=>({
      texto:t.texto,inicio:t.inicio,fin:t.fin,
      analisis:structuredClone(t.analisis.filter(a=>a.type===type))
    }));
  }
  verbos() { return this.#category('verbo'); }
  sustantivos() { return this.#category('sustantivo'); }
  pronombres() { return this.#category('pronombre'); }
  adjetivos() { return this.#category('adjetivo'); }
  adverbios() { return this.#category('adverbio'); }
  numeros() { return this.#category('numero'); }
  numeral(sale={},options={}) { return this.#numeral(this.#text,sale,options); }
  sujetos() {
    if (!this.#result.sintaxis) this.sintactico();
    return structuredClone(this.#result.sintaxis.clausulas.map(c=>({clausula:c.indice,...c.sujeto})));
  }
  predicados() {
    if (!this.#result.sintaxis) this.sintactico();
    return structuredClone(this.#result.sintaxis.clausulas.filter(c=>c.predicado).map(c=>({clausula:c.indice,...c.predicado})));
  }
  complementos(funcion) {
    if (!this.#result.sintaxis) this.sintactico();
    return structuredClone(this.#result.sintaxis.clausulas.flatMap(c=>c.complementos.filter(x=>!funcion||x.funcion===funcion).map(x=>({clausula:c.indice,...x}))));
  }
  palabras() {
    if (!this.#result.tokens) this.morfologico();
    return structuredClone(this.#result.tokens.filter(t=>/[\p{L}\p{M}\p{N}]/u.test(t.texto)));
  }
  cantidades() {
    if (!this.#result.sintaxis) this.sintactico();
    return structuredClone(this.#result.sintaxis.cantidades);
  }
  intenciones() { return structuredClone(this.#result.interpretacion?.intenciones || []); }
  resultado() {
    const result=structuredClone(this.#result);
    if(this.#corrected)Object.assign(result,{Original:this.#original,TextoAnalizado:this.#text,
      posicionesReferidasA:'TextoAnalizado',correccion:structuredClone(this.#corrected)});
    return result;
  }
  toJSON() { return this.resultado(); }
  get Original() { return this.#original; }
  get TextoAnalizado() { return this.#text; }
  get correccion() { return structuredClone(this.#corrected); }
  get lang() { return this.#result.lang; }
  get version() { return this.#result.version; }
  get morfologia() { return structuredClone(this.#result.morfologia || []); }
  get tokens() { return structuredClone(this.#result.tokens || []); }
  get locuciones() { return structuredClone(this.#result.locuciones || []); }
  get desconocidas() { return structuredClone(this.#result.desconocidas || []); }
  get sintaxis() { return structuredClone(this.#result.sintaxis); }
  get interpretacion() { return structuredClone(this.#result.interpretacion); }
  get semantica() { return structuredClone(this.#result.semantica); }
};
