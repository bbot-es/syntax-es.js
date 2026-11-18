# Tesauro RLA-ES

Datos de sinónimos del proyecto [RLA-ES](https://github.com/sbosio/rla-es), revisión
`cf67981ae1b2b9c4dfdb20affbf6d3d6bbae0b1d`.
Recurso original: `sinonimos/palabras/th_es_v2.dat`.

Se conservan en esta carpeta:

- `th_es_v2.dat`: original sin cambios, codificación ISO8859-1.
- `thesaurus.es.json`: conversión UTF-8 con cabeceras y grupos conservados.
- `COPYING`: texto original de GNU LGPL 2.1.
- `LICENSE.md`: aviso de licencias del proyecto; especifica LGPL 2.1 para el tesauro.

SHA-256 del original:
`ee0b7ad7dfede636aa5d5509cbbcbab59bef4cb8cbdff01f9528b15bd139b889`.

La conversión realizada para este laboratorio no agrega sinónimos, no fusiona
acepciones ni modifica sus etiquetas. `tools/importar-tesauro.js` reproduce el JSON
a partir del original incluido, verificando su hash. Incluye 21.846 entradas y
44.406 grupos. Las categorías ausentes y anotaciones originales se conservan.

Estos datos se distribuyen bajo **LGPL 2.1**, separados del código MIT de
`syntax-es.js` y de los datos MCR bajo CC BY 3.0. El identificador compuesto de
`package.json` refleja los recursos incluidos; no atribuye la autoría del tesauro
al autor del motor. El paquete continúa privado y no se ha publicado en npm.

La lista ofrece relaciones léxicas candidatas. Puede contener sentidos antiguos,
relaciones aproximadas o errores; no garantiza sustituciones en contexto. No se
deducen cadenas de sinonimia ni equivalencias de operaciones de negocio.
