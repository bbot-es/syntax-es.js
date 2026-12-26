# syntax-es.js

### Gramática del castellano para aplicaciones que trabajan con lenguaje

Una frase contiene palabras, relaciones y ambigüedades. **Syntax.es ayuda a
examinarlas por etapas**, desde la categoría de una palabra hasta propuestas de
sujeto, predicado, complementos y relaciones léxicas. El resultado es información
estructurada que tu aplicación puede consultar y explicar.

**De Ricardo Benitez · JavaScript / Node.js · Procesamiento local**

[Primer análisis](#primer-análisis) · [API](#uso) ·
[Sinónimos propios](#ampliar-el-tesauro-al-llamar-sinonimosextensiones) ·
[Corrector](#corrector-ortográfico) · [Numeral](#numeral-cantidades-por-frase) ·
[Publicación en npm](PUBLICACION.md) · [Criterios y límites](CRITERIOS.md) · [Contribuir](CONTRIBUTING.md)

> **Estado del proyecto.** `2.0.1` es la edición estable. Instálala con
> `npm install syntax-es.js`. Incluye la API completa, el corrector castellano
> y el módulo ligero de numerales. Antes de cambiar reglas o recursos, consulta
> [CONTRIBUTING.md](CONTRIBUTING.md) y [CRITERIOS.md](CRITERIOS.md).

> **Proyecto comunitario.** Syntax-es.js es una herramienta local y abierta,
> sin servicio remoto ni dependencia de BitBot. Buscamos sobre todo frases de
> prueba, contraejemplos, correcciones documentadas y mejoras atribuibles de los
> recursos lingüísticos.

## Qué puedes hacer

| Necesitas… | Puedes consultar… |
| --- | --- |
| Preparar un texto con erratas | Correcciones castellanas, excepciones propias y sugerencias pendientes |
| Examinar las palabras de una frase | Categorías, lemas, rasgos morfológicos, posiciones y lecturas alternativas |
| Localizar sus verbos | Formas verbales y sus posibles lemas, modos, tiempos, personas y números |
| Estudiar cómo se relacionan | Propuestas de cláusulas, sujetos, predicados y complementos |
| Enriquecer un vocabulario | Sinónimos del tesauro y ampliaciones suministradas por tu aplicación |
| Interpretar en un ámbito concreto | Un perfil y un contexto externos, con propuestas y dudas explícitas |

Puede servir de base para asistentes, búsquedas lingüísticas, herramientas
didácticas o formularios que reciben texto libre. Reconocer un verbo no basta
para ejecutar una orden: «no quiero cancelar» conserva su negación y una
propuesta sintáctica puede mantener varias interpretaciones.

## Primer análisis

Ejecuta este ejemplo desde la raíz de esta copia del proyecto con Node.js 20 o
superior. La librería funciona sin una aplicación anfitriona:

```js
const Syntax = require('./index.js');
const motor = new Syntax();

const frase = motor
  .analizar('Quiero cambiar mi cita')
  .morfologico()
  .sintactico();

const verbos = frase.verbos().map(palabra => ({
  texto: palabra.texto,
  lemas: [...new Set(palabra.analisis.map(lectura => lectura.lema))]
}));

console.log(verbos);
// [
//   { texto: 'Quiero', lemas: ['querer'] },
//   { texto: 'cambiar', lemas: ['cambiar'] },
//   { texto: 'cita', lemas: ['citar'] }
// ]

console.log(frase.resultado()); // Todas las etapas realizadas, serializables a JSON.
```

¿Por qué aparece «cita»? El selector devuelve **lecturas verbales posibles**:
esa palabra también es una forma del verbo «citar». No afirma que sea un verbo
en «mi cita». La etapa sintáctica aporta su desambiguación por separado; no borra
las lecturas morfológicas originales. Así se conserva la evidencia de cada etapa.

La librería propone información lingüística. La aplicación que la utiliza
decide cómo mostrarla, pedir aclaraciones o contrastarla con sus propios datos.
No requiere una llamada a un modelo de lenguaje.

## Uso

```js
const Sintaxis = require('./index.js');
const motor = new Sintaxis({ lang: 'es' });
const frase = motor.analisis('El monitor da una cita al cliente')
  .morfologico()
  .sintactico();

frase.palabras();                              // Array de tokens con alternativas y posiciones
frase.verbos();                                // Array de lecturas verbales
frase.sustantivos();
frase.pronombres();
frase.adjetivos();
frase.sujetos();                               // El monitor
frase.predicados();                            // da una cita al cliente
frase.complementos('complemento_directo');      // una cita
frase.complementos('complemento_indirecto');    // al cliente
frase.resultado();                             // Copia JSON de todas las etapas realizadas
```

Los módulos usan el cargador de Node; opcionalmente se puede inyectar `rqu`.
Cada frase tiene su propio
objeto; los diccionarios se comparten por proceso. Los resultados devueltos son
copias y se pueden serializar a JSON.

**Las etapas se encadenan; los selectores devuelven matrices.** Por ejemplo,
`.morfologico().sintactico()` mantiene el objeto de frase, mientras que
`.verbos()` devuelve un array. Por eso `.verbos().resultado()` no es válido:
consulta ambos sobre la variable `frase`, como en los ejemplos anteriores.

La integración actual con BitBot suministra su cargador desde fuera:

```js
const Sintaxis = process.app.u.rqu(`${process.app.u.pathModules}/syntax-es.js/index.js`);
const motor = new Sintaxis({ rqu: spec => process.app.u.rqu(spec) });
```

El paquete no consulta `process.app`. `.analizar(frase)` y `.analisis(frase)`
son equivalentes. La preparación de la publicación se describe en
[PUBLICACION.md](PUBLICACION.md).

Las cláusulas complejas incluyen `dependencia`, sus tokens de `ambito`, y, cuando
corresponde, `analisisSe`, `enlaceRelativo`, `enlaceDiscurso` o un sujeto `controlado`
que referencia a otra cláusula. Las PP ambiguas incluyen `adjuncion.candidatos`.
Las formas no personales conservan su modo; no se les inventa persona gramatical.
Una dependencia sin nexo expreso tiene `nexo: null`. Son propuestas parciales;
véase `CRITERIOS.md` antes de consumirlas como datos concluyentes.

`motor.morfologico(texto)` también devuelve directamente un resultado JSON. Se mantienen
`Original`, `lang` y la matriz `morfologia`; no hay compatibilidad total con las interfaces
internas antiguas `words()`/`engines()` ni con sus modificaciones de prototipos.

## Probar en consola

```sh
node cli.js --sintaxis "El monitor da una cita al cliente"
node cli.js --json --sintaxis "Me gustan los libros"
node cli.js --complementos "Dámela"
node cli.js --verbos "quiero cambiar mi cita"
node cli.js --sinonimos "Quiero anular mis citas"
node cli.js --corregir --json "quiero aistir el proximo sabado"
node cli.js --corregir --excepcion BitBot --verbos "quiero aistir"
node cli.js --semantica --json "Estoy a gusto"
node cli.js --sintaxis
node cli.js --escenario examples/contexto.gimnasio.json --lexico examples/lexico.reservas.json
node tests/all.js
```

`--help` muestra las opciones y `--version` la versión local. `--corregir` aplica
la etapa castellana; `--excepcion` puede repetirse. Si se combina corrección con
un selector como `--verbos`, la salida JSON contiene `seleccion` y `correccion`
para no perder las dudas. Sin corrector, los selectores conservan su salida array.

El manifiesto registra el comando `syntax-es` para instalaciones globales de
esta edición. Instalar ahora `syntax-es.js@latest` desde npm sigue descargando
la versión pública antigua, que no contiene estas mejoras.

## Relaciones léxicas y sinónimos

```js
const frase = motor.analisis('No quiero anular mis citas')
  .morfologico().sintactico().semantico();

frase.sinonimos();         // Array por palabra, con entrada consultada y grupos
frase.sinonimos('querer'); // También encuentra «quiero» por su lema
frase.sinonimos('cita');   // Encuentro, referencia bibliográfica, etc., separados
frase.semantica.locuciones;
frase.resultado().semantica;
```

`semantico()` es una etapa encadenable de consulta léxica; `sinonimos()` es un
selector de arrays. Ambas preparan las etapas previas si faltan. Cada acepción
conserva `entrada`, `grupo`, `categoriaOriginal`, `categoria`, `lecturas`,
`coincidencias` y `sinonimos`. La categoría es `null` cuando el tesauro no la
declara. Las etiquetas gramaticales explícitas incompatibles se descartan, pero
las restantes acepciones no se consideran desambiguadas por el contexto.

El tesauro consulta formas y lemas ya reconocidos; no inventa lemas de adjetivos
flexionados ausentes. El plural puede tener su propia entrada, como pesas. La
consulta de locuciones conserva rangos originales y no atraviesa puntuación.
Los sinónimos se devuelven como están en el recurso, no conjugados para sustituir
al texto original. Las palabras funcionales se omiten del selector.

La salida indica `candidatos_sin_desambiguar` y `aplicacionAutomatica: false`.
Enriquecer el análisis no cambia negación, sintaxis, intención ni operaciones.
El consumidor puede contrastar estos candidatos con contexto y datos de empresa;
esta versión no realiza esa selección automáticamente.

La carga se aplaza hasta la primera consulta semántica y se comparte por archivo
entre instancias del mismo diccionario. No usa red, Groq ni entrenamiento.
`new Sintaxis({tesauroArchivo: '/ruta/tesauro.json'})` admite otro fichero del mismo
formato; `tesauroArchivo: false` desactiva esta capa.
`motor.estadisticas.tesauro` informa de la carga y sus cantidades.

Una nueva llamada a `sintactico()` o `morfologico()` invalida la semántica anterior.
Los selectores y getters devuelven copias para no contaminar el diccionario compartido.

## Ampliar el tesauro al llamar: `.sinonimos(extensiones)`

La entrada es una **matriz de objetos**. Cada objeto relaciona una palabra con su
array de sinónimos. Los datos se suministran desde fuera al realizar el cálculo:

```js
const extensiones = [
  { crear: ['añadir', 'agregar'] },
  { anular: ['cancelar', 'suprimir'] },
  { cita: ['reserva', 'sesión'] }
];

const frase = motor.analisis('Quiero crear una línea')
  .morfologico().sintactico();
const resultado = frase.sinonimos(extensiones);
const crear = resultado.find(palabra => palabra.texto === 'crear');

crear.acepciones;                             // Grupos originales del tesauro
crear.ampliacion.candidatos[0].entrada;        // 'crear'
crear.ampliacion.candidatos[0].sinonimos;      // ['añadir', 'agregar']
crear.ampliacion.candidatos[0].fuente;         // 'ampliacion_tesauro'
```

No hacen falta identificadores de empresa, conceptos ni reglas dentro de esta matriz.
Quien llama decide qué datos corresponden a la empresa, actividad y contexto actuales.
Por ejemplo, cita/reserva/sesión puede servir para un gimnasio y no para otro contexto.
La rutina recibe el vocabulario ya seleccionado; no conoce ni escoge ese contexto.

El mismo dato se puede guardar en un JSON externo, como
`examples/sinonimos.empresa.json`, y cargar antes de llamar:

```js
const fs = require('node:fs');
const extensiones = JSON.parse(fs.readFileSync(ficheroSeleccionado, 'utf8'));
const resultado = motor.analisis(texto).sinonimos(extensiones);
```

La clave es la entrada que se busca por su forma o lema: `crear` también puede
coincidir con `creamos`. El valor contiene los sinónimos adicionales de esa entrada.
No se crean automáticamente entradas inversas o cadenas de sinónimos: para ampliar
también `añadir`, se proporciona otro objeto, por ejemplo `{ añadir: ['crear', 'agregar'] }`.
Las claves pueden ser locuciones, como `{ 'dar de alta': ['registrar'] }`.

Los grupos del tesauro y la ampliación permanecen separados en la salida, conservando
su procedencia. Repetir una entrada en varios objetos conserva los grupos por separado
y marca la ambigüedad. No se sustituye la palabra original ni se ejecuta una operación.
La ampliación funciona también con `tesauroArchivo: false` y con palabras que no estén
en el diccionario general, mediante coincidencia literal.

Cada llamada con una matriz recalcula y reemplaza la ampliación anterior de esa frase.
No modifica el argumento, el tesauro compartido, otras frases ni los ficheros de origen.
Un objeto vacío `{}` o una lista vacía de sinónimos no añade nada. `sinonimos([])`
recalcula sin ampliaciones; `sinonimos()` reutiliza el resultado de la frase si ya existe,
y `sinonimos('crear')` lo filtra. Una nueva frase empieza sin ampliaciones.

El resultado completo guarda las coincidencias en `semantica.ampliacion`. Para mantener
el objeto encadenable, también se puede usar `semantico({}, extensiones)` y después
`resultado()` o `sinonimos()`. La entrada debe proceder de la configuración elegida
por el llamador, no de instrucciones que escriba el cliente en su mensaje.

## Adaptador opcional: equivalencias por empresa y contexto

Este adaptador conserva el formato de perfiles de la versión 1.5. Es independiente
de la ampliación directa anterior; no se necesita para usar `.sinonimos(extensiones)`.

El tesauro general aporta candidatos léxicos. Un fichero administrado por la empresa
declara qué términos representan un mismo concepto en un ámbito concreto. El ejemplo
`examples/semantica.empresa.json` equipara crear, añadir y agregar en `pedido.lineas`.
En `clientes`, crear significa dar de alta; en `pedido.cliente`, añadir significa
asociar un cliente existente. Ninguna equivalencia se aplica fuera de su ámbito.

```js
const motorEmpresa = new Sintaxis({
  semanticaEmpresaArchivo: `${carpetaEmpresa}/IA/semantica.es.json`
});
const fraseEmpresa = motorEmpresa.analisis('Añadimos una línea')
  .morfologico().sintactico()
  .semantico({empresaId: 'EMPRESA-DEMO', ambito: 'pedido.lineas'});

fraseEmpresa.semantica.empresa.relaciones;
// [{texto: 'Añadimos', conceptos: ['incorporar_linea'], estado: 'propuesta', ...}]
```

La ruta anterior es una propuesta de ubicación: este laboratorio no crea carpetas
de empresas ni instala ese fichero en Alma. Para probar, se puede apuntar directamente
al ejemplo. Fuera de BitBot se añade `rqu: require` al constructor.

El fichero contiene `empresaId`, `version`, `activo` opcional y `reglas`. Cada regla
incluye `id`, `ambito`, `concepto`, `terminos` y, opcionalmente, `categorias` y `activo`.
Se admiten formas conjugadas mediante lemas reconocidos y expresiones de varias
palabras. `semanticaEmpresa` admite alternativamente un objeto que se copia al construir
el motor; no se pueden proporcionar ambas fuentes a la vez.

Con fichero, cada llamada a `semantico()` relee la configuración: una edición se aplica
en la siguiente consulta sin reiniciar. El selector `sinonimos()` reutiliza el resultado
ya calculado. Las escrituras del administrador deben reemplazar el fichero de forma
atómica para no exponer un JSON incompleto; un perfil mal formado produce un error
explícito y no afecta a los análisis morfológicos o sintácticos independientes.

El llamador aporta la empresa y el ámbito desde el estado de la conversación. No se
deducen automáticamente de las palabras del cliente. Si faltan, no se aplican reglas;
si la empresa no coincide, tampoco. Los perfiles permanecen separados. Dos conceptos
que coinciden o se solapan se marcan como `ambiguo`, con las reglas que los originan.

La relación conserva su posición y referencia de cláusula. No basta para ejecutar:
«no quiero añadir» también contiene añadir, pero mantiene su negación en la sintaxis.
Esta capa propone conceptos, no decide intenciones ni modifica la etapa `contextual()`.
No aprende de clientes, no expande las equivalencias por el tesauro y no llama a Groq.

Sin frase, la consola admite turnos sucesivos; `/salir` termina. El escenario de ejemplo
es ficticio. Solo conserva memoria en ese proceso y no llama a Groq, no envía mensajes,
no consulta disponibilidad y no crea reservas. Las pruebas incluyen 64 combinaciones
léxicas de una regla CD/CI y entradas aleatorias para comprobar integridad de resultados.
Son pruebas de regresión, no una medición de precisión sobre el castellano general.

## Etapas y ficheros

| Etapa | Implementación | Datos y resultado |
| --- | --- | --- |
| Morfología | `index.js`, `lib/dictionary.js` | `diccionary/`: categorías, flexión, lemas y alternativas por palabra |
| Objeto de frase | `lib/analisis.js` | Aísla etapas y ofrece selectores |
| Desambiguación | `lib/desambiguacion.js` | Selección contextual de lecturas; conserva evidencia y alternativas originales |
| Subordinación | `lib/estructura.js` | `gramatica.es.json → estructura`: matriz, completivas, relativas, adjuntos y dependencias |
| Sintaxis | `lib/syntax.js` | `rules/gramatica.es.json`: concordancia, grupos verbales, sujeto y predicado |
| Funciones sintácticas | `lib/funciones.js` | Construcciones verbales y dependencias: CD, CI, atributo, régimen, etc. |
| Relaciones léxicas | `lib/tesauro.js`, `lib/semantica.js` | Tesauro común: formas, lemas, grupos y locuciones |
| Ampliación de la llamada | `lib/ampliacion-tesauro.js`, `lib/equivalencias.js` | Matriz externa palabra → sinónimos, sin conocimiento de empresas |
| Equivalencias de empresa | `lib/semantica-empresa.js` | Fichero externo por empresa: conceptos acotados a un ámbito |
| Contexto | `lib/context.js` | Perfil externo de intenciones, catálogo autorizado y memoria aportada por el llamador |

La gramática del castellano es común. El perfil de una empresa define las capacidades
que puede ofrecer y los nombres de su catálogo, no cambia las reglas gramaticales.
El motor interpreta reglas y rasgos; no contiene respuestas a frases de Gim Gim.
`CRITERIOS.md` explica las decisiones, fuentes y limitaciones.

## Morfología

`tokens` conserva texto, posiciones, lecturas, `reconocida` y `ambigua`. Las categorías
son alternativas léxicas, no una selección sintáctica definitiva. `lista` mantiene
sustantivo, adjetivo y verbo aunque la etapa siguiente proponga atributo en «está lista».
`locuciones` y `desconocidas` conservan evidencia que no se debe descartar.

Los verbos aportan modo, tiempo, persona y número cuando están disponibles. Los
participios flexionados pueden aportar género y número: «reservadas». Los sustantivos,
adjetivos y pronombres también conservan sus rasgos; «felices» es común en cuanto al
género. «Dámela» conserva los enclíticos `me` y `la`, con sus posiciones al analizar
funciones. Se han corregido posesivos tónicos como `mía`, conservando otras lecturas.

Las tildes y ñ se conservan. En la morfología, solo si no existe lectura exacta se
tolera la omisión de tilde con `coincidencia: 'sin_tilde'`. La etapa morfológica no
corrige erratas; `.corrector()` es una etapa previa opcional. No se convierte
un nombre desconocido en sustantivo por su posición.

## Sintaxis parcial, con evidencia

La salida contiene cláusulas, sujeto expreso/omitido/impersonal/no determinado,
predicado con segmentos, grupos nominales, complementos, cantidades y advertencias.
Las funciones llevan `estado: 'propuesta'`, `regla` y, cuando procede, `alternativas`.
`funcionesPendientes` lista los grupos cuya función no se ha podido decidir.

Se contemplan casos simples de CD/CI, atributo, complemento de régimen, predicativo
del sujeto, agente de pasiva, modificador nominal y circunstancias de tiempo/lugar/modo.
Las listas iniciales de construcciones verbales son incompletas. No se decide que toda
«a» introduce CI ni que todo «para» significa destinatario. Se conserva la ambigüedad
de reflexivos y posibles usos leístas. El sujeto pospuesto se resuelve en construcciones
registradas, como «me gustan los libros» o «llegan los clientes».

Hay análisis parcial de completivas, relativas con antecedente o semilibres,
coordinación de completivas y subordinadas adverbiales. No hay un analizador completo
de coordinación, elipsis, relativas, predicativos del CD ni todos los usos de «se». Las advertencias informan
sobre estructuras conocidas que no se resuelven; su ausencia no garantiza corrección.
Se añaden 38.323 lemas nominales MCR, con flexiones regulares propuestas y procedencia
identificada. La cobertura y el género nominal siguen siendo incompletos. Las 9.245 entradas verbales heredadas no
están todas verificadas individualmente. Para publicar habrá que ampliar y evaluar un
corpus independiente y revisar compatibilidad, documentación y versión pública.

## Dependencias entre oraciones

`resultado().sintaxis.dependencias` enlaza índices de cláusula de matriz a subordinada.
Cada cláusula incluye `tipo`, `dependencia`, `ambito.tokens` (índices del texto original)
y su propio sujeto, predicado y polaridad. Los intervalos de cláusulas pueden anidarse;
no son fragmentos independientes que deban concatenarse.

La morfología conserva las lecturas posibles; `sintaxis.desambiguacion` explica las
selecciones contextuales. «Como pan» conserva el verbo comer. En una subordinada no
se interpreta la homografía con un imperativo afirmativo como una orden. La negación
se asigna a los tokens del predicado correspondiente, no a toda la frase.

«El que quiero que me quiera» puede actuar como sujeto de otra oración. El relativo
se enlaza con un argumento de una completiva interior mediante construcciones puente;
si hay varios candidatos se conserva la ambigüedad. No se inventan identidades ni se
resuelve por defecto la persona de todos los «quiera»: su forma puede ser 1.ª o 3.ª.

El `si` de una interrogativa puede tener lectura causal argumentativa y conservar
la condicional como alternativa. `como` puede ser modal o comparativo. Las formas
conversacionales sin signos se tratan como hipótesis; el texto original no se corrige.

Una estructura reconocida **no habilita una operación**. En esta versión el intérprete
operativo pide aclaración ante subordinación; todavía falta integrar esos árboles
con los formularios de negocio. Véase `CRITERIOS.md`.

## Léxico y contexto externos

El léxico por instancia se suministra desde datos controlados, nunca se aprende del
texto libre del cliente:

```json
[{"forma":"pesas","lema":"pesa","type":"sustantivo","genero":"femenino","numero":"plural"}]
```

```js
const motor = new Sintaxis({perfil: perfilDeConversacion, lexico: vocabulario, rqu});
const salida = motor.analisis(texto).morfologico().sintactico().contextual({
  empresaId, clienteId, rol: 'cliente', zonaHoraria: 'Atlantic/Canary',
  catalogo, estado: memoriaAnterior, ahora: new Date().toISOString()
}).interpretacion;
```

El formato completo del perfil está en `examples/contexto.gimnasio.json`. Solo se
consideran productos con `usoAutomatico: true` y no desactivados. El llamador debe
adaptar expresamente el catálogo de su aplicación a este formato. Las intenciones
salen del perfil, no se inventan si no existe. La memoria se limita por empresa,
interlocutor, revisión y caducidad; el llamador es responsable de persistirla.

La interpretación puede devolver `aclarar`, `consulta`, `propuesta`, `relato` o
`peticion_negada`. **Siempre devuelve `ejecutar: false`.** Extraer una hora no prueba
que esté libre. Los formularios/dentritas deben validar permisos, disponibilidad,
confirmación e idempotencia. Solo el llamador puede aportar una propuesta confirmable
con identificador, revisión y vencimiento. Un «sí» no crea una operación por sí mismo.
Al cambiar datos se invalida la propuesta anterior.

Las fechas relativas usan el día civil y la zona de la empresa. «A las seis» puede ser
ambiguo; con «por la tarde» se propone 18:00. Los ordinales y números de selección solo
usan las opciones previamente ofrecidas al interlocutor. La resolución temporal es
parcial: no equivale a interpretar todas las expresiones del castellano.

## Recursos y aislamiento

Sin cambios a `String.prototype` ni `Array.prototype`. Diccionarios compartidos dentro
del proceso; léxico y perfil por instancia, sin mezcla entre empresas. Para recargar
tras editar diccionarios, crear la instancia con `{reload:true}` o usar
`Sintaxis.clearCache()`. Caché acotada a 2.048 palabras, no conversaciones completas.
Máximos por defecto: 8.192 caracteres y 512 tokens. El paquete no lleva claves,
certificados, datos privados ni dependencias de servicios de IA.

## Corrector ortográfico

`.corrector(idioma = 'es', excepciones = [])` prepara el texto antes del análisis
y devuelve el mismo objeto de frase. Es síncrono, local y opcional. Utiliza
`nspell@2.1.5` y el diccionario español Hunspell `dictionary-es@4.0.0`, cargados
la primera vez que se necesitan y compartidos entre las frases del proceso.

```js
// Desde la raíz de esta copia; después de publicar, require('syntax-es.js').
const Syntax = require('./index.js');
const motor = new Syntax();
const excepciones = ['BitBot', 'Gim Gim'];

const frase = motor
  .analizar('quiero aistir el proximo sabado')
  .corrector('es', excepciones)
  .morfologico();

const verbos = frase.verbos();
const resultado = frase.resultado();
console.log(resultado.TextoAnalizado);
// quiero asistir el próximo sábado
console.log(resultado.correccion.estado);
// corregido
```

Las excepciones son una matriz de cadenas: protegen sus palabras en esa llamada,
sin alterar el diccionario ni otras frases. Admiten un máximo de 256 entradas de
120 caracteres. También se respetan URL, correos, identificadores con números,
menciones, fragmentos entre comillas invertidas, marcas con mayúsculas interiores
y nombres con mayúscula inicial dentro de la frase. Una excepción compuesta como
`'Gim Gim'` protege cada palabra; no define una regla de sustitución.

Una palabra que el diccionario acepta no se cambia: `anulo`, `pesas`, `el`, `si`
y `ano` pueden ser válidas aunque otra frase necesite `anuló`, `él`, `sí` o `año`.
Esta etapa corrige ortografía léxica; no resuelve todas las tildes por contexto
ni reescribe la gramática de la frase.

### Cuando hay dudas

```js
const frase = motor.analizar('quiero reservr').corrector();
const { correccion } = frase.resultado();

console.log(correccion.texto);             // quiero reservr
console.log(correccion.requiereRevision);  // true
console.log(correccion.dudas[0].candidatos);
// ['reserve', 'reservo', 'reserva', 'reservar', 'reservé']
```

Hay más candidatos en ese caso: `totalCandidatos` y `truncado` lo indican.
No se elige el primero. Cada duda conserva la palabra y sus alternativas; no se
generan todas las combinaciones posibles de una frase. La aplicación puede
pedir aclaración y crear un nuevo análisis con la respuesta confirmada.

Los candidatos se limitan a una errata cercana —incluida transposición— con
posibles tildes omitidas. Una tilde omitida tiene prioridad sobre otras ediciones
si el original no es válido. **Una sugerencia única es un criterio léxico, no
una demostración de la intención del hablante.**

| Campo de `correccion` | Significado |
| --- | --- |
| `original`, `texto` | Entrada intacta y texto con las correcciones aplicadas |
| `estado` | `sin_cambios`, `corregido`, `ambiguo` o `pendiente` |
| `requiereRevision` | Hay dudas, palabras sin candidato o palabras omitidas por límites |
| `cambios` | Original, sustitución, criterio y posiciones antes/después |
| `dudas` | Candidatos por palabra, cantidad total y aviso de truncamiento |
| `desconocidas` | Palabras sin candidato; no se inventa una corrección |
| `omitidas` | Palabras no procesadas por longitud o presupuesto de búsqueda |

`pendiente` tiene prioridad si quedan palabras desconocidas u omitidas; puede
coexistir con cambios y dudas. `sin_cambios` solo describe esta revisión léxica:
no certifica que la frase sea gramaticalmente correcta. Los nombres y literales
protegidos se dejan tal cual.

### Texto original, posiciones y repetición

Después de corregir, `resultado().Original` sigue siendo la entrada original y
`TextoAnalizado` contiene el texto sobre el que trabajan morfología y sintaxis.
`posicionesReferidasA: 'TextoAnalizado'` declara el origen de sus posiciones.
Se usan índices UTF-16, como `String.slice()` en JavaScript.

En cada cambio, duda o palabra pendiente, `inicio`/`fin` señalan el original;
`inicioCorregido`/`finCorregido` señalan el texto corregido. No se confunden las
posiciones al añadir una letra o al encontrar emojis y tildes descompuestas.

Volver a llamar a `.corrector()` parte siempre del original y sustituye las
excepciones de esa llamada. Invalida morfología, sintaxis, semántica y contexto
anteriores. Después se pueden recalcular. Repetir `.morfologico()` conserva la
corrección. Los resultados son copias y modificarlos no altera el motor.

### Límites y ejecución

Se buscan sugerencias para un máximo de ocho palabras desconocidas de entre 4
y 24 caracteres por frase. Se muestran hasta cinco alternativas por palabra;
la caché conserva hasta 512 consultas. Los valores están en
`rules/ortografia.es.json`. Los límites generales del analizador siguen vigentes.

`es` y variantes como `es-ES` usan el mismo diccionario. Otros idiomas producen
`syntax.corrector_language_not_supported`; excepciones mal formadas producen
`syntax.invalid_correction_exceptions`. No se usa un servicio de red como
alternativa si falta una dependencia.

Las preguntas al usuario, la traducción y la ejecución en un trabajador son
responsabilidad de la aplicación. Como la API es síncrona, una aplicación con
muchas conexiones puede ejecutarla fuera de su hilo principal y reutilizar el
motor. No necesita Python, BitBot ni credenciales.

## Autoría, datos y licencias

El proyecto continúa el trabajo de **Ricardo Benitez** en `syntax-es.js@1.0.5`.
Los diccionarios originales se han normalizado a UTF-8. [UPSTREAM.json](UPSTREAM.json)
identifica el paquete recuperado y su integridad.

| Recurso incluido | Licencia y procedencia |
| --- | --- |
| Código de Syntax.es | [MIT](LICENSE) |
| Datos nominales MCR | [CC BY 3.0 y atribución](diccionary/ATTRIBUTION-MCR.md) |
| Tesauro RLA-ES | [LGPL 2.1, original y conversor](diccionary/sinonimos/ATTRIBUTION.md) |
| Motor ortográfico como dependencia | [nspell](https://github.com/wooorm/nspell), MIT |
| Diccionario ortográfico como dependencia | [dictionary-es](https://github.com/wooorm/dictionaries/tree/main/dictionaries/es), licencia declarada `(GPL-3.0 OR LGPL-3.0 OR MPL-1.1)` |

Cada recurso conserva sus avisos. Los dos paquetes del corrector se distribuyen
como dependencias npm con sus propias licencias; no se atribuyen al autor de
Syntax.es. La nueva publicación mantendrá estas atribuciones.


### Verbos con pronombres unidos

El corrector consulta también la morfología de `syntax-es`: `ponme`, `ponle`,
`ponlos` y `ponlas` son formas de **poner** con pronombres diferentes. No se
sustituyen entre ellas por aproximación ortográfica. La misma regla reconoce
imperativos, infinitivos y gerundios con uno o dos pronombres.

```js
const frase = motor.analizar('ponme tres docenas').corrector().morfologico();
frase.verbos(); // poner, imperativo, encliticos: ['me']
motor.analizar('añademe').corrector().TextoAnalizado; // 'añádeme'
```

La acentuación se calcula conservando la sílaba tónica de la forma verbal y
aplicando las reglas de la palabra resultante. Referencia:
[FundéuRAE: verbos con pronombres añadidos](https://www.fundeu.es/recomendacion/verbos-con-encliticos-acentuacion/).
Esto no determina por sí solo qué producto representa «los» o «las»; esa
referencia depende del contexto de la conversación.

## Numeral: cantidades por frase

`.numeral()` devuelve una **matriz de frases**. Cada objeto conserva `texto`,
`inicio`, `fin` y su matriz `cantidades`. No ejecuta operaciones ni elige productos.

```js
const Syntax = require('./index.js');
const motor = new Syntax();
const resultado = motor
  .analizar('Quiero tres bocadillos y medio litro de chocolate. Añade dos docenas y media de churros.')
  .morfologico()
  .numeral();

// resultado[0].cantidades → valores 3 y 0.5 (unidad: litro)
// resultado[1].cantidades → valor 30 (unidad: unidad, medida: docenas)
// Cada cantidad contiene texto, inicio, fin, estado y, si está resuelta, valor.
```

Las posiciones son índices UTF-16, como `String.slice`. Si antes se aplica
`.corrector()`, se refieren a `frase.TextoAnalizado`. Se conservan también las
frases sin cantidades con `cantidades: []`. La segmentación usa punto, punto y
coma, interrogación, exclamación y saltos de línea; respeta el punto decimal.
No es un segmentador literario de abreviaturas.

Para trabajar **sólo con numerales**, sin cargar morfología, tesauro ni corrector:

```js
const numeral = require('./numeral.js')();
const filas = numeral.analizar('Tres docenas y media de churros. Medio litro de chocolate.');
// Alternativa: const numeral = Syntax.numeral();

numeral.scalar('ciento treinta y dos'); // 132
numeral.parse('tres docenas y media');
// {status: 'resolved', quantity: 42, unit: 'unidad', measure: 'docenas'}
```

### Equivalencias del artículo, suministradas desde fuera

Un vaso no tiene una capacidad universal. La ficha define sus medidas, unidad
base y equivalencias. Si se facilita `measures`, sustituye las medidas generales
en esa llamada; no modifica el diccionario compartido.

```js
const chocolate = {
  unit: 'litro',
  measures: [
    {aliases: ['litro', 'litros', 'de litro'], factor: 1},
    {aliases: ['vaso', 'vasos'], factor: 0.22}
  ]
};
numeral.parse('tres vasos', chocolate).quantity; // 0.66
motor.analizar('Quiero tres vasos de chocolate').numeral(chocolate);
// Matriz con una frase y cantidad 0.66, unidad litro, medida vasos.
```

`parse()` interpreta **toda** una expresión de cantidad, por ejemplo `medio litro`;
`analizar()` y `.numeral()` localizan las expresiones dentro de frases completas.
`scalar()` devuelve un número o `null`. `parse()` devuelve `missing`, `invalid`,
`resolved` o `ambiguous`. Un alias con factores contradictorios conserva sus
candidatos y nunca elige el primero.

Los vocabularios adicionales se pasan como `{language: {numbers: {pizca: 0.1}}}`
al crear el módulo, sin alterar otras empresas. Admite carga inyectada con `rqu`;
la librería no depende de `process.app` ni de Alma.

Los cálculos de medida usan enteros de seis decimales: una conversión que
necesitaría más precisión se rechaza, no se redondea. Punto y coma se admiten como
separador decimal; no se interpretan separadores de millares. Se reconocen
cardinales hasta millones, fracciones decimales exactas, docenas, pares y unidades
convencionales de volumen y masa. Fechas y horas explícitas no se presentan como
cantidades; no se deducen fechas, rangos, aproximaciones, ordinales ni intenciones
comerciales. Los mínimos, máximos y saltos de venta siguen siendo decisión de la
aplicación y del catálogo.

En Alma, `quantities.js` conserva sólo la validación comercial y delega la lengua
en esta entrada mediante `process.app.u.rqu()`. No se llama a Groq.

### Correcciones en desarrollo: saludos y objetos nominales

Las correcciones de [#1](https://github.com/bbot-es/syntax-es.js/issues/1) y
[#2](https://github.com/bbot-es/syntax-es.js/issues/2) conservan las lecturas
morfológicas mientras evitan advertencias espurias en «Hola necesito cambiar de
idioma» y «proporcióname ayuda». El saludo inicial se expone en
`resultado().sintaxis.clausulas[i].interjecciones`, con texto y posiciones.
Consultar los límites en CRITERIOS.md. Son cambios pendientes de publicación;
no implican que la versión npm instalada los contenga.
