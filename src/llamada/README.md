# Llamadas de la torre

La torre de control llama a una persona de la obra, le cuenta un hecho del estado (una carta de
`/manana`, un posible adicional, un aviso sin acuse), le propone una acción y no hace nada sin un sí.
Cualquier pieza la arranca con `llamar()`; la escena trae dos ejemplos.

## Cómo se usa

```js
import { llamar } from "./llamada/servicio.mjs";
const { llamada_id, transporte, simulado } = await llamar({
  to_actor_id: "A02",                      // a quién llama: un actor del store
  motivo: "compromiso_en_riesgo",          // código o frase; se dice "Te llamo por ..."
  contexto: { finding_id: "C-oficina7" },  // o { adicional_message_id }, { aviso }, { aviso_id }, + { foto }
  acciones_permitidas: ["confirmar_accion", "descartar", "pedir_evidencia"],
});
```

- `contexto.notas` (lista de frases) suma hechos que garantiza la pieza que llama. Por ejemplo, D6
  puede pasar "si a las 13:00 el protocolo sigue pendiente, la torre vuelve a llamar" cuando su
  vigilancia exista; sin esa nota, la torre no promete volver a llamar.
- Por HTTP: `POST /api/llamadas` con ese cuerpo, o `{ finding_id }` para llamar por una carta (llama al
  jefe de obra; `llamar_desde_carta` en `agente.json` lo cambia a `responsable`).
- Los hechos que dice la torre salen del estado al que apunta `contexto`. Ninguna frase de la llamada
  está escrita a mano por escenario.
- Acciones (herramientas de cliente del agente, una por acción): `mover_partida(finding_id,
  nueva_hora, option)` sale de las opciones de la carta (una opción con `action.kind: "mover_partida"`
  o con texto "Mover ... a las HH:MM"); mueve el compromiso si existe en `state.commitments`, deja la
  carta `resuelta` con "aprobado por el jefe de obra" y manda WhatsApp al capataz de la partida y al
  responsable de la carta; `confirmar_accion(finding_id, option)`
  hace lo mismo que `POST /api/findings/:id/action`; `descartar(finding_id, nota)` lo mismo que
  `/decision`; `registrar_adicional(message_id)` escribe `state.adicionales`; `acusar_recibo(aviso_id)`
  aplica las reglas de acuse a cada destinatario. Si el jefe de obra recibe el escalamiento y no
  era destinatario, su respuesta queda en el historial. `reenviar(aviso_id)` manda el aviso por WhatsApp
  simulado; `pedir_evidencia(ref)` devuelve el texto y muestra la foto en `/llamada/qr`.
- Todas pasan por `dispatch()`: rechaza una herramienta desconocida (400), una que no está en
  `acciones_permitidas` (403) o un id que no es el de la llamada (403). Cada resultado queda en
  `llamadas[].decisiones` y sale por SSE.
- Ejemplos de la escena (`ejemplos.mjs`): `incidencia` (carta oficina 7 al jefe de obra) y `adicional`
  (9 HH de pintura, audio M16, también al jefe de obra: la escena no tiene un administrador de contrato).

## Acceso y espera

La demo simulada funciona sin contraseña en la misma máquina por localhost. Para usar otro
dispositivo, un túnel o voz real, configura `LLAMADA_PASSWORD` en el servidor antes de arrancar.
Usa una contraseña única y larga. Abre las pantallas remotas por HTTPS. El navegador pide el
usuario `torre` y la contraseña. Compártelos solo con quien pueda decidir por el jefe de obra.
El QR lleva la dirección del teléfono. La contraseña se ingresa por separado.

La protección cubre `/api/llamadas`. El estado compartido de la demo sigue visible para quien
acceda al sitio. Limita el acceso al túnel y ciérralo al terminar.

Las llamadas web esperan su turno por orden de llegada. Al colgar o rechazar, suena la siguiente.
El teléfono que contesta recibe una sesión privada para operar esa llamada. Un adicional requiere
una llamada al jefe de obra. Cada llamada contestada permite pedir una sola conexión de voz.

## Pantallas

- `/llamada`: el teléfono del jurado. "Activar este teléfono" desbloquea el audio; al llamar suena
  (tono generado con WebAudio, sin audio con derechos) y vibra en Android. Antes de usar el micrófono
  muestra una línea de consentimiento.
- `/llamada/qr`: pantalla grande con el QR a `/llamada`, la llamada en curso con subtítulos, la foto
  si hay, y el resultado. El operador elige un ejemplo y lo hace sonar (tecla `s`).
- Plan B: sin llave, sin red, con "Modo ensayo" o si el micrófono falla, la misma llamada corre con la
  voz del navegador (`speechSynthesis`, es-CL si existe) y dos botones. Las dos pantallas dicen
  "Llamada simulada" mientras dure. El plan B nunca se rotula como real.

## Activar la voz real (una vez, lo hace una persona)

1. Pon la llave en `src/.env` (gitignored): `ELEVENLABS_API_KEY=...`. El servidor carga `src/.env` al
   partir. La llave nunca sale del servidor: el navegador recibe solo un token WebRTC de corta vida, y
   solo después de contestar.
2. Crea el agente: `cd src && node llamada/crear-agente.mjs`. Crea las 7 herramientas de cliente y el
   agente desde `agente.json`, y guarda sus ids en `src/.data/elevenlabs.json` (gitignored), donde el
   servidor los lee. Si se corre de nuevo, actualiza en vez de duplicar. Imprime solo los ids.
3. Opcional: elige una voz chilena en la Voice Library de ElevenLabs, pon su id en `tts.voice_id` de
   `agente.json` y corre el paso 2 otra vez.
4. El micrófono del celular exige HTTPS. Con el servidor en `127.0.0.1` (por defecto):
   `npm start` y en otra terminal `cloudflared tunnel --url http://127.0.0.1:4100`. Abre
   `https://<lo-que-imprime>.trycloudflare.com/llamada/qr` en la pantalla grande: el QR apunta a esa
   misma URL. El túnel expone toda la app mientras corre: ciérralo después de la demo.

## Lo que dice la documentación (leída el 19 dic 2026 con agent-reach y curl de las páginas .md)

- Crear agente: `POST https://api.elevenlabs.io/v1/convai/agents/create` con `conversation_config.agent`
  (`first_message`, `language: "es"`, `dynamic_variables.dynamic_variable_placeholders`,
  `prompt.prompt`, `prompt.llm`, `prompt.tool_ids`, `prompt.built_in_tools.end_call`),
  `conversation_config.tts.model_id|voice_id` y `conversation_config.conversation.max_duration_seconds|client_events`.
  Actualizar: `PATCH /v1/convai/agents/{agent_id}`. Responde `{ agent_id }`.
  https://elevenlabs.io/docs/api-reference/agents/create , https://elevenlabs.io/docs/api-reference/agents/update
- `prompt.tools` está deprecado: las herramientas se crean aparte con `POST /v1/convai/tools`
  (`tool_config: { type: "client", name, description, expects_response, parameters }`) y se enlazan por
  `tool_ids`. https://elevenlabs.io/docs/api-reference/tools/create
- Token WebRTC, del servidor con la llave en `xi-api-key`:
  `GET /v1/convai/conversation/token?agent_id=...` responde `{ token, conversation_id }`. Para WebSocket
  sería `GET /v1/convai/conversation/get-signed-url`. La doc recomienda WebRTC para voz.
  https://elevenlabs.io/docs/api-reference/conversations/get-webrtc-token
- Navegador: `Conversation.startSession({ conversationToken, connectionType: "webrtc", dynamicVariables,
  clientTools, onMessage, onModeChange, onDisconnect, onError })`. `onMessage` entrega
  `{ message, role: "user"|"agent" }`; `onModeChange` entrega `{ mode: "speaking"|"listening" }`. Los
  nombres de las herramientas deben calzar exacto con los del agente. Una variable dinámica no se expande
  dentro de otra: el servidor manda las frases ya armadas.
  https://elevenlabs.io/docs/eleven-agents/libraries/java-script ,
  https://elevenlabs.io/docs/eleven-agents/customization/tools/client-tools ,
  https://elevenlabs.io/docs/eleven-agents/customization/personalization/dynamic-variables
- Voz y modelo: `eleven_v4_turbo` (por defecto en agentes, ~100 ms, 90+ idiomas); `eleven_flash_v2_5`
  es la otra opción de baja latencia. https://elevenlabs.io/docs/overview/models
- Teléfono: `POST /v1/convai/twilio/outbound-call` con `agent_id`, `agent_phone_number_id`, `to_number`
  y `conversation_initiation_client_data.dynamic_variables`.
  https://elevenlabs.io/docs/api-reference/twilio/outbound-call

## Decisiones

- El SDK del navegador (`@elevenlabs/client@1.44.0`, publicado el 16 dic 2026) se carga desde
  jsDelivr con versión exacta (`/+esm`) solo cuando la llamada es real. Esa ruta necesita internet de
  todos modos, y vendorearlo trae `livekit-client` (cientos de KB). El plan B no lo carga.
- El QR se genera en el navegador con `qrcode-generator` 2.0.4 de Kazuhiko Arase (MIT), copiado tal
  cual en `src/web/llamada-qr/qrcode-generator-2.0.4.js`, para que la pantalla funcione sin red.
- Transportes detrás de una interfaz (`TRANSPORTS` en `servicio.mjs`): `webrtc` (por defecto, el
  teléfono `/llamada`) y `telefono`. `telefono` está escrito según la doc pero no se prueba sin
  `ELEVENLABS_PHONE_NUMBER_ID`. El servidor solo marca el número configurado para el destinatario
  en `LLAMADA_NUMBER_<actor_id>`, por ejemplo `LLAMADA_NUMBER_A02` para el jefe de obra
  (formato internacional E.164). Omite `to_number` en el cuerpo. Si se incluye, debe coincidir.
  El teléfono web solo contesta llamadas WebRTC. La línea telefónica queda en la pantalla de
  seguimiento y carece de herramientas de cliente para decidir.

## No verificado

- La llamada real con ElevenLabs: no hay llave en este equipo. Los tests cubren el token con un
  servidor falso, no el servicio real.
- El transporte `telefono`: no se probó contra Twilio ni SIP.
- La voz del plan B en un celular real: las capturas usan Chromium sin voces.
