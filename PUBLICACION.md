# De Syntax.es a su próxima versión en npm

**Guía de recuperación, preparación y publicación** · Actualizada el 26/12/2026

[Volver al README](README.md) · [Cambios del laboratorio](CHANGELOG.md) ·
[Criterios lingüísticos](CRITERIOS.md)

El proyecto continúa sin depender de la máquina anterior. El paquete original
está identificado, el código se conserva en el proyecto privado de GitLab y la
primera candidata con las mejoras se publicó en npm el 18/11/2026. Tras validarla,
`2.0.0` se publicó como edición estable ese mismo día. Ricardo confirmó la cuenta
`softman65` y activó 2FA para aprobar las publicaciones.

## Entrega 2.0.2: flujo vigente

El repositorio oficial actual es https://github.com/bbot-es/syntax-es.js.
Las correcciones de las issues #1 y #2 se revisan en el PR #3. La versión
2.0.2 corrige análisis sintáctico sin cambiar las responsabilidades del consumidor.

Orden de entrega: reproducir el fallo, rama con regresiones, probar el paquete
con el consumidor, revisar e integrar el PR, etiquetar la revisión y publicar
ese paquete en npm. Después se actualiza el consumidor a la versión exacta.
Nunca se corrige una instalación publicada como sustituto de este recorrido.

La validación de integración utiliza Alma con empresas temporales y sus roles,
el traductor Cofredata real y persistencia aislada. No envía mensajes a clientes.
Los verbos que una aplicación asocia a sus comandos pertenecen a sus definiciones,
no al paquete syntax-es.js.

Los apartados siguientes conservan el historial de recuperación de noviembre;
sus versiones, repositorios y sesiones describen aquella publicación, no el
estado actual. Antes de publicar se consulta el registro y se verifica la sesión.

## 1. Punto de partida comprobado

| Elemento | Situación |
| --- | --- |
| Nombre en npm | `syntax-es.js` |
| Versión estable publicada como `latest` | `2.0.0` |
| Mantenedor que figura en npm | `softman65` |
| Cuenta del autor | `softman65`, sesión y permiso de publicación comprobados |
| Repositorio anunciado por el paquete público | `https://github.com/Softman65/Syntax-es.js` |
| Candidata pública | `2.0.0-beta.1`, publicada bajo el canal `next` |
| Etiquetas npm | `next: 2.0.0-beta.1`; `latest: 2.0.0` |
| Nuevo proyecto GitLab | Creado como proyecto privado `team-party/syntax-es.js` el 18/11/2026 |

Los datos públicos proceden del [registro de npm](https://registry.npmjs.org/syntax-es.js).
El repositorio indicado es el que anuncia el paquete; no implica que se haya
recuperado acceso a esa cuenta de GitHub. El código y los datos recuperados de
la versión original se identifican en [UPSTREAM.json](UPSTREAM.json).

**GitLab y npm son cuentas diferentes.** Conservaremos el código en el proyecto
elegido y publicaremos sobre el mismo paquete npm con la cuenta `softman65`.
El acceso confirmado por Ricardo permitió continuar sin recuperar la cuenta de
GitHub. La sesión npm, la propiedad del paquete y el segundo factor quedaron
comprobados durante la publicación.

## 2. Repositorio: no hace falta empezar por un fork

El destino elegido es el proyecto propio `team-party/syntax-es.js` en GitLab.
Se ha recuperado el historial público completo del repositorio original y la
versión `2.0.0-beta.1` continúa sobre él en una rama de publicación.

Un fork es útil para contribuir a un repositorio ajeno manteniendo su relación
con el original. No es un requisito para continuar este paquete propio ni para
publicarlo en npm. El nombre de un repositorio tampoco concede permisos sobre
un nombre de paquete npm.

El proyecto contendrá el paquete completo —fuentes, reglas, datos distribuibles,
ejemplos, pruebas, documentación y licencias—, separado de la aplicación BitBot.
`repository`, `homepage` y `bugs` ya apuntan al destino de GitLab.

## 3. Contrato de la librería independiente

| Dentro del paquete | Responsabilidad de la aplicación |
| --- | --- |
| Corrección castellana opcional, morfología y sintaxis parcial | Traducción, recepción y envío de mensajes |
| Tesauro y ampliaciones recibidas como datos | Seleccionar el vocabulario de una empresa |
| Original, cambios, alternativas y resultados serializables | Preguntar al usuario y guardar conversaciones |
| Diccionarios reutilizados dentro de cada proceso | Elegir trabajadores y concurrencia |
| Funciones y selectores documentados | Autorizar y ejecutar acciones de negocio |

El paquete funciona con `new Syntax()` en un proyecto Node.js normal. Una vez
instalado, se carga con `require('syntax-es.js')`. No exige `process.app`, Alma,
Tree, Cofredata ni un servidor Python. La integración de BitBot puede cargarlo con
`process.app.u.rqu()` desde fuera.

### API disponible en la copia de trabajo

El cargador de Node es el predeterminado. Se conserva `{ rqu }` como opción de
integración. Los métodos de entrada son `.analizar(frase)` y `.analisis(frase)`.
Los selectores como `.verbos()`
devuelven matrices; `.resultado()` se invoca sobre el objeto de frase.

`.corrector('es', excepciones)` ya es una etapa opcional y encadenable. Sus
dependencias están declaradas: `nspell@2.1.5` y `dictionary-es@4.0.0`, con versiones
e integridad fijadas en `package-lock.json`. Las dependencias se instalan con el
paquete; no necesitan instalaciones manuales separadas por cada consumidor.

Se mantendrá la distinción entre etapas y selectores para no romper las llamadas
que esperan arrays. El ejemplo propuesto `.verbos().resultado()` no corresponde
a la API actual ni debe presentarse como funcional.

El cargador dejó de consultar `process.app` y la descripción del paquete es de
uso general. El README presenta la integración empresarial como un ejemplo
adicional. La beta publicada completó la revisión necesaria para promover la
edición estable.

## 4. Documentación que acompañará la versión

El README será la portada de npm: una explicación breve, un primer ejemplo
ejecutable y acceso directo a la API. La referencia describirá entradas,
retornos, errores, opciones y ejemplos de cada método.

El README ya explica texto válido, erratas, tildes, nombres propios, excepciones,
varias correcciones posibles y posiciones antes/después. El ejemplo ejecutable
`examples/corrector.js` muestra el uso completo. Queda ampliar la guía de migración
y contrastar precisión lingüística con un corpus independiente. Ninguna función
pendiente se presenta como disponible.

El paquete incluirá además el changelog, las licencias y atribuciones de los
datos, los límites lingüísticos conocidos, el consumo medido y una guía de
migración desde `1.0.5`. Las pruebas de regresión se distinguirán de una evaluación
de precisión con frases nuevas.

## 5. Preparar y probar la distribución

El laboratorio ya cambia interfaces respecto de `1.0.5`. Por eso se propone
una nueva versión mayor: **`2.0.0-beta.1` para pruebas y después `2.0.0`**.
La beta ya está publicada y `2.0.0` es la edición estable resultante tras
comprobar compatibilidad y resultados. npm describe
este criterio en su [guía de versionado](https://docs.npmjs.com/about-semantic-versioning/).

La copia de trabajo ya incluye el cargador autónomo, el corrector opcional,
las dependencias declaradas y `bin: { "syntax-es": "cli.js" }` para la consola.
La revisión de cada entrega incluye el contenido de `files`, las pruebas y la
instalación del archivo empaquetado en una carpeta limpia, fuera de BitBot.

Comprobaciones locales desde la raíz del paquete:

```sh
npm test
npm pack --dry-run
```

El segundo comando muestra la distribución prevista sin publicar. Después se
generará un único paquete con `npm pack`, se probará ese archivo y se limpiará
el temporal. Se probarán uso como librería, corrector, consola y consumo bajo
carga. Un ejemplo que funciona dentro del árbol de desarrollo no demuestra por
sí solo que todos sus datos se hayan incluido en el paquete. Véase
[npm pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/).

La edición `2.0.0` fija `latest` como etiqueta de distribución estable.

Comprobación realizada para `2.0.0-beta.1` el 18/11/2026: 149 pruebas superadas,
tarball generado con `npm pack` e instalación local en un consumidor vacío. Se
verificaron el constructor sin BitBot, el numeral, el corrector, la sintaxis, las
alternativas, las excepciones y la consola `syntax-es --version`. El consumidor
instaló y devolvió la versión `2.0.0-beta.1`. Después se publicó mediante staging,
aprobación 2FA y la etiqueta `next`.

La misma distribución se verificó de nuevo como `2.0.0`, se instaló en un
consumidor vacío y se publicó con aprobación 2FA bajo la etiqueta `latest` el
18/11/2026.

## 6. Cuenta npm y publicación

Para futuras publicaciones, el mantenedor iniciará sesión en su equipo:

```sh
npm login
npm whoami
npm owner ls syntax-es.js
```

Se comprobará que la cuenta tiene permiso sobre el paquete. La contraseña y el
segundo factor se introducen en el flujo oficial de npm, no en el código ni en
esta documentación. La publicación interactiva utilizará la autenticación
requerida en ese momento; consultar [acceso con 2FA](https://docs.npmjs.com/accessing-npm-using-2fa/).

El flujo empleado para la beta fue:

```sh
npm publish --dry-run --tag next --access public
npm stage publish --tag next --access public
# revisión y aprobación 2FA de la versión staged
```

La publicación se aprobó el 18/11/2026. La etiqueta `next` permite probarla sin
cambiar `latest`.
La edición estable se publica con la etiqueta `latest` y conserva la etiqueta
Git correspondiente. Las publicaciones
usan números de versión nuevos; no se sustituye el contenido de `1.0.5`.
Véanse [etiquetas de distribución](https://docs.npmjs.com/adding-dist-tags-to-packages/)
y [actualización de versiones publicadas](https://docs.npmjs.com/updating-your-published-package-version-number/).

No hace falta configurar publicación automática desde GitLab para esta primera
recuperación. Se puede valorar después de completar una publicación manual.

## 7. Instalar globalmente cuando esté publicada

Para probar la beta publicada:

```sh
npm install -g syntax-es.js@next
```

Para la versión estable:

```sh
npm install -g syntax-es.js@latest
npm ls -g syntax-es.js --depth=0
```

`@latest` instala la edición estable. En Developed se usará el npm de la misma
instalación de Node que ejecuta BitBot. El comando global de consola `syntax-es`
está incluido en la edición publicada.

Instalar globalmente tampoco convierte el paquete en una dependencia local de
todos los proyectos. Una aplicación Node normal lo declarará con
`npm install syntax-es.js`; BitBot resolverá la instalación global mediante su
adaptador `process.app.u.rqu()`, que habrá que comprobar en la prueba de integración.
La [guía de instalación global de npm](https://docs.npmjs.com/downloading-and-installing-packages-globally/)
describe el uso de `-g`.

## 8. Siguiente trabajo

El corrector, el numeral, el cargador autónomo, el alias de entrada y la consola
global están implementados. El historial de GitHub se recuperó, GitLab conserva
las ramas de publicación y npm mantiene la beta mediante `next` junto a la edición
estable `2.0.0` mediante `latest`. Las incidencias públicas continuarán ampliando
la evaluación lingüística.
