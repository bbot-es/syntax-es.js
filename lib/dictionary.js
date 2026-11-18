'use strict';

const lower = value => value.normalize('NFC').toLocaleLowerCase('es');
// Una ñ no se convierte en n. La consulta tolerante se usa solo si falla la exacta.
const fold = value => lower(value).replace(/[áéíóúü]/g, letter => ({á:'a',é:'e',í:'i',ó:'o',ú:'u',ü:'u'})[letter]);
const append = (map, key, item) => {
  if (!map.has(key)) map.set(key, []);
  map.get(key).push(item);
};

module.exports = ({fs, folder}) => {
  const read = file => JSON.parse(fs.readFileSync(`${folder}/diccionary/${file}`, 'utf8'));
  const lexical = new Map(), lexicalLoose = new Map(), roots = new Map(), rootsLoose = new Map();
  const irregular = new Map(), irregularLoose = new Map(), paradigms = new Map(), phrases = [];
  const genders = {M:'masculino', F:'femenino', C:'comun', N:'neutro'};
  const numbers = {S:'singular', P:'plural', N:'invariable'};
  let verbCount = 0;

  const add = (form, data) => {
    form = lower(form);
    if (!form || /[\r\n]/u.test(form)) return;
    const entry = {...data, fuente:'diccionario'};
    if (/\s/u.test(form)) {
      phrases.push({words:form.split(/\s+/u), entry});
    } else {
      append(lexical, form, entry);
      append(lexicalLoose, fold(form), {form, entry});
    }
  };

  for (const [mode, genderRows] of Object.entries(read('Articulos.json'))) {
    if (mode === 'rule') continue;
    for (const [genero, numberRows] of Object.entries(genderRows)) {
      for (const [numero, word] of Object.entries(numberRows)) add(word, {type:'articulo', mode, genero, numero});
    }
  }
  for (const word of read('Preposiciones.json')) add(word, {type:'preposicion'});
  for (const [mode, words] of Object.entries(read('Adverbios.json'))) {
    for (const word of words) add(word, {type:'adverbio', mode});
  }
  // Los personales de la edición original perdían las tildes; ahora se conservan.
  for (const [group, rows] of Object.entries(read('Pronombres.json'))) {
    for (const [a, aa] of Object.entries(rows)) for (const [b, bb] of Object.entries(aa)) {
      if (group === 'personales' || group === 'demostrativos') {
        for (let [genero, word] of Object.entries(bb)) {
          if (group === 'personales' && word === 'el') word = 'él';
          if (group === 'personales' && word === 'tu') word = 'tú';
          const extra = group === 'personales' ? {persona:({primera:1,segunda:2,tercera:3})[b]} : {distancia:b};
          if (word === 'me') { extra.persona = 1; genero = 'comun'; }
          add(word, {type:'pronombre', mode:group === 'personales'?'personal':'demostrativo', numero:a, genero, ...extra});
        }
      } else {
        for (const [persona, cc] of Object.entries(bb)) for (let [genero, word] of Object.entries(cc)) {
          word = ({mio:'mío',mia:'mía',mios:'míos',mias:'mías'})[word] || word;
          add(word, {type:'pronombre', mode:'posesivo', numero:b, genero, persona:({primera:1,segunda:2,tercera:3})[persona]});
        }
      }
    }
  }
  for (const [group, modes] of Object.entries(read('Conjunciones.json'))) {
    for (const [mode, expressions] of Object.entries(modes)) for (const expression of expressions) {
      // Las parejas discontinuas se conservan como datos, no se ejecuta código recursivo.
      if (typeof expression === 'string') add(expression, {type:'conjuncion', mode:`${group}_${mode}`});
    }
  }
  for (const [word, value] of Object.entries(read('Numerales.json'))) {
    // "litro = 1000" es una conversión de unidades; no es un numeral español.
    if (word !== 'litro') add(word, {type:'numero', value});
  }
  for (const file of fs.readdirSync(`${folder}/diccionary/Adjetivos`).filter(f=>f.endsWith('.json')).sort()) {
    for (const [word, tag] of read(`Adjetivos/${file}`)) {
      if (typeof word !== 'string' || typeof tag !== 'string') throw Error(`syntax.invalid_adjective:${file}`);
      const extra = {};
      if (genders[tag[3]]) extra.genero = genders[tag[3]];
      if (numbers[tag[4]]) extra.numero = numbers[tag[4]];
      add(word, {type:'adjetivo', mode:tag, ...extra});
    }
  }
  for (const entry of read('Complementos.json').lexico) {
    const {forma, ...data} = entry;
    // Sustituye solamente errores concretos del diccionario, como el pronombre me.
    if (entry.reemplazar === true) {
      lexical.delete(lower(forma)); lexicalLoose.delete(fold(forma));
      delete data.reemplazar;
    }
    add(forma, data);
  }

  // WordNet aporta categorías, no rasgos de género: no inventarlos por sufijo.
  const nominalRules=JSON.parse(fs.readFileSync(`${folder}/rules/flexion.nominal.json`,'utf8'));
  for(const lema of read('Sustantivos.mcr.json').lemas){
    const entry={type:'sustantivo',lema,origen:'MCR',numero:/[sx]$/.test(lema)?'invariable':'singular'};
    add(lema,entry);
    for(const rule of nominalRules.reglas){
      if(!new RegExp(rule.patron,'u').test(lema))continue;
      let root=rule.quitar?lema.slice(0,-rule.quitar):lema;
      if(rule.destildar)root=fold(root);
      add(root+rule.sufijo,{...entry,numero:'plural',regla:rule.id,estado:'hipotesis_flexiva'});
      break;
    }
  }

  const tenseData = (tiempo, index, count) => {
    if (tiempo === 'infinitivo') return {tiempo, mode:'infinitivo'};
    if (tiempo === 'Gerundio') return {tiempo:index === 1?'Participio':'Gerundio', mode:index === 1?'participio':'gerundio'};
    const mode = tiempo.startsWith('Imperativo')?'imperativo':tiempo.startsWith('Subjuntivo')?'subjuntivo':'indicativo';
    return {tiempo, mode, ...(count === 6 ? {persona:index%3+1, numero:index<3?'singular':'plural'} : {})};
  };
  for (const file of fs.readdirSync(`${folder}/diccionary/Verbos`).filter(f=>f.endsWith('.json')).sort()) {
    for (const [lema, verb] of Object.entries(read(`Verbos/${file}`))) {
      if (typeof verb.raiz !== 'string' || !verb.tiempos) throw Error(`syntax.invalid_verb:${lema}`);
      const root = lower(verb.raiz.split('#')[0]);
      const suffixes = [];
      verbCount++;
      for (const [tiempo, raw] of Object.entries(verb.tiempos)) {
        const patterns = Array.isArray(raw)?raw:[raw];
        patterns.forEach((pattern, index) => {
          // Los tiempos compuestos requieren análisis de grupos: no se inventa un token único.
          if (typeof pattern !== 'string' || /\s/u.test(pattern) || pattern.replace('*','') === '-') return;
          const tag = tenseData(tiempo, index, patterns.length);
          if (pattern.startsWith('*') && pattern.indexOf('*',1) < 0) {
            const suffix = lower(pattern.slice(1));
            suffixes.push({suffix, loose:fold(suffix), tag});
          } else {
            const form = lower(pattern.replaceAll('*', root));
            const entry = {type:'verbo', lema, ...tag, fuente:'diccionario'};
            append(irregular, form, entry);
            append(irregularLoose, fold(form), {form, entry});
          }
        });
      }
      // Miles de verbos regulares comparten el mismo paradigma en memoria.
      const key = JSON.stringify(suffixes);
      if (!paradigms.has(key)) paradigms.set(key, suffixes);
      const item = {lema, root, suffixes:paradigms.get(key)};
      append(roots, root, item);
      append(rootsLoose, fold(root), item);
    }
  }
  return {lexical, lexicalLoose, roots, rootsLoose, irregular, irregularLoose, phrases,
    stats:{verbos:verbCount, paradigmas:paradigms.size, formasLexicas:lexical.size}, lower, fold};
};
