'use strict';
const Syntax=require('../index.js');
const motor=new Syntax();
const frase=motor.analizar('quiero aistir el proximo sabado')
  .corrector('es',['BitBot','Gim Gim'])
  .morfologico().sintactico();
console.log(JSON.stringify({original:frase.Original,texto:frase.TextoAnalizado,
  correccion:frase.correccion,verbos:frase.verbos()},null,2));
