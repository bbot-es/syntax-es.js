'use strict';

// Dependencias de Node locales al paquete. Ninguna conexión ni estado de empresa.
const policy = require('../rules/ortografia.es.json');
const WORD = /[\p{L}\p{M}]+/gu;
const WHOLE_WORD = /^[\p{L}\p{M}]+$/u;
const LITERALS = /`[^`]*`|https?:\/\/\S+|www\.\S+|[^\s@]+@[^\s@]+|[@#]\S+|[\p{L}\p{M}\p{N}_-]*\p{N}[\p{L}\p{M}\p{N}_-]*/gu;
const normalize = value => value.normalize('NFC').toLocaleLowerCase('es');
// La ñ es una letra distinta: no se confunde con n al buscar tildes omitidas.
const fold = value => normalize(value).normalize('NFD').replace(/n\u0303/g,'ñ').replace(/\p{M}/gu,'');
let dictionary, morphology;
const encliticForms = word => {
  morphology ||= new (require('../index.js'))({tesauroArchivo:false});
  const readings=[word,fold(word)].flatMap(value=>morphology.morfologico(value).tokens[0]?.analisis||[]);
  return require('./acentuacion-enclitica.js')(word,readings);
};
const suggestions = new Map();

function load() {
  if(!dictionary){
    const fs = require('node:fs');
    const {dirname} = require('node:path');
    // dictionary-es es ESM. Sus datos Hunspell se leen sin importar su módulo async.
    const folder = dirname(require.resolve('dictionary-es'));
    dictionary = require('nspell')(fs.readFileSync(`${folder}/index.aff`),fs.readFileSync(`${folder}/index.dic`));
  }
  return dictionary;
}

function near(left,right) {
  const a=[...fold(left)],b=[...fold(right)];
  if(Math.abs(a.length-b.length)>1)return false;
  if(a.length===b.length){
    const differences=a.map((c,i)=>c===b[i]?-1:i).filter(i=>i!==-1);
    if(differences.length<=1)return true;
    const [i,j]=differences;
    return differences.length===2&&j===i+1&&a[i]===b[j]&&a[j]===b[i];
  }
  const [short,long]=a.length<b.length?[a,b]:[b,a];
  let i=0,j=0,skipped=false;
  while(i<short.length&&j<long.length){
    if(short[i]===long[j]){i++;j++;}
    else if(skipped)return false;
    else{skipped=true;j++;}
  }
  return true;
}

function candidates(word) {
  if(suggestions.has(word)){
    const value=suggestions.get(word);suggestions.delete(word);suggestions.set(word,value);
    return value;
  }
  const spell=load();
  const proposed=spell.suggest(word).filter(value=>WHOLE_WORD.test(value)&&near(word,value));
  const accents=proposed.filter(value=>fold(value)===fold(word));
  // Priorizar la tilde omitida solo cuando la forma original no es válida.
  const value=[...new Set(accents.length?accents:proposed)];
  if(suggestions.size>=policy.maxCache)suggestions.delete(suggestions.keys().next().value);
  suggestions.set(word,value);
  return value;
}

function apply(text,changes) {
  return [...changes].sort((a,b)=>b.inicio-a.inicio)
    .reduce((value,row)=>value.slice(0,row.inicio)+row.texto+value.slice(row.fin),text);
}

function preserveCase(source,value) {
  if(source===source.toLocaleUpperCase('es'))return value.toLocaleUpperCase('es');
  if(/^\p{Lu}/u.test(source))return value.charAt(0).toLocaleUpperCase('es')+value.slice(1);
  return value;
}

module.exports = (text,language='es',exceptions=[]) => {
  if(typeof text!=='string')throw TypeError('syntax.text_required');
  if(typeof language!=='string'||!/^es(?:-[a-z]{2})?$/i.test(language))throw RangeError('syntax.corrector_language_not_supported');
  if(!Array.isArray(exceptions)||exceptions.length>policy.maxExcepciones||
    exceptions.some(value=>typeof value!=='string'||!value.trim()||value.length>120))
    throw TypeError('syntax.invalid_correction_exceptions');
  const protectedWords=new Set(exceptions.flatMap(value=>[...value.matchAll(WORD)].map(match=>normalize(match[0]))));
  const spans=[...text.matchAll(LITERALS)].map(match=>[match.index,match.index+match[0].length]);
  const changes=[],doubts=[],unknown=[],omitted=[];
  let inspected=0;
  for(const match of text.matchAll(WORD)){
    const word=match[0],key=normalize(word),start=match.index;
    const row={inicio:start,fin:start+word.length,original:word};
    if(protectedWords.has(key)||spans.some(([a,b])=>a<=start&&start<b))continue;
    // Siglas, nombres propios interiores y marcas mixtas requieren vocabulario externo.
    if((/^\p{Lu}/u.test(word)&&start>0)||/\p{Ll}\p{Lu}/u.test(word)||
      (word.length>=2&&word.length<=5&&word===word.toLocaleUpperCase('es')))continue;
    if(word.length>policy.maxLongitudPalabra){omitted.push({...row,motivo:'palabra_larga'});continue;}
    if(load().correct(word.normalize('NFC')))continue;
    const grammatical=encliticForms(key);
    if(grammatical.includes(key))continue;
    if(grammatical.length===1){changes.push({...row,texto:preserveCase(word,grammatical[0]),criterio:'acentuacion_enclitica'});continue;}
    if(grammatical.length>1){doubts.push({...row,candidatos:grammatical.map(value=>preserveCase(word,value)),totalCandidatos:grammatical.length,truncado:false});continue;}
    if(word.length<policy.minLongitudPalabra){unknown.push({...row,motivo:'palabra_corta'});continue;}
    if(inspected++>=policy.maxPalabrasDesconocidas){omitted.push({...row,motivo:'limite_busqueda'});continue;}
    const values=[...new Set(candidates(key).filter(value=>!/^\p{Lu}/u.test(value)||/^\p{Lu}/u.test(word)||fold(value)===fold(word))
      .map(value=>preserveCase(word,value)))];
    if(values.length===1)changes.push({...row,texto:values[0],criterio:'candidato_unico'});
    else if(values.length>1)doubts.push({...row,candidatos:values.slice(0,policy.maxAlternativas),
      totalCandidatos:values.length,truncado:values.length>policy.maxAlternativas});
    else unknown.push({...row,motivo:'sin_candidato'});
  }
  const corrected=apply(text,changes);
  const locate = row => {
    const displacement=changes.filter(change=>change.fin<=row.inicio)
      .reduce((value,change)=>value+change.texto.length-(change.fin-change.inicio),0);
    return {...row,inicioCorregido:row.inicio+displacement,
      finCorregido:row.inicio+displacement+(row.texto||row.original).length};
  };
  return {idioma:'es',original:text,texto:corrected,
    estado:omitted.length||unknown.length?'pendiente':doubts.length?'ambiguo':changes.length?'corregido':'sin_cambios',
    requiereRevision:!!(doubts.length||unknown.length||omitted.length),
    cambios:changes.map(locate),dudas:doubts.map(locate),desconocidas:unknown.map(locate),omitidas:omitted.map(locate),
    posiciones:'UTF-16',motor:'nspell',diccionario:'dictionary-es',
    advertencia:'Las sugerencias son léxicas; una opción única no demuestra la intención del hablante.'};
};
