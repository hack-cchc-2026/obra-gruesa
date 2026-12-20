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

## OpenAI en Railway

Configura estas variables en **recorridos** y **torre-de-control**. Cada servicio lee sus propias
variables y puede usar la misma clave. Guarda la clave como secreto de Railway.

```dotenv
LLM_MODE=openai
OPENAI_API_KEY=
OPENAI_MODEL=gpt-6.1-sol
OPENAI_VIDEO_MODEL=gpt-6.3-astra
```

El agente de video envía los cuadros del recorrido a Astra con esfuerzo de razonamiento `medium`.
El resto usa Sol, incluso para fotos y PDF. Ambos modelos usan la misma clave.

El servidor consulta primero la caché. Para lecturas nuevas, envía el texto y los adjuntos
compatibles (imágenes y PDF) a OpenAI. La API cobra por esas consultas. Limita el acceso a la
demo antes de activar el modelo en una URL pública. Si falta la clave o falla OpenAI, el lector
informa que el modelo no está disponible. Los agentes que usan reglas siguen funcionando.

En local, la torre carga `src/.env` y Recorridos lee las variables del proceso. Para ensayar sin
consumo, usa `LLM_MODE=cache`. La voz sigue usando ElevenLabs.
