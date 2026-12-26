# Criterios del análisis del castellano

## Principio

Las reglas deben generalizar a frases nuevas. Los ejemplos del corpus comprueban el
motor; no forman una tabla de frases con respuestas memorizadas. El motor aplica
algoritmos de agrupación y concordancia a categorías y construcciones declaradas en
JSON. No basta con morfología: la sintaxis también necesita el régimen y los posibles
argumentos de cada verbo, además del contexto para resolver ambigüedades.

## Bases y fuentes

- **Sujeto:** concordancia en persona y número, no «el primero que aparece» ni
  necesariamente quien realiza una acción. Puede estar omitido o después del verbo.
  Fuente: [UCM, sujeto](https://www.ucm.es/plataformaele/sujeto).
- **CD:** se combina con construcciones transitivas; la `a` personal no lo convierte
  en indirecto. Las sustituciones pronominales son evidencia, no una prueba ejecutada
  automáticamente que garantice todas las interpretaciones.
  Fuente: [UCM, complemento directo](https://www.ucm.es/plataformaele/complemento-directo).
- **CI:** se apoya en construcción dativa, pronombres y objeto directo cuando procede.
  `para` no basta; `me/te/se` pueden tener funciones diferentes. El leísmo exige cautela.
  Fuente: [UCM, complemento indirecto](https://www.ucm.es/plataformaele/complemento-indirecto).
- **Régimen:** depende de la construcción del verbo, por ejemplo `confiar en`.
  Fuente: [UCM, complemento de régimen](https://www.ucm.es/plataformaele/complemento-de-regimen).
- **Atributo:** la construcción copulativa y la concordancia ayudan a reconocerlo.
  Un adjetivo puede ser modificador nominal, atributo o predicativo según la estructura.
  Fuente: [INTEF, atributo](https://descargas.intef.es/recursos_educativos/It_didac/Leng_ESO/3/10/02_atributo_cd_regimen/el_atributo.html).

Las fuentes fundamentan los criterios. No certifican el código ni aportan un listado
completo de valencias. Las tablas incluidas son una elaboración inicial y revisable.

## Decisiones de implementación

1. Conservar todas las lecturas morfológicas. La sintaxis propone una interpretación
   sin borrar la evidencia original.
2. Reconocer grupos y concordancia antes de asignar funciones. Se conservan los rangos
   del texto y, en predicados discontinuos, sus segmentos.
3. Usar construcciones verbales externas. No decidir CD, CI o régimen preguntando
   simplemente «qué» o «a quién», ni por una preposición aislada.
4. Marcar `no_resuelta` cuando las reglas no bastan. Una función propuesta incluye la
   regla aplicada; no significa certeza lingüística ni autorización para actuar.
5. Mantener separadas gramática común, vocabulario de empresa, intención y ejecución.
   La sintaxis no sabe que un gimnasio puede reservar máquinas ni envía mensajes.
6. Confirmaciones y contexto son datos aportados por el llamador. Un nombre coincidente
   en el catálogo o una frase gramatical no autoriza reservar, cobrar ni anular.

## Trabajo pendiente para próximas publicaciones

La corrección de #4 selecciona posesivos tónicos inmediatamente después de una
cópula o del verbo «tener» (tabla `funciones.posesivosPredicativos`), sin cruzar
puntuación. Evita inventar una oración con «miar» en «lo que tengas mío».
Conserva las lecturas morfológicas y los usos verbales independientes («yo mío»).
No resuelve de forma general todos los predicativos ni la coordinación; la
aplicación consumidora sigue siendo responsable de interpretar las intenciones.

- Corpus independiente con orden libre, coordinación, subordinación, negación,
  correferencia, elipsis, construcciones pronominales y mensajes reales anonimizados
  solo si se autorizan. Medir aciertos y errores por función, no solo pasar tests.
- Revisar variantes de valencia y distinguir argumentos de adjuntos con más evidencia.
- Revisar y ampliar el léxico nominal MCR y sus flexiones conservando procedencia y licencia. No incorporar el tesauro
  completo como si los sinónimos fueran intercambiables en cualquier contexto.
- Evaluar la compatibilidad de la API 1.0.5 frente a la nueva y preparar
  instrucciones de migración cuando corresponda.
- Revisar contenido de `npm pack`, licencia, autoría y metadatos. Publicar solo el
  paquete lingüístico y ejemplos ficticios, nunca ficheros de empresas o secretos.

Las 120 pruebas actuales, incluidas variaciones combinadas y entradas de
robustez, verifican comportamientos concretos. No miden una tasa de comprensión
universal ni sustituyen esa evaluación independiente.


## Reglas ampliadas de subordinación (1.3)

1. **Categoría y función son niveles distintos.** `como` puede corresponder al verbo
   comer o a un nexo. Las lecturas se mantienen en morfología; la construcción de la
   oración justifica la selección sintáctica. Un determinante y un núcleo nominal
   impiden interpretar automáticamente «las calles» como una conjugación de callar.
2. **Que completivo / relativo.** Una completiva ocupa un argumento seleccionado por
   el verbo; un relativo establece una dependencia con un antecedente y un argumento
   dentro de la relativa. El artículo no basta para decidir: «El que llueva…» puede
   nominalizar una oración impersonal. Fuente: https://www.rae.es/dpd/que (§1 y §2.1).
3. **Subordinación recursiva.** Cada nexo abre un ámbito con su propio verbo. Un nuevo
   predicado sin nexo puede cerrar ese ámbito y devolver el análisis a la matriz.
   Las comas ayudan a delimitar; no son por sí solas separadores de oraciones.
4. **Relativo a distancia.** Un relativo puede vincularse con un argumento de una
   completiva interior. Se comprueban las posiciones disponibles, la concordancia y
   los verbos puente; no se atraviesan indiscriminadamente interrogativas o adjuntos.
   Los candidatos múltiples se devuelven como ambiguos. La tabla de verbos puente es
   inicial: no cubre todas las restricciones semánticas o islas sintácticas.
5. **Si no significa siempre condición.** Con una matriz interrogativa puede proponer
   un argumento causal. La alternativa condicional se mantiene; resolver su intención
   discursiva requiere contexto. Fuente: https://www.rae.es/dpd/si (§1.1–1.3).
6. **Como modal / comparativo.** Se distingue de comer sin imponer una única lectura
   semántica donde ambas caben. Fuente: https://www.rae.es/dpd/como (§1.1).
7. **Modo y polaridad por cláusula.** Un imperativo afirmativo homógrafo de un presente
   no basta para etiquetar una orden. La negación y la subordinación excluyen esa
   lectura donde corresponde. Una forma de subjuntivo de 1.ª/3.ª persona no permite
   identificar por sí sola al sujeto: se conservan candidatos o se restringen por una
   dependencia relativa explícita. La referencia personal no se inventa.
8. **Límites visibles.** Los análisis complejos siguen marcados como parciales aunque
   se hayan construido sus dependencias. Incisos, nombres propios, ciertas
   coordinaciones y elipsis todavía producen errores en el corpus literario. Ni
   reconocer una palabra ni superar puntos de control equivale a comprender el texto.

El fichero `rules/gramatica.es.json` conserva inventarios y construcciones, y los
módulos `.js` aplican los algoritmos. Los textos de prueba no están en las reglas.
La extracción reproducible de MCR está en `tools/importar-mcr.js`; no hay entrenamiento
con conversaciones de clientes, llamadas a Groq ni cambios de datos de empresas.

## Construcciones complejas (1.4)

- **Auxiliares y ámbitos.** «Hubiera podido soportar» mantiene haber + participio
  (tiempo compuesto) y poder + infinitivo (modalidad). Una forma no personal puede
  encabezar una oración propia: «sin hacer ruido» o «tras comprobar que…». No se
  fabrica una conjugación finita para analizarla. «Se fue a dormir» admite una
  lectura de movimiento y finalidad; no se afirma automáticamente futuro.
  [UCM, perífrasis verbales](https://www.ucm.es/plataformaele/perifrasis-verbales).
- **Relativos con preposición.** El nexo «por lo que» puede introducir un relativo
  con antecedente explícito. La preposición se contrasta con la valencia del verbo;
  no se asigna el relativo como sujeto por estar delante del siguiente verbo.
- **Se y concordancia.** Una impersonal no tiene sujeto gramatical y lleva tercera
  persona singular. La pasiva refleja concuerda con un paciente nominal. Se separan
  ambas de los verbos pronominales y del se dativo. El singular sin a personal
  conserva una alternativa impersonal, también relevante para variación dialectal;
  no se usa la coincidencia singular como prueba excluyente. Una discordancia queda
  señalada, sin imponer concordancia ni convertirla en una orden de negocio.
  [RAE-ASALE, se](https://www.rae.es/dpd/se), apartados 1 y 2.
- **Absolutas y gerundios adjuntos.** Un participio absoluto concuerda con su sujeto
  propio. El gerundio compuesto no concuerda en género con el sujeto: habiendo
  llegado las clientas conserva llegado. La selección del sujeto del gerundio exige
  además un marco verbal compatible. «Habiendo firmado el contrato…» no convierte
  el contrato en sujeto; permanece CD y se registra una gerundial adjunta.
  [Universidad de Chile, participios atributivos y absolutos](https://www.revfono.uchile.cl/index.php/BDF/article/view/18779).
- **Sujetos pospuestos y control.** La concordancia ayuda a reconocer «los socios»
  tras decidieron cuando el complemento es una infinitiva. La referencia del sujeto
  de firmar apunta al sujeto de decidir; no contiene una identidad personal inventada.
  La tabla de control es parcial y no cubre causativas como dejar + infinitivo.
- **Adjunción ambigua.** Con un grupo preposicional adyacente a un grupo nominal,
  se conserva la alternativa de adjunción al nombre o al predicado. En «observó al
  sospechoso con unos prismáticos» no se identifica a su dueño ni se decide por
  cercanía quién compró los prismáticos. Los adjuntos de varias capas todavía
  pueden requerir más candidatos que los dos contemplados aquí.
- **Elipsis y secuencia.** Las matrices narrativas coordinadas o yuxtapuestas
  conservan sus sujetos omitidos. No se afirma que todos designen a la misma persona.
  Las comillas por sí solas señalan texto citado, no una intervención de un personaje.

La lista de tipos, locuciones, valencias y marcos está en `rules/gramatica.es.json`;
las categorías añadidas están en `diccionary/Complementos.json`. El algoritmo vive
en módulos comunes. Las cinco frases del usuario solo aparecen en las pruebas.
Estas reglas siguen siendo parciales: no resuelven todos los adjuntos, aposiciones,
causativas, elipsis, sentidos léxicos ni referencias discursivas. Se mantienen las
lecturas morfológicas originales aunque la sintaxis seleccione una de ellas.

## Relaciones léxicas (1.5)

El análisis semántico inicial consulta el tesauro después de analizar la frase.
Usa sus formas, lemas y selecciones de categoría; no altera la matriz morfológica
ni las funciones sintácticas. Anular/cancelar o lista/listado pueden aportar
candidatos útiles a un intérprete, pero sus operaciones y sentido deben contrastarse
con el contexto y los datos autorizados de la empresa.

Se conservan grupos y procedencia de RLA-ES. Cita puede aludir a un encuentro o a
una referencia bibliográfica. Servicio también ofrece grupos relacionados con
aseos; reservar no incluye en este recurso todos los sentidos que necesita un
negocio. Por ello no se selecciona el primer grupo, no se fusionan acepciones y no
se expanden sinónimos de sinónimos. Las anotaciones del recurso permanecen visibles.

Esta capa no flexiona sustituciones ni resuelve polisemia, negación o intención
mediante semejanza léxica. `semantica.aplicacionAutomatica` es siempre false y la
etapa contextual mantiene sus criterios previos. La carga local es opcional y
diferida. Las reglas de consulta residen en `rules/semantica.es.json`; las frases
de ejemplo pertenecen exclusivamente a documentación y pruebas.

Las equivalencias empresariales pertenecen a otro fichero, privado de cada empresa.
El administrador define términos, concepto y ámbito: crear/añadir pueden equivaler
para incorporar una línea, sin equivaler para dar de alta o asociar un cliente.
El contexto lo aporta el llamador, no se obtiene de una declaración del interlocutor.
La empresa debe coincidir y el ámbito ser explícito; en caso contrario no se aplican
las reglas. Un concepto propuesto mantiene sus pruebas léxicas y su cláusula, para
que el consumidor pueda contrastarlo con negación, modalidad, permisos y estado.

El fichero se relee por consulta; un perfil inválido falla explícitamente. El ejemplo
es ficticio y no se instala en empresas reales. Las reglas no se entrenan con mensajes,
no heredan equivalencias a través del tesauro y no seleccionan arbitrariamente entre
conceptos contradictorios: señalan `ambiguo`. La etapa `contextual()` sigue independiente.

## Ampliación externa del tesauro (1.6)

La interfaz directa recibe una matriz de entradas: `[{ crear: ['añadir', 'agregar'] }]`.
Cada clave se busca por forma o lema; cada lista aporta los sinónimos de esa entrada.
La selección de empresa, actividad y contexto se hace antes de llamar y fuera de esta
rutina. El cálculo léxico no exige identificadores de empresa ni conceptos de negocio.

Las ampliaciones son locales a la consulta y se distinguen de los grupos generales.
No se muta la entrada, no se escriben ficheros y no se contamina el tesauro común.
Se conservan las entradas repetidas como grupos separados, sin escoger un sentido.
No se deduce la relación inversa ni la transitiva. Negación, sintaxis e intención
permanecen intactas. El adaptador empresarial previo sigue siendo opcional y separado.

## Saludos y objetos homógrafos (issues #1 y #2)

Una interjección reconocida al inicio, seguida de un predicado, se registra en
`clausula.interjecciones` con su posición. Su posible lectura nominal no se usa
simultáneamente como sujeto. Un determinante («el hola») mantiene la construcción
nominal; no se descarta una palabra desconocida por parecer un saludo.

En una misma cláusula, un imperativo con enclítico seguido inmediatamente de un
grupo nominal que llega al final permite proponer ese grupo como objeto nominal
sin contar su homógrafo verbal como una segunda orden («dame trabajo»). Se conservan
las alternativas morfológicas; esta regla no basta para decidir CD/CI ni autoriza
ninguna operación. No atraviesa puntuación o coordinación, ni absorbe un segundo
predicado con complemento propio. Las construcciones fuera de ese patrón conservan
sus dudas: no se desactiva globalmente `varios_verbos_finitos`.

La cobertura es deliberadamente parcial. No se resuelven por esta regla todas las
peticiones sin enclítico, objetos con adjuntos, elipsis o dos órdenes yuxtapuestas
sin puntuación. Las regresiones prueban estos límites, no precisión universal.

Seguimiento: https://github.com/bbot-es/syntax-es.js/issues/1 y
https://github.com/bbot-es/syntax-es.js/issues/2.
