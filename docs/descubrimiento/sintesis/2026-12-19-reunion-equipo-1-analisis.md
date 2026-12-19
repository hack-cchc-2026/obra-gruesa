# Reunión de equipo 1 (19 dic): qué fue un aporte y qué no

Fuente: grabación de 30 min de la reunión. El audio y la transcripción con hablantes no están en el
repo; quedan en el computador de Diego L. Los minutos `[mm:ss]` remiten a esa transcripción.

## Método y límites

- **Transcripción:** Whisper large-v3-turbo (MLX, local), con marcas de tiempo por palabra.
- **Hablantes:** pyannote `speaker-diarization-3.1`. Cada palabra se asigna con la salida
  *exclusiva*, que deja un solo hablante por instante. Las superposiciones se marcan como
  `S03 (+S00)`.
- **Superposición:** **19 %** del habla (26,7 min de habla). Los turnos cortos dentro de una
  superposición pueden estar mal atribuidos. Las citas de abajo vienen de turnos largos.
- **Errores típicos de Whisper:**
  - "carta GAN" = carta Gantt;
  - "Vime" = BIM;
  - "capadazo" = capataz;
  - "Cloud Atropic" = Claude/Anthropic;
  - "el Max", a quien S00 atribuye "cuánto les cuesta eso", probablemente es el mentor de producto
    (por confirmar).

### Quién habla

Las huellas de voz se compararon con las dos entrevistas anteriores (modelo wespeaker de pyannote,
similitud coseno). Los nombres salen del contenido y están **por confirmar**.

| Reunión | Min | Misma voz que | Nombre probable | Evidencia |
|---|---|---|---|---|
| S00 | 13,9 | Entrevista 2 de hormigón, S01 (0,93); entrevista de producto, S00 (0,74) | **Rocío** | Se refiere a sí misma en femenino ("muy centrada", 15:23); S04 responde "es lo que dice la Rocío" (04:32) |
| S03 | 8,9 | Entrevista 2 de hormigón, S00 (0,93) | ? | Dice haber hecho una entrevista donde le pedían "saber qué pasa en la obra" (02:26) |
| S05 | 4,8 | ninguna (voz nueva) | ? | Trae Hack Infra, McKinsey y 4D/5D |
| S01 | 2,0 | Entrevista 2 de hormigón, S03 (0,92); entrevista de producto, S01 (0,89) | **Diego L.** | "se la voy a pasar [a Claude]" (08:11); "Es broma, Claude" (29:46) |
| S04 | 1,9 | Entrevista 2 de hormigón, S02 (0,75) | ? | "Lo pongo acá": anota |
| S02 | 0,3 | n/a | n/a | n/a |

Consecuencia para notas anteriores: en la entrevista 2 con el mentor de hormigón, S03 (la frase "el dolor no es la
incapacidad de gestionar… es la incapacidad de accionar") sería Diego L., y S01 sería Rocío.

## Resumen en cinco líneas

1. La reunión discute **qué producto** hacer, no qué dolor. El dolor validado con los mentores
   casi no aparece.
2. Lo mejor: se nombra la bifurcación **"planificador o comunicador"** (15:01). Luego se llega a
   que el agente le recuerda al jefe de obra a quién avisar, y el jefe aprueba (19:00-20:18).
3. Lo más débil: el "producto crudo" propuesto es **% de avance de la Gantt contra la bitácora**
   (09:40). Es un dashboard de avance, justo lo que los mentores dijeron que ya existe o que no
   quieren.
4. Varias afirmaciones se dicen como hechos sin evidencia: "no hay señal en la obra", "80 millones
   de pesos", el ganador de Hack Infra, "lo más usado es Excel".
5. No se cerró ninguna decisión. Como no se grabó en Granola, tampoco llega a `RUMBO.md`.

## Aportes reales

| # | Min | Quién | Aporte | Por qué vale |
|---|---|---|---|---|
| A1 | 02:45, 03:00 | S03, S04 | En la entrevista le dijeron "**quiero saber qué pasa en la obra**", no "quiero planificar". S04 pregunta: "**¿Por qué querían la información?**" | Es la pregunta Mom Test correcta: el "para qué" es el dolor. Nadie la respondió con evidencia. Hay que llevarla a la próxima entrevista |
| A2 | 03:02-05:27 | S00 (+S04) | Separa dos focos: que **cualquiera le pregunte a la obra** (4 perfiles, 4 vistas, sin saber qué necesita cada uno) o **una persona que decide**. Propone un usuario y deja los demás como paso futuro. S04: "es el jefe de obra, ¿no?" | Reduce el alcance. Coincide con el mentor de producto ("piensen en su usuario") y con el mentor de hormigón ("un solo dolor") |
| A3 | 06:08-08:07 | S00 | "**No sabemos con qué planifican**: papel, Gantt, BIM, CAD, Excel. Esa info nos falta" | Identifica bien un hueco real. Ya está en parte respondido (ver abajo) |
| A4 | 10:57 | S01 | "El punto que vende más es la **detección de errores en la obra**" | Coincide con el mentor de producto ("lo que importa es cuando quien planifica se equivoca"). El grupo no lo retomó |
| A5 | 14:31-15:10 | S00, S05 | Lo que se repitió en las entrevistas es que **el cambio no se comunicó a todos los actores**. "**¿Planificador o comunicador?**" También: "**nos falta el dato de cuánto cuesta**" | Es el momento más útil. Recupera el dolor reencuadrado con el mentor de hormigón y nombra la decisión pendiente |
| A6 | 19:00-20:18 | S00; S03 "muy de acuerdo" | En vez de un agente que llame a todos: un **recordatorio al jefe de obra** ("¿avisaste a eléctrico y a agua del cambio de muro?"), que el jefe **aprueba**, porque "tiene que pasar por él" | Es el único acuerdo explícito de la reunión. Equivale a la autonomía con aprobación de las "5 preguntas" del Track 2 |
| A7 | 21:08-22:56 | S00 | "El planificador no aumenta la productividad; las **decisiones** que tomas con él, sí." "Lo que no quieren es un **chatbot**; una interfaz para aprobar lo que hace el agente es distinto" | Lee bien a los mentores: el valor está en accionar, y una pantalla de aprobación no es un dashboard |
| A8 | 24:23-28:20 | S00, S01 | "Nos vamos del foco: ¿qué hacemos en las próximas dos horas?" Botones **aceptar/rechazar**; la demo **en el computador** y el celular "el lunes" | Lleva la conversación a algo construible y reduce el riesgo técnico de la demo |
| A9 | 12:56-13:37 | S05 | Un ganador de "Hack Infra" hizo un agente que **llamaba al jefe de obra** para cerrar la brecha oficina-terreno | Si es cierto, llamar no es novedad y la diferencia tiene que estar en **qué** dispara la llamada. **No verificado:** no aparece en la web ni en `../fuentes/2026-12-18-a-hackathons-previos.md`. Pedirle a S05 el link |

## Lo que no aporta o retrocede

| # | Min | Quién | Qué se dijo | Problema |
|---|---|---|---|---|
| N1 | 00:04-00:36 | S03 | Venderlo como Claude: "esta cosa va a hacer todo" | Es "integrar todo", que el mentor de hormigón ("integrar todo sigue siendo nada") y el mentor de producto rechazaron. S00 lo rebatió bien: los no técnicos adoptan cuando algo hace **su** tarea cinco veces más rápido (00:54) |
| N2 | 06:42-10:25 | S00 (+S04) | "Producto crudo: la Gantt contra la bitácora y el plano: llevas 5 % de tu Gantt, ¿alcanza o no?" con alertas si hay atraso | Es **control de avance**: <br>• ya existe (cámaras en grúa, checklists, Buildots y OpenSpace; Ipsum hace control de avance en Chile); <br>• es un dashboard; <br>• el avance reportado **se infla** (aprendizaje de la mentoría con el proveedor de hormigón en `docs/RUMBO.md`); <br>• avisa el atraso **después**. <br>S03 lo objetó con lo que dijo el mentor de hormigón (10:25) |
| N3 | 11:06-12:56 | S03 | "Nuestro valor es que **sabemos de verdad lo que pasa en la obra**; los otros no" | No está respaldado: los competidores con cámaras sí saben el avance. Vuelve a poner la integración como valor. El núcleo válido es otro: **una acción vale lo que vale el dato que la dispara** |
| N4 | 15:35-17:17 | S00, S03, S05 | "**No hay señal en la obra**"; walkie-talkie; un parlante gigante para toda la obra | Especulación dicha como hecho. Choca con lo recogido: la alternativa actual es **WhatsApp y llamadas** (E0/E1), y la propia lista de Min Soo habla de supervisores con el teléfono lleno de grupos. Puede pasar en subterráneos: **preguntarlo**, no asumirlo. El parlante no tiene dueño ni acción |
| N5 | 20:34 | S05 | McKinsey: la productividad de la construcción lleva décadas estancada | Es cierto en lo grueso (MGI 2017, citado en `../fuentes/2026-12-18-b-programas-chile.md`), pero lo usan todos los pitches. S00 misma lo desarmó: un planificador no sube la productividad (21:08) |
| N6 | 21:41 | S03 | "Esto hubiera solucionado, en esta obra, **80 millones de pesos**" | Sin fuente: nadie dijo de dónde sale. **No puede ir al pitch** (regla 3 del `AGENTS.md` del equipo: nada de resultados inventados). El costo real del error sigue siendo la pregunta para la persona que trae el mentor de producto |
| N7 | 24:50-26:33 | S03, S05 | El "proyecto digital" puede ser BIM/IFC, 4D/5D, el edificio coloreado por costo | Vuelve a BIM, cuya adopción en obra el mentor de hormigón describió como baja. No cabe en 24 horas y no responde a ningún dolor validado. Los datos de IFC salieron confusos |
| N8 | 28:37 | S05 | Conectores tipo Composio (Excel, etc.) | Es infraestructura. Para la demo basta **una** fuente, como dijo S03 (28:58) |
| N9 | 23:36-24:21 | varios | Bromas sobre llamar al proveedor, el LinkedIn de alguien | Ruido |

## Lo que quedó sin decidir

1. **¿Planificador o comunicador?** Se nombró pero no se cerró.
2. **¿Qué es el "proyecto" que modifican los botones aceptar/rechazar?** Puede ser la Gantt, el
   Excel del plan o el BIM.
3. **El usuario:** el jefe de obra quedó implícito, sin validar contra la oficina técnica.
4. **Con qué planifican** y **cuánto cuesta un error:** los dos huecos que la reunión reconoció.
5. **Si hay señal en la obra** y quién avisa a los capataces.

## Cómo encaja con "Antes de comprometer mañana"

Sin conocer esa propuesta (que no se ha publicado en Discord), el equipo reconstruyó buena parte
de ella:
- **A5 + A6:** el plan contra la realidad, y luego avisar al afectado con aprobación del jefe de
  obra;
- **A7:** una pantalla para aprobar, no un chatbot;
- **A8:** aceptar/rechazar, en el computador.

Esa propuesta **resuelve la bifurcación de A5**: es planificador *y* comunicador en secuencia.
Revisa el plan de mañana contra la obra; muestra solo lo que va a fallar; y avisa al afectado si el
jefe aprueba.

Lo que la reunión agrega y conviene incorporar: el **cambio no comunicado** (el muro que se mueve y
eléctrico y agua no se enteran) como **segundo disparador**, junto a las restricciones (frente no
listo, subcontrato sin contratar). El "% de avance de la Gantt" (N2) es lo que hay que soltar.

## La pregunta que se le dejó a Claude: ¿con qué planifican?

S01, 08:11: "se lo podemos preguntar a Claude". Con lo ya investigado:
- **El programa maestro** es una Gantt. En empresas grandes se hace en MS Project o Primavera:
  Ipsum/ProPlanner se integra con ambos (`../fuentes/2026-12-19-r2-agentes-competidores.md`).
- **El plan semanal** (Last Planner) se hace en **Excel/planilla** o en IMPERA (PUC) e
  Ipsum/ProPlanner. Se coordina con **WhatsApp y llamadas**
  (`2026-12-19-integracion-problematica-track-2.md`; GEPUC/IMPERA, 50 obras).
- **Qué parte de las obras usa cada herramienta:** no está medido (no verificado).

**Recomendación para la demo:** la entrada es una **planilla del plan semanal o de mañana**, no BIM.
Es el mínimo común que todos tienen, y el mentor de hormigón pidió "contrastar contra algo original, aunque sea una
servilleta".

## Siguientes pasos que salen de la reunión

1. **Cerrar la bifurcación en voz alta y grabado en Granola:** *"Quedamos en: revisar el plan de
   mañana contra la obra y avisar al afectado con aprobación del jefe de obra; la entrada es una
   planilla; se suelta el % de avance de la Gantt."* Así el sync lo propone y un ✅ lo deja
   vigente.
2. **Agregar a la entrevista de hoy** (la persona que trae el mentor de producto):
   - ¿Con qué planificas mañana?
   - ¿Cómo le avisas un cambio a eléctrico o a agua?
   - ¿Hay señal donde está el capataz?
   - ¿Cuánto costó el último error?
3. **Pedirle a S05 el link de Hack Infra.**
4. **Confirmar quién es S03, S04 y S05**, y corregir las atribuciones de la entrevista 2 con el mentor de hormigón
   si se confirma el cruce de voces.
