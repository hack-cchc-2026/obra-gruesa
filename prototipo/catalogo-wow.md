# Catálogo wow: features nuevas, arcos de demo y top 10

Sáb 19 dic 2026, ~18:30. Pedido de Daniel: "no te limites, cosas wow que permitan contar una historia".
Extiende `prototipo/dolor-features.md` (D1-D12, 30 features) sin repetirlo. Tampoco repite a los
competidores de `investigacion-v2.md` y `investigacion-v3.md`, salvo como precedente.

- **Herramientas:** agent-reach no está instalado (`agent-reach not found`). Usé WebSearch y WebFetch.
- **Fuentes internas:** entrevista a la oficina técnica (OT, minutos `[mm:ss]` y capturas de pantalla
  del 19 dic), mentor de producto (MP), mentor de hormigón (MH) y el playbook de hackathon (R3-C).
- **Convenciones:**
  - **"no verificado":** el dato viene de un resumen de búsqueda o de una página que no abrí.
  - **Nivel:** **demo** (< 4 h con agentes), **wow** (4-10 h) o **visión** (solo pitch, se dice
    "visión" en pantalla).

## Dolores nuevos (N1-N6), además de D1-D12

| # | Dolor | Cita o fuente |
|---|---|---|
| N1 | El reporte de HH del capataz se llena en bloque y no dice qué se hizo | Captura del portal (OT): 10 trabajadores con el mismo reparto (3:30 traslado, 2:00 lectura, 2:00 coordinación, 2:30 administrativo); nada productivo |
| N2 | El retrabajo y las interferencias se descubren tarde | "Siempre, siempre, siempre", por ejemplo demoler un hormigón corrido; el georradar encontró una tubería y "se nos cagó todo el tiempo" (OT 36:53) |
| N3 | Equipo detenido sin causa ni cobro | "Pluma disponible en postura, sin actividad: 20 HH" (captura del log, OT) |
| N4 | Los cambios de programa se negocian con el mandante en reuniones "larguísimas" | OT 09:34 |
| N5 | El aviso no llega al afectado fuera del turno | Caso de la reja y el guardia nocturno (prevencionista, de segunda mano). MH dudó de la frecuencia: "¿cuántas veces pasa?" |
| N6 | Plazos legales con reloj: DIAT en 24 h y F30-1 en cada estado de pago | Fuente legal (SUSESO/ISL; DT y Ley 20.123). **No validado con la persona** |

## 1. Catálogo por categoría

Columnas: feature · lo que ve el jurado · dolor · precedente · nivel · pista de build.

### 1.1 Captura sin esfuerzo

| Feature | Momento wow | Dolor | Precedente | Nivel | Pista de build |
|---|---|---|---|---|---|
| Reporte de HH por llamada de 60 s | A las 17:30 la torre llama al capataz, le lee su cuadrilla de la tarja y le pregunta qué hizo cada uno; la matriz trabajador × actividad × WBS se llena mientras habla | N1, D10 | Hardline (llamadas → registros, pre-seed US$2 M, may 2026); HCSS Field Agent (dictado en app) | wow | Reusar la llamada WebRTC; `clientTools.registrar_hh(trabajador, actividad, horas)` escribe filas en Supabase |
| Foto del papel | El capataz fotografía su libreta o una tarja en papel y aparece la matriz de HH digitalizada, con lo ilegible marcado | D4, D10 | Clearstory T&M Tag Agent (lee tags de papel fotografiados, en español; sep 2026) | demo | Visión del LLM a JSON con esquema fijo; marcar las celdas con baja confianza |
| Recorrido hablado | El capataz graba 40 s caminando ("acá la escalera está lista, acá faltan cajas") y cada frase queda clavada en su frente en el plano | D3, D2 | OpenSpace AI Walk-and-Talk + Autolocation 2.0 (sep 2026, con su app) | demo | Video ya grabado → transcripción con marcas de tiempo → el LLM asocia cada frase con un frente de `project.json` |
| Respuesta en un toque | La pregunta de la torre trae 3 botones ("Sí, a las 11" / "No" / "Mando audio") y el panel cambia al tocarlos | D2, D4 | Cascade (SMS, en v2) | demo | Botones del chat simulado → fila en `messages` → realtime |
| Chilenismos sin perder datos | El audio "pa' mañana no hay ná de fierro, jefe" sale como "Fierro: no llega mañana; restricción abierta" | D4 | Benetics (más de 30 idiomas; no verificado para jerga chilena) | demo | Glosario de jerga de obra en el prompt + 10 audios de prueba |

### 1.2 Entender la obra

| Feature | Momento wow | Dolor | Precedente | Nivel | Pista de build |
|---|---|---|---|---|---|
| Reporte en bloque detectado | "Los 10 trabajadores tienen exactamente el mismo reparto y ninguna actividad productiva. ¿Lo revisamos con el capataz antes de firmar?" | N1 | nadie encontrado | demo | Regla: varianza 0 entre filas o 0% productivo → falla "reporte por confirmar". Se plantea como error, no como mentira (MH: "asumiría que la gente se equivoca") |
| Frente fantasma | "La tarja tiene 6 personas en el frente Correa 2 y hoy no llegó ni una foto ni un mensaje de ahí" | D5, D9 | WakeCap (con casco) | demo | Cruce de `tarja` por frente con `site_updates` del día |
| La cuadratura se hace sola | El control "Log Act cuadra con HH: 432" se pone verde solo; si no cuadra, muestra qué fila falta | D10 | Raken y HCSS (tarja + reporte; en v2) | demo | Suma por trabajador contra suma por actividad, en el formato de la captura (bloques de 15 min) |
| Equipo parado con causa | "Pluma 20 HH sin actividad. ¿Esperaba el frente (cobrable al mandante) o fue nuestra falla?" y la respuesta la clasifica | N3, D7 | Versatile (gancho de grúa, en v3) | demo | Regla sobre el log de maquinaria + pregunta con 2 botones |
| Cambio de plano que se propaga | Entra el plano v2 con el pilar corrido 2 cm; la torre marca a quién afecta (sanitario) y le escribe con el recorte del plano | D6 | Helonic (YC 2026, choques en planos PDF y RFI); TrunkChange (en v3); nadie hacia terreno | wow | Diferencia precalculada y rotulada "simulada"; tabla quién-debe-saber-qué; el aviso va con la imagen recortada |
| Lo construido no calza con el plano | Foto de WhatsApp contra plano: "este fierro está al lado opuesto del plano. ¿Lo revisa el jefe de terreno antes de hormigonar?" | N2, D8 | Buildots y OpenSpace (contra BIM, con 360°); desde foto de WhatsApp contra plano 2D, nadie encontrado | visión (o wow con un caso preelegido y rotulado) | No es confiable en general; en la demo, un solo caso preparado |

### 1.3 Prever

| Feature | Momento wow | Dolor | Precedente | Nivel | Pista de build |
|---|---|---|---|---|---|
| Clima contra programa | "Mañana pronostican lluvia en la mañana; el hormigonado de la losa es a las 9. ¿Lo muevo a las 14 y aviso a la planta?" | D8 ("avisos de clima", OT 34:38), D1 | Trimble Connect Scheduling (clima, sugiere cambios); plantilla n8n con Claude | demo | API de pronóstico gratuita (Open-Meteo, sin clave) + lista de partidas sensibles a la lluvia |
| ART que no estará | "La partida de altura de mañana no tiene ART ingresado. Si no entra hoy, no se trabaja mañana" | D6 (OT 20:16), D1 | nadie encontrado para el ART; Outbuild tiene restricciones sin IA (v2) | demo | Columna `permiso_estado` en las restricciones + regla a 24 h + aviso al prevencionista |
| Hormigón contra frente | A las 11:20 el capataz dice que falta la inspección de armadura; la torre ve el pedido de las 14:00 y propone reprogramar al despachador | D1 (MH, 18 dic) | ObraLink (conexión con el proveedor de hormigón; en v2); con aviso al despacho, nadie encontrado | wow | Tabla `pedidos`; la llamada o el chat al "despachador" (si acepta, lo hace el mentor de hormigón) |
| Confiabilidad por subcontrato | "Tabiquería cumplió 4 de 9 compromisos este mes; el de mañana es de riesgo alto" | D1 (55% subcontrato, INV) | Touchplan, Outbuild y vPlanner (PPC por especialidad; en v2) | demo | PPC por subcontrato desde `findings` históricos simulados; solo por empresa, nunca por persona |
| Lookahead con dueño por restricción | Las restricciones de las 3 semanas aparecen con responsable y fecha; las huérfanas en rojo, con "¿a quién se la asigno?" | D1 | Copiloto de make-ready de la PUC (Lagos y otros, IGLC 32, 2024; en v2) | demo | Restricciones sin `responsable` → tarjeta de asignación |

### 1.4 Perseguir y coordinar

| Feature | Momento wow | Dolor | Precedente | Nivel | Pista de build |
|---|---|---|---|---|---|
| Consigue reemplazo con el vecino | La oficina 7 no tiene tabiquero; la torre llama al que trabaja en la oficina 6: "¿puede mañana a las 9?". "Sí, con dos" | D1 (caso de MP) | Procuro (ElevenLabs Hackathon NY: llama a proveedores por repuestos atrasados; el jurado quedó "blown away"); Call My Parts (Gemini Live Agent Challenge) | wow | Misma llamada WebRTC con otro `dynamicVariables`; un integrante hace de subcontrato |
| Acuse con reloj y escalamiento | Aviso al guardia: "botaron el cerco norte". Si no acusa en 2 min, el reloj llega a 0 y llama al jefe de obra | N5, D6 | Roadmate (ElevenLabs Hackathon SF: avisa a un amigo si el conductor no responde) | demo | `deadline_at` en `messages`; un cron de 10 s escala |
| Quién debe saber qué, y aprende | El afectado responde "no me afecta" y se ve la regla cambiar en la tabla | D6 | nadie encontrado (R3-C) | demo | Tabla editable de actor × frente × especialidad; la respuesta "no me afecta" la actualiza |
| Coordinación a tres | La torre junta en una conversación al eléctrico y al tabiquero y fija la hora entre los dos | D1, D6 | nadie encontrado | visión | Multi-parte en voz no está probado; en la demo, por chat como mucho |
| Pedido de material desde el chat | "Faltaron cajas" se convierte en una orden al proveedor esperando Aprobar | D1, D6 | Field Materials (agentes que enrutan pedidos de terreno a proveedores, ago 2026) | demo | Plantilla de pedido + Aprobar; sin envío real |

### 1.5 Escalar y decidir

| Feature | Momento wow | Dolor | Precedente | Nivel | Pista de build |
|---|---|---|---|---|---|
| Opciones con su costo | La tarjeta no dice "hay un problema": ofrece A (mover a la tarde: 0 HH, 4 h de atraso) y B (traer 2 carpinteros: $X); el jefe elige una | D1 (MP: "lo que importa es cuando se equivoca") | ALICE Agent (plan con acción y razón; en v3); sin costos desde terreno, nadie encontrado | demo | HH × $/HH parametrizable (valor por confirmar con la persona) |
| Cada falla en pesos | Cada tarjeta muestra "si nadie hace nada: 3 personas × 9 h paradas = $___" | D1; MP: "hay que cuantificar" | nPlan (costo de atraso, en v3) | demo | Campo `costo_si_falla` calculado; mostrar la fórmula al pasar el cursor |
| Decisión que queda como folio | El "sí" del jefe de obra sale como borrador de folio del libro de obra, con la evidencia anexa | D6; "después hay que oficializarlo con el mandante" (OT 14:46) | El libro de obra digital (LOD) ya existe en obras MOP y en Codelco; que salga de la decisión, nadie encontrado | demo | PDF con plantilla de folio; rotular "borrador" |
| Semáforo de autonomía | Una tira muestra qué sale solo (avisos internos), qué espera aprobación (terceros) y qué nunca hace (cancelar un pedido) | Las 5 preguntas de las bases | ALICE, Shackleton y Datagrid (humano aprueba; en v3) | demo | Config `risk_policy.json` visible en el panel |
| Paquete para la reunión con el mandante | Los 4 cambios de programa del mes, cada uno con su evidencia y su causa, en una lámina | N4 | TrunkChange y Karmen (desde documentos; en v3) | visión | Filtro de `findings` aprobados → PDF |

### 1.6 Plata: adicionales, multas y reclamos

| Feature | Momento wow | Dolor | Precedente | Nivel | Pista de build |
|---|---|---|---|---|---|
| Las 500 HH reconstruidas | "Sala de cambio en contenedores": la torre recorre 5 días de chat, fotos y tarja y arma la cifra día por día, con su respaldo. Datos simulados, rotulados | D7, la cita textual (OT 24:39) | TrunkChange (desde documentos); Clearstory (T&M) | wow | Sembrar 5 días de datos; agregar por día las personas de la tarja en ese frente, con foto y audio citados |
| Cobro al tercero (backcharge) | "Personal del subcontrato: llegada tardía 2,5 HH y salida temprana 7,5 HH. ¿Descontamos en el estado de pago?" | D7 (categoría "Adicional" de la captura) | Clearstory (lado subcontrato); nadie encontrado desde la tarja | demo | Regla sobre los códigos de la tarja y los horarios + borrador de descuento |
| Detector de reclamo en el chat | "Nos tuvieron esperando el frente toda la mañana" → posible aumento de plazo contra el mandante, con borrador de aviso | D7, N2 | Contract Dispute Analytics, "Claims Intelligence" (Florida: escanea comunicaciones y redacta el aviso contractual) | demo | Clasificador de frases (espera, cambio del mandante, condición imprevista) → tarjeta con reloj |
| Contador de multa evitada | Junto al pronóstico de término: "multa diaria del contrato × días evitados" | D8, D1 | nPlan (en v3) | demo | La multa diaria es un parámetro; no mostrar una cifra real sin el contrato |
| Retención por F30-1 | "El estado de pago de Tabiquería sale el viernes y falta su F30-1; sin él respondemos solidariamente. ¿Le escribo?" | N6 (Ley 20.123: la principal puede retener) | nadie encontrado | demo | Tabla de subcontratos con `f30_1_vigente` + persecución por chat. Hablarlo antes con la persona: es más de administración de contrato que de oficina técnica |

### 1.7 Seguridad y cumplimiento (solo donde sirve a un dolor)

| Feature | Momento wow | Dolor | Precedente | Nivel | Pista de build |
|---|---|---|---|---|---|
| Andamio sin inspección = frente no listo | Foto de un andamio sin tarjeta de inspección → la partida de mañana arriba pasa a "no lista" y se avisa al prevencionista | D1; "revisar el andamio antes de subir" (OT 46:58) | Procore Site Safety Agent (riesgos desde fotos, jul 2026) | demo | Un caso de foto preparado + regla que bloquea la partida |
| DIAT con reloj de 24 h | Audio "se cortó la mano el maestro" → borrador de DIAT para la mutual, con reloj de 24 h y las fotos del lugar | N6 (SUSESO/ISL: 24 h) | nadie encontrado | demo | Plantilla de campos sin datos médicos inventados; la envía siempre una persona. Datos sensibles: solo simulados |
| Reja abierta de noche | El sensor de la reja detecta que quedó abierta después de las 20:00 → aviso con acuse al guardia (ver 1.4) | N5 | nadie encontrado | demo · hardware | LD2410 o interruptor + LDR (noche) → `sensor_events` |
| Calor y ruido indicativos | DHT11 y sensor de sonido muestran "condición a revisar" en el frente, nunca "incumple el DS 594" | N6 débil; sin cita de usuario | nadie encontrado barato | visión | El DS 594 fija 85 dB(A) en 8 h, medido con el protocolo PREXOR: un sensor de sonido no sirve como medición. La modificación del DS 594 por calor (DO, ene 2026) no está verificada en vigor |

### 1.8 Mundo físico (kit de Daniel)

| Feature | Momento wow | Dolor | Precedente | Nivel | Pista de build |
|---|---|---|---|---|---|
| El plano se enciende | Plano de planta impreso en A2 sobre la mesa, con un anillo WS2812B bajo cada frente: se ponen rojo, ámbar o verde a medida que la torre resuelve | D3, D2 | Versión digital: "Radar de la obra" (D3); física, nadie encontrado | demo | 1 ESP32-S3 + tira o anillos; sondeo a `fronts` cada 2 s |
| Tarjeta de permiso | El prevencionista apoya la "tarjeta ART" (RFID) en el tótem del frente: el anillo pasa a verde y al capataz le llega "pueden entrar" | D6 (OT 20:16) | Tableros de bloqueo (LOTO, no verificado como producto IoT); para el ART, nadie encontrado | demo | RC522 lee el UID del permiso, nunca de un trabajador (así no es control de asistencia) |
| La torre mira cuando duda | Durante la llamada el capataz dice "ya está listo"; la torre pide una foto a la ESP32-CAM del frente y la muestra: "lo veo, gracias" | D9, D2 | Relay (Gemini Live Agent Challenge: webcam que caza errores de cableado); Versatile ("hechos, no discusiones") | wow | `clientTools.pedir_foto(frente)` → HTTP al ESP32-CAM → Storage → panel |
| Andon de obra | El maestro sin WhatsApp tira de la cuerda o aprieta el botón rojo ("estoy parado"); a los 10 s la torre llama a su capataz | D4, D1 | Andon del Lean (Toyota); en obra con agente, nadie encontrado | demo | Botón arcade → `sensor_events` → se dispara la persecución existente |
| La torre llama al frente, no a la persona | El tótem suena y se ilumina; habla con voz ElevenLabs ("¿llegó la madera?"); el maestro aprieta y responde 10 s | D4 ("capacitarlos es imposible") | Procore AI Go (push-to-talk, oct 2026); que llame a un dispositivo del frente, nadie encontrado | wow | TTS pregrabado reproducido por I2S + grabación INMP441 de 10 s subida como audio (sin streaming en vivo en el ESP32) |
| Reloj físico del plazo de aviso | Una aguja de servo baja sobre una escala impresa "días para avisar el adicional"; cuando el jefe aprueba, vuelve a cero | D7 | nadie encontrado | demo | Servo + `deadline_at` del adicional |
| Lluvia en el frente | Se moja el sensor de lluvia en el escenario → "llueve en la losa; el hormigonado de las 14:00 está en riesgo" | D8, D1 | Trimble (pronóstico, no sensor) | demo | Sensor de lluvia digital → `sensor_events` → misma regla del clima |
| Moldaje que se movió | El tilt SW-520D en una maqueta de moldaje se inclina → "revisar el moldaje antes de hormigonar" | N2 (hormigón corrido) | nadie encontrado barato | visión | Es binario y no mide desplazamiento: decirlo |

### 1.9 Experiencia demo (stagecraft)

Lo que se repite en los ganadores revisados: el agente actúa en el mundo (Procuro llama a
proveedores; Gemini Live premia un dron y un quirófano), la escena es concreta y en vivo (R3-C) y algo
físico o un canal real lo prueba. GibberLink ganó el ElevenLabs global con un momento viral de 2
agentes en una llamada.

| Feature | Momento wow | Dolor | Precedente | Nivel | Pista de build |
|---|---|---|---|---|---|
| El jurado es el jefe de obra | Al inicio, un jurado escanea un QR; a los 2 min suena "Torre de control" en su celular, escucha el adicional y dice "sí, notifica" | D7, D6 | PostHog (un equipo puso su número en la última lámina y el jurado escribió); Procuro | wow | PWA ya existente; pedir consentimiento antes; el plan B es un integrante |
| El jurado es el capataz | Un jurado graba un audio libre ("faltó un carpintero en la escalera") y la torre lo procesa en vivo | D4, D3 | R3-C, "datos del propio jurado" | demo | Grabación en la PWA; si es ambiguo, la torre pregunta, lo que también sirve |
| Pantalla dividida contrafactual | Izquierda, "sin torre": el día avanza y a las 9:00 la cuadrilla está parada. Derecha, "con torre": a las 16:52 ya estaba resuelto | D1 | R3-C (línea de tiempo contrafactual) | demo | La misma escena en 2 estados; la izquierda es animación |
| El audio crudo abre la demo | Se oye un audio real de obra, con ruido y sin contexto; la sala no entiende nada; 3 s después está estructurado en pantalla | D4, D3 | PostHog ("datos reales; los falsos se ven mal") | demo | Audio de un integrante en terreno; anonimizado |
| El agente calla | "Hoy llegaron 41 novedades. Te muestro 3." Se ve el contador de lo descartado | Filtro de MH ("si me dice lo que ya sé, chao") | R3-C | demo | Contador de `site_updates` contra `findings` |
| Time-lapse del día | En 15 s el plano se llena de fotos a su hora y los frentes cambian de color | D3, D8 | OpenSpace (reportes semanales con fotos comparables) | demo | Deslizador sobre `site_updates.timestamp` |
| Rótulos REAL / SIMULADO | Cada pantalla lleva el rótulo; cuando preguntan "¿qué hicieron este fin de semana?", la lista ya está | Confianza del jurado | AWS Builder Center (demos honestas); bases | demo | Componente de pie de página |

### 1.10 Visión y plataforma (solo pitch, rotulado "visión")

| Feature | Momento wow (lámina) | Dolor | Precedente | Nivel | Pista |
|---|---|---|---|---|---|
| Agente contra agente con el mandante | El agente de la constructora manda el adicional con evidencia al agente del ITO y negocian por protocolo | D7, N4 | GibberLink (agente con agente, ElevenLabs 2025) | visión | Lámina de 10 s |
| Red de obras CChC | Confiabilidad de subcontratos agregada entre obras socias | D1 (55% subcontrato) | nadie encontrado | visión | Riesgo de reputación y de libre competencia: decirlo |
| Manos libres con lentes | El capataz mira el frente, dice "listo" y queda registrado | D4 | Procore + Meta (exploratorio, oct 2026) | visión | Solo mención |
| Obra nueva en 10 minutos | Subes el lookahead y el directorio de capataces, y la torre ya revisa mañana | V9 del spec | Idea 5 de v2 | visión (o demo si V9 pasa) | `project.json` de una 2ª obra |
| Traspaso de turno 14×14 con memoria de decisiones | El que llega pregunta "¿por qué se movió la tabiquería?" y oye la decisión con su evidencia | D12 | nadie encontrado | visión | Es la bitácora de decisiones de 1.5, más adelante |

## 2. Tres arcos de demo (3 min cada uno, el día de la oficina técnica)

**Arco A, "Las 500 HH" (plata).**
- **Apertura:** "Un ingeniero de oficina técnica nos dijo: 'estamos peleando por unas 500 horas-hombre y no sabemos cuánto pedir'. Y agregó: 'pasa a cada rato'."
- **0:20.** 16:40, entra el audio crudo de un capataz (o lo dicta un jurado). Queda como trabajo, personas y causa: posible adicional.
- **0:50.** La torre cruza con la tarja y muestra las HH, el reporte en bloque detectado, el cobro al tercero y el reloj físico del plazo de aviso bajando.
- **1:40.** Suena el celular del jurado que hace de jefe de obra. Escucha la evidencia, dice "sí, notifica" y la carta queda lista con cada número citado.
- **2:30.** La lámina de las 500 HH reconstruidas, día por día, con datos simulados y rotulados.
- **Golpe:** el contador "HH adicionales sin respaldo" cae a 0. "Ese adicional ya no se pelea: se cobra con evidencia."

**Arco B, "Mañana no se cae" (prever y perseguir).**
- **Apertura:** "En una obra chilena, cerca de 3 de cada 10 compromisos de la semana fallan. Hoy vamos a ver cómo no se caen los de mañana."
- **0:20.** 16:45, la torre revisa mañana. Se ven 41 novedades y 3 alertas:
  - clima: lluvia sobre el hormigonado;
  - el ART de altura no está ingresado;
  - la oficina 7 no tiene tabiquero.
- **1:00.** Las alertas se persiguen en paralelo:
  - aviso al prevencionista;
  - llamada al tabiquero de la oficina 6, que dice "sí, con dos";
  - la opción con su costo para el hormigonado.
- **2:00.** La pantalla dividida contrafactual: sin torre, la cuadrilla queda parada a las 9:00.
- **2:30.** El jefe aprueba y el plano físico se pone verde frente por frente.
- **Golpe:** "Tres compromisos de mañana se iban a caer. Ninguno se cayó, y nadie tuvo que abrir un Excel."

**Arco C, "La obra habla" (físico y voz).**
- **Apertura:** "Los maestros no van a instalar una app; 'capacitarlos es imposible', nos dijo la oficina técnica. Así que la obra va a hablar sola."
- **0:20.** El maestro aprieta el andon del tótem en el escenario y la torre llama a su capataz.
- **1:00.** El capataz dice "ya está listo"; la torre pide una foto a la ESP32-CAM y dice "lo veo".
- **1:40.** El prevencionista apoya la tarjeta ART y el anillo pasa a verde. La torre llama al tótem del frente: "pueden entrar".
- **2:30.** Se abre el Excel de 15 hojas, en el formato de la persona, ya cuadrado.
- **Golpe:** el plano físico entero en verde. "Nadie escribió nada, y la oficina técnica sabe todo lo que importa para mañana."

Recomendación: usar el arco B como esqueleto, con el clímax del A (el jurado aprueba el adicional), y del C solo el plano que se enciende y la tarjeta ART.

## 3. Top 10 para ganar (wow × dolor × factibilidad hoy)

1. **El jurado es el jefe de obra** y aprueba el adicional por la llamada en la app. Reusa la llamada núcleo, el wow es máximo y es el dolor D7.
2. **Las 500 HH reconstruidas.** Es la cita textual de la persona, convertida en pesos.
3. **Consigue reemplazo con el vecino.** El caso del mentor de producto, con el precedente de Procuro.
4. **Opciones con su costo y cada falla en pesos.** Responde a "cuantifica el error" (MP) y cuesta 1-2 h.
5. **El plano se enciende.** Hardware barato que cierra el ciclo físico y que se entiende de lejos.
6. **Reporte en bloque detectado y cuadratura que se hace sola.** Salen de la captura de la persona; son pura regla.
7. **ART que no estará y tarjeta de permiso.** Es el dolor D6 dicho por la persona, más un gesto físico.
8. **Clima contra programa,** con el sensor de lluvia en el escenario. Toma 2 h y se ve en vivo.
9. **Pantalla dividida contrafactual con el agente que calla.** Responde a las dos críticas de MH.
10. **La torre mira cuando duda (ESP32-CAM durante la llamada).** Es el wow técnico; si a las 03:00 no corre, se baja.

## 4. Descartados

- **Caja de preguntas o "pregúntale a la obra"** (Procore AI Go ya lo hace). MH: "no somos el Google de las obras".
- **"Integramos todo"**: P6, Aconex, BIM, gemelo digital o LiDAR como titular. MH: "integrar todo sigue siendo nada"; MP: "¿cómo interactúo?".
- **Resumen diario genérico o bitácora larga.** MH: "si me dice cosas que yo sé, chao".
- **Ahorro de tiempo como titular** ("de 4 h a 10 min"). MP: "a lo más le ahorro tiempo". Queda como gancho, no como valor.
- **RFID, cara o biometría por trabajador.** Sería un registro de asistencia, que pide certificación de la DT (Ley 19.628; art. 154 del Código del Trabajo).
- **Ranking o "detector de mentiras" de personas.** MH: asumir error, no mentira. La confiabilidad se mide solo por empresa subcontratista.
- **Clonar la voz del jefe de obra o del capataz.**
- **El sensor de ruido como medición del DS 594.** Un sensor de sonido no es dosimetría PREXOR.
- **La reja como historia principal.** MH dudó de la frecuencia; queda como escena de 15 s.
- **Llamada telefónica por Twilio si nadie pagó y no hay señal en el piso -1.** Queda la llamada WebRTC en la app.
- **Servo o stepper sin dolor detrás** (maquetas que giran). Cada pieza física tiene que contradecir o liberar algo del programa.

## Fuentes externas nuevas (no están en v2 ni en v3)

- Hardline, VoiceOps (pre-seed US$2 M, Mucker, 23 may 2026): https://pulse2.com/hardline-2-million-pre-seed-raised-to-build-voiceops-for-construction/
- Procore AI Go (21 oct 2026, push-to-talk, Meta exploratorio): https://www.marketscale.com/industries/engineering-and-construction/procores-ai-go-app-lets-jobsite-crews-ask-their-project-data-out-loud
- Procore Site Safety Agent y Agent Marketplace (resumen de búsqueda, no abierto): https://www.procore.com/press/procore-introduces-digital-coworker-packages-expands-ai-agent-library-and-previews-skills-to-help-construction-teams-put-ai-to-work
- OpenSpace Waypoint 2026 (Walk-and-Talk, Autolocation 2.0, 10 sep 2026): https://www.geoweeknews.com/articles/openspace-unveils-the-next-generation-of-its-visual-intelligence-platform-at-waypoint-2026/
- Clearstory T&M Tag Agent (3 sep 2026): https://www.clearstory.build/construction-blog/creating-tm-tags-takes-way-too-long.-our-ai-fix-is-now-in-beta
- Contract Dispute Analytics, Claims Intelligence: https://www.newsweek.com/ai-bot-spot-construction-claims-before-costly-disputes-12412792
- Field Materials (12 ago 2026): https://www.prweb.com/releases/field-materials-launches-ai-agents-that-construction-companies-can-hire-as-office-employees-302843428.html
- YC 2026 (Helonic, Foreman, Rudus, PLAN0, FlowManual): https://www.marketscale.com/industries/engineering-and-construction/ycs-summer-2026-cohort-floods-construction-and-proptech-with-ai-back-office-tools
- Benetics (voz, más de 30 idiomas; cifras de la empresa): https://constructionmanagement.co.uk/benetics-launches-ai-based-voice-assist-for-construction-workers
- Trimble Connect Scheduling (clima): https://www.equipmentworld.com/technology/article/16579868/trimble-launches-ai-construction-scheduling-tool
- Ganadores del ElevenLabs Worldwide Hackathon (Procuro, Roadmate, GibberLink): https://elevenlabs.io/blog/announcing-the-winners-of-the-elevenlabs-worldwide-hackathon
- Gemini Live Agent Challenge (drone-copilot, Relay, Call My Parts, Ekaette): https://cloud.google.com/blog/topics/developers-practitioners/winners-and-highlights-of-the-gemini-live-agent-challenge
- ESPHome LD2450 (zonas y conteo nativo): https://esphome.io/components/sensor/ld2450/
- DIAT en 24 h: https://www.isl.gob.cl/preguntas-frecuentes/cual-es-el-plazo-para-realizar-la-denuncia-del-accidente-del-trabajo-ante-el-organismo-administrador/
- Ruido de 85 dB(A) (DT): https://dt.gob.cl/portal/1628/w3-article-60452.html ; calor en el DS 594 (DO, ene 2026, no verificado en vigor): https://www.diariooficial.interior.gob.cl/publicaciones/2026/01/16/44350/01/2749490.pdf
- Ley 20.123, F30-1 y retención: https://www.dt.gob.cl/portal/1626/w3-article-93827.html
- Libro de obras (DGOP): https://dgop.mop.gob.cl/uploads/sites/5/2024/08/DGOP012.pdf
- **No pude abrir:** JetBrains, notas del jurado (403). No verifiqué Piso (bot de WhatsApp en inglés y español, solo una página de lista de espera) ni Conkoa (solo el título de un comunicado de nov 2025).
