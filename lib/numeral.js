'use strict';

const SCALE=1000000n,MAX=BigInt(Number.MAX_SAFE_INTEGER);
module.exports=({rules,numbers,language})=>{
 const normalize=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/gu,'').toLowerCase().trim().replace(/\s+/gu,' ');
 const scaled=value=>{
  if(typeof value!=='number'&&typeof value!=='string')return null;
  const text=(typeof value==='number'&&Number.isFinite(value)&&!Number.isInteger(value)?value.toFixed(6):String(value)).replace(',','.');
  if(typeof value==='number'&&Number(text)!==value)return null;
  if(!/^\d{1,16}(?:\.\d{1,6})?$/.test(text))return null;
  const [a,b='']=text.split('.'),v=BigInt(a+b.padEnd(6,'0'));
  return v<=MAX?v:null;
 };
 const map=source=>new Map(Object.entries(source).map(([word,value])=>{
  const v=scaled(value);if(v===null)throw TypeError('syntax.invalid_numeral_value');
  return [normalize(word),v];
 }));
 if(!language||typeof language!=='object'||Array.isArray(language))throw TypeError('syntax.invalid_numeral_language');
 if(language.numbers!==undefined&&(!language.numbers||typeof language.numbers!=='object'||Array.isArray(language.numbers)))throw TypeError('syntax.invalid_numeral_numbers');
 const vocabulary=map({...numbers,...rules.numbers,...language.numbers});
 const hundreds=map(rules.hundreds),thousand=normalize(rules.thousand),million=rules.million.map(normalize);
 const connectors=language.numberConnectors??rules.numberConnectors;
 if(!Array.isArray(connectors)||connectors.some(x=>typeof x!=='string'||!x.trim()))throw TypeError('syntax.invalid_numeral_connectors');
 const joins=connectors.map(normalize);
 const small=text=>{
  if(text==='ciento')return null;
  const exact=vocabulary.get(text);if(exact!==undefined)return exact;
  for(const join of joins){
   const parts=text.split(` ${join} `);
   if(parts.length!==2)continue;
   const a=vocabulary.get(parts[0]),b=vocabulary.get(parts[1]);
   if(a===undefined||b===undefined)continue;
   if(a>=30n*SCALE&&a<=90n*SCALE&&a%(10n*SCALE)===0n&&b>0n&&b<10n*SCALE&&b%SCALE===0n)return a+b;
   if(a>0n&&a%SCALE===0n&&b>0n&&b<SCALE)return a+b;
  }
  const words=text.split(' '),h=hundreds.get(words[0]);
  if(h!==undefined){
   if(words.length===1)return words[0]==='ciento'?null:h;
   const rest=small(words.slice(1).join(' '));
   if(rest!==null&&rest>0n&&rest<100n*SCALE&&rest%SCALE===0n)return h+rest;
  }
  return null;
 };
 const belowMillion=text=>{
  const words=text.split(' '),at=words.indexOf(thousand);
  if(at<0)return small(text);
  if(words.lastIndexOf(thousand)!==at)return null;
  const left=at===0?SCALE:small(words.slice(0,at).join(' '));
  const right=at===words.length-1?0n:small(words.slice(at+1).join(' '));
  return left!==null&&left>0n&&left<1000n*SCALE&&left%SCALE===0n&&right!==null&&right<1000n*SCALE&&right%SCALE===0n?left*1000n+right:null;
 };
 const scalarFixed=value=>{
  const text=normalize(value);if(!text||text.length>8192)return null;
  const literal=scaled(text);if(literal!==null)return literal;
  if(/^\d{1,16}\/\d{1,16}$/.test(text)){
   const [a,b]=text.split('/').map(BigInt),n=a*SCALE;
   return b>0n&&n%b===0n&&n/b<=MAX?n/b:null;
  }
  const words=text.split(' '),at=words.findIndex(x=>million.includes(x));
  if(at<0)return belowMillion(text);
  if(words.filter(x=>million.includes(x)).length!==1||at===0)return null;
  const left=small(words.slice(0,at).join(' ')),right=at===words.length-1?0n:belowMillion(words.slice(at+1).join(' '));
  if(left===null||left<=0n||left>=1000n*SCALE||left%SCALE||right===null||right>=1000000n*SCALE||right%SCALE)return null;
  if((left===SCALE)!==(words[at]===million[0]))return null;
  const result=left*1000000n+right;return result<=MAX?result:null;
 };
 const scalar=value=>{const n=scalarFixed(value);return n===null?null:Number(n)/1e6;};
 const parse=(value,sale={})=>{
  const text=normalize(value);if(!text)return {status:'missing'};
  if(text.length>8192)return {status:'invalid'};
  if(!sale||typeof sale!=='object'||Array.isArray(sale)||sale.measures!==undefined&&!Array.isArray(sale.measures))throw TypeError('syntax.invalid_measures');
  const candidates=[];
  for(const measure of sale.measures??rules.measures){
   if(!measure||!Array.isArray(measure.aliases)||measure.aliases.some(a=>typeof a!=='string'||!a.trim()))throw TypeError('syntax.invalid_measure');
   const factor=scaled(measure.factor);if(factor===null||factor<=0n)throw TypeError('syntax.invalid_measure_factor');
   for(const alias of [...measure.aliases].sort((a,b)=>b.length-a.length)){
    const name=normalize(alias),padded=` ${text} `,at=padded.indexOf(` ${name} `);if(at<0)continue;
    const before=padded.slice(0,at).trim(),after=padded.slice(at+name.length+2).trim();
    let n=before?scalarFixed(before):SCALE;if(n===null)continue;
    if(after){const join=joins.find(x=>after.startsWith(x+' ')),extra=join?scalarFixed(after.slice(join.length).trim()):null;if(extra===null||extra<=0n||extra>=SCALE)continue;n+=extra;}
    const product=n*factor;if(product%SCALE!==0n||product/SCALE>MAX)continue;
    candidates.push({status:'resolved',quantity:Number(product/SCALE)/1e6,unit:sale.unit??measure.unit,measure:name});
   }
  }
  const values=new Set(candidates.map(c=>c.quantity));
  if(values.size>1)return {status:'ambiguous',candidates};
  if(candidates.length)return candidates[0];
  const n=scalar(text);return n===null?{status:'invalid'}:{status:'resolved',quantity:n,unit:sale.unit};
 };
 const analizar=(text,sale={})=>{
  if(typeof text!=='string')throw TypeError('syntax.text_required');
  if(text.length>8192)throw RangeError('syntax.text_too_long');
  // Conserva posiciones UTF-16 del original; los decimales no terminan frase.
  const phrases=[];let start=0;
  const append=end=>{
   const raw=text.slice(start,end),leading=raw.length-raw.trimStart().length,trimmed=raw.trim();
   if(trimmed)phrases.push({texto:trimmed,inicio:start+leading,fin:start+leading+trimmed.length,cantidades:[]});
   start=end;
  };
  for(let i=0;i<text.length;i++)if(/[!?;\n.]/u.test(text[i])&&!(text[i]==='.'&&/\d/.test(text[i-1]||'')&&/\d/.test(text[i+1]||'')))append(i+1);
  append(text.length);
  for(const phrase of phrases){
   const tokens=[...phrase.texto.matchAll(/\d{1,4}[/\-]\d{1,2}[/\-]\d{1,4}|\d{1,2}:\d{2}|-?\d+(?:[.,]\d+)?(?:\/\d+)?|[\p{L}\p{M}]+|[^\s]/gu)];
   if(tokens.length>512)throw RangeError('syntax.too_many_tokens');
   const unitStartsAt=index=>(sale.measures??rules.measures).some(m=>m.aliases.some(alias=>{
    const words=normalize(alias).split(' ');return words.every((word,j)=>normalize(tokens[index+j]?.[0])===word);
   }));
   for(let i=0;i<tokens.length;i++){
    if(!/^[\p{L}\p{N}]/u.test(tokens[i][0])||/^\d+(?:[/\-]\d+){2}$|^\d+:\d+$/.test(tokens[i][0]))continue;
    let found;
    for(let end=Math.min(tokens.length,i+16);end>i;end--){
     const last=tokens[end-1],fragment=phrase.texto.slice(tokens[i].index,last.index+last[0].length),result=parse(fragment,sale);
     if(!['resolved','ambiguous'].includes(result.status))continue;
     // «0,5 litros y 0,25 kilos» son dos medidas: no sumar 0,25 a los litros.
     if(scalar(last[0])!==null&&unitStartsAt(end))continue;
     const row={texto:fragment,inicio:phrase.inicio+tokens[i].index,fin:phrase.inicio+last.index+last[0].length,
      estado:result.status==='resolved'?'resuelta':'ambigua'};
     if(result.status==='resolved')Object.assign(row,{valor:result.quantity,...result.unit?{unidad:result.unit}:{},...result.measure?{medida:result.measure}:{}});
     else row.candidatos=result.candidates.map(c=>({valor:c.quantity,unidad:c.unit,medida:c.measure}));
     found={row,end};break;
    }
    if(found){phrase.cantidades.push(found.row);i=found.end-1;}
   }
  }
  return phrases;
 };
 return {parse,scalar,normalize,analizar};
};
