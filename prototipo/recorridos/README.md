# Prototipo de recorridos

Ejecuta `node server.mjs` desde este directorio. Por defecto el servidor escucha en
`http://127.0.0.1:4320`. Puedes cambiar la dirección con `HOST` y el puerto con `PORT`.

## Política de `data/cache/`

Se versionan solo las respuestas del modelo que permiten repetir la demo sin conexión
y que citan únicamente cuadros públicos. La clave de caché combina los bytes de los
cuadros con el prompt, incluida la instrucción de sistema y el esquema de respuesta.
Nunca se versionan respuestas que citen cuadros privados. Esta política se aplica a
las nuevas incorporaciones: la caché heredada no se modifica en este cambio.

La lectura omite el texto sin evidencia pública de las observaciones y los estados
guardados. Al repetir r1 → r2, la lectura usa ese texto solo dentro del prompt para
reutilizar las respuestas ya guardadas.
