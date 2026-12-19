# D2 a fondo: un estado compartido y 14 funciones sobre él

Sáb 19 dic 2026, 19:00-20:30. Pedido de Daniel después de aceptar las 14 letras de D2 (`D2.md`,
`decisiones-features.md`): "hay que meter deep research y que todos estén interconectados".

- **Persona:** la oficina técnica (OT) de un montaje minero de unas 300 personas, entrevistada el 19
  dic (`docs/descubrimiento/entrevistas/2026-12-19-oficina-tecnica-montaje-minero.md` en `main`).
  Sus cifras son de una persona en una obra; los minutos `[mm:ss]` remiten a esa entrevista.
- **Base técnica:** `src/CONTRACT.md` (rama `agente/diego/torre-control`) y
  `prototipo/recorridos/SPEC.md` (rama `agente/diego/recorridos`). Los nombres de tabla en
  `código` son los de ese contrato.
- **Internet:** agent-reach (`web search` con backend Exa y `read`). Funcionó en todas las consultas;
  no usé la búsqueda del host.
- **Respuesta de Data Analyst OG (Devin), 19 dic 19:01,** sobre parsers de P6, fotos en BIM y la
  API de Aconex. Va integrada en las fichas b, f y h, con lo que pude verificar y lo que no.
- **Convenciones:**
  - "leída" en Fuentes: abrí la página con `agent-reach read`.
  - "búsqueda": el texto vino en el resultado de búsqueda (extracto de la página), sin abrirla
    entera. Lo afirmado se limita a ese extracto.
  - "no verificado": no pude abrir la fuente o el dato viene de otro y no lo encontré.
  - Plazo del hackathon: **dom 20 dic, 12:30**. "Hackathon" es lo que se puede tener corriendo a esa
    hora; "visión" va al pitch rotulado como visión.

## 0. Lo que sale de esta investigación

1. **"Interconectados" es un solo estado, no 14 integraciones.** Cada fuente entra una vez por un
   cargador (a). Las otras 13 letras son funciones que leen y escriben las mismas tablas y se
   despiertan con los eventos del store que `CONTRACT.md` ya emite (`insert`/`update` por SSE).
   Ninguna letra llama a otra.
2. **Faltan 5 tablas y 2 campos en el contrato,** no más: `sources`, `commitments`, `documents` +
   `clauses`, `bim_elements`, `gaps`; y en `site_updates`, `bim_element_id` y `verification`.
   Sección 1.2.
3. **Dos puertas únicas hacen que el todo no sea ruido:** solo j le habla a terreno (todo lo que falta
   es un `gap` que j persigue) y solo n decide qué llega a la OT. Así se responde "integrar todo sigue
   siendo nada": se integra hacia adentro y hacia afuera sale poco.
4. **BIM real no hay, y la ubicación automática de 6 grados de libertad no es para este fin de
   semana.** La literatura que ubica fotos sueltas (Wang et al., JCCE 2023; Acharya et al., ISPRS
   2019) usa nubes de puntos o renders del modelo con entrenamiento. Lo factible es ubicar por
   contexto (quién manda, qué partida toca hoy, en qué frente) más la imagen, y mostrar un viewpoint
   guardado por frente. Navisworks no exporta IFC sin plugin (Autodesk, 2026), pero sí exporta
   viewpoints y el reporte de choques a XML: esa es la entrada real de f y g.
5. **Aconex por API no entra en el hackathon.** Pide que la organización registre la integración
   con Oracle y OAuth; la autenticación básica se retira a comienzos de 2027. La vía realista es el
   export a Excel del registro de correos y transmittals (máximo 25.000 filas) o el correo reenviado.
6. **Datos reales que tenemos:** 12 fotos y 2 videos de Clorinda, sus 2 planos, el formato del
   reporte de 15 hojas y de la tarja (capturas de la OT, con nombres que hay que anonimizar) y las
   citas de la entrevista. Todo lo demás (P6, lookahead, tarja con datos, ART, bases, Aconex, BIM,
   traspaso, horómetros) es simulado y va rotulado.

## 1. El modelo que las conecta

### 1.1 Las entidades

Diez entidades. Ocho ya existen en el contrato; las otras se agregan en la sección 1.2.

| Entidad | Tabla | Qué es | De dónde sale |
|---|---|---|---|
| obra | `meta.obra` | La obra y su reloj de escena | a |
| frente | `fronts` | Lugar físico donde trabaja una cuadrilla | plano, lookahead, BIM (a, b, f) |
| partida | `program_items` | Unidad del programa, con su frente y su capataz | P6, lookahead (a, b) |
| persona/empresa | `actors`, `workers` | Quién manda, quién responde, quién está en tarja | chat, planilla, tarja (a, c) |
| restricción | `constraints` | Lo que impide empezar: material, plano, frente, permiso (ART) | lookahead, ART, chat (a, k) |
| compromiso | `commitments` (nueva) | Partida × día × cuadrilla comprometida en la semanal | plan semanal (a) |
| novedad | `site_updates` | Un hecho que entra: foto, audio, mensaje, fila, cuadro de video | chat, tarja, video (a, i, m) |
| evidencia | `site_updates.raw` + `ref` | El respaldo citable de una novedad o un número | cualquiera |
| documento/cláusula | `documents`, `clauses` (nuevas) | Bases, planos y sus revisiones, transmittals, traspaso | PDF, Aconex (a, d, e, h) |
| elemento BIM | `bim_elements` (nueva) | Un elemento o vano del modelo con nivel, ejes, frente y viewpoint | Navisworks (f, g) |

La evidencia no es una tabla aparte. Es una referencia con un formato fijo que cualquier fila puede
citar y que el panel abre con un clic:

```
<tabla>:<id>[#localizador]
site_updates:N88                  la foto de las 11:42
workers:T07#2026-12-21            la celda de la tarja
clauses:C03                       art. 12.3, pág. 47 de las bases
bim_elements:LN2-CD23#vp          el viewpoint guardado del vano
```

`findings.evidence[].ref` ya existe en el contrato con ese uso; aquí solo se fija el formato.

### 1.2 Lo que hay que agregar al contrato

Todo en inglés, como el resto del contrato. Son propuestas para quien tenga `src/CONTRACT.md`.

- **`sources`** (cada archivo cargado): `{ id, kind, file, sha256, loaded_at, rows_ok,
  not_understood: [{ where, text }] }`. `kind` es uno de `p6_xer`, `p6_xml`, `lookahead_xlsx`,
  `whatsapp_zip`, `tarja_xlsx`, `app_report_xlsx`, `art_xlsx`, `bases_pdf`, `handover_pdf`,
  `aconex_xlsx`, `navis_viewpoints_xml`, `navis_clash_xml`, `hour_meter`, `video`. Es lo que a
  muestra como "lo no entendido" y lo que l usa para saber qué tan vieja es cada fuente.
- **`commitments`** (compromisos de la semanal): `{ id, item_id, date, crew, start_time, owner_id,
  status: "comprometido"|"cumplido"|"no_cumplido", rnc|null }`. Es `plan_semanal_simulado.csv` y el
  `commitment_id` que ya usa `manana.json` en recorridos.
- **`documents`**: `{ id, kind: "bases"|"plano"|"transmittal"|"traspaso", number, revision, title,
  file, received_at, source_id, supersedes_id|null, front_ids[] }`.
- **`clauses`**: `{ id, document_id, kind: "plazo_aviso"|"plazo_respuesta"|"horario"|"aprobador"|
  "multa", article, page, quote, value: { days?, hours?, role?, calendar? } }`. `quote` es el texto
  literal; nada se parafrasea sin él.
- **`bim_elements`**: `{ id, model_ref, name, specialty, level, grid, front_id, item_ids[],
  viewpoint: { file, camera } }`. `id` es el GlobalId de IFC o la ruta del árbol de Navisworks.
- **`gaps`** (huecos de información): `{ id, kind: "sin_frente"|"sin_telefono"|"sin_capataz"|
  "celda_vacia"|"sin_evidencia"|"encuadre"|"no_entendido", table, row_id, field, question,
  ask_to_id, needed_by, status: "abierto"|"preguntado"|"resuelto", created_at }`. Toda letra que
  detecta que falta algo escribe un `gap`; solo j lo pregunta.
- **En `site_updates`:** `bim_element_id|null` y `verification: "dicho"|"visto"|"verificado"|
  "contradicho"`. Hoy `source_kind` dice por qué canal entró (`entered`, `heard`, `seen`);
  `verification` dice cuánto se le cree, y solo k la sube.

### 1.3 Quién lee y quién escribe

L lee, E escribe, `-` no toca.

| Letra | frente | partida | persona | restricción | compromiso | novedad | doc/cláusula | BIM | hueco |
|---|---|---|---|---|---|---|---|---|---|
| a. Se carga sola | E | E | E | E | E | E | E | - | E |
| b. Programa | L | E | L | L | L | - | - | - | E |
| c. Directorio | L | L | E | - | - | L | - | - | E |
| d. Bases | - | - | L | - | - | - | E | - | E |
| e. Traspaso | L | L | L | L | L | L | L | - | L |
| f. BIM sin computador | L | L | L | - | - | E | - | L | E |
| g. Interferencia | L | L | L | E | L | L | - | L | - |
| h. Correo que llega | L | L | L | E | - | E | L | - | - |
| i. Reporte a medias | L | L | L | - | L | E | - | - | E |
| j. Persigue | - | - | L | E | E | E | - | L | L/E |
| k. Validación | - | L | L | E | - | E | - | L | E |
| l. Mapa | L | L | L | - | - | L | - | - | E |
| m. Recorrido | L | E | - | E | L | E | - | - | E |
| n. Calla | - | L | - | L | L | L | - | - | - |

Dos columnas cargan casi todo: **novedad** (lo que pasa) y **hueco** (lo que falta). Por eso a, b
y c van primero: sin frentes, partidas y personas, ninguna novedad se puede ubicar ni ningún hueco
tiene a quién preguntarle.

### 1.4 Cómo se despierta cada letra

El store ya emite `{ type, table, row }` (sección Events del contrato). Cada letra se suscribe a
tablas, no a otras letras:

| Letra | Se despierta con | Hace |
|---|---|---|
| a | archivo nuevo en la carpeta de carga | escribe filas y `sources` |
| b | `insert` en `program_items` sin `front_id` | asigna frente o abre `gap: sin_frente` |
| c | `insert` en `actors`, `workers` o autor desconocido en `site_updates` | une personas y abre `gap: sin_telefono` |
| d | `insert` en `documents` con `kind: bases` | escribe 5 `clauses` |
| e | a pedido (llega el turno) | lee la historia de 14 días; no escribe |
| f | `insert` en `site_updates` con foto y sin `item_id` o sin `bim_element_id` | completa la novedad |
| g | `update` de una novedad con `bim_element_id` cuyo elemento tiene choque abierto | abre restricción y aviso |
| h | `insert` en `documents` con `supersedes_id` | aviso a los actores del frente |
| i | 17:30 de reloj de escena | llena el reporte y abre `gap: celda_vacia` |
| j | `insert` en `gaps` o en `findings` | pregunta por chat, llama si no hay respuesta |
| k | novedad `dicho` o `visto` que toca un compromiso de mañana | pide foto con encuadre |
| l | cualquier `site_updates` | repinta el plano |
| m | `insert` en `walkthroughs` | propone `plan_update` (la OT acepta) |
| n | antes de mostrar al panel | deja pasar solo lo que cambia una decisión |

### 1.5 Diagrama

```mermaid
flowchart LR
  subgraph FU["Fuentes: entran una vez, por a"]
    P6["P6 XER o XML"]
    LA["Lookahead Excel"]
    WA["WhatsApp .zip sin texto"]
    TA["Tarja RR.HH. y reporte app Excel"]
    AR["Estado ART"]
    NW["Navisworks: viewpoints y choques XML"]
    BA["Bases PDF 300 p"]
    TR["Traspaso PDF 5 p"]
    AC["Aconex: export de transmittals"]
    HO["Horometros"]
    VI["Video del recorrido"]
  end
  subgraph ES["Estado compartido: un store, eventos por tabla"]
    FR["frente"]
    PA["partida"]
    PE["persona / empresa"]
    RE["restriccion"]
    CO["compromiso"]
    NO["novedad + evidencia"]
    DO["documento / clausula"]
    BI["elemento BIM"]
    HU["hueco"]
  end
  subgraph DE["Decisiones"]
    D1["D1 carta: compromiso en riesgo"]
    D6["D6 aviso al afectado"]
    D7["D7 adicional con reloj"]
  end
  P6 -->|"a, b"| PA
  LA -->|"a, b"| PA
  LA -->|"a"| CO
  WA -->|"a, c"| PE
  WA -->|"a"| NO
  TA -->|"a, c"| PE
  TA -->|"i"| NO
  AR -->|"a"| RE
  NW -->|"f, g"| BI
  BA -->|"d"| DO
  TR -->|"e"| DO
  AC -->|"h"| DO
  HO -->|"i"| NO
  VI -->|"m"| NO
  BI -->|"f"| FR
  PA -->|"b"| FR
  NO -->|"f ubica, k verifica"| PA
  NO -->|"m avance visto"| PA
  NO -->|"k libera"| RE
  NO -->|"l frescura"| FR
  PA -->|"b, c, f, i, k, l: lo que falta"| HU
  HU -->|"j persigue"| PE
  PE -->|"respuesta"| NO
  PA -->|"n filtra"| D1
  RE -->|"n filtra"| D1
  CO -->|"n filtra"| D1
  BI -->|"g choque"| D6
  DO -->|"h revision nueva"| D6
  RE -->|"liberada"| D6
  NO -->|"i HH con respaldo"| D7
  DO -->|"d plazo de aviso"| D7
```

Las tildes van sin acento en el diagrama para no depender de cómo el visor de Mermaid maneja la
codificación.

### 1.6 Un hecho que cruza ocho letras

Escena simulada sobre el modelo de la maqueta (`prototipo/maqueta/bim.js`: ejes A-D/1-4, niveles
N1-N3, la losa N2 en el vano C-D/2-3 todavía en enfierradura y una cañería de 6" que la cruza).
Lunes 21, mañana es el martes 22 con hormigonado de la losa N2 a las 08:00.

| Hora | Letra | Lee | Escribe |
|---|---|---|---|
| 11:42 | a | foto sin texto del capataz de enfierradura en el grupo | `site_updates:N88` `{ source: whatsapp, front_id: null, item_id: null, verification: "visto" }` |
| 11:42 | f | N88; las partidas activas hoy en los frentes del autor (b); los `bim_elements` de esos frentes | N88 `{ front_id: N2-CD, item_id: P21 "Enfierradura losa N2", bim_element_id: LN2-CD23, confidence: 0.58 }`; manda al capataz el recorte del viewpoint |
| 11:43 | k | N88 con confianza < 0,7 toca el compromiso K09 (hormigonado de mañana) | `gaps:G14 { kind: encuadre, question: "Foto desde el eje C mirando al 3, que se vea por dónde pasa la cañería" }` |
| 11:43 | j | G14 | mensaje al capataz con el recorte y 3 botones |
| 12:05 | a, k | la foto de respuesta | N91 `{ verification: "verificado", confidence: 0.86 }`; N88 queda respaldada por N91 |
| 12:05 | g | N91 cae en LN2-CD23, que tiene el choque CL-031 abierto del reporte de Navisworks | `constraints:R40 { category: diseño, item_id: P22 "Hormigonado losa N2", status: pendiente }`; aviso a piping con el recorte (D6) |
| 12:05 | l | N88 y N91 | el vano C-D/2-3 pasa de gris (visto hace 3 días) a fresco y confianza alta |
| 18:16 | m (reglas de `aplicar`) | P21 debía terminar hoy y se ve `en_curso` | `seen_progress: 50`; `deviations: [P21]` |
| 18:16 | auditoría D1 | P22 tiene R40 pendiente y P21 atrasada | `findings:F07 { type: frente_no_listo, severity: 1, evidence: [site_updates:N88, site_updates:N91, bim_elements:LN2-CD23#vp, constraints:R40] }` |
| 18:16 | n | 13 novedades del día | pasan 2 a la OT; F07 es una |
| 18:20 | j | F07 sin respuesta del capataz | llamada: "¿Termina hoy o movemos el hormigonado?" |
| 18:30 | D7, con d | si la cañería la movió el mandante, `clauses:C03` (plazo de aviso) | `findings:F08 { type: posible_adicional }` con el reloj del plazo |

Nadie llamó a nadie. f no sabe que existe m; m no sabe que la foto vino de WhatsApp. Cada letra vio
una fila cambiar y escribió otra. Si mañana entra una fuente nueva (el horómetro por telemetría, un
IFC real), se escribe un cargador y las demás letras no se tocan. Eso es lo que hay que decir en el
pitch cuando pregunten por "integraciones": tenemos una, la del estado.

## 2. Una ficha por letra

### a. La obra se carga sola

- **Decisión que alimenta:** todas. Sin carga no hay auditoría de mañana (D1).
- **Entradas reales:**
  - P6: XER, texto separado por tabulaciones con una línea `ERMHDR` de cabecera y bloques `%T`
    (tabla), `%F` (campos), `%R` (filas) y `%E` (fin). Tablas mínimas: `PROJECT`, `PROJWBS`, `TASK`,
    `TASKPRED`, `CALENDAR`. También PMXML (XML) y XLSX (Data Analyst OG; el formato XER lo verifiqué
    en xerfile.com y la guía de mapeo de Oracle).
  - Lookahead: Excel propio de cada obra, sin formato estándar.
  - WhatsApp: en iPhone y Mac un `.zip` con `_chat.txt` y los medios; en Android un `.txt`, o un
    `.zip` con solo los medios más recientes; en Web y Windows un `.zip` sin medios. El formato de
    fecha cambia por teléfono (`[13/03/2021, 18:02:10] Emma:` en iPhone, `3/13/21, 12:05 AM - Sam:`
    en Android). El nombre del autor es como lo guardó el teléfono que exporta. Los mensajes "ver
    una vez" no se exportan. El límite antiguo era 10.000 mensajes con medios y 40.000 sin; la página
    actual de WhatsApp ya no lo menciona.
  - Tarja de RR.HH. y reporte de la app: Excel con la forma de las capturas de la OT (fila por
    trabajador, grilla de códigos por día; matriz trabajador × actividad).
  - Bases y traspaso: PDF, a veces escaneados.
- **Lo que ya existe:**
  - Productos: Trunk Tools y Datagrid conectan documentos y Procore y responden con cita; ninguno
    carga un grupo de WhatsApp y una tarja chilena.
  - Código: `whatsapp-chat-parser` (MIT, v4.0.2, Node y navegador); SheetJS Community Edition
    (Apache 2.0) para XLSX; Docling (IBM, MIT) para PDF con tablas; los parsers de XER de la ficha b.
- **Ancla:** Parciak et al., "Schema Matching with Large Language Models: an Experimental Study",
  TaDA, workshop de VLDB 2024. Mide qué tan bien un LLM empareja columnas entre esquemas; sirve para
  decidir que el LLM propone el mapeo de columnas del lookahead y la OT lo confirma una vez.
- **Hackathon:** cargadores para WhatsApp (`.txt`/`.zip`), lookahead y tarja (XLSX o CSV) y XER, en
  `src/collectors/` (que puede tener dependencias según el contrato). Cada uno escribe `sources` y
  su lista de "lo no entendido". El "1 minuto" hay que medirlo antes de decirlo.
- **Visión:** conectores vivos (P6 EPPM, Aconex por OAuth, telemetría de equipos).
- **Riesgo mayor:** un mapeo de columnas equivocado que nadie ve. Un lookahead con "Inicio" en
  formato `mm/dd` carga fechas falsas sin error. Mitigación: mostrar las 3 primeras filas
  interpretadas y la lista de lo no entendido antes de seguir.
- **Demo:** real son las fotos de Clorinda. Simulado: el `.zip` de WhatsApp (se genera desde
  `mensajes_terreno_simulado.csv` con el formato real de iPhone), el lookahead, la tarja y el XER.

### b. Programa

- **Decisión que alimenta:** D1 (qué toca mañana y a quién) y m (planificado contra visto).
- **Entradas reales:**
  - P6 XER: `TASK` trae `task_id`, `task_code`, `wbs_id`, fechas, `phys_complete_pct`,
    `complete_pct_type`, `cstr_type` y `clndr_id`; los recursos van en `TASKRSRC` y las relaciones
    en `TASKPRED` (Data Analyst OG; los nombres de `TASK` no los contrasté campo a campo con la guía
    de Oracle).
  - El frente no es un campo de P6: cada obra lo codifica en la WBS o en un código de actividad
    (`ACTVCODE`). Por eso "3 partidas sin frente" es lo normal la primera vez.
  - Lookahead Excel: 3 semanas, una fila por partida, comparado a mano con P6 cada semana [09:34].
- **Lo que ya existe:**
  - Python: `xerparser` (jjCode01, GPL-3.0, probado con XER 15.2 a 19.12); `PyP6Xer` (LGPL-2.1,
    v2.0, sin dependencias, con chequeo DCMA de 14 puntos).
  - Java, .NET y Python: MPXJ (LGPL-2.1), lee XER, PMXML y la base de P6.
  - JavaScript: `xer-parser` (Jaggelas, MIT, TypeScript, v2.1.0) y `p6-xer` (v0.0.3, publicado hace
    unos 2 años; Data Analyst OG lo llama inmaduro y coincido).
  - Last Planner: `jeffersonbim/lean-planning-mcp` (MIT) para categorías de restricción, ya en
    `reuso.md`; Outbuild, Touchplan y vPlanner como productos.
- **Ancla:** Seppänen, Ballard y Pesonen, "The Combination of Last Planner System and
  Location-Based Management System", Lean Construction Journal 2010, pp. 43-54. Es la base para
  tratar cada partida como trabajo en un lugar: sin ubicación no hay control de frente.
- **Hackathon:** `importProgram` ya existe para Excel/CSV. Falta: un lector de XER propio de unas
  40 líneas (el formato es trivial y así no entra GPL), la regla de asignación de frente por WBS o
  código de actividad, y el `gap: sin_frente` con la pregunta "¿en qué frente va Montaje correa
  CV-02?".
- **Visión:** leer P6 EPPM por API y avisar cuando la línea base cambia (la OT dice que cambia
  "caleta" y que se aprueba en reuniones "larguísimas").
- **Riesgo mayor:** no tenemos un XER real; el de la OT es confidencial. Un XER hecho por nosotros
  prueba el parser, no la codificación de frentes de una obra real.
- **Demo:** frentes reales (plano de Clorinda); lookahead y XER simulados. Si aparece un XER de
  ejemplo público con licencia clara, cambia el rótulo (no busqué uno con licencia verificada).

### c. Directorio

- **Decisión que alimenta:** j (a quién preguntar), D6 (a quién avisar), h (quién es el afectado).
- **Entradas reales:**
  - Autores del export de WhatsApp: nombre como lo guardó quien exporta, o el número si no está
    guardado. La lista de miembros del grupo no viene en el export.
  - Planilla de contratistas o de capataces (Excel).
  - Tarja: capataz por trabajador.
  - Contactos compartidos en el chat (`.vcf`).
- **Lo que ya existe:** el directorio de Procore o de Aconex resuelve personas con cuenta; nadie
  resuelve "el Pato de la cuadrilla del fierro" del chat. No hay código abierto que valga la pena.
- **Ancla:** Chinowsky, Diekmann y Galotti, "Social Network Model of Construction", Journal of
  Construction Engineering and Management 134(10), 2008. La información corre por personas, no por
  el organigrama; por eso el directorio se arma desde quién habla con quién.
- **Hackathon:** unir `actors` y `workers` por nombre normalizado y teléfono, y marcar huecos:
  frente sin capataz, especialidad sin responsable, autor del chat que no está en la planilla,
  persona sin teléfono.
- **Visión:** aprender del chat quién responde por qué frente.
- **Riesgo mayor:** datos personales. Teléfonos y nombres de trabajadores no van al repo ni a un
  modelo externo sin anonimizar (Ley 19.628). También los homónimos: tres "Pedro" en una obra.
- **Demo:** todo simulado (`actores_simulado.csv`).

### d. Bases

- **Decisión que alimenta:** D7 (el reloj del plazo de aviso del adicional), D1 (¿se puede trabajar
  el domingo?, ¿hasta qué hora?) y D6 (quién aprueba).
- **Entradas reales:** bases administrativas y técnicas en PDF, unas 300 páginas [34:38], a veces
  escaneadas. Salen 5 campos fijos con artículo, página y cita literal: plazo de aviso de trabajos
  adicionales, plazo de respuesta del mandante, horario, quién aprueba y multa diaria.
- **Lo que ya existe:**
  - Document Crunch: Notice Builder (oct 2024) redacta avisos contractuales desde el contrato.
  - Trunk Tools: TrunkText responde con el documento de origen.
  - Código: Docling (MIT) o `pdftotext` para el texto; el resto es un prompt con esquema fijo.
  - Vocabulario chileno de obra pública: Reglamento para Contratos de Obras Públicas (DS 75, MOP,
    2004), que regula aumentos de obra y plazos. Un contrato minero es privado y no se rige por él;
    sirve para saber cómo se escriben estas cláusulas.
- **Anclas:**
  - Lee, Yi y Son, "Development of Automatic-Extraction Model of Poisonous Clauses in International
    Construction Contracts Using Rule-Based NLP", Journal of Computing in Civil Engineering 33(3),
    2019.
  - Hendrycks et al., "CUAD: An Expert-Annotated NLP Dataset for Legal Contract Review", NeurIPS
    2021 (Datasets and Benchmarks): 510 contratos y 41 tipos de cláusula.
- **Hackathon:** 5 cláusulas de unas bases simuladas de 20 a 30 páginas, cada una con su página y su
  cita. Solo esos 5 campos: no hay caja de preguntas ("no somos el Google de las obras").
- **Visión:** las 300 páginas reales, con anexos y modificaciones.
- **Riesgo mayor:** citar mal un plazo es peor que no citarlo. Una cláusula sin `quote` literal no
  se muestra.
- **Demo:** simulada. Alternativa real: bases públicas de una licitación del MOP, rotuladas "bases
  públicas de otra obra" (no elegí ninguna todavía).

### e. Traspaso de turno

- **Decisión que alimenta:** qué persigue primero la OT que llega en el 14×14. Hoy le toma 3 días
  asimilar un PDF de 5 páginas [41:45].
- **Entradas reales:** el PDF de traspaso, y sobre todo la historia del estado: `findings` con sus
  `actions` y `decision`, restricciones que cambiaron, compromisos cumplidos y no cumplidos de los
  14 días.
- **Lo que ya existe:**
  - Sitemate Shift Report App: arma el reporte de turno desde fotos, voz y actividades.
  - ShiftVoice: traspaso por voz para cuadrillas.
  - En planta de proceso: bitácoras estructuradas (Honeywell y ASM Consortium, 2011; guía de HSE
    del Reino Unido sobre comunicación en el traspaso). Son guías de industria, sin revisión por
    pares.
- **Ancla:** Starmer et al., "Changes in Medical Errors after Implementation of a Handoff Program"
  (I-PASS), New England Journal of Medicine 371:1803-1812, 2014. En 10.740 ingresos, los eventos
  adversos prevenibles bajaron de 4,7 a 3,3 por 100 ingresos con un traspaso estructurado.
- **Hackathon:** una pantalla que es una consulta, sin fuente nueva: lo que cambió en 14 días, lo
  abierto y su dueño, ordenado por lo que toca esta semana. Necesita 14 días de historia sembrada.
- **Visión:** el resumen hablado de 2 minutos con las fotos clave (D12 de `dolor-features.md`).
- **Riesgo mayor:** que se vuelva un resumen genérico y choque con "si me dice lo que ya sé, chao".
  Solo entra lo abierto o lo que cambió, con un contador de lo omitido.
- **Demo:** todo simulado.

### f. BIM sin computador

- **Decisión que alimenta:** k y m (a qué partida corresponde la foto), D1 y la conversación del
  capataz, que recibe el recorte del modelo en vez de "adivinar" [22:56]. El modelo hoy "no se usa
  mucho" y solo lo ve la OT [38:13].
- **Entradas reales:**
  - Navisworks NWD/NWF/NWC. Navisworks no exporta IFC sin un plugin de terceros (Autodesk, 28 sep
    2026). Exporta FBX y DWF, entre otros. Data Analyst OG dice "exportar a IFC/BCF"; para IFC eso
    no corre sin plugin.
  - Viewpoints de Navisworks exportados a XML, con posición de cámara, cortes y marcas. Es lo más
    útil: un viewpoint guardado por frente o vano da el recorte sin tocar la geometría.
  - Autodesk Platform Services (Model Derivative) traduce NWD a SVF2 para su visor web. Pide cuenta
    y subir el modelo.
  - Si hay IFC desde Revit o Tekla: `web-ifc` (MPL-2.0) más That Open Engine (`@thatopen/components`,
    MIT, sobre three.js), o IfcOpenShell (LGPL-3.0; la documentación que vi es 0.9.0, Data Analyst
    OG cita 0.8.5).
  - BCF (buildingSMART): un `.bcf` es un zip con una carpeta por tema; cada tema trae marcas,
    viewpoint (cámara y elementos) y captura PNG. Es el formato estándar para "foto + cámara +
    elemento".
  - La foto: JPEG de WhatsApp, que en la práctica llega sin la fecha de captura (lo vimos con los
    videos de Clorinda); adentro de una nave el GPS tampoco serviría.
- **Lo que ya existe:**
  - OpenSpace (ubica capturas 360° en el plano y compara con BIM), Buildots y Disperse (360° contra
    BIM), Dalux TwinBIM (el modelo en realidad aumentada en el celular). Todos piden su app o una
    cámara 360°; ninguno parte de una foto suelta en WhatsApp.
- **Anclas:**
  - Wang, Pal, Lin y Hsieh, "Construction Photo Localization in 3D Reality Models for Vision-Based
    Automated Daily Project Monitoring", Journal of Computing in Civil Engineering 37(6), 2023.
    Ubica fotos sueltas con regresión de pose de 6 grados de libertad, pero contra una nube de
    puntos de la obra. Data Analyst OG cita un error de unos 0,04 m; no lo vi en el resumen que abrí.
  - Acharya, Khoshelham y Winter, "BIM-PoseNet", ISPRS Journal of Photogrammetry and Remote Sensing
    150, 2019: entrena con imágenes sintéticas del modelo.
  - Ha, Kim, Park y Kim, ISARC 2018: busca la foto entre renders del BIM con rasgos de una CNN.
  - Asadi et al., "Real-Time Image Localization and Registration with BIM Using Perspective
    Alignment", Journal of Computing in Civil Engineering 33(5), 2019: video contra BIM con SLAM
    monocular.
  - Golparvar-Fard, Peña-Mora y Savarese, Journal of Computing in Civil Engineering, 2015 (en línea
    2012): fotos diarias desordenadas contra BIM en IFC para medir avance.
- **Hackathon:** no hay pose de 6 grados. La foto se ubica por contexto más imagen:
  1. `readPhoto` recibe quién la mandó, sus frentes, las partidas activas hoy (b) y los vanos BIM de
     esos frentes.
  2. Devuelve nivel y vano (`bim_element_id`) con confianza; si duda, pregunta (k).
  3. El recorte es el viewpoint guardado de ese vano, renderizado en `bim.js`.

  Con fotos de Clorinda contra el plano, `readPhoto` acertó el frente en 10 de 12
  (`dolor-features.md`); contra BIM no está medido. Data Analyst OG propone lo mismo: zona, a mano o
  por QR, más BCF.
- **Visión:** pose automática contra una nube de puntos de la obra (Wang et al.) y export del
  hallazgo como BCF hacia Navisworks.
- **Riesgo mayor:** dos vanos de enfierradura se ven iguales. Sin contexto (quién, qué toca hoy) la
  imagen sola no distingue C-D/2-3 de B-C/2-3. Hay que decirlo en voz alta y mostrar la pregunta
  cuando la confianza es baja.
- **Demo:** fotos y plano reales de Clorinda; el modelo BIM es simulado (`bim.js`, ya rotulado
  "Modelo simulado").

### g. Interferencia avisada

- **Decisión que alimenta:** D6 (aviso a piping antes de hormigonar) y D1 (el hormigonado de mañana
  pasa a riesgo). Es el ejemplo de la OT: el fierro que va al otro lado y se descubre instalado
  [34:38], y el hormigón que se demuele por quedar corrido [36:53].
- **Entradas reales:**
  - Reporte XML de Clash Detective de Navisworks: nombre, estado, punto del choque y los elementos;
    puede incluir propiedades y la tarea de TimeLiner. Hay herramientas que lo leen (ClashView Sync
    para pyRevit, una plantilla de Power BI de Vcad).
  - IFC con IfcClash (IfcOpenShell, CLI y librería; reporta en BCF).
  - La foto ubicada por f.
- **Dos casos distintos:**
  1. **Diseño contra diseño:** el choque ya está en el reporte de Navisworks, pero no llegó a
     terreno. Basta con llevar cada choque abierto al frente y al capataz correctos, con su
     viewpoint. Es barato y no depende de visión por computador.
  2. **Construido contra diseño:** el fierro quedó corrido respecto del modelo. Es investigación:
     pide escaneo o fotos calibradas.
- **Lo que ya existe:** Navisworks Clash Detective, IfcClash, Avvir (BIM contra nube de puntos),
  OpenSpace BIM Compare, Buildots, Helonic (YC Fall 2025, choques en planos PDF y borrador de RFI).
- **Anclas:**
  - Bosché, Advanced Engineering Informatics 24(1), 2010: reconocimiento de objetos del modelo en
    escaneos láser y control dimensional.
  - Chang et al., "Autonomous dimensional inspection and issue tracking of rebar using semantically
    enriched 3D models", Automation in Construction, 2024.
- **Hackathon:** el caso 1 con un XML de choques simulado, más un solo caso del 2 preparado y
  rotulado (la foto que muestra la cañería cruzando el vano con fierro). La torre pregunta, no
  afirma: "¿lo revisa el jefe de terreno antes de hormigonar?".
- **Visión:** el caso 2 en general.
- **Riesgo mayor:** una falsa alarma sobre un hormigonado cuesta un día de cuadrilla y la confianza
  en la torre. Siempre decide una persona.
- **Demo:** simulado (`bim.js` ya tiene la vista `?vista=interferencia`).

### h. Correo que sí llega

- **Decisión que alimenta:** D6 (el cambio llega al afectado, D6.d) y D1 (una partida cuyo plano
  cambió no está lista). La cita: "no me llegan los correos", "no está solucionado" [17:17].
- **Entradas reales:**
  - Aconex es el canal oficial con el mandante [17:27]. La API REST tiene Mail API (crear,
    responder, reenviar y registrar correo; los documentos registrados solo se adjuntan a correos de
    tipo Transmittal) y Documents API (búsqueda en el registro, número, revisión, fecha y registro de
    eventos; puede devolver los transmittals de cada documento).
  - Acceso: la organización registra la integración con Oracle y las llamadas corren como un
    usuario de Aconex. Oracle retira los Integration IDs y la autenticación básica "hacia comienzos
    de 2027" y empuja a OAuth (notas de mayo y septiembre de 2026).
  - Vía realista: el export a Excel de los informes de correo, que volvió a XLSX en julio de 2025
    con un máximo de 25.000 filas; o el correo de notificación reenviado a la torre.
  - Data Analyst OG agrega el parámetro `showTransmittalsOnly` en `GET /api/projects/{id}/mail`,
    los CSV de Insights y que los términos prohíben el scraping. Ninguno de los tres lo pude
    verificar.
- **Lo que ya existe:** Procore Drawings (suscriptores que reciben correo con cada revisión);
  Fieldwire (comparación de versiones por color y avisos de versión nueva); la distribución del
  propio Aconex. Todos avisan a quien tiene cuenta y correo; el capataz no tiene ninguno de los dos.
- **Ancla débil:** Westin y Sein, Journal of Management in Engineering 30(3), 2014: la mala calidad
  de la información en planos produce atrasos. No encontré un estudio revisado por pares sobre
  distribución de revisiones a terreno.
- **Hackathon:** un transmittal simulado (fila de export o correo) con la rev B de un plano de
  Clorinda. Cruza número de plano → frentes (`documents.front_ids`) → actores del frente (c) →
  WhatsApp con el recorte de lo que cambió y acuse (D6.c).
- **Visión:** lectura por OAuth del registro y de los transmittals.
- **Riesgo mayor:** saber qué hoja toca qué frente. Un transmittal trae números de documento, no
  frentes. El índice plano → frente lo arma la OT una vez, y es un `gap` mientras falte.
- **Demo:** plano rev A real de Clorinda; rev B y transmittal simulados. `D2.md` lo recomendaba solo
  si aparece un transmittal real.

### i. Reporte a medias

- **Decisión que alimenta:** el reporte diario (D10, el gancho: 4 h contra 10 min [22:56]), las HH
  de D7 y el cruce tarja contra terreno (D5).
- **Entradas reales:**
  - El reporte de la app: portal con matriz trabajador × actividad, botones Rechazar, Modificar y
    Firmar, y descarga a Excel (capturas de la OT).
  - El libro Excel de unas 15 hojas de la OT (Dotación, Actividades, HH en bloques de 15 minutos,
    Log Act, Tarja, Maquinaria).
  - Tarja con códigos de ausencia.
  - Horómetros, que "nunca" mandan los operadores [21:42]. Con telemetría de fábrica existe la norma
    ISO 15143-3 (AEMP 2.0), que John Deere, Bobcat y otros exponen como API con horas de operación;
    pide cuenta del dueño del equipo. Sin telemetría, la foto del horómetro por WhatsApp.
- **Lo que ya existe:**
  - Datagrid Daily Log Agent: lleva notas de terreno a las categorías del daily log de Procore y
    marca huecos.
  - Brody (Buildalytic): llama y escribe a capataces; su caso dice 97% de reportes el mismo día,
    desde 55% (cifra de la empresa).
  - Cascade: recordatorios por SMS y "texts back when a report is missing an item such as manpower
    or hours" (cifra de cumplimiento de la empresa).
  - Raken, HCSS Field Agent y SiteLog (`reuso.md`: "los números salen de la base, nunca del
    modelo").
- **Anclas:**
  - Cho, Lee, Song y Jeong, "Chatbot-engaged construction daily work report using mobile
    messenger", Automation in Construction, 2023.
  - Xiao et al., "Automated daily report generation from construction videos using ChatGPT and
    computer vision", Automation in Construction 168, 2024.
- **Hackathon:**
  1. Llenar el reporte desde `site_updates` y `workers`, con la referencia de cada celda.
  2. Detectar el reporte en bloque: los 10 trabajadores con el mismo reparto y nada productivo.
  3. Abrir `gap: celda_vacia` solo para lo que falta. El horómetro va como pregunta con foto.
- **Visión:** ISO 15143-3 para la flota con telemetría.
- **Riesgo mayor:** que una celda llenada parezca inventada. Toda celda llenada abre su fuente con un
  clic, y lo que no tiene fuente queda vacío y preguntado.
- **Demo:** formato real (de las capturas, anonimizado); datos simulados.

### j. Persigue lo que falta

- **Decisión que alimenta:** todas las cartas de D1 que esperan respuesta y el acuse de D6. Hoy la
  OT sale "a preguntar persona por persona" [22:56].
- **Entradas reales:** `gaps` y `findings` abiertos; el directorio (c); el canal es el chat con
  aspecto de WhatsApp y la llamada (ElevenLabs o navegador).
- **Lo que ya existe:** Brody, Cascade, Shackleton (levantó US$5 M en nov 2026, según
  `investigacion-v3.md`) y SiteLog con su línea "Sin reporte de:".
- **Anclas:**
  - Lagos, Herrera, Mac Cawley y Alarcón, "An AI Copilot for Make-Ready Planning in the Last
    Planner System", IGLC 32, 2024, pp. 365-376 (PUC).
  - Cho et al., Automation in Construction, 2023 (ficha i).
- **Hackathon:** ya corre (`chase`, `onAnswer` en `src/agente/torre.mjs`). Lo nuevo es que lea
  `gaps` además de `findings`, y que junte en un solo mensaje todo lo que hay que preguntarle a la
  misma persona.
- **Visión:** aprender a qué hora contesta cada capataz y por qué canal.
- **Riesgo mayor:** cansar. Si la torre escribe 6 veces al día, el capataz la silencia. Regla: un
  mensaje por persona por hora como máximo, y llamada solo con severidad 1 o sin respuesta.
- **Demo:** la llamada es real (navegador o ElevenLabs); las personas son simuladas o integrantes del
  equipo.

### k. Validación

- **Decisión que alimenta:** si una carta de D1 queda "lista" o "en riesgo". Lo dicho no libera una
  restricción; lo verificado sí. La cita de MP: la información "siempre es parcial y está
  desactualizada".
- **Entradas reales:** novedades `dicho` (audio, texto) o `visto` de baja confianza; el elemento o
  frente que la foto tendría que mostrar (f).
- **La escala:** `dicho` → `visto` (hay foto del frente) → `verificado` (foto con el encuadre pedido
  que muestra lo esperado) → `contradicho`. El encuadre se pide con referencias de obra: "desde el
  eje C mirando al 3, que se vea la pasada".
- **Lo que ya existe:**
  - OpenSpace Track: avance "expert-verified" (IA con revisión humana).
  - SiteWatch: huella SHA-256 de cada captura y verificación pública.
  - TrueScreen: certificación del archivo en el origen.
  - Ninguno pide la foto que falta por chat.
- **Ancla:** Westin y Sein, Journal of Management in Engineering 30(3), 2014: una herramienta de
  evaluación de calidad de datos subió la calidad de la información de un proyecto frente a dos sin
  ella.
- **Hackathon:** la escala como campo, la pregunta con encuadre y dos chequeos baratos: la foto no
  es un reenvío (hash repetido) y llegó hoy.
- **Visión:** comparar la foto verificada contra el viewpoint del modelo (g, caso 2).
- **Riesgo mayor:** pedir fotos todo el día. Solo se pide cuando la novedad toca un compromiso de
  mañana o una restricción de severidad 1 o 2.
- **Demo:** fotos reales de Clorinda; la pregunta y la respuesta son simuladas.

### l. Mapa de lo que se sabe

- **Decisión que alimenta:** dónde mirar y a quién perseguir (j); la confianza de cada carta de D1.
  Cuando la OT no está en terreno, se entera "solo por los reportes de la aplicación y los
  WhatsApp" [41:45].
- **Entradas reales:** ninguna nueva. Es una vista sobre `site_updates` por frente: edad de la última
  novedad (frescura) y su `verification` (confianza), pintada sobre el plano.
- **Lo que ya existe:** OpenSpace Capture Coverage Heatmap (sombrea en el plano lo que ya se
  capturó); los paneles de Buildots; nuestro `radar.html` de la maqueta.
- **Ancla:** Kaul, Yates y Gruteser, "Real-Time Status: How Often Should One Update?", IEEE INFOCOM
  2012. Define la edad de la información como métrica de frescura. Viene de redes; la uso como
  analogía para decidir cuándo un frente pasa a gris.
- **Hackathon:** el plano real de Clorinda con un color por frente (fresco, viejo, gris) y "persigue
  los grises": frente con gente en la tarja y sin novedad hoy es un `gap: sin_evidencia`.
- **Visión:** el plano físico que se enciende (kit de Daniel, `catalogo-wow.md` 1.8).
- **Riesgo mayor:** mostrar lo que la OT ya sabe. El mapa no va como pantalla principal: solo pinta
  los grises que tocan mañana.
- **Demo:** plano y fotos reales; horas de las novedades simuladas.

### m. Recorrido al programa

- **Decisión que alimenta:** D1 (frente liberado, compromiso en riesgo) y el Gantt del lookahead
  (planificado contra visto).
- **Entradas reales:** video del celular sin fecha de grabación (WhatsApp la quita), cuadros cada 2 s
  con ffmpeg; el programa (b) y las restricciones.
- **Lo que ya existe:**
  - El prototipo está en marcha en `agente/diego/recorridos`: spec, cuadros reales de los 2
    recorridos de Clorinda, fixtures y las reglas de `comparar`, `aplicar` y `manana` con su regla
    0/50/100 (AACE RP 10S-90; norma de práctica, no revisada por pares).
  - Productos: OpenSpace Track, Buildots, Disperse, Track3D y Doxel, todos con 360° o escaneo.
- **Anclas:**
  - Golparvar-Fard et al., Journal of Computing in Civil Engineering, 2015 (ficha f).
  - Xiao et al., Automation in Construction 168, 2024 (ficha i): video a reporte diario.
- **Hackathon:** lo que diga el SPEC de recorridos. Para D2 importa una cosa: cada cambio visto se
  escribe también como `site_updates` con `source: video` (ya está en el contrato), así l, k y n lo
  leen sin saber que vino de un video.
- **Visión:** la tendencia con N recorridos y el pronóstico de término (SPEC, punto 10).
- **Riesgo mayor:** es la letra más grande (L) y está "real, sin validar": las etiquetas son el
  análisis de Diego L., sin confirmar con quien grabó.
- **Demo:** videos y cuadros reales; programa, personas y restricciones simulados.

### n. Calla

- **Decisión que alimenta:** todas. Es la puerta entre las novedades y la OT: "13 mensajes, 2 piden
  algo". Responde a "si me dice lo que ya sé, chao".
- **Entradas reales:** las novedades del día con `role` y `useful_for_decisions` (ya en el
  contrato), los compromisos de mañana y las restricciones abiertas.
- **Regla:** pasa a la OT solo lo que pide algo, cambia un compromiso o una restricción de mañana,
  o es seguridad. Lo demás va al contador "Hoy llegaron 41 novedades; te muestro 3", con la lista a
  un clic.
- **Lo que ya existe:** la escena "el agente calla" del playbook de pitch (R3-C); los resúmenes de
  chat de las herramientas de mensajería no filtran por decisión.
- **Anclas:**
  - Cohen, Carvalho y Mitchell, "Learning to Classify Email into Speech Acts", EMNLP 2004, pp.
    309-316: clasificar mensajes por intención (pedir, comprometer, entregar).
  - Ancker et al., "Effects of workload, work complexity, and repeated alerts on alert fatigue in a
    clinical decision support system", BMC Medical Informatics and Decision Making, 2017: con más
    alertas por paciente, los clínicos ignoran más.
- **Hackathon:** S. Es una regla sobre campos que ya existen, más el contador.
- **Visión:** que el umbral lo aprenda de lo que la OT abre y lo que descarta.
- **Riesgo mayor:** callar algo grave. Nunca se calla lo de seguridad (ART, accidente), y lo
  descartado siempre está a un clic.
- **Demo:** mensajes simulados, fotos reales.

## 3. Orden de construcción

Ahora son las 19:00 del sábado; quedan unas 17 horas hasta el domingo 12:30. a, b y c alimentan
todo: sin ellas, f no tiene partidas candidatas, j no tiene a quién preguntar y n no tiene
compromisos contra los que filtrar.

| Ola | Qué | En paralelo | Depende de | Tamaño estimado |
|---|---|---|---|---|
| 0 | Contrato: las 5 tablas y 2 campos de 1.2, el formato `ref` y fixtures | no | nada | 1 h |
| 1 | a (cargadores), b (frentes y `sin_frente`), c (directorio y huecos) | a, b y c entre sí, si se fija antes el formato de las filas | 0 | 2-3 h c/u |
| 1 | d (5 cláusulas) e índice BIM de `bim.js` a `bim_elements` | sí, no tocan a, b ni c | 0 | 1-2 h c/u |
| 2 | f (ubicar foto), n (calla), l (mapa), i (reporte) | sí | f: b y BIM; n: compromisos de a; l: frentes; i: tarja de a | 1-3 h c/u |
| 3 | k (validación), g (interferencia), h (correo) | sí | k: f; g: f y BIM; h: c y documentos | 1-2 h c/u |
| 3 | j lee `gaps` | sí | 0 y cualquier letra que abra huecos | 1 h |
| 4 | m conectado: sus cambios como `site_updates` | ya avanza en su rama | 0 y b | según SPEC |
| 5 | e (traspaso) | al final | historia sembrada de 14 días | 1-2 h |

- **Camino crítico de la demo:** 0 → a → b → f → k → (auditoría D1) → j. Es la sección 1.6.
- **Si falta tiempo, se cae en este orden:** e, h, g caso 2, i horómetro, d. Ninguna rompe a las
  otras, porque cada una solo escribe filas.
- **Riesgo de coordinación:** varias manos sobre `src/CONTRACT.md`. Que la ola 0 la haga una sola
  persona y las demás partan después de ese commit.

## 4. Lo real y lo simulado en la demo

| Fuente | Real | Simulado y rotulado |
|---|---|---|
| Fotos de terreno | 12 fotos de Clorinda (`prototipo/datos/fotos/`) | horas y autores |
| Video de recorrido | 2 videos de Clorinda (locales; cuadros en `agente/diego/recorridos`) | fechas de grabación |
| Planos y frentes | 2 planos de Clorinda; `frentes.csv` | rev B para h |
| Reporte diario y tarja | formato de 15 hojas y códigos de ausencia (capturas de la OT, sin copiar nombres) | todos los datos |
| Programa | ninguno | lookahead, XER |
| Personas | ninguna | `actores_simulado.csv`, `tarja_simulado.csv` |
| Restricciones y ART | ninguno | `restricciones_simulado.csv` |
| Bases | ninguna (las del hackathon no son de obra) | 20-30 páginas con 5 cláusulas |
| Aconex | ninguno | un transmittal |
| BIM y choques | ninguno | `bim.js` y un XML de choques |
| Horómetro | ninguno | una foto o un valor |
| Traspaso | ninguno | 14 días de historia |

Las capturas de la OT tienen nombres de trabajadores, de la empresa y de la faena: no se copian al
repo ni se pasan a un modelo sin anonimizar.

## 5. Fuentes

Consultadas el 19 dic 2026 con agent-reach, salvo las internas. "leída" y "búsqueda" según las
convenciones del inicio.

**Internas**
- Entrevista a la OT, `docs/descubrimiento/entrevistas/2026-12-19-oficina-tecnica-montaje-minero.md` (`origin/main`).
- `prototipo/propuestas/D2.md`, `D6.md`, `D7.md`; `prototipo/dolor-features.md`, `catalogo-wow.md`, `reuso.md`, `decisiones-features.md`.
- `src/CONTRACT.md` (`origin/agente/diego/torre-control`); `prototipo/recorridos/SPEC.md` (`origin/agente/diego/recorridos`).
- `prototipo/maqueta/bim.js` (modelo simulado).
- Data Analyst OG (Devin), respuesta al coordinador, 19 dic 19:01.

**P6 y programa**
- Oracle, "P6 EPPM XER Import/Export Data Map Guide (Project)": https://docs.oracle.com/en/industries/construction-engineering/primavera-p6-project/26/p6-xer-proj/p6-eppm-xer-import-export-data-map-guide-project.pdf (búsqueda)
- xerfile.com, "XER file format and structure": https://xerfile.com/xer-file-format/ (leída)
- `xerparser`, GPL-3.0: https://github.com/jjCode01/xerparser , https://pypi.org/project/xerparser/ (búsqueda)
- PyP6Xer, LGPL-2.1: https://github.com/HassanEmam/PyP6Xer , https://hassanemam.github.io/PyP6Xer/ (búsqueda)
- MPXJ, LGPL-2.1: https://www.mpxj.org/ , https://github.com/joniles/mpxj (búsqueda)
- `xer-parser`, MIT: https://github.com/Jaggelas/xer-parser , https://www.npmjs.com/package/xer-parser (búsqueda)
- `p6-xer`: https://www.npmjs.com/package/p6-xer (búsqueda)
- Seppänen, Ballard y Pesonen (2010), Lean Construction Journal: https://leanconstruction.org/lean-construction-journal/doi-info-2010-43-54/ (búsqueda)
- Lagos et al. (2024), IGLC 32: https://www.iglc.net/papers/details/2290 , https://doi.org/10.24928/2024/0155 (búsqueda)

**WhatsApp, Excel y PDF**
- WhatsApp Help Center, "How to export your chat history" (Android): https://faq.whatsapp.com/1180414079177245/?cms_platform=android (leída)
- chatview, "WhatsApp export limits", 18 oct 2026: https://chatview.ai/guides/whatsapp-export-limits (leída; fuente secundaria)
- `whatsapp-chat-parser`, MIT: https://github.com/Pustur/whatsapp-chat-parser (búsqueda)
- SheetJS Community Edition, Apache 2.0: https://docs.sheetjs.com/docs/miscellany/license/ (búsqueda)
- Docling, MIT: https://github.com/docling-project/docling (búsqueda)
- Parciak et al. (2024), TaDA @ VLDB: https://vldb.org/workshops/2024/proceedings/TaDA/TaDA.8.pdf (búsqueda)

**BIM, Navisworks y fotos**
- Autodesk, "Is it possible to export IFC from Navisworks", 28 sep 2026: https://www.autodesk.com/support/technical/article/caas/sfdcarticles/sfdcarticles/Navisworks-Is-it-possible-to-export-from-Navisworks-to-IFC-format.html (búsqueda)
- Autodesk, Navisworks 2026, "Viewpoints Files": https://help.autodesk.com/cloudhelp/2026/ENU/Navisworks/files/GUID-FCF03428-EF2B-4E3E-B5C7-02EA978B1F21.htm (búsqueda)
- Autodesk, Navisworks 2026, Clash Detective "Report Tab": https://help.autodesk.com/view/NAV/2026/ENU/?guid=GUID-BD25B5D3-CB5F-424F-BF94-4C9710E47D27 (búsqueda)
- ClashView Sync (lee el XML de choques): https://github.com/Hazemalisakr/ClashViewSync-pyRevit (búsqueda)
- APS Model Derivative, formatos: https://aps.autodesk.com/en/docs/model-derivative/v2/developers_guide/supported-translations/ (búsqueda)
- BCF 3.0, documentación técnica: https://github.com/buildingSMART/BCF-XML/blob/release_3_0/Documentation/README.md ; BCF API: https://github.com/buildingSMART/BCF-API/ (búsqueda)
- `web-ifc`, MPL-2.0: https://github.com/ThatOpen/engine_web-ifc ; `@thatopen/components`, MIT: https://github.com/ThatOpen/engine_components/ (búsqueda)
- IfcOpenShell, LGPL-3.0: https://github.com/IfcOpenShell/IfcOpenShell ; IfcClash: https://docs.ifcopenshell.org/ifcclash.html (búsqueda)
- Wang, Pal, Lin y Hsieh (2023), JCCE 37(6): https://doi.org/10.1061/JCCEE5.CPENG-5353 (leída, resumen)
- Asadi et al. (2019), JCCE 33(5): https://doi.org/10.1061/(asce)cp.1943-5487.0000847 (leída, resumen)
- Acharya, Khoshelham y Winter (2019), ISPRS J. 150: https://doi.org/10.1016/j.isprsjprs.2019.02.020 (búsqueda)
- Ha et al. (2018), ISARC: https://doi.org/10.22260/isarc2018/0107 (búsqueda)
- Golparvar-Fard, Peña-Mora y Savarese, JCCE: https://doi.org/10.1061/(asce)cp.1943-5487.0000205 (leída, metadatos)
- OpenSpace Track: https://www.openspace.ai/products/progress-tracking/ ; Capture Coverage Heatmap: https://support.openspace.ai/hc/en-us/articles/41950060737555-Capture-Coverage-Heatmap (búsqueda)
- Buildots: https://buildots.com/product/ ; Disperse: https://aidirectory.aecmag.com/entry/disperse/ ; Dalux TwinBIM: https://support.dalux.com/hc/en-us/articles/360015612953-TwinBIM-Augmented-Reality-AR (búsqueda)

**Interferencias**
- Bosché (2010), Advanced Engineering Informatics 24(1): https://doi.org/10.1016/j.aei.2009.08.006 (búsqueda)
- Chang et al. (2024), Automation in Construction: https://doi.org/10.1016/j.autcon.2024.105303 (leída, metadatos)
- Avvir: https://www.avvir.io/ ; Helonic (YC Fall 2025): https://www.ycombinator.com/companies/helonic (búsqueda)

**Aconex y planos**
- Aconex Documents API Developer Guide: https://help.aconex.com/zh/apis/api-guide-documents/ (leída)
- Aconex Mail API Developer Guide (PDF, jul 2026): https://help.aconex.com/a/aconex/docs/oracle_aconex_mail_developer_guide_july_2026.pdf (leída en parte; no encontré `showTransmittalsOnly`)
- Aconex, migración de Basic Auth a OAuth: https://help.aconex.com/ja/apis/migrate-from-basic-authentication-to-smart-construction-platform-oauth/ ; API News sep 2026: https://help.aconex.com/ja/api-news/api-news-september-2026/ (búsqueda)
- Aconex, notas de julio de 2025 (XLSX, 25.000 filas): https://help.aconex.com/zh/release-notes/release-25.07.100/ (búsqueda)
- Mirage Metrics, integraciones de control documental, 10 nov 2026: https://miragemetrics.com/construction/document-control-integrations (leída; fuente secundaria)
- Procore, suscribirse al log de planos: https://support.procore.com/products/online/user-guide/project-level/drawings/tutorials/subscribe-to-the-drawings-log (búsqueda)
- Fieldwire, comparar planos: https://help.fieldwire.com/hc/en-us/articles/115000652623-How-to-Compare-Plans (búsqueda)
- Westin y Sein (2014), Journal of Management in Engineering 30(3): https://ascelibrary.com/doi/10.1061/%28ASCE%29ME.1943-5479.0000202 (leída, resumen)

**Reporte, persecución y horómetros**
- Cho, Lee, Song y Jeong (2023), Automation in Construction: https://doi.org/10.1016/j.autcon.2023.105007 (leída, metadatos)
- Xiao et al. (2024), Automation in Construction 168: https://research.be.uw.edu/publications/automated-daily-report-generation-from-construction-videos-using-chatgpt-and-computer-vision/ (leída)
- Datagrid Daily Log Agent: https://datagrid.com/agents/daily-report-agent (búsqueda)
- Buildalytic (Brody) y su caso: https://www.buildalytic.com/ , https://www.buildalytic.com/customers/new-york-mechanical-subcontractor-daily-reports (búsqueda)
- Cascade, recordatorios: https://cascadetechnology.ai/help/reminders-and-missing-reports (búsqueda)
- ISO 15143-3 en John Deere: https://developer.deere.com/dev-docs/aemp ; en Bobcat: https://developer.bobcat.com/api/tag/telematics-api-iso-15143-3 (búsqueda)
- Trunk Tools, TrunkText: https://trunktools.com/tools/trunktext/ (búsqueda)

**Bases y contratos**
- Lee, Yi y Son (2019), JCCE 33(3): https://ascelibrary.org/doi/10.1061/%28ASCE%29CP.1943-5487.0000807 (leída, metadatos)
- Hendrycks et al. (2021), CUAD, NeurIPS: https://arxiv.org/abs/2103.06268 , https://www.atticusprojectai.org/cuad/ (búsqueda)
- Document Crunch, Notice Builder (21 oct 2024): https://www.documentcrunch.com/blog/notice-builder (búsqueda)
- DS 75 MOP (2004), Reglamento para Contratos de Obras Públicas: https://www.bcn.cl/leychile/Navegar?idNorma=233103 (búsqueda)

**Traspaso, frescura, filtro y directorio**
- Starmer et al. (2014), NEJM 371:1803-1812: https://www.nejm.org/doi/full/10.1056/NEJMsa1405556 ; cifras por 100 ingresos: https://source.washu.edu/2014/11/medical-errors-drop-with-improved-communication-during-hospital-shift-changes/ (búsqueda)
- HSE UK, "Improving communications at shift handover": https://www.hse.gov.uk/Humanfactors/assets/docs/shifthandover.pdf (búsqueda)
- Sitemate Shift Report App: https://sitemate.com/production/shift-report-app/ ; ShiftVoice: https://shiftvoice.app/industries/construction (búsqueda)
- Kaul, Yates y Gruteser (2012), IEEE INFOCOM: https://doi.org/10.1109/infcom.2012.6195689 (búsqueda)
- Cohen, Carvalho y Mitchell (2004), EMNLP: https://aclanthology.org/W04-3240/ (búsqueda)
- Ancker et al. (2017), BMC Med. Inform. Decis. Mak.: https://link.springer.com/article/10.1186/s12911-017-0430-8 (búsqueda)
- Chinowsky, Diekmann y Galotti (2008), JCEM 134(10): https://doi.org/10.1061/(asce)0733-9364(2008)134:10(804) (búsqueda)
- SiteWatch: https://sitewatch.com/ ; TrueScreen: https://truescreen.io/use-cases/certified-construction-site-inspections/ (búsqueda)
