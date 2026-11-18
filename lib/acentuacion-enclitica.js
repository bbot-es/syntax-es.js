'use strict';

// Conserva el acento prosódico del verbo al unir los pronombres átonos.
// Recibe análisis del diccionario: no deduce verbos recortando sufijos arbitrarios.
const plain = word => word.replace(/[áéíóú]/gu, c => ({á:'a',é:'e',í:'i',ó:'o',ú:'u'})[c]);
const accent = {a:'á',e:'é',i:'í',o:'ó',u:'ú',ü:'ǘ'};
const strong = c => /[aeoáéó]/u.test(c);
const tonicWeak = c => /[íú]/u.test(c);
function nuclei(word) {
  const groups=[];
  for(let i=0;i<word.length;i++) {
    if(!/[aeiouüáéíóú]/u.test(word[i]))continue;
    if(word[i]==='u' && /[gq]/u.test(word[i-1]||'') && /[eiéí]/u.test(word[i+1]||''))continue;
    const group=groups.at(-1), previous=group?.at(-1);
    const adjacent=previous!==undefined && /^h?$/u.test(word.slice(previous+1,i));
    const hiatus=adjacent && (tonicWeak(word[i]) || tonicWeak(word[previous]) ||
      plain(word[i])===plain(word[previous]) || strong(word[i])&&group.some(n=>strong(word[n])));
    if(adjacent&&!hiatus)group.push(i);else groups.push([i]);
  }
  return groups;
}
function stress(word) {
  const marked=word.search(/[áéíóú]/u);if(marked>=0)return marked;
  const groups=nuclei(word);if(!groups.length)return -1;
  const ordinary=/[aeiounsü]$/u.test(word)?Math.max(0,groups.length-2):groups.length-1;
  const group=groups[ordinary];
  return group.find(i=>strong(word[i]))??group.at(-1);
}
module.exports = (word, readings) => {
  const forms=[];
  for(const reading of readings) {
    if(reading.type!=='verbo'||!reading.encliticos?.length||!reading.formaBase)continue;
    const base=reading.formaBase, suffix=reading.encliticos.join('');
    let stem=base;
    if(reading.mode==='imperativo' && reading.numero==='plural') {
      if(reading.persona===1 && reading.encliticos[0]==='nos' && stem.endsWith('s'))stem=stem.slice(0,-1);
      if(reading.persona===2 && reading.encliticos[0]==='os' && stem.endsWith('d') && plain(stem+suffix)!==plain(word))stem=stem.slice(0,-1);
    }
    const combined=plain(stem+suffix), at=stress(base);
    if(combined!==plain(word)||at<0||at>=stem.length||!accent[combined[at]])continue;
    const form=stress(combined)===at?combined:combined.slice(0,at)+accent[combined[at]]+combined.slice(at+1);
    if(!forms.includes(form))forms.push(form);
  }
  return forms;
};
