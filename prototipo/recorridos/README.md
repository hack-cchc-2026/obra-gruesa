# Prototipo de recorridos

Ejecuta `node server.mjs` desde este directorio. Por defecto el servidor escucha en
`http://127.0.0.1:4320`. Puedes cambiar la dirección con `HOST` y el puerto con `PORT`.

Para abrir una malla en **Vista 3D**, sigue la [guía de reconstrucción con
Blender](reconstruccion/README.md). La misma guía explica cómo abrir un splat cuando hay uno
revisado. Sin reconstrucción, se abre el plano esquemático.

## Política de `data/cache/`

Se versionan solo las respuestas del modelo que permiten repetir la demo sin conexión
y que citan únicamente cuadros públicos. La clave de caché combina los bytes de los
cuadros con el prompt, incluida la instrucción de sistema y el esquema de respuesta.
Nunca se versionan respuestas que citen cuadros privados. Esta política se aplica a
las nuevas incorporaciones: la caché heredada no se modifica en este cambio.

Sin evidencia pública, `observed` queda vacío en las observaciones y los estados.
La CLI guarda el texto original en un campo interno para reconstruir el prompt del
siguiente recorrido, aunque falte la caché del anterior. Ese campo no se envía al
navegador ni se muestra en el informe de evaluación.
