## Sin publicar — issues #1 y #2

- Interjecciones iniciales ante un predicado: conservar el saludo como evidencia
  discursiva y no usar su lectura nominal como sujeto simultáneo (#1).
- Imperativo con enclítico inmediatamente seguido de un grupo nominal final:
  no contar la lectura verbal homógrafa del objeto como otra orden (#2).
- Conservar lecturas morfológicas, posiciones, negación y delimitadores;
  añadir regresiones positivas y contraejemplos. Sin cambios de versión npm.

## 2.0.1 — 03-12-2026

- Metadatos de npm orientados a descubrir el paquete: descripción en inglés y
  castellano, y términos de búsqueda para español, corrección, gramática y PLN.
- Guía de contribución disponible en el repositorio público.
- Sin cambios en la API ni en el análisis lingüístico.

## 2.0.0 — 18-11-2026

- Primera edición estable de la nueva API independiente.
- Promueve íntegramente `2.0.0-beta.1` después de superar las 149 pruebas y la
  instalación limpia del paquete; no introduce cambios funcionales adicionales.
- Publicada en npm mediante el canal `latest`.

## 2.0.0-beta.1 — 18-11-2026

- Nuevo `.numeral()`: matriz de frases con cantidades, unidades y posiciones.
- Entrada ligera `numeral.js`, independiente de Alma y de modelos externos.
- Centralizada la interpretación antes alojada en pedidos: cardinales, fracciones
  exactas y conversiones con equivalencias aportadas por cada artículo.
- Límites comerciales siguen en Alma; los alias incompatibles conservan la duda.
- Primera candidata pública publicada en npm bajo el canal `next`.
- Historial original recuperado, metadatos dirigidos a GitLab y 149 pruebas superadas.
- Tarball verificado mediante instalación limpia, API principal y consola.

# 2.0.0-dev.1 · corrector castellano y librería independiente

- Cargador estándar de Node por defecto; `rqu` sigue siendo una opción explícita.
  El motor no consulta `process.app`.
- `.analizar(frase)` como alias compatible de `.analisis(frase)`.
- `.corrector('es', excepciones)` opcional, síncrono y encadenable, con nspell
  2.1.5 y dictionary-es 4.0.0. Diccionario y caché compartidos por proceso;
  excepciones aisladas por llamada.
- Original conservado, texto analizado y posiciones UTF-16 antes/después.
  Las dudas, palabras desconocidas y límites permanecen visibles. No se elige
  una alternativa ambigua ni se aprende de las frases de entrada.
- Corregir invalida los análisis anteriores. Repetir corrector recalcula desde
  el original; los selectores existentes siguen devolviendo matrices.
- Consola `syntax-es`, opciones `--corregir`, `--excepcion`, `--help` y `--version`.
- README con ejemplos ejecutables y guía de publicación separada.
- 140 pruebas, incluidas 20 nuevas de corrección, aislamiento, posiciones,
  autonomía y consola. Versión privada de desarrollo, no publicada en npm.

# 1.6.0-alma.1 · ampliación externa del tesauro

- `.sinonimos([{ crear: ['añadir', 'agregar'] }])`: matriz de palabras con sus
  sinónimos, aportada desde fuera en cada llamada. Ejemplo de entrada y salida en README.
- Coincidencia literal, por lema y por locución. Conserva la procedencia y las
  acepciones comunes; no genera relaciones inversas ni expansión transitiva.
- Ampliaciones aisladas por frase, sustituibles y sin mutar argumentos ni cachés.
- Motor genérico de coincidencias compartido con el adaptador empresarial opcional.
- 120 pruebas de regresión. Laboratorio privado, sin activación en conversaciones.

# 1.5.0-alma.1 · relaciones léxicas

- Etapa encadenable `semantico()` y selector `sinonimos(palabra?)`.
- Consulta por forma y lema, grupos separados, locuciones y procedencia.
- Categorías explícitas del tesauro contrastadas con la selección sintáctica;
  categorías ausentes conservadas como desconocidas, sin inventar desambiguación.
- RLA-ES: 21.846 entradas y 44.406 grupos, original LGPL 2.1, atribución y
  conversor reproducible incluidos; carga diferida y compartida, fichero sustituible.
- La expansión no es recursiva ni modifica la frase o la decisión de negocio.
- Equivalencias explícitas por empresa y ámbito; fichero editable que se relee en
  cada análisis semántico, sin reiniciar ni compartir perfiles entre empresas.
- Los conflictos y solapamientos de conceptos conservan candidatos y se marcan
  como ambiguos. No cambian intenciones ni ejecutan operaciones.
- Consola `--sinonimos` y `--semantica`. 112 pruebas de regresión.
- Laboratorio privado; sin publicación ni activación en conversaciones reales.

# 1.4.0-alma.1 · construcciones complejas

- Ámbitos no personales: infinitivas adjuntas, completivas de control, absolutas
  participiales y gerundiales con sujeto propio; gerundios adjuntos sin sujeto probado.
- Relativos preposicionales con antecedente y régimen; completivas con preposición;
  locuciones temporales completas. Combinaciones de auxiliares conservadas.
- Módulo independiente `lib/construcciones.js` para se, concordancia absoluta,
  control del sujeto, semicópulas, vínculos discursivos y alternativas de adjunción.
- Diferenciación propuesta entre se pronominal, impersonal y pasiva refleja.
  Se conserva la alternativa impersonal en construcciones transitivas singulares.
- Selección contextual de determinantes y adverbios, grupos nominales con
  demostrativos y cuantificadores, concordancia y atributos separados del sujeto.
- 94 pruebas: cinco frases nuevas, variantes, contraejemplos, posiciones, ausencia
  de ciclos y no ejecución. No es una medición de precisión lingüística universal.
- Continúa privado, sin publicación ni activación en Alma.

# 1.3.0-alma.1 · laboratorio de subordinación

- Selección contextual de categorías separada de las alternativas morfológicas.
- Dependencias entre matriz, completivas, relativas semilibres y con antecedente,
  condicionales/causales, interrogativas indirectas y modales; coordinación de completivas.
- Sujetos relativos y huecos argumentales a través de completivas con verbos puente.
- Ámbito de la negación y exclusión del imperativo afirmativo en negativas/subordinadas.
- MCR: 38.323 lemas nominales con atribución CC BY 3.0, revisión y checksum fijados;
  flexiones regulares identificadas como hipótesis, sin inventar el género.
- Se conserva `no_determinado` cuando el léxico impide establecer el sujeto.
- 79 pruebas de regresión; las nuevas incluyen variantes, contraejemplos, índices,
  serialización, anidamiento y entradas incompletas. Evaluación literaria separada.
- Sigue privado y sin activar en Alma. El análisis sigue siendo parcial.

# Cambios

## 1.2.0-alma.1 · laboratorio privado

- Objeto independiente por frase y API encadenable, con selectores de arrays.
- Gramática del castellano en JSON: grupos verbales, concordancia, sujeto y predicado.
- Módulo de funciones sintácticas con hipótesis y evidencia para CD, CI, régimen,
  atributo, predicativo, pasiva, complementos nominales y circunstanciales.
- Participios flexionados, posesivos tónicos y vocabulario nominal ampliado.
- Perfil contextual externo, catálogo autorizado, fechas/horas y memoria aislada
  por empresa e interlocutor. Nunca ejecuta operaciones ni llama a Groq.
- Consola con sintaxis, selectores y escenario ficticio de varios turnos.
- 60 pruebas de regresión, incluidas variaciones gramaticales y pruebas de robustez.
- Alcance parcial y cambios incompatibles documentados; sin publicación en npm
  ni activación en las conversaciones de Alma.

## 1.1.0-alma.1 · edición privada

- Se mantiene el acceso `analisis(texto).morfologico()` y se añade una salida
  detallada con alternativas, lemas, rasgos y posiciones.
- Diccionarios Latin-1 convertidos a UTF-8. Eliminadas tres filas `#¡REF!` del
  inventario de adjetivos B: eran errores de hoja de cálculo, no palabras.
- Corregida la consulta de adverbios; ya no consulta el inventario de adjetivos.
- Las conjunciones correlativas no ejecutan la rutina antigua que fallaba con
  `_r is not defined` en «ni hoy ni mañana».
- Se conservan tildes, ñ y texto original. La coincidencia tolerante es explícita.
- La búsqueda verbal conserva todos los lemas que comparten raíz, incluye
  infinitivos y formas irregulares y diferencia gerundio de participio.
- Se reconocen enclíticos en infinitivo, gerundio e imperativo, incluidos casos
  habituales de pérdida de s/d. No se presupone una cobertura completa.
- Se conservan lecturas múltiples; los nombres desconocidos ya no se clasifican
  por su mera posición detrás de otra palabra.
- Complementos léxicos explícitos y léxico por instancia, aislado entre empresas.
- Paradigmas compartidos y caché acotada; sin lectura de ficheros por cada palabra.
- Sin mutaciones de prototipos ni dependencias de npm adicionales para el motor.
- Consola, corpus de regresión y medición aislada sin datos de clientes ni red.

La edición original 1.0.5 permanece disponible en la instalación global para
comparar resultados. Esta edición no cambia las conversaciones activas ni publica
nada en el registro de npm.

- Corrección: preservar pronombres enclíticos reconocidos por morfología y calcular su acentuación antes de sugerir otras palabras.
