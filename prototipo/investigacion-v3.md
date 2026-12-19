# Brief v3: vanguardia, llamada sin Twilio y hardware de obra

Fecha: sáb 19 dic 2026, ~17:00. Extiende `prototipo/investigacion-v2.md` (no repite Procore, Fieldwire,
Raken, HCSS, Cascade, Banamind, Brody, Outbuild ni ObraLink). Herramienta: agent-reach no está
instalado (`agent-reach not found`); usé WebSearch y WebFetch. Lo marcado "no verificado" viene de
un resumen de búsqueda o de una página que no pude abrir (403 en ENR, BusinessWire, GeekWire, kaya.ai).

## Resumen ejecutivo

1. La vanguardia 2025-2026 converge en "agentes que actúan con aprobación humana y citan la evidencia" (ALICE Agent, Trunk Tools, Datagrid, Shackleton).
2. La captura sin app por WhatsApp o SMS ya la hacen Klutch (Bling, Bain Capital Ventures) y otros; no es diferencial.
3. Nadie de los revisados infiere el programa desde fotos de WhatsApp ni llama por voz hacia arriba con evidencia: ahí seguimos solos.
4. Los "eventos de cambio con impacto" (TrunkChange, Karmen, Document Crunch) son la feature más cercana a nuestro adicional; ninguno parte del audio del capataz.
5. El hardware de vanguardia (Versatile en el gancho de la grúa, WakeCap en el casco) vende "hechos en vez de discusiones": una fuente física que nadie tipea.
6. ElevenLabs no vende números para agentes; las "simulaciones" que vio Daniel son pruebas con un usuario simulado por LLM, no hacen sonar un teléfono.
7. Camino más barato para que suene un celular: "llamada" en el navegador del celular (WebRTC del SDK de ElevenLabs), US$0 a US$1, funciona por Wi-Fi en el piso -1.
8. Llamada telefónica real: ElevenLabs Starter (US$1) + Twilio pagado (~US$20 de carga, no verificado oficialmente); queda como mejora si alguien paga hoy.
9. Hardware elegido: "tótem de frente" (LD2450 cuenta sin identificar + anillo LED que cambia cuando la llamada resuelve), 3 h la versión mínima, 6 a 7 h la completa.
10. Agregar en 18 h: evidencia citada en cada tarjeta, adicional como evento de cambio con reloj de plazo, y la fuente física que contradice la tarja.

## 1. Startups de vanguardia (2024-2026)

Formato: qué hace, feature clave, inversor y fecha, qué tomamos para la demo.

### 1a. Agentes para operación de obra y oficina técnica

- **Trunk Tools (EE. UU.).** Capa "Cortex" que lee todos los documentos del proyecto y los conecta;
  agentes TrunkText (pregunta y respuesta con cita), TrunkRFI, TrunkSubmittal, TrunkReview y
  **TrunkChange**: "the revision becomes a drafted change event, with its impact attached" [1]. Serie B
  de US$40 M liderada por Insight Partners, 24 jul 2025; total US$70 M [2]. Su sitio no menciona SMS ni
  trabajadores de terreno [1]. Procore le habría cortado el acceso a su API en oct 2025 (no verificado).
  Tomamos: respuestas siempre con cita, y el adicional como "evento de cambio con su impacto adjunto".
- **Datagrid (EE. UU., hoy "a Procore company").** Agentes Deep Search, Submittal Review, RFI y Daily Log
  ("turns field photos, emails, video, and voice notes into completed daily logs") [3]. Procore lo compró
  el 20 ene 2026 y en mayo 2026 integró su constructor de agentes (no verificado, resumen de búsqueda) [4].
  Tomamos: el reporte diario desde foto y voz es commodity de Procore; no lo vendemos como novedad.
- **Shackleton AI (Nueva York).** "Sistema operativo agéntico" para desarrollo y construcción: redacta
  RFI, convierte notas de terreno en reportes diarios, marca cambios de presupuesto y persigue
  submittals vencidos, "with human review and approval built in". Semilla de US$5 M liderada por Battery
  Ventures, 4 nov 2026 [5]. Tomamos: "perseguir lo vencido" es el discurso de moda del VC; nosotros lo
  hacemos por voz.
- **Klutch AI (Seattle).** Agentes que viven en WhatsApp, SMS y correo; "Bob AI" captura datos de obra por
  SMS y WhatsApp. Semilla de US$8 M liderada por Bling Capital y Bain Capital Ventures, 26 jun 2025 (no
  verificado: BusinessWire y GeekWire dieron 403; resumen de búsqueda) [6]. Tomamos: valida el canal
  WhatsApp; el jurado puede conocerlo, así que lo nuestro tiene que ir más allá de la captura.
- **Constructable (YC S23).** Gestión de proyecto para contratistas medianos con búsqueda IA sobre fotos y
  documentos y "fill in punch list items as you narrate" [7]. Tomamos: dictado como entrada, nada más.
- **Opusense AI (YC X25/primavera 2025, Toronto).** Inspector dicta o fotografía; sale el informe en el
  formato de la firma, offline, con panel web [8]. Tomamos: el borrador del reporte "en el formato de la
  empresa" es un detalle que convence.
- **YC 2026 (directorio de construcción).** Telamont (F2026, riesgos contractuales en documentos),
  Alloovium (S2026, inteligencia documental), Taskhorse (W2026, papeleo desde licitación a cierre),
  Constor (F2026, cubicación y presupuesto con visión) [9][10]. Ninguno es de terreno: YC 2026 apuesta por
  documentos y preconstrucción, no por la obra en marcha. Es un hueco a decir en el pitch.
- **Dream (a16z).** Semilla de US$17 M para "modelos de mundo" de construcción, 29 oct 2026 (no
  verificado) [11]. Unlimited Industries (a16z y CIV, US$12 M, 2025, constructora "AI-native", no
  verificado) [11]. No encontré una empresa a16z de agentes de terreno.

### 1b. Programa: inferencia, generación y pronóstico

- **ALICE Technologies.** Insights Agent (sep 2025, chat sobre el cronograma) y **ALICE Agent** (3 dic
  2026): el usuario describe cambios masivos y el agente los redacta como "plan de revisión" con acción,
  tarea y razón; el planificador lo aprueba antes de aplicarlo. "It drafts, and the user approves" [12].
  Última ronda: Serie B de US$30 M (2023, no verificado) [13]. Tomamos: el formato exacto de nuestras
  tarjetas (acción, objetivo, razón, Aprobar).
- **Karmen (YC F2024).** "Builds your baseline schedules from project documents, and updates them as your
  project evolves"; también lee correo y mensajes para seguir órdenes de cambio y avisar si un
  subcontrato afecta plazo o alcance [14]. Tomamos: es lo más cercano a "inferir el programa", pero desde
  documentos; desde fotos de terreno no lo hace nadie de los revisados.
- **nPlan (Londres).** Pronostica atrasos y sobrecostos con 750.000 cronogramas históricos. Serie B de
  US$16 M, 17 oct 2025 (CapHorn, Chevron Technology Ventures, Suffolk Technologies) [15]. Tomamos: una
  línea de pronóstico ("a este ritmo termina el 29") en la partida atrasada.
- **Buildots (Israel).** Avance por visión contra el modelo y el programa; Serie D de US$45 M liderada por
  Qumra, 29 may 2025, total US$166 M [16]; su asistente Dot ya "verifica reclamos de subcontratos contra
  los datos" (ver v2). Tomamos: la palabra "verificar" contra datos, no contra opiniones.
- **Track3D (EE. UU./India).** Une capturas de realidad, cuantifica lo instalado por actividad en 6 h y da
  "early delay alerts" [17]. Serie A de US$10 M liderada por Ironspring, sep 2025 (no verificado) [18].
- **Disperse (Reino Unido)** fue comprada por OpenSpace en oct 2025 (no verificado) [18]. **Doxel**: última
  ronda pública US$40 M en 2021 (no verificado) [19].

### 1c. Voz hacia la obra

Sin cambios respecto de la v2: Brody (Buildalytic) sigue siendo el único que llama a terreno, y hacia
abajo. En la búsqueda de 2026 solo aparecieron agentes de voz que atienden llamadas de clientes (Chime
Labs, Australia, no verificado) [20]. Llamar hacia arriba con evidencia sigue sin dueño.

### 1d. Adicionales y órdenes de cambio

- **TrunkChange** (arriba) y **Karmen** (arriba) detectan eventos de cambio desde revisiones y correos.
- **Document Crunch (Atlanta).** Cumplimiento contractual durante la ejecución, con LLM específicos de
  contratos de construcción. Serie B de US$21,5 M, 9 oct 2024, liderada por Titanium Ventures (no
  verificado) [21]. Tomamos: el plazo de aviso del contrato como reloj visible en la tarjeta.
- **Versatile** (abajo): "Disputes get settled with facts instead of arguments" [22]. Es el argumento
  para respaldar un adicional con un dato físico.

### 1e. Hardware de obra para personal y avance

- **Versatile (San Francisco).** Sensor bajo el gancho de la grúa: cada izaje registra peso, foto bajo el
  gancho, GPS, hora y clima; muestra avance de montaje y atrasos documentados [22]. Serie B de US$80 M
  liderada por Insight Partners, sep 2021 (no verificado) [23].
- **WakeCap (EE. UU./Arabia Saudita).** Dispositivo en el casco con red inalámbrica propia: acceso de
  trabajadores, uso de equipos, alertas de seguridad y avance. Serie A de US$28 M liderada por UP.Partners,
  14 may 2025; 150 M de horas hombre registradas [24]. Es el competidor directo de "la tarja no cuadra con
  el terreno", con hardware propio y caro.
- **Kwant AI** (credenciales y rastreadores, semilla US$3,9 M) y **Triax Spot-r** (no verificados) [25];
  **Pillar Technologies** (cápsulas de monitoreo ambiental, no verificado) [26]; **Built Robotics**
  (maquinaria autónoma, última ronda privada 2022, no verificado) [19].

### 1f. Revisados sin hallazgo útil

Kojo (compras de materiales), Togal.AI (cubicación; nota convertible 2025, no verificado), Bild AI (YC W25,
presupuesto de puertas y quincallería; semilla US$3,1 M liderada por Khosla, jul 2025, no verificado)
[27], Kaya AI (cadena de suministro; pre-semilla US$5,3 M, ene 2025, no verificado), ConCntric
(preconstrucción; Serie A US$10 M, 7 oct 2025, no verificado) y Slate Technologies (sin novedades 2025).
No encontré Fieldly, Probuild ni Struct como empresas de construcción con IA; Sitemate no dio resultados
de 2025. Ninguno toca la oficina técnica en terreno.

## 2. Hacia dónde converge la vanguardia

1. Captura sin app en el canal que ya existe (WhatsApp, SMS, voz): Klutch, Datagrid, Opusense, Cascade.
2. El agente redacta, la persona aprueba, con un plan itemizado: ALICE Agent, Shackleton, HCSS.
3. Toda afirmación con su cita a la fuente: Trunk Tools, Datagrid, Buildots Dot.
4. Avance medido contra programa y pronóstico de atraso: Buildots, Track3D, nPlan.
5. Eventos de cambio con impacto y plazo: TrunkChange, Karmen, Document Crunch.
6. Una fuente física que nadie tipea ("hechos, no discusiones"): Versatile, WakeCap.
7. Preguntarle al proyecto en lenguaje natural: TrunkText, ALICE Insights, Buildots Dot.
8. Perseguir lo que falta o está vencido: Shackleton, Cascade, Brody (este último por voz).

### Matriz de features

| # | Feature | Quién la tiene | Demo hoy | Agregar en ~18 h | Costo |
|---|---|---|---|---|---|
| 1 | Captura por WhatsApp, foto, audio, video | Klutch, Datagrid, Banamind | Sí (chat simulado) | Ya está | 0 h |
| 2 | Redacta y la persona aprueba | ALICE, Shackleton | Sí (Aprobar, Editar, Rechazar) | Mostrar el "plan" con acción, objetivo y razón | 1 h |
| 3 | Cada afirmación con su cita | Trunk Tools, Datagrid | Parcial (evidencia en la tarjeta) | Clic en cada número abre la foto, fila de tarja o audio exacto | 3 h |
| 4 | Avance contra programa | Buildots, Track3D | Parcial (Gantt plan contra visto) | Ya está | 0 h |
| 5 | Pronóstico de atraso | nPlan, Track3D | No | "A este ritmo termina el X" con regresión lineal simple | 2 h |
| 6 | Evento de cambio con impacto y plazo | TrunkChange, Karmen, Document Crunch | Opcional (posible adicional) | Adicional con HH, $ y reloj del plazo de aviso | 6 h (ya estimado en v2) |
| 7 | Fuente física objetiva | Versatile, WakeCap | No | Tótem de frente (sección 4) | 3 a 7 h |
| 8 | Preguntarle a la obra | TrunkText, ALICE Insights | No | Caja "pregúntale a la torre" sobre las tablas | 3 h |
| 9 | Perseguir lo que falta | Shackleton, Cascade | Sí (chat) | Ya está | 0 h |
| 10 | Llamar por voz con evidencia | Brody (solo hacia abajo) | Planeado | Llamada en la app (sección 3) | 3 a 4 h |
| 11 | Inferir programa desde fotos | Nadie revisado (Karmen desde documentos) | Planeado | Mantener "inferido de 12 fotos, editable" | ya en pieza B |

Lo que solo tenemos nosotros: 10 y 11, en español, en WhatsApp, sin BIM ni cámaras 360.

## 3. ElevenLabs: que suene un celular sin comprar Twilio

### Lo verificado

- ElevenLabs no vende números para sus agentes. La API de números solo tiene importar, listar, ver,
  actualizar y borrar [28]. Los proveedores soportados son Twilio, Vonage, Telnyx, Plivo, Exotel,
  Bandwidth, Sinch, Vobiz, Voximplant y Azure/Teams, todos con cuenta y número propios [29].
- "Reception" sí trae número, pero es otro producto: recepcionista para pymes, solo entrante,
  números de EE. UU. y Canadá [30][31]. No sirve para que el agente llame.
- Las simulaciones que vio Daniel no hacen sonar un teléfono. Agent Testing tiene tres tipos:
  Simulation ("multi-turn conversations with a simulated user"), Next Reply y Tool Call; se corren desde
  el panel, la API o `elevenlabs agents test <agent_id>`, y `repeat_count` (2 a 20) da una tasa de éxito
  [32]. Sirven para ensayar V8 sin gastar minutos de teléfono, no para la sala.
- La llamada de prueba del panel (Telephony → Outbound call → Send Test Call) exige un número
  importado de Twilio; un "Verified Caller ID" de Twilio sirve solo para salientes [33], y la cuenta de
  prueba de Twilio bloquea el streaming (ver v2).
- El SDK web conversa por WebRTC (`@elevenlabs/client`, voz por WebRTC por defecto; agentes públicos
  con `agentId`, privados con `conversationToken`) [34]. Acepta `dynamicVariables` [35] y `clientTools`,
  funciones que el agente ejecuta en la página, "such as triggering browser events or updating the UI"
  [36]. `onMessage` entrega la transcripción de ambos lados [34].
- Costo. Free incluye 15 min; Starter US$6/mes (US$1 el primer mes); US$0,08/min extra; "ElevenLabs
  doesn't add a telephony fee" [37].

### El camino más barato para la sala (recomendado como principal)

"Llamada" dentro de la app que ya corre en los celulares del equipo (el chat con aspecto de WhatsApp):

1. Al abrir el chat, un botón "Entrar a la obra" desbloquea el audio (iOS exige un toque antes de sonar).
2. Cuando la auditoría decide llamar, escribe una fila en Supabase; por realtime, el celular del
   "capataz" muestra la pantalla "Torre de control, llamada entrante" con ringtone en bucle (y vibración
   en Android; iOS Safari no vibra).
3. Al tocar "Contestar": `Conversation.startSession({ agentId, dynamicVariables: {riesgo, frente,
   evidencia, opciones} , clientTools: { registrar_decision } })`.
4. `onMessage` pinta subtítulos en el celular (lo pide `producto.md`). `registrar_decision` escribe la
   respuesta en Supabase y el panel cambia durante la llamada; el webhook post-llamada queda de
   respaldo.

Costo: minutos del agente (los 15 del plan Free alcanzan para unos 5 ensayos; Starter da 75). Tiempo:
3 a 4 h. Ventajas: funciona por Wi-Fi en el piso -1, sin número ni Geo permissions, y con subtítulos.
Lo honesto en pantalla: "llamada por la app; en producción, telefonía".

### Si alguien paga hoy: llamada telefónica real

ElevenLabs Starter (US$1) + Twilio pagado (las guías de terceros dicen carga mínima de US$20; no
verificado en Twilio [38]) + número de EE. UU. con Chile habilitado en Geo permissions + "Send Test Call".
~US$22 y 1 a 1,5 h, más la prueba de señal en el escenario. Es más creíble ("suena de verdad"), pero
depende de la señal del piso -1.

### Plan B

La grabación rotulada "grabada" de la v2. Las simulaciones de Agent Testing quedan como la prueba V8
automatizada: tres escenarios (capataz responde "a las 11", capataz no sabe, jefe de obra dice "sí,
notifica") con `repeat_count: 5`.

## 4. Hardware: tres usos para la oficina técnica, ordenados

Supuesto: un ESP32-S3 por pieza, Wi-Fi de 2,4 GHz desde el hotspot de un celular (el S3 no usa 5 GHz), y
escritura directa a la API REST de Supabase con una clave limitada a una tabla `sensor_events`.

### 1. Tótem de frente: cuenta sin identificar y muestra si el frente está listo (elegido)

- Qué es. Un ESP32-S3 N16R8 con el radar HLK-LD2450 mirando el frente, el anillo WS2812B y el botón
  arcade; opcional, la TFT de 2,8" con el estado en texto. El radar cuenta personas en una zona (hasta 3
  objetivos, 3 zonas, X ±4,86 m, Y hasta 7,56 m) [39]. No hay imagen ni identidad: solo un número por
  minuto.
- Momento en la demo. Paso 2 de la escena: "Escalera" tiene el tótem sobre una mesa. Un compañero se
  para frente a él; el panel muestra "Escalera: 1 persona detectada, programa pide 3, tarja dice 1" y la
  falla de cuadrilla incompleta aparece con la fuente física citada. Paso 3: el anillo del tótem
  "Oficina 7" está rojo ("frente no listo"); cuando el capataz eléctrico responde en la llamada "a las 11
  está", el anillo pasa a ámbar con "listo 11:00" en la TFT. El botón arcade es "frente listo": el
  capataz lo aprieta y el panel lo registra con hora.
- Por qué suma WOW. Cierra el ciclo físico: la obra le habla al agente y el agente le responde a la
  obra con una luz. Es la feature 6 de la vanguardia (Versatile, WakeCap) hecha con US$10 de hardware y
  sin identificar a nadie. Y el límite de 3 objetivos calza justo con "1 de 3".
- Horas. Anillo y botón leyendo el estado del frente desde Supabase: 2 a 3 h (FastLED o NeoPixel,
  `HTTPClient` con sondeo cada 2 s). Radar: 3 a 4 h; ESPHome tiene el componente `ld2450` nativo con
  `target_count` por zona [39]; en Arduino, un reporte dice que la UART a 256000 baudios es inestable (no
  verificado) [40], así que conviene ESPHome con `http_request` o bajar el baud desde la app de HLK.
  TFT: +1,5 h. Total: 6 a 7 h; la versión mínima (solo luz y botón) en 3 h.
- Riesgos. Falsos positivos del radar por movimiento de fondo (calibrar la zona en la sala); Wi-Fi
  del subterráneo (usar hotspot propio); privacidad baja: cuenta, no identifica, por lo que no trata
  datos personales en el sentido de la Ley 19.628. Aun así, en una obra real es una medida de control:
  el art. 154 del Código del Trabajo pide que sea general e impersonal y respete la dignidad (no
  verificado en el texto; dictámenes de la DT sobre 154 bis [41]). Decirlo en el pitch: "contamos
  cuántos, nunca quién".

### 2. Credencial del capataz: RFID más teclado declara la cuadrilla del frente

- Qué es. RC522 + teclado 4x4 + LCD 16x2 en el frente. El capataz pasa su tarjeta, marca el número de
  personas que tiene en ese frente y confirma; sale una fila "frente, capataz, personas, hora" que se
  cruza con la tarja.
- Momento. Paso 2: el capataz de carpintería pasa su tarjeta en "Escalera" y marca 1; el agente lo
  cruza con la tarja (1) y el programa (3).
- WOW. Medio: es tangible, pero parece un reloj control.
- Horas. 3 a 4 h (librería MFRC522 por SPI, teclado y LCD son de manual).
- Riesgos. Identifica al capataz (dato personal, Ley 19.628). Si se usa por trabajador pasa a ser un
  sistema de registro de asistencia, que en Chile exige certificación de un tercero y autorización de la
  DT según la Resolución Exenta N°38 de 2024 [42]. Por eso solo el capataz, y solo para declarar el
  frente, no horas.

### 3. ESP32-CAM como recolector: foto del frente cada N minutos

- Qué es. El ESP32-S3 CAM (OV2640) sube una foto cada N minutos a Supabase Storage; entra al mismo
  recolector que las fotos de WhatsApp y alimenta el "avance visto".
- Momento. Paso 1: entre las fotos del chat aparece una "del tótem cámara, 16:40, Escalera".
- WOW. Bajo: el jurado ya vio fotos; y OpenSpace, Buildots y Track3D lo hacen con cámaras mejores.
- Horas. 3 a 4 h.
- Riesgos. Capta caras: dato personal, exige letrero y difuminado; la calidad del OV2640 puede no
  bastar para que el modelo reconozca la partida.

Variante que vale mencionar en el pitch, no construir: un "botón de reporte" con el INMP441 y el
MAX98357A, donde el maestro aprieta, habla 10 s y el audio entra como novedad con el frente ya sabido.
Ataca "capturar lo que hizo cada maestro sin WhatsApp", pero son 5 a 7 h y compite con el audio de
WhatsApp que ya tenemos.

**Elección: el 1, en su versión mínima primero** (luz y botón, 3 h), y el radar solo si a las 03:00 la
escena ya corre de punta a punta. Daniel o quien tenga el hardware; nadie de las piezas A a E.

## 5. Qué haría yo

- Hacer que la llamada ocurra en la app del celular, no por Twilio. Suena en la sala, se ve con
  subtítulos, funciona en el piso -1 y cambia el panel en vivo con `clientTools`. Twilio solo si alguien
  paga hoy y la señal da; las simulaciones de ElevenLabs para pasar V8 de noche.
- Copiar el formato de ALICE y Trunk Tools en cada tarjeta: "acción, objetivo, razón" y cada número
  con su cita clicable (la foto, la fila de la tarja, el audio). Es lo que el jurado técnico reconoce
  como vanguardia y cuesta unas 4 h.
- El clímax es el adicional como evento de cambio: audio del capataz, HH desde la tarja, pesos, reloj
  del plazo de aviso y la llamada al jefe de obra. Es TrunkChange más Document Crunch, pero partiendo
  de terreno y en español; ninguno de los revisados lo hace.
- Un tótem en el escenario con una luz que cambia cuando el capataz responde. Cierra el ciclo físico y
  convierte "la tarja no cuadra" en un dato que nadie tipeó; decir "contamos cuántos, nunca quién".
- Una diapositiva de mercado de 15 s: "YC 2026 financia documentos; a16z, modelos de mundo; Procore
  compró Datagrid. Nadie atiende la obra en marcha en español por WhatsApp, y nadie llama hacia arriba
  con evidencia". Cerrar con el contador "HH adicionales sin respaldo: 0".

## Fuentes

[1] https://trunktools.com/
[2] https://www.insightpartners.com/ideas/trunk-tools-closes-40m-series-b-to-lead-constructions-ai-transformation/
[3] https://www.datagrid.com/
[4] No verificado (resumen de búsqueda): https://www.businesswire.com/news/home/20260120797748/en/ ; https://www.enr.com/articles/63042-procore-releases-new-ai-agients-after-datagrid-integration (403)
[5] https://techstartups.com/2026/11/04/shackleton-ai-raises-5m-led-by-battery-ventures-to-automate-construction-projects-with-ai-agents/
[6] No verificado (403): https://www.businesswire.com/news/home/20250626653729/en/ ; https://www.geekwire.com/2025/seattle-startup-klutch-raises-8m-to-bring-ai-coworkers-to-construction-sites/
[7] https://www.ycombinator.com/companies/constructable
[8] https://www.ycombinator.com/companies/opusense-ai
[9] https://www.ycombinator.com/companies/industry/construction
[10] https://www.ycombinator.com/companies/constor
[11] No verificado (resumen de búsqueda): https://www.cognativ.com/blog/dream-ai-world-models-construction/ ; https://www.startuphub.ai/ai-news/funding-round/2025/a16z-backs-unlimited-industries-funding-to-build-ai-construction/
[12] https://www.constructiondive.com/press-release/20261202-alice-technologies-launches-alice-agent-to-build-refine-and-configure-con-1/
[13] No verificado: https://support.alicetechnologies.com/hc/en-us/articles/35312502551063-September-2025-Release-Notes ; https://tracxn.com/d/companies/alice-technologies/__7FPQ-mm1COAzg4sGjnizP23uK2ok4R-XNqRgYN00dD8
[14] https://www.ycombinator.com/companies/karmen
[15] https://www.nplan.io/press-releases/nplan-raises-16m-series-b-to-scale-its-ai-led-transformation-of-capital-project-delivery
[16] https://buildots.com/blog/buildots-raises-45m-in-series-d-funding/
[17] https://www.track3d.ai/
[18] No verificado: https://yourstory.com/ai-story/ai-startup-track3d-series-a-funding-ironspring-zacua-ventures ; adquisición de Disperse por OpenSpace según resumen de búsqueda de https://www.cbinsights.com/compare/constructnai-vs-disperseio
[19] No verificado: https://www.cbinsights.com/compare/built-robotics-vs-doxel
[20] No verificado: https://contechroundup.substack.com/p/last-week-in-contech-20-april-2026
[21] No verificado: https://documentcrunch.com/press-articles
[22] https://www.versatile.ai/
[23] No verificado: https://www.insightpartners.com/ideas/leading-construction-tech-company-versatile-secures-20-million-series-a-investment
[24] https://hax.co/wakecap-raises-28-million-series-a-to-scale-sensor-powered-project-controls-for-global-construction/
[25] No verificado: https://www.retail-insight-network.com/research-reports/triaxs-iot-powered-suite-optimizes-workplace-safety-and-efficiency
[26] No verificado: https://www.cbinsights.com/investor/pillar-technologies
[27] https://www.ycombinator.com/companies/bild-ai (la ronda de Khosla, no verificada: https://proptechbuzz.com/news/bild-construction-ai-funding)
[28] https://elevenlabs.io/docs/eleven-agents/api-reference/phone-numbers/llms.txt
[29] https://elevenlabs.io/docs/eleven-agents/phone-numbers/telephony/llms.txt ; https://elevenlabs.io/docs/eleven-agents/llms.txt
[30] https://elevenlabs.io/reception-by-elevenagents-terms
[31] https://elevenlabs.io/docs/reception-ai/features/phone-numbers.md
[32] https://elevenlabs.io/docs/eleven-agents/customization/agent-testing.md
[33] https://elevenlabs.io/docs/eleven-agents/phone-numbers/twilio-integration/native-integration.md
[34] https://elevenlabs.io/docs/eleven-agents/libraries/java-script
[35] https://elevenlabs.io/docs/eleven-agents/customization/personalization/dynamic-variables
[36] https://elevenlabs.io/docs/eleven-agents/customization/tools/client-tools
[37] https://elevenlabs.io/pricing/agents
[38] No verificado (guías de terceros): https://help.textla.com/en/articles/6182736-how-to-upgrade-your-twilio-account ; oficial sin el monto: https://www.twilio.com/docs/usage/tutorials/how-to-use-your-free-trial-account
[39] https://esphome.io/components/sensor/ld2450/
[40] No verificado: https://habr.com/en/articles/1007008
[41] No verificado (no abierto): https://www.dt.gob.cl/legislacion/1611/w3-article-119921.html
[42] No verificado (resumen de búsqueda de dt.gob.cl y Diario Oficial): https://www.diariooficial.interior.gob.cl/publicaciones/2024/05/09/43846/01/2489163.pdf
