# Estrategia de hackathon: cómo producir una propuesta de valor con impacto "wow" y valor real

Fecha: 19 dic 2026. Alcance: playbook para las ~24 h que quedan (presentaciones el domingo 20 dic,
10:00-13:00, auditorio CChC). Base: bases 2026 (`2026-12-06-bases-hack-cchc-2026.md`), hackathons
previos (`2026-12-18-a-hackathons-previos.md`), reencuadre del dolor
(`../sintesis/2026-12-19-reencuadre-dolor-entrevista-2.md`) y entrevista 2 con el mentor de hormigón.

Convención de evidencia: **[V]** leído en la fuente; **[S]** solo vi el extracto del buscador (la
página dio 403 o no la abrí); **[NV]** no verificado, es inferencia mía. Las citas del mentor de hormigón son de la
transcripción con hablantes separados.

## 0. Resumen ejecutivo (lo que hay que decidir hoy)

1. **El "wow" no es tecnología, es un momento en que el jurado ve el dolor ocurrir y evitarse.** Un
   cambio entra a la obra (audio de WhatsApp, plano nuevo), el agente decide a quién afecta, un
   humano aprueba con un botón, y **un celular real recibe el aviso y responde en el escenario**.
2. **Una sola historia de usuario, un solo dolor**: "el cambio que no llegó al afectado". El hormigón,
   la reja y el pilar corrido son tres *entradas* del mismo motor, no tres productos. Ya lo dijo
   el mentor de hormigón: "integrar todo sigue siendo nada".
3. **Lo que más puntúa en la final es la demo funcional (30%)**, y el desempate también. Prioridad
   de ingeniería: un camino de punta a punta que no se rompa, con respaldo grabado.
4. **Declarar lo simulado en pantalla** (etiquetas REAL / SIMULADO). Las bases exigen declarar y el
   jurado de hackathons castiga lo que "parece esconder" lo construido [V, dev.to].
5. **Mostrar un caso en que el agente calla.** Es la respuesta visual a "si me dice lo que ya sé,
   chao, no lo abro nunca más" (mentor de hormigón) y a la crítica de que es otro grupo de WhatsApp.
6. **La métrica es de aviso, no de volumen**: "tiempo desde el cambio hasta que el afectado lo sabe" y
   "% de cambios relevantes que llegaron antes del impacto". Medirla sobre 10-15 casos etiquetados.

## 1. Qué premian los jurados (hackathons en general y de agentes)

Evidencia sólida es escasa: no hay actas públicas de jurados chilenos. Lo que sigue combina guías de
jueces y recaps; donde la fuente no abrió, está marcado.

| Hallazgo | Fuente | Implicancia para el equipo |
|---|---|---|
| Un demo en vivo "quita la duda, y la duda es lo que el juez está gestionando bajo presión"; supera a proyectos más ambiciosos mostrados en diapositivas [V] | [dev.to, año de jurado](https://dev.to/kurbaitaev/what-judges-actually-score-notes-from-a-year-of-hackathon-judging-3p4l) | El 30% de demo funcional se gana con un camino completo, no con muchas funciones |
| Decir en la primera frase qué es y para quién puntúa más que abrir con contexto; "ahí se fija el puntaje" (primeros 30 s) [V] | mismo | Ensayar los primeros 30 s en voz alta; sin historia personal ni tamaño de mercado al inicio |
| Alcance estrecho = señal de criterio; un "platform" en 36 h se lee como falta de decisiones [V] | mismo | Calza con la crítica del mentor de hormigón al "sistema integral". Descartar orquestador, gemelo digital, cronología neutra |
| Mezclar lo hecho en el evento con lo previo "se lee como esconder" [V] | mismo | Declarar el trabajo previo (ya vencida la declaración del 15/18 dic) y marcar en pantalla qué se hizo este fin de semana |
| Preguntas típicas: ¿para quién específicamente?, ¿qué construyeron este fin de semana?, ¿qué se rompe primero a escala? Nombrar una debilidad concreta ayudó [V] | mismo | Preparar respuesta a las tres; la debilidad nombrada es "frecuencia del evento" (mentor de hormigón: "1-2%") |
| Plan B: grabar 60 s de pantalla, tener una captura como diapositiva de respaldo [V] | mismo; [PostHog, 24 tips](https://posthog.com/newsletter/how-to-demo.md) | Grabar el camino feliz ya, antes de pulir |
| Elegir **un** punto que recordar; abrir con un dolor que toda la sala comparte; usar datos reales ("los datos obviamente falsos se ven mal"); precargar pasos lentos de agente; no pedir disculpas por lo tosco [V] | PostHog | Abrir con la pregunta a la sala "¿a quién no le avisaron de un cambio?"; cachear la respuesta del LLM del paso lento |
| En TiDB AgentX 2025 los jueces eligieron proyectos que "resolvieron problemas reales" y no solo demos vistosos; el 1º arrancó de una emergencia concreta [V] | [PingCAP](https://www.pingcap.com/blog/tidb-agentx-hackathon-2025-recap/) | Historia concreta con nombre de actor y costo, no abstracta |
| Ganador del TDX Agentforce (US$100k): ganó por **comunicar bien el concepto** y alinearse con el objetivo del organizador, no por complejidad; además entregó un PDF de 20 páginas con arquitectura, MVP y roadmap [V] | [Salesforce Ben](https://www.salesforceben.com/how-team-agent-halo-won-100k-at-the-tdx-agentforce-hackathon/) | Alinear al objetivo de la CChC (agentes con dueño y reglas) y dejar un one-pager técnico para el jurado |
| ElevenLabs hackathon: 1º lugar con demo "impecable"; 2º lugar mostró una foto de un accidente real de un amigo; un proyecto perdió porque lo mismo ya existía en herramientas masivas [V] | [PostHog](https://posthog.com/blog/elevenlabs-hackathon.md) | Evidencia de dolor visual y real; ensayar la respuesta a "¿no existe ya?" |
| Hackathons de agentes con humano en el circuito premian la aprobación visible: p. ej. el 1º de "Humans-in-the-Loop Agents" enruta por confianza y escala lo complejo a un humano [S] | [AI Tinkerers](https://sf.aitinkerers.org/hackathons/h_tV5wkIy3tdE/results), [GeekWire](https://www.geekwire.com/2024/the-winning-ideas-from-ai-tinkerers-human-in-the-loop-ai-agent-hackathon-in-seattle/) (403) | El botón de aprobar del dueño es parte del "wow", no un trámite |
| Honestidad de demo: etiquetar en cada paso si es en vivo, simulado o repetido; mostrar la decisión humana; declarar datos ficticios [V] | [AWS Builder Center](https://builder.aws.com/content/3Ldxb69f5vGaHNtb3DX9fP4vtSA/what-building-zukki-taught-us-about-honest-ai-demos) | Plantilla para declarar el Mago de Oz |
| Demo Day de YC: dos frases de "qué hacemos" que un amigo pueda repetir; tracción por delante; muy breve [V, extracto] | [YC](https://www.ycombinator.com/blog/guide-to-demo-day-pitches/), [PG](https://paulgraham.com/investors.html) | Diapositiva 1 = dos frases. La "tracción" aquí es evidencia de dolor + una medición |

**Lo que no encontré:** comentario público de jueces de Platanus Hack (solo la nota de DF: el
producto debe resolver un problema más que ser un modelo de negocio [S]; [DF](https://www.df.cl/df-mas/punto-de-partida/36-horas-de-programacion-nonstop-asi-fue-la-primera-platanus-hack)),
ni un post-mortem de hackathon de agentes en construcción. Lo de "wow" por canal real en vivo es
extrapolación de los demos de agentes con teléfono/mensajería (PostHog: un equipo puso su número en la
última diapositiva y el autor le escribió al momento [V]).

### Modos de falla comunes (todos aplican al equipo)

1. **Pitch de plataforma** (el "sistema integral" de ayer). Se corrige con una historia.
2. **Demo que se rompe**: Wi-Fi, límites de API, aprobación de WhatsApp. Respaldo grabado y
   respuesta del LLM cacheada.
3. **Sin evidencia de usuario**: solo hay un mentor del lado proveedor y una prevencionista de
   segunda mano. Compensar con citas atribuidas y con la medición propia.
4. **Informar en vez de accionar**: un dashboard, un resumen. El mentor de hormigón: "tienes que accionar".
5. **Inflar lo construido**: declarar.
6. **Perder la mitad del tiempo en contexto**: llegar al demo antes del minuto 1:00.

## 2. Qué valora un jurado corporativo/gremial de la CChC

Información pública sobre el jurado 2026: **ninguna**. La página oficial no menciona jurado ni
criterios más allá de las bases; los mentores son socios de la CChC [V] ([innovacion.cchc.cl/hack2026cchc](https://innovacion.cchc.cl/hack2026cchc)).
Hay que asumir un jurado mixto de socios CChC (constructoras, inmobiliarias, proveedores) y de
organizadores de innovación. Señales indirectas:

- **Texto del track 2 en el sitio**: "Soluciones aplicadas y conectadas con el uso real en obra" [V].
  Las bases piden cinco preguntas (dueño, cuándo actúa, hasta dónde llega, cómo se corrige, qué
  necesita en una empresa real) [V, doc de bases].
- **2025 pesó viabilidad de implementación 30% e impacto/originalidad 30%** (bases 2025, citadas en
  `2026-12-18-a-hackathons-previos.md`). La CChC ofreció hasta $10.000.000 para pilotos en obra real
  y quiso pilotear al ganador (nota UDD) [V, doc previo]. El top 10 de 2026 presenta ante socios el
  13 ene en *Tenemos que Innovar 2027* [V]: el jurado también está eligiendo a quién poner delante de
  los socios. Por eso la diapositiva final debe pedir **un piloto en una obra socia**, no financiamiento.
- **Reto Construye Academia 2026**: el jurado regional elogió un proyecto que "aborda un problema
  concreto con potencial práctico" [V, doc previo, G5 Noticias]. Los ganadores (Obra Scan 360, control
  de bodega) son cercanos a lo operativo y medible, no a plataformas.
- **Aceleradora Construir Innovando (2026)**: su tesis es que "soluciones que existen en otras
  industrias no llegan a la obra"; hay "Master Cases" donde se explican criterios de selección, que
  no están publicados [V, [Portal Innova](https://portalinnova.cl/cchc-lanza-la-aceleradora-construir-innovando-para-acercar-tecnologias-a-los-desafios-de-la-construccion/); extracto en búsqueda]. Es una
  señal de preferencia por pilotos con empresas socias.
- **CDT**: las barreras de digitalización en obra incluyen integrar tecnología con subcontratistas y
  actores externos; el gerente de la CDT dice que las dificultades están en las decisiones de las
  empresas y no en la tecnología [S, [CDT 2024](https://cdt.cl/download/3637242) vía buscador].
  Implicancia: vender "lo que usted ya usa, sin instalar nada" (WhatsApp, un PDF de plano).
- **Ganador 2025 (The Code Cookers, UDD)**: nota universitaria dice que se valoró "pertinencia e
  innovación"; sin descripción funcional ni acta [V, doc previo]. No hay patrón extraíble.

**Lectura práctica (inferencia, [NV]):** un jefe de obra o gerente socio pregunta, en este orden, (1)
¿esto le pasa a alguien real?, (2) ¿lo podría usar el lunes con lo que ya tengo (WhatsApp, Excel, PDF)?,
(3) ¿quién lo cuida y qué pasa si se equivoca?, (4) ¿cuánto me ahorra? Para (4) no hay cifra chilena;
**no inventar una**. Mostrar proxies con su fuente y decir que se está midiendo.

## 3. Patrones "wow" específicos de agentes (cuáles aplican)

| Patrón | Por qué funciona | Riesgo | Aplicación |
|---|---|---|---|
| **Agente que actúa en un canal real, en vivo**: el celular de alguien del jurado vibra con el aviso | Convierte "dice que puede" en "lo hizo". Es lo más recordable (PostHog: la gente le escribió al número de la última diapositiva) | Fallo de red/plantillas | Alto valor. Ver "Mecánica WhatsApp" abajo |
| **Humano en el circuito visible**: pantalla del dueño con "Aprobar / Editar / Descartar" y la razón del agente | Responde "hasta dónde llega solo" y "quién es el dueño" de las cinco preguntas | Parecer lento | Mostrar un aviso de bajo riesgo que sale solo (regla) y uno de alto riesgo que espera aprobación |
| **Bucle de corrección**: el afectado responde "no me afecta" y el agente actualiza la regla; se ve en la pantalla de reglas | Cubre la pregunta 4; muestra aprendizaje sin ML | Parecer una promesa | Implementar como edición de una tabla `quién-debe-saber-qué`, sin entrenar nada |
| **Datos del propio jurado**: pedir a un juez (o al mentor de hormigón) un cambio real de su obra, dictado en 10 s | Elimina la sospecha de guion | Cambio ambiguo rompe el demo | Opcional y solo con el respaldo listo; si falla, pasar al caso precargado |
| **Dispositivo físico dispara al agente** (sensor de puerta/reja, foto con celular) | Memorable, ya mencionado en el reencuadre como "el hardware es una fuente, no el producto" | Tiempo de integración | Solo si hay media hora sobrante; un celular tomando foto de una reja abierta sirve |
| **Línea de tiempo contrafactual**: "sin agente: martes el estructural mueve 2 cm → viernes choque → retrabajo; con agente: martes 10:02 aviso, 10:04 el sanitario confirma" | Hace visible el costo evitado sin necesitar una cifra | Se lee como cuento si no es un caso real | Usar un caso real contado por el mentor de hormigón; marcar como "reconstrucción" |
| **El agente que calla**: un cambio que no afecta a nadie no genera mensajes; se muestra el motivo | Muestra precisión y combate el ruido | Poco vistoso | Dejarlo como segundo evento de 15 s |

### Mecánica WhatsApp para el demo (hechos de Twilio, [V])

- Con el *sandbox* de Twilio, cada celular que reciba mensajes debe haber enviado antes `join <código>`
  al número del sandbox; la sesión dura **3 días**; los mensajes iniciados por el negocio solo pueden
  usar las 3 plantillas pre-aprobadas del sandbox; escribir a quien no se unió falla con error 63015
  ([docs Twilio](https://www.twilio.com/docs/whatsapp/sandbox.md)). Dentro de 24 h tras un mensaje entrante se puede enviar texto libre
  (preguntas y respuestas FAQ, [S]).
- **Consecuencia**: pedir *antes* del demo a 2-3 personas de confianza (el "sanitario", el "guardia", y
  el celular de un mentor si acepta) que se unan al sandbox, y que cada uno **envíe un mensaje de
  prueba esa mañana** para que la ventana de 24 h esté abierta y el aviso pueda ser texto libre en
  español. Probarlo con el Wi-Fi del auditorio; llevar plan B con un bot de Telegram (sin plantillas)
  [NV: no probado].
- Solo números con consentimiento (Ley 19.628, bases p. 14). Nombres y obra de ejemplo ficticios.
- Respuesta de voz o audio del capataz: transcribir con un servicio ya probado; si falla, el
  mensaje de entrada puede ser texto.

## 4. Cómo mostrar la evidencia del dolor en escenario

**Regla:** una cita, una cifra con fuente, una medición propia. Máximo 40 s en total.

1. **Cita del mentor de hormigón, atribuida y con su permiso**, en pantalla grande: "El estructural lo movió 2
   centímetros, pero el de aguas no se enteró." (19 dic, 23:01; antes, 18 dic: "te encuentras con una
   pared"). Pedirle al mentor de hormigón que lo autorice por mensaje antes del domingo [NV: no se le consultó].
   Agregar su frase de frecuencia **tal cual**: "podría ser un 2% o 1%, pero cuando pasa…". Es honesta
   y blinda contra la pregunta de la frecuencia.
2. **Un caso con costo**: la reja y el guardia nocturno ("millones"); es de segunda mano (de la
   prevencionista, vía el equipo): decirlo así.
3. **Cifras con fuente, con su caveat** (del reencuadre):
   - 55% de los incumplimientos semanales en altura con responsable subcontrato; "frente no listo",
     1ª causa en terminaciones (Lagos y Alarcón 2021; Sabbatino 2011) [V, doc propio; no re-verificado hoy].
   - 48-52% del retrabajo atribuido a malos datos y mala comunicación (FMI-PlanGrid 2018, encuesta de
     un proveedor: decir "encuesta de proveedor").
   - Ingeniería y diseño causan 10,3% de los incumplimientos semanales en Chile (Lagos y Alarcón 2021).
   Presentarlas como "proxies; la cifra del dolor la estamos midiendo".
4. **Una medición propia y rápida (la mejor evidencia que se puede generar hoy):** preguntar a 3-5
   mentores/jefes de obra "¿cuándo fue la última vez que alguien no se enteró de un cambio que lo
   afectaba, y qué costó?" y mostrar "3 de 4 contaron un caso reciente". Si no se logran 3, decirlo.
   Es el supuesto S1 del reencuadre y la mejor respuesta a la duda de frecuencia.
5. **Medición del demo**: tiempo medido del cambio al "recibido" del afectado (p. ej. 38 s) frente al
   tiempo declarado en las entrevistas de hoy (reunión semanal: hasta 7 días). Rotular la línea base
   como "dicho por entrevistados".

### Respuesta a "¿no lo hacen ya Buildots/Spybee?"

Guion de 20 s: "Que exista es buena noticia, hay un dolor que lo hizo existir (mentor de hormigón). Buildots y
Spybee **ven** la obra y avisan al administrador, con cámara 360° al casco o dron, y lo mejor de
ellos depende de un modelo BIM al día. Nosotros **enrutamos la consecuencia de un cambio a quien lo
sufre**, por el canal que ya usa (WhatsApp), con el dueño aprobando. No necesitan cámaras ni BIM, y
pueden ser una de nuestras fuentes."

Apoyo y límites:
- Buildots: seguimiento de avance con cámara 360° en casco y visión por computador [V, [Buildots](https://buildots.com/product/)]; sus alertas citadas van al
  PM ante atrasos de un subcontratista (ENR) y la calidad depende del BIM [S, reseñas de terceros]. **No
  encontré integración con WhatsApp ni aviso directo al subcontratista**; es ausencia de evidencia,
  no prueba: decirlo así ("no encontramos"), no "no lo hacen".
- Spybee: plataforma colombiana de monitoreo (aéreo) y gestión; sin datos de Chile [S, CB Insights].
- Las plataformas de planos (Procore, Fieldwire, PlanGrid) distribuyen la última versión a todos
  (*pull*), no avisan al afectado (*push*) [reencuadre, sin fuente primaria revisada hoy] **[NV]**.
- Competidores chilenos a nombrar si preguntan: Obralink (sensores IoT), Foco PrevenIA (imágenes) [doc previo].
- Si el jurado insiste: "No competimos en ver la obra; competimos en el último metro entre el
  cambio y la persona".

## 5. Qué construir y qué simular (24 h)

### Construir de verdad (el camino que puntúa el 30% de demo)

1. **Entrada del cambio** (una de tres, ver conceptos): audio o texto de WhatsApp del capataz /
   dos versiones de un plano / foto de la reja.
2. **Extracción estructurada** del cambio (qué, dónde, cuándo, quién lo hizo) con un LLM, con salida
   en JSON validable.
3. **Resolución de afectados** contra una tabla pequeña editable: actores, especialidades, frentes,
   turnos y canal. Es el "algo original contra qué contrastar" del mentor de hormigón. Reglas simples primero; el
   LLM redacta y justifica.
4. **Aviso de 3 líneas** con la razón ("te afecta porque tu tubería pasa por el eje C-4") y botones de
   respuesta ("Entendido / No me afecta / Ya lo sabía").
5. **Pantalla del dueño**: cola de avisos con nivel de riesgo, aprobar/editar/descartar, y la
   política "bajo riesgo sale solo; alto riesgo espera".
6. **Envío real por WhatsApp (o Telegram) y captura de la respuesta**, que actualiza el estado y la
   regla (bucle de corrección).
7. **Registro de lo ocurrido** (para la métrica de tiempo-hasta-saber).
8. **Mini-evaluación**: 10-15 cambios etiquetados a mano (a quién afecta, a quién no) y una tabla
   de aciertos/falsos avisos. Es lo que más ayuda al 25% de decisiones técnicas.

### Simular (Mago de Oz), siempre declarado en pantalla

- **Diff automático de planos** si no queda estable: precalcular el cambio con dos PDFs de ejemplo y
  decir "extracción de cambio de plano: simulada, ver la prueba en el anexo" [NV si se logra una versión real].
- **Organigrama de obra**: ficticio, sembrado a mano.
- **Fuente de cámara/sensor**: una foto tomada con el celular en el momento (REAL) en vez de un
  sensor instalado (no se promete).
- **Cualquier integración** (BIM, ERP, programa Gantt): no se muestra; se dice "no construido".
- Etiquetas en el pie de cada pantalla: `REAL` / `SIMULADO` / `DATOS FICTICIOS` (patrón AWS).

### Plan de horas (relativo; el pitch es el domingo 10:00-13:00)

| Bloque | Qué | Salida |
|---|---|---|
| T-24 → T-18 | Elegir concepto (regla de decisión, sección 7), congelar la tabla de actores y 3 casos reales | Un caso feliz de punta a punta con el celular real |
| T-18 → T-10 | Pantalla del dueño, bucle de corrección, caso "calla", mini-evaluación | Demo completo y primera grabación de respaldo |
| T-10 → T-6 | Dormir por turnos; 2 personas entrevistan 3 mentores (evidencia) | Citas y conteo para la diapositiva |
| T-6 → T-3 | Congelar código; ensayo del demo con el Wi-Fi del auditorio; grabar el respaldo 60-90 s | Video y capturas |
| T-3 → T-0 | Solo ensayos del pitch (mínimo 3 con cronómetro), pruebas de celulares, ventana de 24 h abierta | Pitch de 4 min estable |

## 6. Estructura del pitch (4 min; ajustar al tiempo real que den) contra la rúbrica

Rúbrica final: demo funcional 30, pertinencia e impacto 25, decisiones técnicas 25, claridad 20.

| Tiempo | Contenido | Criterio que alimenta |
|---|---|---|
| 0:00-0:20 | Dos frases: "Cuando alguien cambia algo en la obra, el afectado no se entera a tiempo. Nuestro agente detecta el cambio, decide a quién afecta y le avisa en tres líneas, con el jefe de obra aprobando." Pregunta a la sala: "¿a quién no le avisaron de un cambio?" | Claridad (20) |
| 0:20-0:50 | Evidencia: cita del mentor de hormigón + el caso con costo + 1 cifra con fuente + tu medición ("3 de 4 jefes lo vivieron") | Pertinencia (25) |
| 0:50-2:50 | **Demo en vivo** (2 min): cambio entra → agente razona (a quién y por qué) → dueño aprueba → celular real vibra → el afectado responde "no me afecta" → se actualiza la regla → segundo evento: el agente calla | Demo (30) |
| 2:50-3:15 | Contrafactual en una diapositiva (martes-viernes vs. martes 10:02) y la métrica medida (38 s) | Impacto (25) |
| 3:15-3:45 | Decisiones técnicas: tabla de reglas + LLM solo para extraer y redactar; tabla de aciertos del mini-test; qué es real y qué simulado; autonomía por nivel de riesgo | Técnicas (25) |
| 3:45-4:00 | Las cinco preguntas en una diapositiva; **ask: un piloto de 2 semanas en una obra socia** | Pertinencia + claridad |

Preguntas probables y respuesta corta:
- "¿Y si el afectado no responde?" → escala al dueño tras N minutos (mostrar la regla).
- "¿Y si se equivoca de afectado?" → el afectado marca "no me afecta" y la regla se ajusta; con tasa de
  falsos avisos medida en 15 casos.
- "¿Qué construyeron este fin de semana?" → lista exacta, REAL vs SIMULADO.
- "¿Cuántas veces pasa?" → la frase del mentor de hormigón y el conteo propio; "el costo es asimétrico".
- "¿Por qué no un grupo de WhatsApp?" → ruido: el agente filtra por afectado y exige acuse.

### Checklist de las cinco preguntas (una diapositiva y una respuesta oral cada una)

| # | Pregunta | Respuesta propuesta | Evidencia en demo |
|---|---|---|---|
| 1 | ¿Quién es su dueño? | El jefe de obra (o la oficina técnica) responde por los avisos y las reglas | Pantalla del dueño, con su nombre en la bitácora |
| 2 | ¿Cuándo actúa? | Cuando entra un cambio: audio/mensaje, nueva versión de plano, foto; y lo contrasta con la tabla de actores y el plan | Disparo del caso en vivo |
| 3 | ¿Hasta dónde llega sola? | Bajo riesgo (guardia, proveedor) sale solo por regla; alto riesgo (detener partida, cancelar hormigón) espera aprobación | Un aviso de cada tipo |
| 4 | ¿Cómo se corrige? | El afectado responde "no me afecta/ya lo sabía"; el dueño edita la regla; todo queda registrado | Cambio en la tabla de reglas en pantalla |
| 5 | ¿Qué necesita en una empresa real? | Un plano o programa (aunque sea PDF/foto), lista de actores y frentes con celular, y un WhatsApp Business verificado; sin BIM, sin cámaras | Lista en la diapositiva y la tabla sembrada |

## 7. Tres conceptos "wow" (alineados con "frente no listo / cambios que no llegan al afectado")

Los tres usan el mismo motor (secciones 5-6). Difieren en la **entrada** y en el **escenario del
wow**. El mentor de hormigón pidió tres ejemplos por tipo de fuente (se ingresa, se escucha, se ve): se puede mostrar
uno como principal y los otros dos como "mismo motor, otra fuente" en 15 s cada uno.

### Concepto A: "El pilar que se corrió 2 cm" (fuente: se ingresa)

- **Historia:** el estructural sube la versión 2 del plano de un eje; la tubería de aguas pasa por
  ahí. Nadie le avisa al sanitario.
- **Demo:** se arrastra el PDF v2 (o un mensaje "movimos el pilar C-4, 2 cm al norte"); el agente
  muestra el cambio, detecta que pasa por el trazado sanitario (tabla sembrada), redacta el aviso; el
  dueño aprueba; el celular del "sanitario" vibra; responde "ya lo sabía/no me afecta" o "me afecta";
  se ajusta la regla.
- **Wow:** el contrafactual martes→viernes ("te encuentras con una pared", el mentor de hormigón) frente a 38 s.
- **Evidencia:** la más fuerte que tiene el equipo (el mentor de hormigón la contó dos veces, la segunda con "2 cm").
- **Riesgo:** el diff de planos es lo más frágil; si no queda, el cambio entra como mensaje y el diff
  es la parte simulada declarada.

### Concepto B: "La reja y el guardia" (fuente: se ve / se escucha)

- **Historia:** se botó el cerco perimetral para que pase un camión; el guardia nocturno no lo sabe;
  entran a robar ("millones").
- **Demo:** un celular toma una foto de una reja abierta (o el capataz dicta "botamos el cerco
  norte"); el agente identifica al afectado (guardia, turno noche) y también al jefe de obra; el aviso
  de bajo riesgo sale solo; el guardia debe acusar recibo; **si no acusa en 2 min, el agente escala**
  (segundo mensaje al jefe de obra). Se ve el reloj.
- **Wow:** el hardware mínimo (un celular) activa un aviso real; el escalamiento sin respuesta se ve en
  el escenario.
- **Evidencia:** caso costoso y visual, pero de segunda mano y el mentor de hormigón dudó de la frecuencia. Mejor como
  segunda escena que como historia principal.
- **Riesgo:** parecer un caso de seguridad más (el papeleo de 2025 ya lo saturó); se defiende porque
  el costo no es papeleo sino un aviso que no llegó.

### Concepto C: "El camión de hormigón al frente que no está listo" (fuente: se escucha)

- **Historia:** el hormigón sale a las 14:00 y el frente (armadura, moldaje, o la especialidad previa)
  no está liberado. Camión parado 1,5-2 h, hormigón rechazado, "bola de nieve" (mentor de hormigón, 18 dic).
- **Demo:** audio del capataz a las 11:20 ("el frente 3 no va a estar, falta la inspección de
  armadura"); el agente cruza con el pedido de las 14:00; propone **reprogramar** con 2 h de
  anticipación; al ser de alto riesgo (cancelar pedido) espera la aprobación del dueño; sale el
  mensaje al despachador de la planta; este responde con la nueva hora; se actualiza el plan.
- **Wow:** una decisión con plata real y un humano que la aprueba en 5 s; **el despachador responde
  por WhatsApp**. Hay un mentor del lado del proveedor (el de hormigón) que puede juzgar si el mensaje es
  creíble y quizá prestar su celular para el rol de despachador [NV: pedirle].
- **Evidencia:** [O] del mentor de hormigón (18 dic), alinea con "frente no listo" (1ª causa en terminaciones).
- **Riesgo:** El mentor de hormigón ve la obra desde el despacho: el jurado de la obra podría pedir el lado contrario.

**Recomendación de elección (inferencia):** protagonista = **A** si en 6 h hay un cambio de plano
estable (incluso con el diff declarado como simulado); protagonista = **C** si A se atasca, porque
su entrada (audio→mensaje) y su wow (el despachador responde) ya son pura mensajería. **B** entra
siempre como la escena corta que demuestra "escalamiento sin acuse" y "misma regla, otra fuente".
Regla de decisión: lo que a las T-18 pase la prueba de "celular real recibió y respondió 3 veces
seguidas" es el protagonista.

## 8. Riesgos y mitigaciones

| Riesgo | Probabilidad | Mitigación |
|---|---|---|
| WhatsApp (sandbox, plantillas, ventana de 24 h) falla en el auditorio | Alta | Unir los celulares y enviar mensaje de prueba esa mañana; Telegram de respaldo; video de 60-90 s |
| El LLM tarda o devuelve algo inválido | Media | Salida JSON validada; respuesta cacheada para el caso del demo; reintento visible |
| El jurado ve "otro grupo de WhatsApp" | Media | Mostrar el caso en que el agente calla, y la tabla "quién debe saber qué" |
| Pregunta por frecuencia y no hay cifra | Alta | Frase del mentor de hormigón, conteo propio, no inventar |
| Evidencia sesgada (un mentor proveedor, una prevencionista) | Alta | Decirlo; medir con 3-5 mentores hoy |
| "¿Qué es nuevo del fin de semana?" | Media | Slide de declaración: previo vs. hecho; etiquetas REAL/SIMULADO |
| Datos personales | Baja | Solo números con consentimiento, datos de obra ficticios (Ley 19.628) |
| Sobre-prometer autonomía | Media | Autonomía por nivel de riesgo, con "ni cancela ni detiene sin aprobación" |
| Cansancio del equipo (el ganador 2025 lo reportó como lo más difícil) | Alta | Dormir por turnos; el código se congela 3 h antes |
| Compartir datos del mentor de hormigón/jurado sin permiso | Media | Pedir autorización para citas y para usar su celular |

## 9. Límites de este informe

- Sin lista pública del jurado 2026 ni de criterios más allá de las bases (la página oficial no los
  trae). Todo lo de "qué valora el jurado" es inferencia salvo lo citado de las bases y del reto 2025.
- Sin post-mortem público de hackathons de agentes en construcción; las guías de jueces son de
  hackathons de software en general.
- JetBrains ("how to win a hackathon", jun 2026) y GeekWire dieron 403; solo vi extractos del
  buscador.
- No verifiqué hoy las cifras de Lagos y Alarcón 2021 ni FMI-PlanGrid 2018 (vienen del reencuadre).
- No hay documentación oficial de Buildots sobre avisos a subcontratistas: la afirmación es "no
  encontramos", no "no existe".
- Los detalles del sandbox de Twilio están verificados en su doc; el comportamiento en el Wi-Fi del
  auditorio no.

## Fuentes

- Bases y sitio Hack CChC 2026: https://innovacion.cchc.cl/hack2026cchc
- Guía de jueces (dev.to): https://dev.to/kurbaitaev/what-judges-actually-score-notes-from-a-year-of-hackathon-judging-3p4l
- JetBrains, notas desde la mesa del jurado (403, solo extracto): https://blog.jetbrains.com/ai/2026/06/how-to-win-a-hackathon-notes-from-the-judging-table/
- PostHog, 24 tips de demo: https://posthog.com/newsletter/how-to-demo.md
- PostHog, ElevenLabs hackathon: https://posthog.com/blog/elevenlabs-hackathon.md
- AWS Builder Center, demos honestos: https://builder.aws.com/content/3Ldxb69f5vGaHNtb3DX9fP4vtSA/what-building-zukki-taught-us-about-honest-ai-demos
- TiDB AgentX 2025: https://www.pingcap.com/blog/tidb-agentx-hackathon-2025-recap/
- Salesforce Ben, TDX Agentforce: https://www.salesforceben.com/how-team-agent-halo-won-100k-at-the-tdx-agentforce-hackathon/
- AI Tinkerers, Humans-in-the-Loop: https://sf.aitinkerers.org/hackathons/h_tV5wkIy3tdE/results
- GeekWire (403): https://www.geekwire.com/2024/the-winning-ideas-from-ai-tinkerers-human-in-the-loop-ai-agent-hackathon-in-seattle/
- Y Combinator, demo day: https://www.ycombinator.com/blog/guide-to-demo-day-pitches/ ; Paul Graham: https://paulgraham.com/investors.html
- Platanus Hack (DF): https://www.df.cl/df-mas/punto-de-partida/36-horas-de-programacion-nonstop-asi-fue-la-primera-platanus-hack
- Aceleradora Construir Innovando: https://portalinnova.cl/cchc-lanza-la-aceleradora-construir-innovando-para-acercar-tecnologias-a-los-desafios-de-la-construccion/
- CDT, digitalización en obra: https://cdt.cl/download/3637242
- Buildots: https://buildots.com/product/ ; https://buildots.com/site-ops/ ; reseñas: https://www.capterra.com/p/210802/Buildots/
- Twilio WhatsApp Sandbox: https://www.twilio.com/docs/whatsapp/sandbox.md ; FAQ: https://www.twilio.com/docs/whatsapp/best-practices-and-faqs
- Documentos internos: `2026-12-06-bases-hack-cchc-2026.md`, `2026-12-18-a-hackathons-previos.md`, `../sintesis/2026-12-19-reencuadre-dolor-entrevista-2.md`, `../entrevistas/2026-12-19-mentor-proveedor-hormigon-2.md`
