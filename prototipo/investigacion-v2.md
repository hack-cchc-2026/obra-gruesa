# Brief v2: competidores, llamada saliente y "siguiente nivel"

Fecha: sáb 19 dic 2026, ~16:00. Extiende las notas R2 (agentes competidores) y R3 (síntesis de accionables y estrategia) del 19 de
diciembre, que pasan a `docs/descubrimiento/` con la migración; no repite lo que ya está ahí.
Herramienta: agent-reach **no está instalado** en esta laptop (`command -v agent-reach` vacío), así que
usé WebSearch y WebFetch. Todo lo citado lo abrí, salvo lo marcado "no verificado". No pude abrir
touchplan.io (403), vplanner.com (certificado inválido) ni el centro de ayuda de Twilio (vacío).

## Resumen ejecutivo

1. El reporte diario desde WhatsApp, foto y voz ya está lleno (Procore, Fieldwire, Cascade, Banamind, HCSS, Brody); ninguno en Chile ni en español nativo.
2. Hueco: nadie convierte evidencia de terreno sin estructura en entregables que cuestan plata (respaldo de adicionales, cuadratura de tarja).
3. Corrección a R2: ProPlanner es hoy Outbuild (origen chileno); tiene restricciones, pero sin IA para restricciones ni WhatsApp.
4. La llamada saliente es factible en ~3 h, pero Twilio en prueba no sirve (bloquea `<Stream>`; ElevenLabs pide Twilio pagado).
5. Costo ~US$0,16/min (ElevenLabs US$0,08 + Twilio a móvil chileno US$0,0746) más LLM; toda la demo cuesta menos de US$5.
6. Contexto a la llamada con `dynamic_variables`; la decisión vuelve por "data collection" y webhook post-llamada con HMAC.
7. Legal: Ley 21.719 postergada al 15 oct 2027; basta avisar al inicio que la llamada es automática y queda registrada.
8. Riesgo nuevo: la sede es piso -1; probar señal celular en el escenario hoy.
9. Mi apuesta: "ninguna HH adicional sin respaldo", del audio del capataz al respaldo aprobado por teléfono en el escenario.

## 1. Competidores 2025 a 2026 (lo nuevo respecto de R2)

### 1a. Reporte diario y captura de terreno (WhatsApp, foto, voz)

- **Procore Daily Log Agent.** Uno de 20 agentes: "convierte fotos de terreno, correos, video y notas de voz
  en bitácoras diarias completas". Ningún agente de la página contacta personas (llamadas, SMS, WhatsApp);
  no hay agente de lookahead. Agent Studio solo en nivel Enterprise; precio no público [1].
  LatAm: sitio en español, idioma de los agentes no declarado.
- **Fieldwire (Hilti) Field Intelligence.** Creación de tareas por voz, "talk-to-action" que arma reportes,
  búsqueda en planos, fotos y formularios; IA para RFI [2]. Sin agentes, sin contacto proactivo. Precio por plan no
  indicado en la página.
- **Raken.** La portada no anuncia IA: reporte diario en PDF, tarja por reloj móvil o kiosko, dashboards,
  "API & MCP" nuevo. Precio por demo [3]. Bueno en tarja, nada de reconciliación con terreno.
- **HCSS Field Agent.** El capataz dicta su día en la app HeavyJob y sale un borrador con horas de cuadrilla,
  trabajo, equipos y seguridad. En beta, disponibilidad general a comienzos de 2027; "nada se finaliza
  automáticamente" [4]. Idioma no declarado.
- **Cascade (EE. UU.).** Capataces y subcontratos mandan su día por SMS (texto y foto, sin app); la IA
  **responde pidiendo lo que falta**; traduce del español al inglés guardando el original. Dice 95% de reportes
  de subcontratos entregados (cifra propia, inconsistente con su propio dashboard de 96%). Prueba de 30 días,
  precio no publicado [5]. Es lo más parecido a "preguntar lo que falta", pero por SMS y en EE. UU.
- **Banamind (EAU).** Bot que entra al **grupo de WhatsApp existente**; transcribe audios, etiqueta cada foto
  por proyecto, etapa, zona y tipo de trabajo con confirmación de un toque, pide fotos faltantes, puntúa
  riesgos y envía reportes programados. Foco Golfo/MENA, árabe; español no mencionado; precio no visible [6].
  Es el competidor más cercano al "recolector" del equipo.
- **Otros WhatsApp de reporte, no verificados:** Sifu, SendStatus, Jask Reporter (Camacode, España), OptimIQ,
  Shift AI (Francia) y el repositorio abierto SiteLog (Kenia, Django) aparecieron en búsqueda con la misma
  receta: audio y foto, transcripción, LLM, resumen a las 18:00 [7]. Hardline graba llamadas y recorridos y arma
  bitácoras y RFI (no verificado) [8].
- **Cámaras y progreso (Buildots, OpenSpace, Doxel, ObraLink).**
  - Buildots actualizó su asistente Dot (21 oct 2026): tareas preconfiguradas como "investigar un atraso
    pronosticado" o "verificar el reclamo de un subcontrato contra los datos"; sin costo extra; clientes Turner,
    JE Dunn, HOCHTIEF; no menciona LatAm ni alertas a personas [9].
  - OpenSpace (Waypoint 2026, 10 sep) lanzó un "Agent Ecosystem" para que agentes de terceros usen datos
    visuales y espaciales del sitio (no verificado, resumen de búsqueda) [10].
  - Doxel: sin lanzamiento 2026 propio, foco en data centers (no verificado) [11].
  - **ObraLink (Chile):** medición automática de avance de hormigón, moldaje y enfierradura, sensores de
    resistencia, acabados, conexión con proveedor de hormigón y **OpusMesh para minería** (ubicación de personas y
    maquinaria). Clientes: Echeverría Izquierdo, Terratest, Ingevec, Flesan, Ferrovial; inversión de Polpaico [12].
    Es el actor local de "ver la obra". No toca reporte de oficina técnica ni WhatsApp.

### 1b. Last Planner y restricciones

- **Outbuild (ex ProPlanner, Chile → EE. UU.).** "ProPlanner anuncia el cambio de marca a Outbuild"; el CEO
  dice que creó la empresa en LatAm y que en Chile las constructoras eran "casi anti-innovación"; cientos de
  proyectos en 8 países de LatAm; cambió su idioma principal al inglés [13]. Tiene restricciones con "% de
  restricciones liberadas", causas de no cumplimiento, lookahead, plan semanal, PPC, vínculo con RFI de Procore;
  **no hay IA para restricciones ni avisos a responsables ni WhatsApp**; app solo para iPad [14]. Sus agentes
  2026 (Assistant, Schedule Health, Co-Builder, Generator) son de cronograma [15]. R2 decía "Ipsum/ProPlanner":
  Ipsum fue la empresa anterior del fundador, Franco Giaquinto (no verificado más allá de perfiles) [16].
- **Touchplan, vPlanner, LeanSight.** No pude abrir sus sitios. Touchplan BoardScan ya está en R2. LeanSight no
  aparece como producto en ninguna búsqueda. Ninguno tiene evidencia pública de agentes que contacten personas.
- **Ancla académica chilena:** Lagos, Herrera, Mac Cawley y Alarcón, "An AI Copilot for Make-Ready Planning in the
  Last Planner System", **IGLC 32 (2024)**, PUC. Recomienda restricciones con embeddings de tareas similares;
  3 recomendaciones correctas en 69% de las tareas, ~60% mejor que la línea base de reglas [17]. Sirve para
  justificar la vista Last Planner opcional con un paper revisado por pares.

### 1c. Agentes de voz que llaman a terreno

- **Buildalytic, Brody (EE. UU.).** Confirmado en su portada: llama, envía SMS y correos para pedir lo que falta;
  idiomas incluyen **español** y portugués; "los precios y las promesas esperan aprobación de una persona"; el
  superintendente aprueba el reporte por SMS; **no menciona WhatsApp**; nube en regiones de EE. UU. [18]. Precio
  US$199/mes según R2.
- **ElevenLabs** publica una página de "chatbot para construcción" en español (no abierta) [19], es decir, el
  proveedor ya vende el caso; lo diferencial no es la voz sino qué se dice y qué se registra.
- Nadie encontrado llama al **jefe de obra** para escalar un riesgo con evidencia y registrar su decisión.
  Brody llama hacia abajo (capataces, subcontratos) para reunir datos.

### Tabla

| Herramienta | Qué hace | Para quién | Precio | Chile/LatAm | Hueco que nos deja |
|---|---|---|---|---|---|
| Procore Daily Log Agent | Foto, correo, video, voz → bitácora | GC grande con Procore | Enterprise, no público | Sitio en español | Exige Procore; no pregunta lo que falta; no contacta a nadie |
| Fieldwire Field Intelligence | Tareas y reportes por voz | Cuadrillas, subcontratos | No indicado | Sitio en español | Sin agente proactivo |
| Raken | Reporte diario PDF, tarja | GC y subcontratos EE. UU. | Por demo | No | Tarja no se cruza con terreno |
| HCSS Field Agent | Dictado → borrador de reporte | Obra civil pesada EE. UU. | No público; beta | No | Una persona dicta; no hay oficina técnica |
| Cascade | SMS → reporte; pide lo faltante | GC y subcontratos EE. UU. | Prueba 30 días | No (traduce español) | SMS, no WhatsApp; sin cobro de adicionales |
| Banamind | Bot en grupo WhatsApp, etiqueta fotos, reportes | Pymes y grandes, Golfo | No visible | No | Sin español; sin tarja ni adicionales |
| Buildots Dot | Analista sobre datos de cámara | GC grandes | Incluido | No | Requiere cámaras 360 y BIM |
| ObraLink | Avance por medición, sensores, minería | Constructoras chilenas | No público | Sí: Chile, Perú, México | No hace reporte ni respaldo de adicionales |
| Outbuild | Cronograma + Last Planner + restricciones | GC | No indicado | Origen chileno, 8 países | Restricciones sin IA ni aviso a responsables |
| Brody (Buildalytic) | Llama y escribe a terreno, arma reporte | GC EE. UU. | US$199/mes (R2) | No; nube EE. UU. | No escala hacia arriba; sin WhatsApp |

**Dónde está el espacio en blanco.** La captura (WhatsApp, voz, foto → bitácora) ya es commodity; lo que nadie
hace es convertir esa evidencia en los entregables que la oficina técnica cobra o firma: el respaldo de un
trabajo adicional, la cuadratura de tarja contra terreno y el reporte completo sin perseguir a nadie. Los agentes
de cambio que existen (Procore Change Analyst, Trunk Tools Change agent, ver R2) leen documentos y RFI, no el
audio del capataz ni la foto sin texto. Y ninguno escala hacia arriba por teléfono con la evidencia y deja
registrada la decisión, en español y para una obra minera sin BIM ni cámaras.

## 2. Llamada saliente este fin de semana (ElevenLabs + Twilio)

### Lo verificado

- **Cómo funciona.** En ElevenLabs: Channels → Telephony → Import number → From Twilio (etiqueta, número, SID,
  token o API key). ElevenLabs configura el número solo. Llamada de prueba: botón Outbound call → agente →
  número destino → Send Test Call. Como el agente inicia, hay que configurar el primer mensaje [20].
- **Twilio pagado es obligatorio en la práctica.**
  - ElevenLabs: "All you need is a paid Twilio account and an active Twilio phone number" [21].
  - Twilio en prueba: solo números verificados (máx. 5), solo dentro del país de registro, 10 min por llamada,
    75 min en total, número de prueba, expira a los 30 días, y **`<Stream>` y `<ConversationRelay>` bloqueados**
    [22][23]. ElevenLabs usa streaming de audio, así que la prueba no sirve.
  - Al pagar se levanta la restricción de números verificados [24].
- **Número.** Un número chileno pide paquete regulatorio con identidad y **dirección en Chile** [25]; el tiempo de
  aprobación no está publicado. Lo rápido es comprar un número de EE. UU. y habilitar Chile en Voice → Settings →
  Geo permissions (error 21215 si no) [26].
- **Costo por minuto.**
  - ElevenLabs Agents: US$0,08/min extra en todos los planes; Free incluye 15 min; Starter US$6/mes
    (US$1 el primer mes) con 75 min; el LLM se cobra aparte según modelo; la telefonía la cobra Twilio [27].
  - Twilio: saliente a móvil chileno US$0,0746/min; número local chileno US$7/mes [28].
  - Total ~US$0,16/min + LLM. Diez ensayos de 2 min cuestan menos de US$5.
  - Si el plan Free de ElevenLabs permite importar números: **no verificado**; recomiendo Starter.
- **Español y latencia.**
  - Flash v2.5 soporta español entre 32 idiomas; la página de modelos nombra "Spanish (Spain, Mexico)" y no
    menciona variante chilena [29]. Hay que elegir una voz latinoamericana en la Voice Library y probarla; voz
    chilena disponible: no verificado.
  - Latencia: el modelo genera en ~75 ms más red y aplicación [30]. El presupuesto ilustrativo de ElevenLabs para un
    turno completo es ~680 ms en P50 y ~1,56 s en P95; recomiendan `ulaw_8000` para telefonía [31]. Llamando de
    EE. UU. a Chile habrá algo más (no medido).
- **Pasar el contexto (riesgo y evidencia).**
  - `POST https://api.elevenlabs.io/v1/convai/twilio/outbound-call` con `agent_id`, `agent_phone_number_id`,
    `to_number` y `conversation_initiation_client_data.dynamic_variables` [32].
  - En el prompt y el primer mensaje van `{{riesgo}}`, `{{frente}}`, `{{evidencia}}`, `{{hh}}`, `{{opciones}}` [33].
    Si el agente define variables, la llamada debe enviarlas todas.
  - Si se manda `conversation_initiation_client_data`, **no corre** el webhook de inicio de conversación; mandar
    todo en la llamada.
  - La respuesta incluye `conversation_id` y `callSid`; existe `twilio_machine_detection` para colgar si contesta
    el buzón [32].
- **Recibir la respuesta.**
  - "Data collection": se definen campos (string, boolean, integer, number) que un LLM extrae del transcript; por
    ejemplo `decision`, `responsable`, `plazo`, `pide_visita` [34].
  - Webhook post-llamada `post_call_transcription` con `transcript`, `analysis` (resumen, `call_successful`,
    `data_collection_results`) y las variables enviadas. Firma HMAC en `ElevenLabs-Signature`; debe responder
    200 [35].
  - También hay `call_initiation_failure` (busy, no-answer) para el plan B [35].
- **Ley chilena sobre grabación.**
  - Código Penal art. 161-A sanciona captar o grabar conversaciones privadas sin autorización del afectado. La
    lectura dominante (Corte Suprema, Rol 35.159-2017) es que el interlocutor no es un "intruso", pero no es
    uniforme [36].
  - La Ley 21.719 de datos personales se **postergó al 15 de octubre de 2027** por la Ley 21.855, publicada el
    23 nov 2026 [37]. Hoy rige la Ley 19.628.
  - Twilio indica que desde agosto 2025 las llamadas automatizadas o masivas en Chile deben usar prefijo +56600
    (deseadas) o +56809 (no deseadas) [38]. No aplica a una demo con un compañero que consiente; sí a producción.
  - Práctica segura: primer mensaje "Hola, te llama el asistente automático de la obra; la llamada queda
    registrada", y llamar solo a compañeros que aceptan. Sin datos personales reales (bases p. 14).

### Camino más simple (~3 h)

1. **ElevenLabs, 30 min.** Plan Starter. Crear agente: idioma español, LLM rápido, voz latinoamericana.
   Primer mensaje con variables. Prompt corto: presenta el riesgo en 2 frases, da 2 opciones, confirma la
   decisión repitiéndola y corta. Configurar los campos de data collection.
2. **Twilio, 30 min.** Crear cuenta, pagar (tarjeta y saldo mínimo), comprar número de EE. UU. con voz, habilitar
   Chile en Geo permissions. Crear una API key.
3. **Unir, 15 min.** Importar el número en ElevenLabs y hacer la llamada de prueba desde el dashboard al
   celular de un compañero.
4. **Backend, 60 min.** Endpoint (edge function de Supabase o servidor del equipo) que lee el riesgo desde
   `novedades`, llama a `outbound-call` con `dynamic_variables`, y recibe el webhook post-llamada (verificar
   HMAC, guardar `decision` y resumen en una tabla, y la UI lo muestra). Para que el tablero cambie **durante** la
   llamada, agregar una herramienta de servidor `registrar_decision` que el agente llama al confirmar (si sobra
   tiempo).
5. **Ensayo, 45 min.** Tres llamadas seguidas desde el lugar exacto del escenario (piso -1: probar señal; si no
   hay, que el celular use llamadas por Wi-Fi). Grabar pantalla y audio de una llamada buena.

### Planes B

- **B1, en vivo sin teléfono:** el mismo agente con las mismas variables, conversando desde el navegador del
  laptop (prueba del dashboard o widget). La decisión entra por el mismo webhook.
- **B2, grabación:** reproducir la llamada grabada en el ensayo, con la etiqueta "GRABADO" en pantalla.
- **Descartado para este fin de semana:** llamada por WhatsApp vía ElevenLabs. Pide WhatsApp Business importado,
  llamadas habilitadas, medio de pago y una plantilla de permiso aprobada por Meta; un número activo en la app
  WhatsApp Business no se puede importar [39][40].

## 3. Siguiente nivel: ideas WOW, ordenadas

Presupuesto: 5 personas × ~18 h ≈ 90 h. Supuesto: los recolectores ya dejan `novedades` normalizadas en Supabase.

### 1. Ninguna HH adicional sin respaldo (mi elección)

- **Dolor:** ~500 HH adicionales mal registradas que no se pudieron cobrar.
- **Momento en la demo (60 s):** llega un audio del capataz: "tuvimos que desarmar la bandeja porque venía mal,
  seis personas toda la tarde". El agente lo marca como trabajo adicional probable (no está en el programa ni en
  el alcance), calcula las HH con la tarja (6 × 4 = 24 HH) y arma la carpeta de respaldo: foto, audio transcrito,
  hora, frente, partida afectada y el plazo de aviso del contrato. Suena el celular del jefe de obra en el
  escenario. El agente le resume y pregunta: "¿lo notifico al mandante?". Él responde "sí", y el tablero pasa a
  "Adicional N°07 respaldado, borrador de carta listo". Un contador muestra "HH adicionales sin respaldo: 0".
- **Por qué impresiona:** hay plata visible, el teléfono suena y el ciclo se cierra en menos de un minuto.
  Tiene un plazo real: en contratos tipo FIDIC 2017 el aviso de reclamo vence a los 28 días [41]; el plazo de los
  contratos mineros chilenos varía (preguntar al entrevistado). Ningún competidor revisado hace esto desde el chat
  de terreno.
- **Costo:** 18 a 24 h (clasificador y tabla de alcance 3 h, HH desde tarja 2 h, carpeta en HTML o PDF 4 h,
  llamada 6 a 8 h, UI y contador 3 h, datos de demo y ensayo 4 h).
- **Riesgo principal:** falsos positivos (todo parece adicional). Se controla porque el jefe de obra aprueba
  siempre y el agente muestra por qué lo marcó. Riesgo secundario: la señal celular.

### 2. El reporte diario que se completa solo

- **Dolor:** 4 h por reporte porque falta la mitad de los datos.
- **Momento (45 s):** tablero con "Completitud del reporte: 52%" y un cronómetro. El agente manda 3 preguntas
  dirigidas por WhatsApp con botones ("¿Cuántos en el frente Chancado 3 hoy?"); llegan las respuestas, la barra
  sube a 100% y sale el reporte. "4 h → 7 min".
- **Por qué impresiona:** es el dolor exacto del entrevistado y se ve medido. Sola es menos diferencial (Cascade y
  Banamind ya piden lo que falta), por eso conviene como escenario de la idea 1, no como cierre.
- **Costo:** 16 a 22 h (esquema de reporte por frente 4 h, detector de faltantes 4 h, preguntas por WhatsApp 6 h,
  UI 4 h).
- **Riesgo:** el canal WhatsApp (sandbox, plantilla, ventana de 24 h; ver R3). Plan B: Telegram.

### 3. ¿De qué frente es esta foto?

- **Dolor:** fotos sin texto; hoy adivina el frente cruzando foto, programa y plano.
- **Momento (20 s):** entra una foto sin texto. El agente propone "Frente Correa 2, montaje estructura, 82%" con
  la razón (remitente, hora, cuadrilla asignada en el programa, lo que se ve). Si la confianza es baja, pregunta con
  dos botones.
- **Por qué impresiona:** reemplaza un trabajo de detective que el jurado reconoce. Es la base de 1 y 2.
- **Costo:** 10 a 14 h.
- **Riesgo:** la visión falla en fotos de montaje parecidas; apoyarse en remitente, hora y programa, no solo en
  la imagen.

### 4. Cuadratura de tarja contra terreno

- **Dolor:** la tarja no cuadra con el terreno.
- **Momento (20 s):** "Frente X: 12 tarjados, el capataz reporta 8, las fotos muestran 7. Diferencia 4 personas ×
  9 h = 36 HH". El agente pregunta al capataz o lo deja para el administrador.
- **Por qué impresiona:** toca costo directo y control de subcontratos.
- **Costo:** 10 a 16 h.
- **Riesgo:** contar personas en fotos es poco confiable y sensible (datos personales, Ley 19.628; tema laboral).
  Cruzar tarja contra lo que reporta el capataz y no identificar personas.

### 5. Obra nueva en dos minutos

- **Dolor:** "que se adapte a cualquier obra".
- **Momento (15 s):** se sube el programa exportado de Primavera (o Excel) y la lista de capataces, y el agente
  crea los frentes y empieza a asignarles novedades.
- **Por qué impresiona:** responde "¿qué necesita para funcionar en una empresa real?", una de las 5 preguntas.
- **Costo:** 8 a 12 h (lector de XER o Excel; formato XER no verificado aquí).
- **Riesgo:** poco visual; mejor como diapositiva de 10 s si falta tiempo.

### Recomendación

Construir 3 + 2 como base (frente inferido y reporte que se completa) y 1 como clímax: la llamada no es el
producto, es la forma en que un adicional de 24 HH se convierte en un respaldo aprobado antes de que venza el plazo.
Eso diferencia de todo lo de la tabla y responde a Daniel con algo que suena en el escenario y se traduce en
plata. Hoy: preguntar al entrevistado la tarifa por HH y el plazo de aviso de su contrato para poner un número
real en pesos.

## Fuentes

[1] https://www.procore.com/ai/agents
[2] https://www.fieldwire.com/ai/
[3] https://www.rakenapp.com/
[4] https://www.hcss.com/ai/field-agent/
[5] https://cascadetechnology.ai/
[6] https://banamind.ai/
[7] No verificado (solo búsqueda): https://www.getsifu.ai/construction-reports-whatsapp ; https://sendstatus.co/contractors-remodelers-update-report-software ; https://camacode.es/proyectos/informes-de-obra-whatsapp/ ; https://optimiqai.com/blog/como-automatizar-el-control-de-avances-de-obra-con-whatsapp-e-ia/ ; https://www.shiftai.ai/secteurs/btp ; https://github.com/Zamzamke/sitelog
[8] No verificado: https://datadrivenaec.com/tools/hardline
[9] https://www.prnewswire.com/il/news-releases/buildots-upgrades-dot-turning-its-ai-assistant-into-an-on-demand-construction-analyst-for-project-teams-302915371.html
[10] No verificado: https://www.forconstructionpros.com/construction-technology/surveying-layout/product/22974588/openspace-openspace-expands-construction-platform-with-ai-and-progress-tracking
[11] No verificado: https://www.doxel.ai/resources
[12] https://www.obralink.com/
[13] https://www.outbuild.com/blog/proplanner-is-now-outbuild
[14] https://www.outbuild.com/blog/last-planner-software
[15] https://www.outbuild.com/q2-2026-launch
[16] No verificado: https://yespress.io/franco-giaquinto ; https://www.outbuild.com/blog/outbuild-secures-11-million-in-series-a-funding
[17] https://iglc.net/Papers/Details/2290 (DOI 10.24928/2024/0155)
[18] https://www.buildalytic.com/
[19] No verificado: https://elevenlabs.io/es/chatbot/construction
[20] https://elevenlabs.io/docs/agents-platform/phone-numbers/twilio-integration/native-integration
[21] https://elevenlabs.io/docs/help-center/product/eleven-agents/can-i-connect-twilio-to-eleven-agents.md
[22] https://www.twilio.com/docs/usage/trials
[23] https://www.twilio.com/docs/usage/trials/try-out-voice
[24] https://www.twilio.com/docs/usage/tutorials/how-to-use-your-free-trial-account
[25] No verificado (resumen de búsqueda): https://www.twilio.com/en-us/guidelines/cl/regulatory
[26] No verificado (resumen de búsqueda): https://www.twilio.com/docs/voice/tutorials/voice-dialing-geographic-permissions
[27] https://elevenlabs.io/pricing/agents
[28] https://www.twilio.com/en-us/voice/pricing/cl
[29] https://elevenlabs.io/docs/overview/models
[30] https://elevenlabs.io/blog/meet-flash
[31] https://elevenlabs.io/blog/voice-agent-latency-optimization
[32] https://elevenlabs.io/docs/eleven-agents/api-reference/twilio/outbound-call.md
[33] https://elevenlabs.io/docs/eleven-agents/customization/personalization/dynamic-variables
[34] https://elevenlabs.io/docs/eleven-agents/customization/agent-analysis/data-collection
[35] https://elevenlabs.io/docs/eleven-agents/workflows/post-call-webhooks.md
[36] https://www.recordinglaw.com/es/world-laws/world-recording-laws/chile-recording-laws/ (sitio comercial; el fallo no lo abrí)
[37] No verificado en el Diario Oficial; resumen de búsqueda de https://www.garrigues.com/es_ES/noticia/chile-aplaza-octubre-2027-entrada-vigencia-nueva-ley-proteccion-datos-personales-modifica y https://www.diarioconstitucional.cl/legislativo/publican-ley-que-posterga-la-entrada-en-vigor-de-la-normativa-sobre-proteccion-de-datos-personales ; la fecha del 15 oct 2027 coincide con [36]
[38] https://www.twilio.com/en-us/guidelines/cl/chile--voice-guidelines---twilio
[39] https://elevenlabs.io/docs/eleven-agents/whatsapp.md
[40] No verificado (resumen de búsqueda): https://elevenlabs.io/docs/eleven-agents/whatsapp/outbound.md
[41] https://bclplaw.com/en-US/thought-leadership/time-bars-under-fidic-2017-are-more-notices-the-answer.html (comentario de estudio jurídico, no el texto FIDIC)
