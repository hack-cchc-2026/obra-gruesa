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
  `acciones_permitidas` (403), un id que no es el de la llamada (403) o una segunda decisión (409).
  Cada resultado queda en `llamadas[].decisiones` y sale por SSE. En una llamada al celular las
  mismas acciones llegan como herramientas webhook a `POST /api/llamadas/telefono/<acción>`.
- Ejemplos de la escena (`ejemplos.mjs`): `incidencia` (carta oficina 7 al jefe de obra) y `adicional`
  (9 HH de pintura, audio M16, también al jefe de obra: la escena no tiene un administrador de contrato).

## Acceso y espera

La demo simulada funciona sin contraseña en la misma máquina por localhost. Para usar otro
dispositivo, un túnel o voz real, configura `LLAMADA_PASSWORD` en el servidor antes de arrancar.
Usa una contraseña única y larga. Abre las pantallas remotas por HTTPS. El navegador pide el
usuario `torre` y la contraseña. Compártelos solo con quien pueda decidir por el jefe de obra.
El QR lleva la dirección del teléfono. La contraseña se ingresa por separado.

La protección cubre `/api/llamadas`. Las rutas `/api/llamadas/telefono/*` no usan esa contraseña,
porque las llama ElevenLabs: exigen la cabecera `x-torre-token` igual a `LLAMADA_WEBHOOK_TOKEN`. Sin
esa variable, esas rutas responden 404. El estado compartido de la demo sigue visible para quien
acceda al sitio. Limita el acceso al túnel y ciérralo al terminar.

Las llamadas web esperan su turno por orden de llegada. Al colgar o rechazar, suena la siguiente.
El teléfono que contesta recibe una sesión privada para operar esa llamada. Un adicional requiere
una llamada al jefe de obra. Cada llamada contestada permite pedir una sola conexión de voz.

## Recordar el marcaje

En **Mañana** de Recorridos o en `/llamada/qr`, elige a Pedro o Juanito. La tarja de Clorinda es
simulada. El recordatorio toma solo la marca `SM` del día en escena (programado sin marcaje); no
incluye licencias, descansos ni personas no programadas. **Recibido** deja constancia en la llamada,
sin marcar asistencia.

La torre lista las cuadrillas en `GET /api/llamadas/marcajes`. Para llamar, envía
`POST /api/llamadas` con `{ "motivo": "marcaje_pendiente", "to_actor_id": "A06" }`. Si envías
`"contexto": { "worker_id": "T12" }`, la torre intenta llamar solo a ese trabajador si tiene
`LLAMADA_NUMBER_T12` autorizado y el transporte telefónico está listo. Si no, se lo recuerda al
capataz. Para que suene su celular, configura `LLAMADA_NUMBER_A06` (Pedro) o
`LLAMADA_NUMBER_A11` (Juanito). Para llamar al celular desde el QR, configura también
`LLAMADA_TRANSPORTE=telefono`. En modo ensayo nunca se marca un número.

Recorridos usa `TORRE_LLAMADAS_URL` (por defecto `http://127.0.0.1:4100`) para hablar con la
torre. Fuera de localhost, esta URL debe usar HTTPS. Define `TORRE_LLAMADAS_WEB_URL` si los enlaces a
la pantalla y al teléfono deben usar otra dirección pública. Para permitir llamadas reales desde Mañana, abre Recorridos directamente en
localhost y exporta la misma `LLAMADA_PASSWORD` en su proceso; el servidor no se la entrega al
navegador. El acceso remoto a Recorridos solo inicia ensayos. Si la torre no está disponible, el
recordatorio simulado se puede leer, oír y confirmar en la misma pestaña.

## Pantallas

- `/llamada`: el teléfono del jurado. "Activar este teléfono" desbloquea el audio; al llamar suena
  (tono generado con WebAudio, sin audio con derechos) y vibra en Android. Antes de usar el micrófono
  muestra una línea de consentimiento.
- `/llamada/qr`: pantalla grande con el QR a `/llamada`, la llamada en curso con subtítulos, la foto
  si hay, y el resultado. El operador elige un ejemplo y lo hace sonar (tecla `s`).
  También muestra las llamadas al celular ("Llamando al celular de ..." o "... está llamando a la
  torre") con los últimos 4 dígitos, nunca el número completo, y el resultado: no contestó, buzón,
  ocupado o falló.
- Plan B: sin llave, sin red, con "Modo ensayo" o si el micrófono falla, la misma llamada corre con la
  voz del navegador (`speechSynthesis`, es-CL si existe) y dos botones. Las dos pantallas dicen
  "Llamada simulada" mientras dure. El plan B nunca se rotula como real.

## Activar la voz real (una vez, lo hace una persona)

1. Pon la llave en `src/.env` (gitignored): `ELEVENLABS_API_KEY=...`. El servidor carga `src/.env` al
   partir. La llave nunca sale del servidor: el navegador recibe solo un token WebRTC de corta vida, y
   solo después de contestar.
2. Crea el agente: `cd src && node llamada/crear-agente.mjs`. Crea las herramientas de cliente y el
   agente desde `agente.json`, y guarda sus ids en `src/.data/elevenlabs.json` (gitignored), donde el
   servidor los lee. Si se corre de nuevo, actualiza en vez de duplicar. Imprime solo los ids.
3. Opcional: elige una voz chilena en la Voice Library de ElevenLabs, pon su id en `tts.voice_id` de
   `agente.json` y corre el paso 2 otra vez.
4. El micrófono del celular exige HTTPS. Con el servidor en `127.0.0.1` (por defecto):
   `npm start` y en otra terminal `cloudflared tunnel --url http://127.0.0.1:4100`. Abre
   `https://<lo-que-imprime>.trycloudflare.com/llamada/qr` en la pantalla grande: el QR apunta a esa
   misma URL. El túnel expone toda la app mientras corre: ciérralo después de la demo.

## Llamar a un celular real (troncal SIP, sin Twilio)

La torre llama al celular de una persona por un operador SIP, y la persona también puede llamar al
número de la torre. ElevenLabs habla, el operador lleva la llamada a la red telefónica. Lo hace una
persona, una vez. Antes, pon la llave de ElevenLabs (paso 1 de la sección de arriba).

1. Abre una cuenta en un operador SIP que llegue a celulares de Chile. Yo partiría por Zadarma.
   - Zadarma tiene guía propia para ElevenLabs. Address `pbx.zadarma.com`, transporte TCP, usuario =
     la extensión de la centralita (por ejemplo `123456-100`) con su clave, cifrado de medios
     `disabled`.
   - Plivo Zentrunk tiene guía oficial de ElevenLabs. Crea una troncal saliente con una lista de
     credenciales. En una cuenta de prueba, verifica el celular de destino como "sandbox number".
     Address = el host de la URI de terminación de la troncal.
   - Telnyx: crea una conexión FQDN a `sip.rtc.elevenlabs.io` y un perfil de voz saliente con Chile
     en los destinos permitidos (si no, responde 403 D13). Address `sip.telnyx.com`.
2. Pon en `src/.env` las variables de `src/.env.example` de la sección "Celular real": la troncal
   (`SIP_TRUNK_*`), el número de la torre en formato +56... y un `LLAMADA_WEBHOOK_TOKEN` largo
   (`openssl rand -hex 24`). Con Zadarma, `SIP_TRUNK_MEDIA_ENCRYPTION=disabled`.
3. ElevenLabs llama a este servidor durante la llamada, así que necesita una URL pública:
   `npm start` y en otra terminal `cloudflared tunnel --url http://127.0.0.1:4100`. Pon la URL que
   imprime en `LLAMADA_PUBLIC_URL`. Cada túnel nuevo cambia la URL: repite el paso 4.
4. `cd src && node llamada/configurar-telefono.mjs`. Crea o actualiza el secreto del token, una
   herramienta webhook por acción, el agente telefónico y el número importado, asignado a ese
   agente. Guarda los ids en `src/.data/elevenlabs.json` sin tocar los del agente de WebRTC.
   Imprime solo ids y lo que falta. Si falta una variable, dice cuál.
5. En `src/.env`: `LLAMADA_NUMBER_A02=+569XXXXXXXX` (el celular del jefe de obra) y
   `LLAMADA_TRANSPORTE=telefono`. Reinicia el servidor. Desde ahí, el escalamiento de un aviso sin
   acuse, el botón de llamar desde una carta y los ejemplos de `/llamada/qr` (sin modo ensayo) llaman
   a ese celular. Sin `LLAMADA_TRANSPORTE`, todo sigue por WebRTC como antes.
6. Prueba: `POST /api/llamadas` con `{ "transporte": "telefono", "to_actor_id": "A02", "motivo":
   "posible_adicional", "contexto": { "adicional_message_id": "M16" }, "acciones_permitidas":
   ["registrar_adicional", "descartar", "pedir_evidencia"] }`. `/llamada/qr` muestra "Llamando al
   celular de ..." con los últimos 4 dígitos, el estado, los subtítulos y la decisión.
7. Si no suena, mira el registro SIP: `GET /v1/convai/phone-numbers/{phone_number_id}/sip-messages`
   con la llave en `xi-api-key`. Un 403 del operador casi siempre es el destino no permitido o la
   cuenta de prueba sin el número verificado.

La llamada cuesta en el operador y en ElevenLabs. `LLAMADA_RINGING_SECS` (40 por defecto) corta si
nadie contesta.

## Llamar a la torre

La persona llama al número de la torre desde su celular y contesta el agente telefónico, que ya sabe
lo pendiente para ella. ElevenLabs pide las variables a `POST /api/llamadas/telefono/inicio` antes
de contestar. El servidor reconoce el número por `LLAMADA_NUMBER_<actor_id>`, abre una llamada con
su pendiente más urgente (un aviso sin acuse, después las cartas en riesgo y el posible adicional,
estos dos solo para el jefe de obra) y la torre parte con "Tienes N pendientes; el más urgente
es...". Un número que no está registrado escucha que la torre no lo reconoce y no recibe ningún dato
de la obra.

1. El paso 4 de arriba ya deja el número listo para recibir y el webhook de inicio configurado.
2. En el operador, enruta las llamadas que entran al número hacia
   `sip:<número E.164>@sip.rtc.elevenlabs.io` (TCP 5060 o TLS 5061). En Zadarma es el número virtual
   desviado a un servidor SIP externo. En Plivo y Telnyx es su troncal o conexión entrante hacia esa
   misma dirección. Si el operador autentica hacia ElevenLabs, pon `SIP_TRUNK_INBOUND_USERNAME` y
   `SIP_TRUNK_INBOUND_PASSWORD` y repite el paso 4.
3. Usa un número chileno (+56) para la torre: desde Movistar la llamada es local. Uno de EE. UU. le
   cuesta a quien llama una llamada internacional.

Nada de esta sección se probó contra un operador: queda en "No verificado".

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
- Sin Twilio (OpenAPI de https://api.elevenlabs.io/openapi.json, bajado el 20 dic 2026): los
  proveedores son `twilio`, `sip_trunk` y `exotel`. Importar un número: `POST /v1/convai/phone-numbers`
  con `provider: "sip_trunk"`, `outbound_trunk_config { address, transport, media_encryption,
  credentials }` e `inbound_trunk_config`. Llamar: `POST /v1/convai/sip-trunk/outbound-call`, mismo
  cuerpo que el de Twilio más `async: true`; responde `{ success, message, conversation_id, sip_call_id }`.
  Seguir: `GET /v1/convai/conversations/{id}` (`status` initiated, in-progress, processing, done,
  failed; `transcript`; `metadata.phone_call.call_result` answered, voicemail, busy, no_answer,
  failed). El monitoreo en vivo por WebSocket es solo Enterprise, por eso el servidor sondea.
- Herramientas webhook: `tool_config.type: "webhook"` con `api_schema { url, method, request_headers,
  request_body_schema }`. Una propiedad lleva `description` (la llena el modelo), `dynamic_variable` o
  `constant_value`. La cabecera puede venir de un secreto del workspace (`{ secret_id }`, creado con
  `POST /v1/convai/secrets`). Las herramientas de cliente necesitan un navegador: en una línea
  telefónica no hay.
- Llamadas entrantes: el webhook de inicio de conversación corre en cada llamada entrante por SIP.
  Se configura en `platform_settings.workspace_overrides.conversation_initiation_client_data_webhook`
  y se habilita con `platform_settings.overrides.enable_conversation_initiation_client_data_from_webhook`.
  ElevenLabs manda `{ caller_id, agent_id, called_number, call_sid, conversation_id }` y espera
  `{ type: "conversation_initiation_client_data", dynamic_variables }`. En una saliente que ya trae
  `conversation_initiation_client_data` no corre.
  https://elevenlabs.io/docs/eleven-agents/customization/personalization.md

## Decisiones

- El SDK del navegador (`@elevenlabs/client@1.44.0`, publicado el 16 dic 2026) se carga desde
  jsDelivr con versión exacta (`/+esm`) solo cuando la llamada es real. Esa ruta necesita internet de
  todos modos, y vendorearlo trae `livekit-client` (cientos de KB). El plan B no lo carga.
- El QR se genera en el navegador con `qrcode-generator` 2.0.4 de Kazuhiko Arase (MIT), copiado tal
  cual en `src/web/llamada-qr/qrcode-generator-2.0.4.js`, para que la pantalla funcione sin red.
- Transportes detrás de una interfaz (`TRANSPORTS` en `servicio.mjs`): `webrtc` (por defecto, el
  teléfono `/llamada`) y `telefono` (un celular real). El servidor solo marca el número configurado
  para el destinatario en `LLAMADA_NUMBER_<actor_id>`, por ejemplo `LLAMADA_NUMBER_A02` para el jefe
  de obra (formato internacional E.164). Omite `to_number` en el cuerpo. Si se incluye, debe coincidir.
  El teléfono web solo contesta llamadas WebRTC.
- El celular usa un segundo agente, "Torre de control · teléfono": mismo prompt, voz y variables que
  el de WebRTC, más `voicemail_detection` y herramientas webhook en vez de herramientas de cliente.
  Así el agente de WebRTC no cambia. Cada webhook lleva `llamada_id` como variable dinámica (el
  modelo no la ve ni la dice) y la cabecera `x-torre-token` desde un secreto del workspace.
- El servidor sondea la conversación cada 2 s, como máximo 6 min, y copia estado, transcripción y
  resultado (no contestó, buzón, ocupado, falló) a la llamada. Si el servidor se reinicia y no puede
  seguir una llamada al celular, la cierra en vez de dejarla sonando.

## No verificado

- La llamada real con ElevenLabs: no hay llave en este equipo. Los tests cubren el token con un
  servidor falso, no el servicio real.
- La llamada real al celular, en las dos direcciones: no se probó con ElevenLabs ni con un operador
  SIP. Los tests usan un ElevenLabs falso. Los pasos de Zadarma, Plivo y Telnyx de abajo vienen de
  sus guías y de la de ElevenLabs, no de una prueba nuestra.
- Que ElevenLabs acepte tal cual los cuerpos del agente telefónico (`platform_settings`,
  `voicemail_detection`) y del número importado: salen del OpenAPI, no de una respuesta real.
- La voz del plan B en un celular real: las capturas usan Chromium sin voces.
