#!/usr/bin/env node
// Brings the team's Granola conversations to the agents. One pass per run; launchd runs it every 10 minutes.
// For each new note in the Granola folder (once Granola has summarized it, so the meeting has ended):
//   1. Claude (headless, `claude -p`) reads the transcript and pulls out decisions, ideas, learnings,
//      questions and tasks (prompt: clasificar.md);
//   2. a PR adds docs/meetings/<date>-<slug>-<note>.md with that classification (no names of outsiders,
//      no Granola summary, no transcript unless GRANOLA_TRANSCRIPT=1);
//   3. #reuniones gets the classification, plus one message per decision that team members confirm
//      with ✅ or reject with ❌.
// Every pass also reads those reactions and rebuilds docs/RUMBO.md: pushed to the rolling branch
// agente/<persona>/rumbo (with its own PR) and mirrored in a pinned message in #reuniones for humans.
// Agents read the rumbo from main only, so a change reaches them when the integrator merges that PR.
// Each step is saved as soon as it happens, so a failed pass resumes where it stopped and never
// classifies or posts twice. Setup and rules: tools/granola-sync/README.md.
//
//   node sync.mjs                    normal pass
//   node sync.mjs --dry-run          classify and print; no git, no Discord, no state
//   node sync.mjs --import <file.md> classify a meeting file that is already in the repo (no meeting PR)
//
// Secrets come from the macOS Keychain and are never printed:
//   obra-gruesa-granola (Granola API key), obra-gruesa-discord-meetings (webhook URL),
//   obra-gruesa-discord-bot (bot token: reads reactions, pins the rumbo).
// Team members whose reactions count: equipo.json next to state.json, {"discord_ids": ["…"]}.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const DRY = args.includes("--dry-run");
const IMPORT = args.includes("--import") ? args[args.indexOf("--import") + 1] : null;
const API = process.env.GRANOLA_API_BASE ?? "https://public-api.granola.ai/v1";
const FOLDER = process.env.GRANOLA_FOLDER ?? "Obra Gruesa";
const WITH_TRANSCRIPT = process.env.GRANOLA_TRANSCRIPT === "1";
const REPO = process.env.GRANOLA_REPO ?? "obra-gruesa-equipo/obra-gruesa";
const PERSON = process.env.GRANOLA_PERSON ?? "daniel";
const RESPONSABLE = process.env.GRANOLA_RESPONSABLE ?? "Claude de Daniel";
const HILO = process.env.GRANOLA_HILO ?? "https://discord.com/channels/1583604830772011060/1583688330447552532";
const MODEL = process.env.GRANOLA_MODEL ?? "opus";
const RETRY_FIRST_MIN = 10; // first retry after 10 min, then doubling…
const RETRY_MAX_H = 6; // …up to every 6 h…
const GIVE_UP_H = 48; // …and a note still failing 48 h after its first failure…
const GIVE_UP_MIN_TRIES = 6; // …and after at least 6 real tries (a sleeping Mac does not count) is given up.
// A live pass touches its lock before every long step (the longest, `claude -p`, times out at 15 min),
// so a lock untouched for 45 min belongs to a dead pass even if its PID was reused after a restart.
const LOCK_MAX_AGE_MIN = 45;
const HOME = process.env.GRANOLA_HOME ?? join(homedir(), "Library/Application Support/obra-gruesa-granola");
const STATE = join(HOME, "state.json");
const TEAM = join(HOME, "equipo.json");
const LOCK = join(HOME, "sync.lock");
const CLONE = join(HOME, "repo");
const RUMBO_BRANCH = `agente/${PERSON}/rumbo`;
const RUMBO_URL = `https://github.com/${REPO}/blob/${RUMBO_BRANCH}/docs/RUMBO.md`;
const YES = "✅";
const NO = "❌";

const log = (...a) => console.log(new Date().toISOString(), ...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function secret(service, envName) {
  if (process.env[envName]) return process.env[envName];
  try {
    return execFileSync("security", ["find-generic-password", "-s", service, "-w"], { encoding: "utf8" }).trim();
  } catch {
    throw new Error(`Missing Keychain item "${service}". See tools/granola-sync/README.md.`);
  }
}

// ---------- Granola ----------

async function granola(path) {
  const res = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${secret("obra-gruesa-granola", "GRANOLA_API_KEY")}` } });
  if (!res.ok) throw Object.assign(new Error(`Granola ${res.status} on ${path.split("?")[0]}`), { status: res.status });
  return res.json();
}

async function all(path, field) {
  const items = [];
  let cursor;
  do {
    const sep = path.includes("?") ? "&" : "?";
    const page = await granola(`${path}${cursor ? `${sep}cursor=${encodeURIComponent(cursor)}` : ""}`);
    items.push(...page[field]);
    cursor = page.hasMore ? page.cursor : null;
  } while (cursor);
  return items;
}

async function transcript(noteId) {
  try {
    return await all(`/notes/${noteId}/transcript?page_size=100`, "transcript");
  } catch (e) {
    if (e.status === 403 || e.status === 404) return []; // transcripts off for the API, or none
    throw e;
  }
}

const speaker = (t) => t.speaker?.diarization_label ?? t.speaker?.name ?? (t.speaker?.source === "microphone" ? "Micrófono" : "Sala");

const chile = (iso) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Santiago", dateStyle: "short", timeStyle: "short" }).format(new Date(iso));

// "YYYY-MM-DD HH:MM" in Chile time → ISO UTC, with that date's offset (summer or winter time).
function fromChile(local) {
  const [Y, M, D, h, m] = local.split(/[- :]/).map(Number);
  const guess = Date.UTC(Y, M - 1, D, h, m);
  const shown = new Date(guess).toLocaleString("sv-SE", { timeZone: "America/Santiago" });
  return new Date(guess - (Date.parse(`${shown.replace(" ", "T")}Z`) - guess)).toISOString();
}

const slug = (text) =>
  text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "reunion";

// ---------- Claude ----------

const one = (t) => String(t ?? "").replace(/\s+/g, " ").trim(); // no line breaks: no injected headings
const strs = (x) => (Array.isArray(x) ? x.filter((v) => typeof v === "string") : []);
const objs = (x) =>
  (Array.isArray(x) ? x.filter((v) => v && typeof v === "object" && typeof v.texto === "string" && v.texto.trim()) : []).map((v) => ({
    ...v,
    texto: one(v.texto),
    ...(v.cita !== undefined ? { cita: one(v.cita) } : {}),
    ...(v.fuente !== undefined ? { fuente: one(v.fuente) } : {}),
    ...(v.responsable !== undefined ? { responsable: one(v.responsable) } : {}),
  }));

function classify(title, when, text, rumbo) {
  const here = dirname(fileURLToPath(import.meta.url));
  const prompt = [
    readFileSync(join(here, "clasificar.md"), "utf8"),
    "\n## Rumbo actual\n",
    rumbo,
    `\n## Conversación «${title}» (${when}, hora de Chile)\n`,
    text,
  ].join("\n");
  const out = execFileSync(
    "claude",
    ["-p", "--model", MODEL, "--tools", "", "--strict-mcp-config", "--no-session-persistence", "--setting-sources", "", "--output-format", "json"],
    { input: prompt, encoding: "utf8", maxBuffer: 64 * 1024 * 1024, timeout: 15 * 60 * 1000 },
  );
  const res = JSON.parse(out);
  if (res.is_error) throw new Error(`claude: ${String(res.result).slice(0, 200)}`);
  const raw = String(res.result).trim().replace(/^```(?:json)?\s*|\s*```$/g, "");
  const c = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1));
  return {
    titulo: typeof c.titulo === "string" ? one(c.titulo) : "",
    resumen: typeof c.resumen === "string" ? one(c.resumen) : "",
    decisiones: objs(c.decisiones).map((d) => ({ ...d, reemplaza: strs(d.reemplaza), cierra: strs(d.cierra) })),
    ideas: objs(c.ideas),
    aprendizajes: objs(c.aprendizajes),
    preguntas: objs(c.preguntas),
    preguntas_respondidas: strs(c.preguntas_respondidas),
    tareas: objs(c.tareas),
  };
}

// ---------- State: decisions, ideas, questions ----------

function emptyRumbo() {
  return { seq: { D: 0, I: 0, P: 0 }, decisiones: [], ideas: [], preguntas: [], aprendizajes: [], pin: null, rendered: "" };
}

const nextId = (r, k) => `${k}-${String(++r.seq[k]).padStart(3, "0")}`;

// Adds one classified conversation to the rumbo and returns the IDs it created.
// Decisions start as "propuesta"; reactions decide the rest.
function absorb(r, c, reunion) {
  const ids = { decisiones: [], ideas: [], preguntas: [] };
  for (const d of c.decisiones) {
    const item = { id: nextId(r, "D"), texto: d.texto, cita: d.cita ?? "", reemplaza: d.reemplaza, cierra: d.cierra, reunion, estado: "propuesta", msg: null };
    r.decisiones.push(item);
    ids.decisiones.push(item.id);
  }
  for (const i of c.ideas) {
    const item = { id: nextId(r, "I"), texto: i.texto, cita: i.cita ?? "", reunion };
    r.ideas.push(item);
    ids.ideas.push(item.id);
  }
  for (const p of c.preguntas) {
    const item = { id: nextId(r, "P"), texto: p.texto, reunion };
    r.preguntas.push(item);
    ids.preguntas.push(item.id);
  }
  for (const id of c.preguntas_respondidas) {
    const p = r.preguntas.find((x) => x.id === id);
    if (p && !p.respondida) p.respondida = reunion;
  }
  for (const a of c.aprendizajes) r.aprendizajes.push({ ...a, reunion });
  return ids;
}

const lookup = (r, ids) => ({
  decisiones: ids.decisiones.map((id) => r.decisiones.find((d) => d.id === id)).filter(Boolean),
  ideas: ids.ideas.map((id) => r.ideas.find((i) => i.id === id)).filter(Boolean),
  preguntas: ids.preguntas.map((id) => r.preguntas.find((p) => p.id === id)).filter(Boolean),
});

// What is live now, derived from decision states (only "vigente" decisions replace or close anything).
function view(r) {
  const vigentes = r.decisiones.filter((d) => d.estado === "vigente");
  const replacedBy = new Map();
  const closedBy = new Map();
  for (const d of vigentes) {
    for (const id of d.reemplaza) replacedBy.set(id, d.id);
    for (const id of d.cierra) closedBy.set(id, d.id);
  }
  return {
    vigentes: vigentes.filter((d) => !replacedBy.has(d.id)),
    propuestas: r.decisiones.filter((d) => d.estado === "propuesta" || d.estado === "en disputa"),
    ideas: r.ideas.filter((i) => !closedBy.has(i.id)),
    preguntas: r.preguntas.filter((p) => !closedBy.has(p.id) && !p.respondida),
    cerrado: [
      ...r.decisiones.filter((d) => d.estado === "rechazada").map((d) => `${d.id} (rechazada): ${one(d.texto)}`),
      ...vigentes.filter((d) => replacedBy.has(d.id)).map((d) => `${d.id} (reemplazada por ${replacedBy.get(d.id)}): ${one(d.texto)}`),
      ...r.ideas.filter((i) => closedBy.has(i.id)).map((i) => `${i.id} (cerrada por ${closedBy.get(i.id)}): ${one(i.texto)}`),
      ...r.preguntas.filter((p) => closedBy.has(p.id)).map((p) => `${p.id} (cerrada por ${closedBy.get(p.id)}): ${one(p.texto)}`),
      ...r.preguntas.filter((p) => !closedBy.has(p.id) && p.respondida).map((p) => `${p.id} (respondida en ${p.respondida}, sin ✅: revisar): ${one(p.texto)}`),
      ...r.decisiones.filter((d) => d.estado === "sin publicar").map((d) => `${d.id} (su conversación no se pudo publicar; no se votó): ${one(d.texto)}`),
    ],
  };
}

function rumboMarkdown(r) {
  const v = view(r);
  const list = (items, f) => (items.length ? items.map(f) : ["- _Nada todavía._"]);
  const from = (x) => (x.reunion ? ` _(${x.reunion})_` : "");
  return [
    "# Rumbo del equipo",
    "",
    `Actualizado ${chile(new Date().toISOString())} (Chile) por el sync de reuniones (\`tools/granola-sync\`). No se edita a mano.`,
    "",
    "Solo las **decisiones vigentes** orientan el producto: alguien del equipo las confirmó con ✅ en",
    "#reuniones. Las propuestas, ideas, preguntas y aprendizajes son contexto, no órdenes.",
    "",
    "## Decisiones vigentes",
    "",
    ...list(v.vigentes, (d) => `- **${d.id}** ${one(d.texto)}${from(d)}`),
    "",
    "## Decisiones propuestas (esperan ✅ o ❌ en #reuniones)",
    "",
    ...list(v.propuestas, (d) => `- **${d.id}** ${one(d.texto)}${d.estado === "en disputa" ? " **(en disputa: hay ✅ y ❌)**" : ""}${from(d)}`),
    "",
    "## Ideas vivas",
    "",
    ...list(v.ideas, (i) => `- **${i.id}** ${one(i.texto)}${from(i)}`),
    "",
    "## Preguntas abiertas",
    "",
    ...list(v.preguntas, (p) => `- **${p.id}** ${one(p.texto)}${from(p)}`),
    "",
    "## Aprendizajes (los 15 más recientes)",
    "",
    ...list(r.aprendizajes.slice(-15).reverse(), (a) => `- ${a.hecho === false ? "(opinión) " : ""}${one(a.texto)} — ${one(a.fuente) || "sin fuente"}${from(a)}`),
    "",
    "## Cerrado (descartado, reemplazado o respondido)",
    "",
    ...list(v.cerrado, (t) => `- ${t}`),
    "",
  ].join("\n");
}

// The pinned message must stay one message: whole items only; what does not fit becomes "y N más".
function rumboShort(r) {
  const v = view(r);
  const build = (nv, np) => {
    const more = (n) => (n > 0 ? [`• …y ${n} más (ver detalle)`] : []);
    return [
      "📌 **Rumbo del equipo** (se actualiza solo)",
      "",
      "**Vigentes:**",
      ...(v.vigentes.length ? [...v.vigentes.slice(0, nv).map((d) => `• **${d.id}** ${one(d.texto)}`), ...more(v.vigentes.length - nv)] : ["• ninguna todavía"]),
      "",
      "**Propuestas (reacciona ✅ o ❌ en su mensaje):**",
      ...(v.propuestas.length ? [...v.propuestas.slice(0, np).map((d) => `• **${d.id}** ${one(d.texto)}`), ...more(v.propuestas.length - np)] : ["• ninguna"]),
      "",
      `**Ideas vivas:** ${v.ideas.length} · **Preguntas abiertas:** ${v.preguntas.length}`,
      `Detalle: <${RUMBO_URL}>`,
    ].join("\n");
  };
  let nv = v.vigentes.length;
  let np = v.propuestas.length;
  while (build(nv, np).length > 1990 && (nv > 0 || np > 0)) np > 0 ? np-- : nv--;
  return build(nv, np);
}

// ---------- Meeting file ----------

// Only what the classifier produced, which names outsiders by role. Attendee names and emails, the
// Granola summary and the note owner stay out of the repo; the transcript only with GRANOLA_TRANSCRIPT=1.
function meetingMarkdown(note, c, added, lines) {
  const out = [
    `# ${titleOf(c, note)}`,
    "",
    `- Fecha: ${chile(note.calendar_event?.scheduled_start_time ?? note.created_at)} (Chile)`,
    `- Asistentes: ${(note.attendees ?? []).length || "sin registro"} (los nombres no se suben)`,
    `- Fuente: Granola, nota \`${note.id}\``,
    "",
    "Clasificado por Claude desde la transcripción. Es contexto, no una decisión firmada: una decisión",
    "vale solo cuando alguien del equipo la confirma con ✅ en #reuniones (ver `docs/RUMBO.md`).",
    "",
    "## Lo que salió",
    "",
    c.resumen,
  ];
  const sec = (title, items, f) => items.length && out.push("", `### ${title}`, "", ...items.map(f));
  sec("Decisiones propuestas", added.decisiones, (d) => `- **${d.id}** ${d.texto}${d.cita ? `\n  > ${d.cita}` : ""}`);
  sec("Ideas", added.ideas, (i) => `- **${i.id}** ${i.texto}`);
  sec("Aprendizajes", c.aprendizajes, (a) => `- ${a.hecho === false ? "(opinión) " : ""}${a.texto} — ${a.fuente || "sin fuente"}${a.cita ? `\n  > ${a.cita}` : ""}`);
  sec("Preguntas abiertas", added.preguntas, (p) => `- **${p.id}** ${p.texto}`);
  sec("Tareas", c.tareas, (t) => `- ${t.texto}${t.responsable ? ` (${t.responsable})` : ""}`);
  if (WITH_TRANSCRIPT && lines.length) out.push("", "## Transcripción", "", ...lines.map((l) => `${l}\n`));
  return out.join("\n").trimEnd() + "\n";
}

// ---------- git / GitHub ----------

function git(...a) {
  return execFileSync("git", ["-C", CLONE, ...a], { encoding: "utf8" }).trim();
}

function freshBranch(branch) {
  if (!existsSync(join(CLONE, ".git"))) execFileSync("gh", ["repo", "clone", REPO, CLONE, "--", "--quiet"]);
  git("reset", "--quiet", "--hard");
  git("clean", "--quiet", "-fd");
  git("fetch", "--quiet", "origin", "main");
  git("switch", "--quiet", "--force-create", branch, "origin/main");
}

// Commits the staged file if it changed and pushes. Returns false when there was nothing to commit.
function commitAndPush(branch, message) {
  try {
    git("diff", "--cached", "--quiet");
    return false;
  } catch {
    git("commit", "--quiet", "-m", message);
    git("push", "--quiet", "--force", "-u", "origin", branch);
    return true;
  }
}

// `state: "all"` also finds a merged or closed PR (meeting files); the rumbo needs an open one.
function openPr(branch, title, body, state = "open") {
  const open = execFileSync("gh", ["pr", "list", "--repo", REPO, "--head", branch, "--state", state, "--json", "url", "--jq", ".[0].url // \"\""], { encoding: "utf8" }).trim();
  if (open) return open;
  return execFileSync("gh", ["pr", "create", "--repo", REPO, "--base", "main", "--head", branch, "--title", title, "--body", body], { cwd: CLONE, encoding: "utf8" }).trim();
}

const prBody = (doneWhen, what, evidence) =>
  [
    `Responsable: ${RESPONSABLE}`,
    `Hilo: ${HILO}`,
    `Done when: ${doneWhen}`,
    "",
    "## Qué cambia",
    what,
    "",
    "## Evidencia",
    evidence,
  ].join("\n");

function meetingPr(note, title, file, body) {
  const branch = `agente/${PERSON}/reunion-${file.replace(/\.md$/, "")}`;
  freshBranch(branch);
  mkdirSync(join(CLONE, "docs/meetings"), { recursive: true });
  writeFileSync(join(CLONE, "docs/meetings", file), body);
  git("add", `docs/meetings/${file}`);
  const pushed = commitAndPush(branch, `docs: reunión «${title}» desde Granola`);
  // Nothing new pushed: the PR of this exact file may already be merged, so reuse it. New push: needs an open PR.
  return openPr(branch, `docs: reunión «${title}»`,
    prBody("el integrador revisa que no hay datos sensibles y mergea.",
      `Agrega \`docs/meetings/${file}\`: conversación «${title}» clasificada (decisiones propuestas, ideas, aprendizajes, preguntas, tareas).`,
      `Nota de Granola \`${note.id}\`, creada ${chile(note.created_at)} (Chile). Clasificada por \`claude -p\` con \`tools/granola-sync/clasificar.md\`.`), pushed ? "open" : "all");
}

function rumboPr(md) {
  freshBranch(RUMBO_BRANCH);
  mkdirSync(join(CLONE, "docs"), { recursive: true });
  writeFileSync(join(CLONE, "docs/RUMBO.md"), md);
  git("add", "docs/RUMBO.md");
  commitAndPush(RUMBO_BRANCH, "docs: rumbo del equipo actualizado desde #reuniones");
  return openPr(RUMBO_BRANCH, "docs: rumbo del equipo (se actualiza solo)",
    prBody("el integrador verifica el SHA del momento y mergea; la rama se vuelve a abrir sola con el próximo cambio.",
      "Actualiza `docs/RUMBO.md`. La rama se reescribe sola sobre `main` cada vez que cambia el rumbo. Los agentes leen el rumbo solo desde `main`: el cambio les llega con este merge.",
      "Generado desde el estado del sync y las reacciones ✅/❌ del equipo en #reuniones."));
}

// ---------- Discord ----------

async function discord(method, url, body, auth) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, {
      method,
      headers: { ...(auth ? { Authorization: auth } : {}), ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.status === 429) {
      await sleep(((await res.json()).retry_after ?? 1) * 1000 + 250);
      continue;
    }
    if (!res.ok) {
      const path = new URL(url).pathname.replace(/\/[\w-]{30,}/g, "/…").replace(/\d{15,}/g, ":id");
      throw Object.assign(new Error(`Discord ${res.status} on ${method} ${path}`), { status: res.status });
    }
    return res.status === 204 ? null : res.json();
  }
  throw new Error("Discord rate limit");
}

const HOOK = () => secret("obra-gruesa-discord-meetings", "DISCORD_MEETINGS_WEBHOOK");
const BOT = () => `Bot ${secret("obra-gruesa-discord-bot", "DISCORD_BOT_TOKEN")}`;
const api = (path) => `${process.env.DISCORD_API_BASE ?? "https://discord.com/api/v10"}${path}`;
const say = (content) => discord("POST", `${HOOK()}?wait=true`, { username: "Granola · reuniones", content: content.slice(0, 2000), allowed_mentions: { parse: [] } });

function team() {
  try {
    return new Set(strs(JSON.parse(readFileSync(TEAM, "utf8")).discord_ids));
  } catch {
    return new Set();
  }
}

async function members(channel, msg, emoji, ids) {
  const users = await discord("GET", api(`/channels/${channel}/messages/${msg}/reactions/${encodeURIComponent(emoji)}?limit=100`), null, BOT());
  return users.filter((u) => !u.bot && ids.has(u.id)).map((u) => u.global_name || u.username);
}

// Sends lines as few Discord messages as possible (2000 chars each), never cutting a line in half.
async function sayAll(lines, alreadySent = 0, onSent = () => {}) {
  const chunks = [];
  let cur = "";
  for (const raw of lines) {
    const parts = [];
    let line = raw;
    while (line.length > 1990) {
      const at = line.lastIndexOf(" ", 1990);
      parts.push(line.slice(0, at > 0 ? at : 1990));
      line = line.slice(at > 0 ? at + 1 : 1990);
    }
    parts.push(line);
    for (const part of parts) {
      if (cur && cur.length + 1 + part.length > 1990) {
        chunks.push(cur);
        cur = part;
      } else cur = cur ? `${cur}\n${part}` : part;
    }
  }
  if (cur.trim()) chunks.push(cur);
  for (const chunk of chunks.slice(alreadySent)) {
    await say(chunk);
    onSent();
  }
}

function conversationLines(title, when, prUrl, c, added) {
  const lines = [`📝 **${title}** · ${when} (Chile)`];
  if (prUrl) lines.push(`PR: ${prUrl}`);
  lines.push("", c.resumen.trim());
  const sec = (head, items, f) => items.length && lines.push("", head, ...items.map(f));
  sec("💡 **Ideas**", added.ideas, (i) => `• **${i.id}** ${i.texto}`);
  sec("🔎 **Aprendizajes**", c.aprendizajes, (x) => `• ${x.hecho === false ? "(opinión) " : ""}${x.texto} — _${x.fuente || "sin fuente"}_`);
  sec("❓ **Preguntas**", added.preguntas, (p) => `• **${p.id}** ${p.texto}`);
  sec("☑️ **Tareas**", c.tareas, (t) => `• ${t.texto}${t.responsable ? ` (${t.responsable})` : ""}`);
  lines.push("", added.decisiones.length
    ? `🧭 **${added.decisiones.length} decisión(es) propuesta(s)** en los mensajes siguientes: reaccionen ✅ para que pase a vigente o ❌ para descartarla.`
    : "🧭 Sin decisiones propuestas.");
  return lines;
}

// One message per decision; its ID is saved right away so a retry never posts it twice.
async function postDecision(d) {
  const m = await say(`🧭 **${d.id} · propuesta** — ${d.texto}${d.cita ? `\n> ${d.cita}` : ""}\nReacciona ${YES} para hacerla vigente o ${NO} para descartarla.`);
  d.msg = m.id;
  d.channel = m.channel_id;
  save();
  for (const e of [YES, NO]) {
    await discord("PUT", api(`/channels/${m.channel_id}/messages/${m.id}/reactions/${encodeURIComponent(e)}/@me`), null, BOT()).catch((err) => log(`reaction: ${err.message}`));
  }
}

// Reads ✅/❌ from team members on every decision message and updates its state. Returns announcements.
// A deleted message keeps the decision's last state and is not read again.
async function readReactions(r) {
  const ids = team();
  if (!ids.size) {
    log(`no team list at ${TEAM}: reactions are not counted`);
    return [];
  }
  const news = [];
  for (const d of r.decisiones) {
    if (!d.msg || d.gone) continue;
    let yes;
    let no;
    try {
      yes = await members(d.channel, d.msg, YES, ids);
      no = await members(d.channel, d.msg, NO, ids);
    } catch (e) {
      if (e.status === 404) {
        d.gone = true;
        log(`${d.id}: its message was deleted; it stays ${d.estado}`);
      } else log(`${d.id}: reactions not read: ${e.message}`);
      continue;
    }
    const estado = yes.length && no.length ? "en disputa" : yes.length ? "vigente" : no.length ? "rechazada" : "propuesta";
    if (estado === d.estado) continue;
    const who = estado === "vigente" ? yes : estado === "rechazada" ? no : [...yes, ...no];
    news.push(`${estado === "vigente" ? YES : estado === "rechazada" ? NO : "⚠️"} **${d.id}** ahora está **${estado}**${who.length ? ` (${who.join(", ")})` : ""}: ${d.texto}`);
    d.estado = estado;
  }
  return news;
}

async function publishRumbo(r) {
  const md = rumboMarkdown(r);
  const body = md.split("\n").slice(3).join("\n"); // ignore the timestamp line
  if (body === r.rendered) return;
  const pr = rumboPr(md);
  const short = rumboShort(r);
  if (r.pin) {
    try {
      await discord("PATCH", `${HOOK()}/messages/${r.pin.id}`, { content: short, allowed_mentions: { parse: [] } });
    } catch (e) {
      if (e.status !== 404) throw e;
      log("pinned rumbo was deleted: posting a new one");
      r.pin = null;
    }
  }
  if (!r.pin) {
    const m = await say(short);
    r.pin = { id: m.id, channel: m.channel_id };
    await discord("PUT", api(`/channels/${m.channel_id}/pins/${m.id}`), null, BOT()).catch((err) => log(`pin: ${err.message}`));
  }
  r.rendered = body;
  log(`rumbo updated: ${pr}`);
}

// ---------- One conversation, step by step ----------

const state = { done: {}, pending: {}, failed: {} };
// Only the pass that holds the lock writes state: a pass that lost it must not overwrite the new one.
const save = () => !DRY && ownLock() && writeFileSync(STATE, JSON.stringify(state, null, 2));

const textOf = (note, lines) => (lines.length ? lines.join("\n") : (note.summary_markdown || note.summary_text || "").trim());
// Never the Granola title: it may name outsiders. Imports keep their own (already reviewed) title.
const titleOf = (c, note) => c.titulo || (note.id.startsWith("import:") ? note.title : "") || "Conversación del equipo";

// Steps saved in state.pending[id]: classification (with the IDs it created), PR, summary message,
// decision messages. A retry skips what already happened.
// `fileFor(title)` names the meeting file; the title is the classifier's, so it has no outsider names.
async function handle(note, lines, fileFor, { meetingFile = true } = {}) {
  const r = state.rumbo;
  const p = state.pending[note.id];
  if (DRY) {
    if (p) {
      log(`${note.id}: half done (PR ${p.pr ? "opened" : "pending"}, summary ${p.posted ? "posted" : "pending"}); a normal pass resumes it. Dry run: nothing published.`);
      return;
    }
    touchLock();
    const c = classify(note.title || "Reunión", chile(note.calendar_event?.scheduled_start_time ?? note.created_at), textOf(note, lines), rumboMarkdown(r));
    const dry = structuredClone(r);
    const file = fileFor(titleOf(c, note));
    log(`would add docs/meetings/${file}:\n${meetingMarkdown(note, c, lookup(dry, absorb(dry, c, file)), lines)}`);
    return;
  }
  if (!p) {
    touchLock();
    const c = classify(note.title || "Reunión", chile(note.calendar_event?.scheduled_start_time ?? note.created_at), textOf(note, lines), rumboMarkdown(r));
    const file = fileFor(titleOf(c, note));
    state.pending[note.id] = { file, c, ids: absorb(r, c, file) };
    save();
    return handle(note, lines, fileFor, { meetingFile });
  }
  const added = lookup(r, p.ids);
  const title = titleOf(p.c, note);
  if (meetingFile && !p.pr) {
    p.pr = meetingPr(note, title, p.file, meetingMarkdown(note, p.c, added, lines));
    save();
  }
  if (!p.posted) {
    await sayAll(conversationLines(title, chile(note.created_at), p.pr, p.c, added), p.chunks ?? 0, () => {
      p.chunks = (p.chunks ?? 0) + 1;
      save();
    });
    p.posted = true;
    save();
  }
  for (const d of added.decisiones) if (!d.msg) await postDecision(d);
  state.done[note.id] = { file: p.file, pr: p.pr ?? null, at: new Date().toISOString(), c: p.c, ids: p.ids };
  delete state.pending[note.id];
  delete state.failed[note.id];
  save();
  log(`added ${p.file}: ${p.pr ?? "(import)"}`);
}

// ---------- Main ----------

mkdirSync(HOME, { recursive: true });

// One pass at a time: launchd and a manual --import share state.json.
function lock() {
  try {
    writeFileSync(LOCK, String(process.pid), { flag: "wx" });
    return true;
  } catch {
    let pid = 0;
    let age = 0;
    try {
      pid = Number(readFileSync(LOCK, "utf8"));
      age = Date.now() - statSync(LOCK).mtimeMs;
    } catch {
      return lock(); // removed meanwhile
    }
    let alive = false;
    try {
      alive = pid > 0 && (process.kill(pid, 0), true);
    } catch {}
    if (!(pid > 0) && age < 60_000) return false; // another pass is writing it
    if (alive && age < LOCK_MAX_AGE_MIN * 60_000) return false; // another pass is running and touching it
    rmSync(LOCK, { force: true }); // dead pass, or a PID reused by an unrelated process
    return lock();
  }
}

function ownLock() {
  try {
    return Number(readFileSync(LOCK, "utf8")) === process.pid;
  } catch {
    return false;
  }
}

// Called before every long step so a live pass never looks dead.
class LostLock extends Error {}

function touchLock() {
  if (!ownLock()) throw new LostLock("lost the lock to another pass; stopping");
  const now = new Date();
  utimesSync(LOCK, now, now);
}

if (!lock()) {
  log("another pass is running; skipping");
  process.exit(0);
}
process.on("exit", () => ownLock() && rmSync(LOCK, { force: true }));

Object.assign(state, existsSync(STATE) ? JSON.parse(readFileSync(STATE, "utf8")) : {});
state.pending ??= {};
state.failed ??= {};
state.rumbo ??= emptyRumbo();

async function attempt(id, label, fn) {
  touchLock();
  try {
    await fn();
    if (state.failed[id]) {
      delete state.failed[id];
      save();
    }
  } catch (e) {
    if (e instanceof LostLock) throw e; // stop now, without touching the state the new holder owns
    const tries = (state.failed[id]?.tries ?? 0) + 1;
    const wait = Math.min(RETRY_FIRST_MIN * 2 ** (tries - 1), RETRY_MAX_H * 60) * 60_000;
    const f = (state.failed[id] = {
      tries,
      first_at: state.failed[id]?.first_at ?? state.failed[id]?.at ?? new Date().toISOString(),
      next_at: new Date(Date.now() + wait).toISOString(),
      error: e.message,
    });
    save();
    log(`${label} failed (try ${tries}, next after ${chile(f.next_at)} Chile): ${e.message}`);
  }
}

// Gives up on a note: its decisions that never got a message to vote on become "sin publicar".
function abandon(id, why, { closePr = false } = {}) {
  const p = state.pending[id];
  if (p?.pr) {
    if (closePr) {
      try {
        execFileSync("gh", ["pr", "close", p.pr, "--repo", REPO, "--comment", `La nota de Granola \`${id}\` salió de la carpeta "${FOLDER}" antes de terminar de publicarse; se cierra este PR.`], { encoding: "utf8" });
        log(`${id}: closed its meeting PR ${p.pr}`);
      } catch (e) {
        log(`${id}: could not close its meeting PR ${p.pr} (${e.message.split("\n")[0]}); close it by hand if it is still open`);
      }
    } else log(`${id}: its meeting PR stays as is: ${p.pr}`);
  }
  for (const d of p ? lookup(state.rumbo, p.ids).decisiones : []) if (!d.msg && d.estado === "propuesta") d.estado = "sin publicar";
  state.done[id] = { file: p?.file ?? null, pr: p?.pr ?? null, at: new Date().toISOString(), abandoned: why };
  delete state.pending[id];
  delete state.failed[id];
  save();
  log(`${id}: given up (${why})`);
}

if (IMPORT) {
  const md = readFileSync(IMPORT, "utf8");
  const file = basename(IMPORT);
  const id = `import:${file}`;
  if (state.done[id]) throw new Error(`${file} was already imported.`);
  const title = (md.match(/^# (.+)$/m)?.[1] ?? file).trim();
  const date = md.match(/Fecha: (\d{4}-\d{2}-\d{2} \d{2}:\d{2})/)?.[1];
  const created = date ? fromChile(date) : new Date().toISOString();
  await handle({ id, title, created_at: created, summary_markdown: md }, [], () => file, { meetingFile: false });
} else {
  let fresh = [];
  await attempt("granola", "listing Granola notes", async () => {
    const folders = await all("/folders?page_size=30", "folders");
    const folder = folders.find((f) => f.name.trim().toLowerCase() === FOLDER.toLowerCase());
    if (!folder) throw new Error(`No Granola folder named "${FOLDER}" visible to this key.`);
    const notes = await all(`/notes?page_size=30&folder_id=${encodeURIComponent(folder.id)}`, "notes");
    fresh = notes.filter((n) => !n.deleted_at && !state.done[n.id]).reverse(); // oldest first
    log(`folder "${folder.name}": ${notes.length} notes, ${fresh.length} new`);
    // A half-done note that left the folder (moved or deleted) will not come back on its own.
    // A listing can miss a note (paging, a slow index), so ask Granola about each one before giving up.
    const live = new Set(notes.filter((n) => !n.deleted_at).map((n) => n.id));
    for (const id of Object.keys(state.pending)) {
      if (id.startsWith("import:") || live.has(id) || DRY) continue;
      let gone = false;
      try {
        const n = await granola(`/notes/${id}`);
        gone = Boolean(n.deleted_at) || !(n.folder_membership ?? []).some((f) => f.id === folder.id);
      } catch (e) {
        gone = e.status === 404;
        if (!gone) log(`${id}: missing from the listing but Granola did not confirm it (${e.message}); keeping it`);
      }
      if (gone) abandon(id, "salió de la carpeta", { closePr: true });
    }
  });
  for (const item of fresh) {
    const f = state.failed[item.id];
    if (f && f.tries >= GIVE_UP_MIN_TRIES && Date.now() - Date.parse(f.first_at ?? f.at ?? new Date().toISOString()) > GIVE_UP_H * 3_600_000) {
      if (!DRY) abandon(item.id, `sigue fallando tras ${GIVE_UP_H} h: ${f.error}`);
      continue;
    }
    if (f?.next_at && Date.now() < Date.parse(f.next_at)) {
      log(`${item.id}: waiting to retry after ${chile(f.next_at)} (Chile)`);
      continue;
    }
    await attempt(item.id, `note ${item.id}`, async () => {
      const note = await granola(`/notes/${item.id}`);
      if (!note.summary_markdown && !note.summary_text) {
        log(`${item.id}: Granola has not summarized it yet (meeting still on?); next pass`);
        return;
      }
      const lines = (await transcript(item.id)).map((t) => `${speaker(t)}: ${t.text}`);
      await handle(note, lines, (title) => `${chile(note.created_at).slice(0, 10)}-${slug(title)}-${note.id.slice(-6).toLowerCase()}.md`);
    });
  }
}

if (!DRY) {
  await attempt("reactions", "reading reactions", async () => {
    state.rumbo.announce = [...(state.rumbo.announce ?? []), ...(await readReactions(state.rumbo))];
    save();
    while (state.rumbo.announce.length) {
      await say(state.rumbo.announce[0]);
      state.rumbo.announce.shift();
      save();
    }
  });
  await attempt("rumbo", "publishing the rumbo", async () => {
    await publishRumbo(state.rumbo);
    save();
  });
}
