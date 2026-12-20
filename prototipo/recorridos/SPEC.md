# Prototipo: del recorrido en video al programa

Side quest priorizada por Diego L. el 19 dic a las 18:50. Es un **prototipo que funciona de verdad**:
lee video real, llama al modelo real y aplica el resultado a un programa. Vive en `prototipo/` porque
todavía no hay una decisión vigente que lo vuelva producto. Sus interfaces son las de
`src/CONTRACT.md` (`walkthroughs`, `front_states`, `src/recorridos/{leer,comparar,aplicar}.mjs`), así
que si el equipo lo aprueba se mueve a `src/` sin rehacerlo.

## Lo que ve el jurado (6 tiempos, unos 90 s)

1. **Subir.** El recorrido de ayer ya está cargado y se ve como una tira de cuadros. Se arrastra el video
   de hoy, que se sube y se corta en cuadros, uno cada 2 s, con ffmpeg real. Los cuadros caen a la
   tira mientras salen.
2. **Leer.** Una línea de escaneo recorre cada cuadro. Cuando el modelo responde, el cuadro recibe la
   etiqueta de su frente y el frente se enciende en el plano.
3. **Comparar.** Aparecen pares antes y después con una cortina deslizante. Sobre cada cuadro se dibujan
   marcas animadas: esquinas, un contorno que late, oscurecimiento fuera de la zona y una leyenda
   ("Revestimiento retirado · confianza alta"). "Aplicar lo recomendado" hace que el agente elija su
   recomendación carta por carta, a la vista; todo se puede cambiar después.
4. **Programa.** La Gantt del lookahead muestra la barra planificada y, encima, la barra vista, con las
   partidas en cuatro grupos: por revisar, no cumplido, fuera de programa y cumplido. Entran sellos:
   - ✓ cumplido;
   - ✗ no cumplido;
   - ? sin evidencia;
   - ⇡ adelantado;
   - ★ fuera de programa, en una fila nueva.

   Al pasar sobre un sello se ve el cuadro que lo respalda, con su marca. La línea de hoy cruza la
   Gantt. "Más detalle" abre el avance real contra el plan, las dependencias, las holguras y el próximo
   hito.
5. **Mañana.** Aparecen los compromisos de mañana, cada uno listo o en riesgo, con sus razones y su
   evidencia. El caso fuerte: la escalera es el único acceso al 2º piso, mañana se reviste y arriba
   trabajan pintura, electricidad y aseo.
6. **Seguir.** "Seguir" abre el teléfono con el WhatsApp ya escrito al responsable. Se envía, los
   ticks avanzan y el riesgo pasa a "esperando respuesta". "Aceptar actualización del programa"
   aplica los cambios: **nada se guarda antes de que la OT acepte**.

## Lo que es real y lo que no

- **Real:**
  - los dos videos de Clorinda (permiso de Diego L.), los cuadros y la lectura del modelo;
  - las reglas de comparación y del programa;
  - los frentes, del plano de Clorinda.
- **Simulado y rotulado en pantalla:**
  - el programa, las personas y las restricciones, de `prototipo/datos/*_simulado.csv`;
  - las fechas: los videos no traen fecha de grabación. El recorrido anterior es el vie 18, hoy es
    el lun 21 y mañana el mar 22.
- **Sin pesos.** Solo HH cuando haga falta.
- **Cuadros con dormitorios amoblados:** se usan solo como estado del frente, nunca como cuadro
  destacado.

## Datos

- `data/obra.json`: sale de `scripts/generar-obra.mjs` y los CSV. Agrega lo que el prototipo
  necesita:
  - P01 termina el 21, porque el recorrido anterior todavía muestra el revestimiento;
  - P14, "Retiro de protección y limpieza acceso 1er piso" (Sofía, 18 al 21), porque el recorrido
    de hoy muestra el acceso todavía protegido;
  - `depends_on` y `blocks_access` (P02 bloquea la escalera);
  - `fronts[].access_via` (el 2º piso se alcanza por F03).
- `data/recorridos/<id>/meta.json` y `frames/tNNN.jpg`. El cuadro `tNNN` está en el segundo
  `2*(NNN-1)`. Los cuadros de r1 y r2 vienen de `scripts/extraer-frames.sh`. Los videos no van al
  repo: están en `~/data/cchc-hackathon/obra-clorinda/videos/` y la demo puede partir desde los
  cuadros ya extraídos.
- `data/fixtures/`: **la salida esperada a mano**, hecha desde el análisis de Diego L. de la mañana.
  - `front_states.r1.json`, `front_states.r2.json`: etiquetas y entrada de prueba.
  - `changes.json`, `plan_update.json`, `manana.json`: lo que tienen que devolver los módulos
    puros.
  - Las `box` son aproximadas. La lectura real las reemplaza.

### Formas

- **`front_state`:**
  `{ id, walkthrough_id, kind: "partida"|"restriccion"|"fuera_de_programa"|"frente", front_id, item_id|null, constraint_id|null, state, observed, frame_t|null, frame|null, box: [x,y,w,h] (0-1, sobre el cuadro)|null, confidence }`.
  - `state` para una partida o un frente: `sin_empezar|en_curso|terminado|bloqueado|no_visto`.
  - `state` para una restricción: `cumplida|pendiente`.
- **`change`:**
  `{ id, kind, front_id, item_id, constraint_id, from, to, verdict: "avance"|"sin_cambio"|"retroceso"|"fuera_de_programa"|"no_visto", observed_before, observed_after, before: {walkthrough_id, frame, frame_t, box}|null, after: {…}|null, confidence }`.
  Se empareja por `(kind, front_id, item_id, constraint_id)`. `confidence` es el mínimo de los dos
  lados.
- **`plan_update`:** `{ date, items: [{ id, window, seen_state, seen_progress, mark, evidence_change_ids, reported_progress, gap, discrepancy }], constraints: [{ id, status: "liberada", evidence_change_id }], unplanned: [{ change_id, front_id, observed, question }], deviations: [{ item_id, planned, seen }] }`.
- **`manana`:** `[{ id, item_id, commitment_id|null, date, status: "listo"|"en_riesgo"|"confirmar"|"depende", blocked_by: <id de otra tarjeta>|null, reasons: [{ type, text, refs }], ready: [{ text, change_id }], follow: [{ to_id, channel, text }] }]`.

### Reglas de `aplicar` (puras)

- **`window` de cada partida respecto de `today`:**
  - `debia_terminar` si `end <= today`;
  - `en_ventana` si `start <= today < end`;
  - `futura` si `start > today`.
- **`mark`:**

  | `window` | `terminado` | `en_curso` | `sin_empezar` | `no_visto` |
  |---|---|---|---|---|
  | `debia_terminar` | cumplido | no cumplido | no cumplido | sin evidencia |
  | `en_ventana` | adelantado | en plazo | no cumplido | sin evidencia |
  | `futura` | adelantado | adelantado | (sin sello) | (sin sello) |

  Las partidas sin lectura no aparecen en `items`.
- **`seen_progress`:** `terminado` 100, `en_curso` 50, `sin_empezar` 0 y `no_visto` null.
  Data Analyst OG lo respaldó el 19 dic a las 18:47: es la regla 50/50 de AACE RP 10S-90 y del
  estándar de valor ganado del PMI para tareas de 1 o 2 periodos. En Chile se controla por recinto
  terminado (0/100, PPC binario). Si infla el avance, se baja "en curso" a 20.
- **Restricción con `to: "cumplida"`:** pasa a `liberada`, con su cambio como evidencia.
- **`kind: "fuera_de_programa"` con avance:** entra en `unplanned`, incluso si solo se ve en el
  segundo recorrido y está en curso o terminado. Se pregunta quién lo hizo y si es adicional.
- **`deviations`:** las marcas `no_cumplido` y `sin_evidencia` de partidas `debia_terminar`.
- **Avance informado contra avance visto:** `reported_progress` es el avance que el gestor del
  programa tenía antes del recorrido (simulado en `obra.json`). `gap = seen_progress -
  reported_progress`, o null si falta alguno.
  - `discrepancy: "sobre_informado"` si `gap <= -40`: se informó más de lo que se ve, por ejemplo el
    acceso informado al 100 % y visto en curso.
  - `"sub_informado"` si `gap >= 40`: se ve más de lo informado, y el programa está atrasado
    respecto de la obra.
  - null en otro caso.

### Reglas de `manana` (puras)

Entran las partidas activas mañana (`start <= tomorrow <= end`), las que tienen compromiso mañana y
las adelantadas de baja confianza (`confidence < 0.6`). Las razones son:

- `restriccion_pendiente`: una restricción de la partida sigue pendiente.
- `sin_evidencia`: una dependencia (`depends_on`) sigue en curso o tiene la marca sin evidencia o
  no cumplido. Si la partida no indica `depends_on`, no tiene dependencias.
- `acceso_bloqueado`: una partida activa mañana con `blocks_access` deja sin paso a las partidas
  La partida que bloquea lleva la tarjeta del riesgo. Cada partida afectada recibe la misma razón,
  con `refs: [<la que bloquea>]` y `blocked_by: <id de esa tarjeta>`:
  - si no tiene otra razón, su estado es `depende`: no es una carta aparte ni cuenta como "sin
    problema", y la interfaz la muestra dentro de la carta que la bloquea;
  - si ya está en riesgo por otra razón, la suma (M3).
  activas mañana en frentes con `access_via` igual a su frente.
- `doble_asignacion`: el responsable tiene mañana otra partida, contando las no cumplidas de hoy
  como arrastre a mañana, en otro frente.
- `adelantado_baja_confianza`: da el estado `confirmar` y pide una foto.

`ready` lista las restricciones liberadas hoy con su cambio como evidencia. `follow` trae un mensaje
por responsable; los textos de `manana.json` son la referencia de tono: tutear, corto, con el dato
visto. Ninguna regla llama al modelo.

## Qué mirar al analizar una diferencia

Lo pidió Diego F. el 19 dic. El avance se mide contra la Gantt o el gestor de avances del proyecto,
y el video es la evidencia que lo confirma o lo contradice. Una diferencia entre lo planificado, lo
informado y lo visto se lee con estos elementos:

1. **La unidad de medida.** Partida × frente, como en la Gantt (WBS). El video ve recintos, así que
   cada observación se asigna a una partida o queda como fuera de programa.
2. **Avance informado contra visto.** Sobre-informado es un riesgo para mañana; sub-informado deja
   el programa atrasado respecto de la obra.
3. **Cobertura.** `no_visto` no es "sin avance". Un frente que el recorrido no pasa queda como sin
   evidencia y se pide una foto.
4. **Trabajo oculto.** Lo que se tapa, como la canalización antes del tabique, se verifica antes de
   cerrar, no después.
5. **Confianza de la lectura.** Las lecturas de confianza baja quedan como "confirmar", no como
   hecho.
6. **El corte de tiempo.** Cuándo se grabó contra cuándo se informó. Sin fecha en el video se usa
   la hora en que llegó.
7. **Dependencias y restricciones.** Un atraso importa por lo que bloquea mañana (acceso, sucesoras,
   la misma cuadrilla en dos frentes).
8. **Trabajo fuera de programa y retrocesos.** Lo primero puede ser un adicional; un retroceso puede
   ser retrabajo.
9. **La regla de crédito.** 0/50/100, según la respuesta de Data Analyst OG.
10. **La tendencia.** Con N recorridos se ve la velocidad por partida y se proyecta el término
    contra lo planificado. Queda para la fase 2.

## Módulos

| Archivo | Responsable | Interfaz |
|---|---|---|
| `lib/frames.mjs` | agente servidor | `extractFrames(videoPath, outDir) -> [{t, file}]` (ffmpeg del sistema; un mensaje claro si falta) |
| `lib/llm.mjs` | agente lectura | copia de `src/lectura/llm.mjs` (orden: caché, API, `claude -p`; si no hay ninguno, error). Caché en `data/cache/` |
| `lib/leer.mjs` | agente lectura | `readWalkthrough({ walkthrough, obra, previous_states, onFrame }) -> front_state[]` |
| `lib/comparar.mjs` | Product Engineer OG | `compareWalkthroughs(before, after) -> change[]` |
| `lib/aplicar.mjs` | Product Engineer OG | `applyToPlan({ obra, changes }) -> plan_update` |
| `lib/manana.mjs` | Product Engineer OG | `tomorrowRisks({ obra, changes, plan_update }) -> manana[]` |
| `lib/pipeline.mjs` | agente servidor | ejecuta frames, leer, comparar, aplicar y mañana, y emite eventos |
| `server.mjs` | agente servidor | `node:http`, sin dependencias, puerto `4320` |
| `web/` | agente interfaz | `index.html`, `app.js`, `app.css`, HTML y JS sin framework |

**Lectura (decisiones):**

1. Los cuadros van en lotes de 8 con su segundo. El modelo recibe los frentes, las partidas y las
   restricciones de `obra.json` y el último estado conocido por frente, y devuelve observaciones
   `{ frame_t, kind, front_id, item_id, constraint_id, state, observed, box, confidence }`.
2. Una pasada final agrega todo: un `front_state` por clave, quedándose con el cuadro de mayor
   confianza. Un frente que no aparece queda como `no_visto`.
3. Las `box` son aproximadas y la interfaz las dibuja como esquinas con margen, que perdonan el
   error.
4. Para la demo sin red, las respuestas quedan en caché por hash del cuadro y del prompt.

**Medición:** `scripts/eval.mjs` compara la lectura de r1 y r2 con
`data/fixtures/front_states.*.json`. Reporta el acierto de estado por clave, el recall y la
precisión de los cambios, y el costo. Las etiquetas son el análisis de Diego L. sin confirmar con
quien grabó, y así se reporta.

## API y eventos

- `GET /api/estado`: `{ obra, recorridos: [meta], plan_update?, manana?, seguimiento, aceptado, decisiones? }`.
- `POST /api/recorridos?nombre=<archivo>`: el cuerpo es el video crudo. Devuelve `{ id }` y lanza el
  pipeline.
- `POST /api/recorridos/ejemplo`: corre el pipeline sobre r2, desde los cuadros ya extraídos.
- `GET /api/recorridos/:id/frames/:file`.
- `GET /api/eventos` (SSE). Eventos, en orden:
  - `recorrido.creado`;
  - `frames.extraido {t, file}`, uno por cuadro;
  - `lectura.lote {frames: [t], observaciones}`;
  - `lectura.listo {front_states}`;
  - `comparacion.listo {changes}`;
  - `plan.propuesto {plan_update}`;
  - `manana.listo {manana}`;
  - `error {mensaje}`.
- `POST /api/plan/aceptar {decisiones, plan_aceptado}`: guarda en `data/estado.json`, que está en
  `.gitignore`, el plan del agente, las decisiones de la OT por carta y el plan con esas decisiones
  aplicadas (`lib/aceptar.mjs`). Desde ahí `/api/estado` devuelve `decisiones`, y al recargar la
  página la Gantt queda como la aceptó la OT.
- `POST /api/seguir {manana_id, to_id}` → `{ mensaje }`; `POST /api/seguir/:id/respuesta` simula
  la respuesta en la demo.
- `DEMO_PACE_MS` (por defecto 350): el ritmo de los eventos cuando todo sale de la caché, para que
  la lectura se vea viva.

## Dirección visual

"Deslumbrante, con marcas interesantes y que se vea bien" (Diego L.), dentro de lo vigente en `main`:

- **D-002:** el diseño es sencillo y de lectura muy rápida, pero no minimalista. El brillo está en las
  marcas y el movimiento, no en la cantidad de cosas.
- **D-001:** en el tiempo 5 los riesgos de mañana se revisan uno por uno, como cartas tipo Tinder,
  cada una con su acción propuesta (Seguir) y su evidencia.

- **Fondo:** sala de análisis oscura (grafito, no negro puro).
- **Color:** el acento ámbar y el verde de la torre, y los tokens de `prototipo/maqueta/` para no
  inventar otra marca.
- **Tipografía:** la de la maqueta. Cifras con `tabular-nums`.
- **Movimiento con intención:**
  - el escaneo dice "estoy leyendo";
  - las marcas se dibujan con trazo (`stroke-dashoffset`);
  - los sellos caen con un rebote corto;
  - nada se mueve sin dato detrás.
- **Ciclo de revisión** (I-015 de la reunión): capturar con Playwright a 1440 × 900, revisar contra
  `docs/rules/ui.md` (textos encimados, contraste, lectura a 3 m) y repetir.
- **Requisito de demo** (skill `recomendaciones-demo-hack-cchc`): corre de verdad y tiene plan B (el
  botón "Usar recorrido de ejemplo", sin red, desde la caché).

## Olas y paralelo

| Ola | Qué | Quién | Depende de |
|---|---|---|---|
| 0 | Spec, cuadros, `obra.json`, fixtures | Claude de Diego (orquestador) | nada |
| 1A | `comparar`, `aplicar`, `manana` y sus pruebas contra los fixtures | Product Engineer OG (Devin) | 0 |
| 1B | `llm`, `leer`, `eval`; corrida real sobre r1 y r2; caché | subagente de lectura (local, necesita el CLI `claude`) | 0 |
| 1C | `server`, `frames`, `pipeline` con módulos falsos que leen los fixtures; la interfaz completa con capturas | subagente de interfaz y servidor (local, necesita ffmpeg y Playwright) | 0 |
| 1D | Criterio de medición de avance físico por estados en terminaciones, con fuente | Data Analyst OG (Devin) | nada |
| 2 | Integración: módulos reales en el pipeline, subir el video 2 real de punta a punta, capturas | orquestador | 1A, 1B, 1C |
| 3 | Pulido visual con revisión por capturas, revisión de código y publicación | orquestador, Code Reviewer OG | 2 |

- Si Product Engineer OG no toma el pedido en 15 minutos o no abre PR en 60, el orquestador escribe
  los módulos puros: son reglas cortas con fixtures.
- Las PR de Devin van contra `agente/diego/recorridos`, no contra `main`.

## Listo cuando

- `node prototipo/recorridos/server.mjs` levanta la página.
- Subir `video-2-…mp4` recorre los 6 tiempos con datos reales, en vivo o desde la caché.
- `node --test 'prototipo/recorridos/**/*.test.mjs'` pasa.
- `scripts/eval.mjs` reporta el acierto.
- Las capturas de los 6 tiempos están revisadas y publicadas en el hilo.
