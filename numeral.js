'use strict';

// Entrada ligera: no carga el diccionario, corrector, tesauro ni ningún servicio.
module.exports = ({rqu = require, language = {}} = {}) => {
  const rules = rqu(`${__dirname}/rules/numerales.es.json`);
  const grammar = rqu(`${__dirname}/rules/gramatica.es.json`);
  return rqu(`${__dirname}/lib/numeral.js`)({rules, numbers:grammar.numerales, language});
};
