# De Syntax.es a su próxima versión en npm

**Guía de recuperación, preparación y publicación** · Revisada el 18/11/2026

[Volver al README](README.md) · [Cambios del laboratorio](CHANGELOG.md) ·
[Criterios lingüísticos](CRITERIOS.md)

Podemos continuar el proyecto sin la máquina anterior. Tenemos el paquete
original identificado y una copia de trabajo con las mejoras. Lo pendiente es
terminar la edición independiente, conservar su código en un repositorio propio
y preparar la sesión de publicación en esta máquina. Ricardo confirma que es
`softman65` y que conserva acceso a su cuenta.

## 1. Punto de partida comprobado

| Elemento | Situación |
| --- | --- |
| Nombre en npm | `syntax-es.js` |
| Versión pública marcada como `latest` | `1.0.5`, publicada el 05/12/2021 |
| Mantenedor que figura en npm | `softman65` |
| Cuenta del autor | Ricardo confirma ser `softman65` y conservar acceso; la sesión npm de publicación local se comprobará al publicar |
| Repositorio anunciado por el paquete público | `https://github.com/Softman65/Syntax-es.js` |
| Copia de trabajo | `2.0.0-beta.1`, pública y preparada para el canal `next` |
| Publicación de las mejoras | Todavía no realizada |
| Nuevo proyecto GitLab | Creado como proyecto privado `team-party/syntax-es.js` el 18/11/2026 |

Los datos públicos proceden del [registro de npm](https://registry.npmjs.org/syntax-es.js).
El repositorio indicado es el que anuncia el paquete; no implica que se haya
recuperado acceso a esa cuenta de GitHub. El código y los datos recuperados de
la versión original se identifican en [UPSTREAM.json](UPSTREAM.json).

**GitLab y npm son cuentas diferentes.** Conservaremos el código en el proyecto
elegido y publicaremos sobre el mismo paquete npm con la cuenta `softman65`.
El acceso confirmado por Ricardo permite continuar sin plantear una recuperación
de cuenta. Al publicar se verificará la sesión npm de esta máquina y el permiso
sobre el paquete; no se ha iniciado una sesión nueva durante esta documentación.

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
adicional. Queda completar la revisión de compatibilidad antes de publicar.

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
Es una propuesta, no una versión asignada ni publicada. Antes de fijarla se
comprobarán las versiones ya existentes y la compatibilidad final. npm describe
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

La edición `2.0.0-beta.1` ya admite publicación y fija `next` como etiqueta de
distribución. Esto evita cambiar `latest` por accidente.

Comprobación realizada para `2.0.0-beta.1` el 18/11/2026: 149 pruebas superadas,
tarball generado con `npm pack` e instalación local en un consumidor vacío. Se
verificaron el constructor sin BitBot, el numeral, el corrector, la sintaxis, las
alternativas, las excepciones y la consola `syntax-es --version`. El consumidor
instaló y devolvió la versión `2.0.0-beta.1`. No se publicó en el registro.

## 6. Cuenta npm y publicación

Cuando la distribución esté lista, el mantenedor iniciará sesión en su equipo:

```sh
npm login
npm whoami
npm owner ls syntax-es.js
```

Se comprobará que la cuenta tiene permiso sobre el paquete. La contraseña y el
segundo factor se introducen en el flujo oficial de npm, no en el código ni en
esta documentación. La publicación interactiva utilizará la autenticación
requerida en ese momento; consultar [acceso con 2FA](https://docs.npmjs.com/accessing-npm-using-2fa/).

Con la versión beta ya preparada, el flujo será:

```sh
npm publish --dry-run
npm publish --tag next
```

Estos comandos son una guía futura: no se han ejecutado para publicar la beta.
La etiqueta `next` permitirá probarla sin cambiar `latest`.
Tras validar la edición estable, se publicará su versión con la etiqueta
`latest` y se conservará la etiqueta Git correspondiente. Las publicaciones
usan números de versión nuevos; no se sustituye el contenido de `1.0.5`.
Véanse [etiquetas de distribución](https://docs.npmjs.com/adding-dist-tags-to-packages/)
y [actualización de versiones publicadas](https://docs.npmjs.com/updating-your-published-package-version-number/).

No hace falta configurar publicación automática desde GitLab para esta primera
recuperación. Se puede valorar después de completar una publicación manual.

## 7. Instalar globalmente cuando esté publicada

Para probar la futura beta, una vez exista la etiqueta:

```sh
npm install -g syntax-es.js@next
```

Para la versión estable:

```sh
npm install -g syntax-es.js@latest
npm ls -g syntax-es.js --depth=0
```

**Ahora mismo `@latest` instalaría `1.0.5`, no estas mejoras.** En Developed se
usará el npm de la misma instalación de Node que ejecuta BitBot. El comando
global de consola `syntax-es` está preparado en esta copia; estará disponible
desde el registro npm cuando publiquemos esta edición.

Instalar globalmente tampoco convierte el paquete en una dependencia local de
todos los proyectos. Una aplicación Node normal lo declarará con
`npm install syntax-es.js`; BitBot resolverá la instalación global mediante su
adaptador `process.app.u.rqu()`, que habrá que comprobar en la prueba de integración.
La [guía de instalación global de npm](https://docs.npmjs.com/downloading-and-installing-packages-globally/)
describe el uso de `-g`.

## 8. Siguiente trabajo

El corrector, el numeral, el cargador autónomo, el alias de entrada y la consola
global están implementados. El historial de GitHub se ha recuperado y la rama
`release/2.0.0-beta.1` está preparada localmente. Quedan subir la rama,
comprobar el acceso npm y publicar `next`. La evaluación
lingüística más amplia seguirá después de probar la beta.
