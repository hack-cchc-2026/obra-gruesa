# Torre de control: contract

Every piece of the MVP reads and writes through this contract. Code in English; everything a
person sees in Spanish with the words of `GLOSSARY.md`. Spec: `prototipo/spec-v2.md`,
`prototipo/producto.md`, `prototipo/plan.md` (PR #31). D1.a: `src/D1A.md`.

## Run

```sh
cd src && npm install && npm start      # http://localhost:4100
```

- `/panel`: oficina técnica panel (desktop 1440 × 900).
- `/wsp/<actor_id>`: WhatsApp-look chat for one actor (phone 390 × 844). `/wsp/A05` is the capataz
  eléctrico.
- `/llamada`: the phone that receives the llamadas of the torre (390 × 844). `/llamada/qr`: big
  screen with the QR to `/llamada` and the live llamada. See `src/llamada/README.md`.
- `/reporte`: daily report draft.

## Modes (env)

| Var | Effect when set | When unset |
|---|---|---|
| `LLM_MODE=openai` | Both services use the OpenAI Responses API for cache misses. Requires `OPENAI_API_KEY` on the server. | Existing provider selection applies. |
| `OPENAI_MODEL` | Model with image and structured output support | `gpt-6.1-sol` |
| `OPENAI_VIDEO_MODEL` | Recorridos video frame batches only, with medium reasoning effort | `gpt-6.3-astra` |
| `ANTHROPIC_API_KEY` | `src/lectura/llm.mjs` calls the API | falls back to the `claude -p` CLI, then to the cache |
| `LLM_MODE=cache` | only cached answers (`src/lectura/cache/`), never calls a model | |
| `ELEVENLABS_API_KEY`, `ELEVENLABS_AGENT_ID` | real voice at `/llamada` (WebRTC token minted by the server) | "Llamada simulada": browser voice and buttons |
| `ELEVENLABS_PHONE_NUMBER_ID` | enables the `telefono` transport (outbound call) | `telefono` refused with 409 |
| `HOST` | interface the server listens on | `127.0.0.1` (exposing it is opt-in) |
| `SUPABASE_URL`, `SUPABASE_KEY` | reserved: store adapter for Supabase | local store `src/.data/state.json` |
| `PORT` | server port | 4100 |

Secrets only from env (`src/.env`, gitignored). Never log them.

## Time

Stored in UTC ISO 8601. Shown in `America/Santiago`. Scene day: Monday 2026-12-21; "tomorrow" is
2026-12-22. The scene clock is `state.meta.now` (the store), not the wall clock, so the demo is
reproducible.

## Tables (store)

All rows have `id` (string). Tables are arrays in `state.<table>`.

- `meta`: `{ now, scene_step, obra: { name, subtitle }, owner_id }` (single object, not an array).
- `fronts`: `{ id, name, floor, description }`.
- `actors`: `{ id, name, role, specialty, company, front_ids[], phone, channel }`. `role` is one of
  `oficina_tecnica`, `jefe_de_obra`, `capataz`, `calidad`, `bodega`.
- `workers` (tarja): `{ id, name, specialty, foreman_id, shift, days: { "2026-12-21": "P", ... } }`.
  Codes: `P` presente, `L` licencia, `NJ` no justificado, `TR` trasladado, `CAP` capacitación, `ST`
  sin turno, `D` descanso, `-` no programado, `SM` programado sin marcaje.
- `constraints` (restricciones): `{ id, item_id, category, description, owner_id, needed_by,
  committed_by, status: "liberada"|"pendiente", released_at, evidence }`.
- `program_items` (partidas del programa): `{ id, name, front_id, specialty, foreman_id, start,
  end, crew_size, seen_progress (0-100 or null = sin reporte), source: "importado"|"inferido"|"manual",
  confidence (0-1), evidence_update_ids[], moved_from: { start, end } | null }`.
- `site_updates` (novedades): `{ id, source: "whatsapp"|"audio"|"llamada"|"video"|"plano"|"rfid",
  source_kind: "entered"|"heard"|"seen", front_id|null, item_id|null, specialty|null,
  role: "avance"|"material"|"problema"|"promesa"|"adicional"|"contexto"|"respuesta",
  what_happened, useful_for_decisions, author_id, occurred_at, received_at, message_id|null,
  raw: { text?, photo?, audio? }, confidence (0-1), question|null, extra: { people, hours, hh } | null }`.
  Based on Min Soo's `site_updates` (`src/collectors/schema.sql` on `agente/minsoo/recolectores-base`).
  Differences, so his collectors map in one step:
  - `front`/`author` (names) become `front_id`/`author_id` (ids from `fronts` and `actors`);
  - `id` is a string, not a bigint, so the local store and fixtures share ids;
  - `raw` is an object, not text;
  - `specialty` stays: from the collector, or from the partida when `item_id` is set, or from the
    author's `actors.specialty`. It decides whom the agent notifies;
  - `video_fin_del_dia` maps to `video`; `plans.mjs` emits `plano`;
  - added: `item_id`, `role`, `confidence`, `question`, `extra`.
- **Reading photos and text has one owner:** `src/lectura/` (`readPhoto`, `readText`, measured in
  V1, V3 and V7, with cache for the offline demo). Collectors fetch and slice the sources (WhatsApp
  export, end-of-day video frames, plans) and call `src/lectura/`; they do not call the model
  themselves. `src/collectors/` may keep its own `package.json` with dependencies (SDK, zod,
  ffmpeg-static) because it runs before the demo, not inside `npm start`; the server stays
  dependency-free.
- `walkthroughs` (recorridos): `{ id, source: "video"|"fotos", file, recorded_at|null, received_at,
  author_id|null, frames: [{ t, file }] }`. `recorded_at` is null when the file has no date
  (WhatsApp strips it); then the order is `received_at` and the panel says "recorrido 1, 2…".
- `front_states` (estado visto por frente): `{ id, walkthrough_id, front_id, item_id|null,
  state: "sin_empezar"|"en_curso"|"terminado"|"bloqueado"|"no_visto", observed: string,
  frame_t, confidence (0-1) }`. One row per frente and partida seen in a recorrido. `no_visto` is
  explicit: a frente that a recorrido skips keeps its previous state and does not count as no-progress.
- `messages`: `{ id, chat_id, from_id ("agent" or an actor id), text, photo, audio, buttons[],
  reply_to|null, at, status: "sent"|"delivered"|"read" }`. `chat_id` is an actor id (private chat
  between that actor and the agent) or `"grupo"` (the obra's WhatsApp group).
- `findings` (fallas): `{ id, type: "cuadrilla_incompleta"|"frente_no_listo"|"sin_reporte"|
  "atraso"|"posible_adicional", severity (1 = most urgent), item_id, front_id, title, detail,
  evidence: [{ kind: "foto"|"mensaje"|"tarja"|"restriccion"|"audio"|"programa", text, ref }],
  state: "persiguiendo"|"espera_decision"|"resuelto"|"rechazado", actions: [{ at, text }],
  proposal: { text, effects: [{ table, id, patch }] } | null,
  decision: { by, at, verdict: "aprobado"|"rechazado"|"editado", note } | null, created_at }`.
- `calls`: superseded by `llamadas`; kept empty for older pieces.
- `llamadas`: `{ id, to_id, to_nombre, to_rol, motivo, contexto: { finding_id?, adicional_message_id?,
  aviso_id?, foto? }, acciones[], transporte: "webrtc"|"telefono", simulado, status: "en_espera"|"sonando"|
  "en_curso"|"terminada", opening, variables, hechos, botones, foto, foto_visible, transcript: [{ who:
  "agente"|"persona", text, at }], decisiones: [{ tool, args, result, at }], outcome: { estado:
  "confirmado"|"descartado", titulo, destacado, detalle, ... } | null, started_at, ended_at }`.
  Written only by `src/llamada/servicio.mjs`.
- `adicionales`: `{ id, respaldo, partida_id, personas, horas, hh, evidencia[], aprobado_por,
  aprobado_at }`. `meta.next_respaldo` is the next number (simulado: starts at 7).
- `avisos` (D6): `{ id, finding_id|null, to_actor_ids[], texto, creado_at, plazo_min, deadline_at,
  acuses: { <actor_id>: ts }, estado, llamada_id }`.

## Events

The store emits `{ type: "insert"|"update"|"reset", table, row }`. The server forwards each one
over SSE at `GET /api/events` (`event: change`). Clients keep a local copy of the state from
`GET /api/state` and apply events.

## HTTP API

| Method and path | Body | Does |
|---|---|---|
| `GET /api/state` | | Full state |
| `GET /api/events` | | SSE stream of store events |
| `POST /api/messages` | `{ chat_id, from_id, text?, photo? (data URL or file name), audio? (data URL), transcript? }` | Stores the message; runs the collector; may answer a pending question |
| `POST /api/audit` | `{ date? }` | Runs the audit for tomorrow and starts the chase |
| `POST /api/findings/:id/decision` | `{ verdict, note?, text? }` | Applies or rejects the proposal |
| `POST /api/program/infer` | | Infers the programa from the photos and fronts |
| `PATCH /api/program/:id` | partial row | Manual edit of a partida (`source` becomes `manual`) |
| `POST /api/llamadas` | `{ to_actor_id, motivo, contexto, acciones_permitidas, transporte?, ensayo? }` or `{ finding_id }` | Starts a llamada (`llamar()`); returns `{ llamada_id, transporte, simulado }` |
| `POST /api/llamadas/ejemplos/:id` | `{ ensayo? }` | The two scene examples: `incidencia`, `adicional` |
| `POST /api/llamadas/:id/herramientas/:tool` | tool args | Dispatcher: runs one allowed action of the llamada |
| `POST /api/llamadas/:id/contestar`, `/linea`, `/ensayo`, `/colgar`; `GET /api/llamadas/:id/token` | | WebRTC only. Answer returns a private `session`. Send it as `X-Call-Session` for the answered call, including tools. Remote and real calls require HTTP Basic access (see `src/llamada/README.md`) |
| `GET /api/adicionales/:id/respaldo` | | Printable hoja de respaldo (HTML); `:id` is the adicional id or its respaldo number (`07`). 404 in Spanish if not registered |
| `GET /api/adicionales/:id/hh` | | `estimarHH` of the adicional: `{ hh, rango, metodo, fuentes, supuestos, tope, programa_hh }` (`src/adicionales/hh.mjs`) |
| `POST /api/voice/webhook` | ElevenLabs post-call payload | Real call result |
| `POST /api/scene/reset` | | Reloads the seed (the scene at 18:15 before the audit) |
| `POST /api/scene/step` | `{ step }` | Plays the scene up to a step (see `src/escena/`) |
| `GET /api/report?date=` | | Daily report JSON |
| `GET /media/fotos/:file` | | Real Clorinda photos from `src/datos/fotos/` |

Routes live in `src/server/routes/<piece>.mjs`. Each file exports `routes`: an array of
`{ method, path, handler(req, res, ctx) }`, where `path` may have `:params` and `ctx` is
`{ store, params, body, query, send(status, json) }`. `src/server/main.mjs` loads every file in that
folder, so pieces never edit the same file.

## Module interfaces

| Module | Export | Contract |
|---|---|---|
| `src/lectura/llm.mjs` | `ask({ system, prompt, images?, schema, cacheKey })` | Returns parsed JSON. Order: cache hit, API, `claude -p` CLI, else throws `LlmUnavailable`. Writes every answer to the cache. |
| `src/lectura/fotos.mjs` | `readPhoto({ file, fronts, items, author, at, text? })` | `{ front_id, item_id|null, role, what_happened, confidence, question|null }` |
| `src/lectura/texto.mjs` | `readText({ text, author, at, fronts, items, pending_questions })`; `readMessage({ message, state })` (use this one: it builds the context so cache keys match); `programFor`, `pendingQuestionsFor` | `[{ role, front_id, item_id, what_happened, useful_for_decisions, extra, answers: [{ finding_id, intent, text, people?, time?, date? }] }]` |
| `src/programa/importar.mjs` | `importProgram({ file })` (Excel/CSV lookahead or a Primavera export saved as CSV) | `program_items[]` with `source: "importado"`. The main path in a real obra. |
| `src/programa/inferir.mjs` | `inferProgram({ updates, fronts, workers, date })` | `program_items[]` with `source: "inferido"`. Demo only: Clorinda has no real programa. The panel labels it "programa reconstruido para la demo". |
| `src/programa/avance.mjs` | `seenProgress(items, updates, date)` | items with `seen_progress` |
| `src/recorridos/leer.mjs` | `readWalkthrough({ walkthrough, fronts, items, previous_states })` | `front_states[]`. Frames come from `src/collectors/frames.mjs`; the model call goes through `src/lectura/`. `previous_states` is the last known state per frente, so the model judges change, not a blank page. |
| `src/recorridos/comparar.mjs` | `compareWalkthroughs(before, after)` | `changes[]`: `{ front_id, item_id, from, to, observed, confidence, frame_before, frame_after }`, pure. Each change also becomes a `site_updates` row with `source: "video"`, `source_kind: "seen"`, `role: "avance"` (or `"material"`/`"problema"`), so the rest of the torre reads one stream. A sequence of N recorridos is N-1 comparisons in `received_at` order. |
| `src/recorridos/aplicar.mjs` | `applyToPlan({ items, constraints, changes, date })` | The planner update, pure and reviewable before it is saved: `{ items: [{ id, seen_progress, evidence_update_ids }], constraints: [{ id, status: "liberada", evidence }], deviations: [{ item_id, planned, seen }] }`. Rules: `terminado` sets 100; `en_curso` keeps the last figure or 50 when none; a frente seen ready releases its `frente` constraint; a partida whose window started and is `sin_empezar` is a deviation. The **Gantt** draws planned vs seen bars from `items`; the **Last Planner** lookahead reads `constraints` (frente listo) and `deviations` (compromiso en riesgo). Nothing is saved without the OT accepting it in the panel. |
| `src/auditoria/reglas.mjs` | `audit({ items, workers, constraints, updates, date, tomorrow })` | `findings[]` (pure, deterministic) |
| `src/agente/torre.mjs` | `chase(store, findings)`, `onAnswer(store, answer)`, `decide(store, id, decision)` | The chase policy: chat first, call when severity 1 or no answer, proposals |
| `src/llamada/servicio.mjs` | `llamar({ to_actor_id, motivo, contexto, acciones_permitidas }, store?)`, `dispatch(llamada_id, tool, args, store?)` | Starts a llamada from state facts; runs client tools through the same code as the app. `store` defaults to the one the server binds at start |
| `src/reporte/diario.mjs` | `dailyReport(state, date)` | Report JSON; `/reporte` renders it |
| `src/escena/conductor.mjs` | `step(store, n)`, `reset(store)` | Plays the scene deterministically |

## The scene (golden path)

`prototipo/maqueta/escena.js` is the visual reference and `prototipo/spec-v2.md` the script. Steps:

1. 18:15. The day's messages are in (seed). Panel shows the feed, the inferred programa and KPIs.
2. 18:16. Audit finds: frente no listo (oficina 7, severity 1), cuadrilla incompleta (escalera,
   2), sin reporte (focos hall, 3), posible adicional (9 HH pintura, 4). The agent writes to Luis
   Pérez (A03) and Jorge Muñoz (A05).
3. 18:20. No answer from A05 and the tabiquero arrives at 08:00, so the agent calls A05 about
   oficina 7 and the focos.
4. 18:22. Answers come back (call and chat); findings move to `espera_decision` with proposals or to
   `resuelto`.
5. 18:30. The oficina técnica approves; the programa moves; the report is complete.
