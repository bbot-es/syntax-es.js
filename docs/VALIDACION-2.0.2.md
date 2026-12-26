# Validación de 2.0.2 — 26 de diciembre de 2026

Correcciones de las issues #1 y #2, PR #3.

- Regresión del proyecto: 155 pruebas superadas en Node.js 20.19.2.
- Distribución: paquete `npm pack`, instalación en consumidor limpio y las mismas
  155 pruebas superadas. Dependencias instaladas desde su declaración npm.
- Integración de consumidor en Node.js 22.23.2: 10 pruebas superadas con el
  recorrido de Alma, empresas temporales y persistencia aislada.
- Frases de ayuda: proporcioname/proporcióname ayuda, facilitame ayuda, dame ayuda
  y hola proporcioname ayuda, en cliente, administrador y empleado.
- Conservación de permisos, ayuda dinámica y comportamiento con catálogo vacío.
- Cofredata real traduce la frase inglesa de cambio de idioma; el consumidor
  reconoce la intención y persiste el nuevo idioma español.

No se enviaron mensajes por WhatsApp ni se alteraron clientes reales. Esta
integración no sustituye una comprobación posterior del transporte en vivo.
Las definiciones de intenciones del consumidor incluyen los verbos de petición
necesarios; esas definiciones no forman parte de syntax-es.js.

La cobertura del objeto nominal es deliberadamente parcial: imperativo con
 enclítico inmediatamente seguido de un grupo nominal final. Se conservan las
lecturas morfológicas y las advertencias en los casos fuera de ese patrón.

La publicación npm y la actualización del consumidor son pasos posteriores a
esta validación; este documento no acredita que ya se hayan realizado.
