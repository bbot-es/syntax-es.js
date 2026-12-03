# Contribuir a syntax-es.js

Syntax-es analiza castellano de forma local. Las contribuciones más útiles traen
una frase nueva, el resultado que se espera y el límite lingüístico que no debe
romperse. Una prueba verde no convierte una hipótesis en una certeza gramatical.

## Preparar el proyecto

```bash
npm ci
npm test
node cli.js --sintaxis "El monitor da una cita al cliente"
```

Se necesita Node.js 20 o superior. Las pruebas incluyen procesos hijo para
comprobar que ciertos módulos no cargan dependencias innecesarias; en entornos
muy aislados pueden fallar por no permitir crear esos procesos, no por el análisis.

## Estructura

- `index.js`: API pública y carga diferida de módulos.
- `lib/`: análisis morfológico, sintáctico, semántico y corrector.
- `rules/`: reglas declarativas revisables.
- `diccionary/`: recursos léxicos y sus atribuciones.
- `tests/`: casos de regresión; cada uno explica el comportamiento observado.
- `examples/`: configuraciones ficticias para perfiles, contexto y vocabulario.

## Criterios de contribución

1. Añade primero un caso de prueba mínimo.
2. Conserva lecturas alternativas cuando las reglas no basten para resolverlas.
3. No conviertas una categoría, un sinónimo o una coincidencia en autorización
   para ejecutar una acción externa.
4. Mantén separados el conocimiento común, el vocabulario de empresa y el
   contexto entregado por quien llama.
5. Atribuye y respeta la licencia de cualquier recurso lingüístico nuevo.

Lee [CRITERIOS.md](CRITERIOS.md) antes de modificar reglas sintácticas o recursos.
