#!/usr/bin/env node
// Brings the team's Granola conversations to the agents. One pass per run; launchd runs it every 10 minutes.
// For each new note in the Granola folder:
//   1. Claude (headless, `claude -p`) reads the transcript and pulls out decisions, ideas, learnings,
//      questions and tasks (prompt: clasificar.md);
//   2. a PR adds docs/meetings/<date>-<slug>.md;
//   3. #reuniones gets a summary, plus one message per decision that humans confirm with ✅ or reject with ❌.
// Every pass also reads those reactions and rebuilds docs/RUMBO.md: pushed to the rolling branch
// agente/<persona>/rumbo (with its own PR) and mirrored in a pinned message in #reuniones.
// Setup and rules: tools/granola-sync/README.md.
//
//   node sync.mjs                    normal pass
//   node sync.mjs --dry-run          classify and print; no git, no Discord, no state
//   node sync.mjs --import <file.md> classify a meeting file that is already in the repo (no meeting PR)
//
// Secrets come from the macOS Keychain and are never printed:
//   obra-gruesa-granola (Granola API key), obra-gruesa-discord-meetings (webhook URL),
//   obra-gruesa-discord-bot (bot token: reads reactions, pins the rumbo).
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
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
const MODEL = process.env.GRANOLA_MODEL ?? "opus";
const HOME = process.env.GRANOLA_HOME ?? join(homedir(), "Library/Application Support/obra-gruesa-granola");
const STATE = join(HOME, "state.json");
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

const slug = (text) =>
  text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "reunion";

// ---------- Claude ----------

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
  for (const k of ["decisiones", "ideas", "aprendizajes", "preguntas", "preguntas_respondidas", "tareas"]) c[k] = Array.isArray(c[k]) ? c[k] : [];
  return c;
}

// ---------- State: decisions, ideas, questions ----------

function emptyRumbo() {
  return { seq: { D: 0, I: 0, P: 0 }, decisiones: [], ideas: [], preguntas: [], aprendizajes: [], pin: null, rendered: "" };
}

const nextId = (r, k) => `${k}-${String(++r.seq[k]).padStart(3, "0")}`;

// Adds one classified conversation to the rumbo. Decisions start as "propuesta"; reactions decide the rest.
function absorb(r, c, reunion) {
  const out = { decisiones: [], ideas: [], preguntas: [] };
  for (const d of c.decisiones) {
    const item = { id: nextId(r, "D"), texto: d.texto, cita: d.cita ?? "", reemplaza: d.reemplaza ?? [], cierra: d.cierra ?? [], reunion, estado: "propuesta", msg: null };
    r.decisiones.push(item);
    out.decisiones.push(item);
  }
  for (const i of c.ideas) {
    const item = { id: nextId(r, "I"), texto: i.texto, cita: i.cita ?? "", reunion };
    r.ideas.push(item);
    out.ideas.push(item);
  }
  for (const p of c.preguntas) {
    const item = { id: nextId(r, "P"), texto: p.texto, reunion };
    r.preguntas.push(item);
    out.preguntas.push(item);
  }
  for (const id of c.preguntas_respondidas) {
    const p = r.preguntas.find((x) => x.id === id);
    if (p && !p.respondida) p.respondida = reunion;
  }
  for (const a of c.aprendizajes) r.aprendizajes.push({ ...a, reunion });
  return out;
}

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
      ...r.decisiones.filter((d) => d.estado === "rechazada").map((d) => `${d.id} (rechazada): ${d.texto}`),
      ...vigentes.filter((d) => replacedBy.has(d.id)).map((d) => `${d.id} (reemplazada por ${replacedBy.get(d.id)}): ${d.texto}`),
      ...r.ideas.filter((i) => closedBy.has(i.id)).map((i) => `${i.id} (cerrada por ${closedBy.get(i.id)}): ${i.texto}`),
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
    "Solo las **decisiones vigentes** orientan el producto: un humano del equipo las confirmó con ✅ en",
    "#reuniones. Las propuestas, ideas, preguntas y aprendizajes son contexto, no órdenes.",
    "",
    "## Decisiones vigentes",
    "",
    ...list(v.vigentes, (d) => `- **${d.id}** ${d.texto}${from(d)}`),
    "",
    "## Decisiones propuestas (esperan ✅ o ❌ en #reuniones)",
    "",
    ...list(v.propuestas, (d) => `- **${d.id}** ${d.texto}${d.estado === "en disputa" ? " **(en disputa: hay ✅ y ❌)**" : ""}${from(d)}`),
    "",
    "## Ideas vivas",
    "",
    ...list(v.ideas, (i) => `- **${i.id}** ${i.texto}${from(i)}`),
    "",
    "## Preguntas abiertas",
    "",
    ...list(v.preguntas, (p) => `- **${p.id}** ${p.texto}${from(p)}`),
    "",
    "## Aprendizajes (los 15 más recientes)",
    "",
    ...list(r.aprendizajes.slice(-15).reverse(), (a) => `- ${a.hecho === false ? "(opinión) " : ""}${a.texto} — ${a.fuente || "sin fuente"}${from(a)}`),
    "",
    "## Descartado o reemplazado",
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
      ...(v.vigentes.length ? [...v.vigentes.slice(0, nv).map((d) => `• **${d.id}** ${d.texto}`), ...more(v.vigentes.length - nv)] : ["• ninguna todavía"]),
      "",
      "**Propuestas (reacciona ✅ o ❌ en su mensaje):**",
      ...(v.propuestas.length ? [...v.propuestas.slice(0, np).map((d) => `• **${d.id}** ${d.texto}`), ...more(v.propuestas.length - np)] : ["• ninguna"]),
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

function meetingMarkdown(note, c, added, lines) {
  const people = (note.attendees ?? []).map((a) => a.name || a.email).filter(Boolean).join(", ") || "sin registro";
  const out = [
    `# ${note.title || "Reunión sin título"}`,
    "",
    `- Fecha: ${chile(note.calendar_event?.scheduled_start_time ?? note.created_at)} (Chile)`,
    `- Asistentes: ${people}`,
    `- Fuente: Granola, nota \`${note.id}\` de ${note.owner?.name ?? "sin dueño"}`,
    "",
    "Clasificado por Claude desde la transcripción y resumido por Granola. Es contexto, no una decisión firmada:",
    "una decisión vale solo cuando un humano la confirma con ✅ en #reuniones (ver `docs/RUMBO.md`).",
  ];
  if (c) {
    out.push("", "## Lo que salió", "", c.resumen ?? "");
    const sec = (title, items, f) => items.length && out.push("", `### ${title}`, "", ...items.map(f));
    sec("Decisiones propuestas", added.decisiones, (d) => `- **${d.id}** ${d.texto}${d.cita ? `\n  > ${d.cita}` : ""}`);
    sec("Ideas", added.ideas, (i) => `- **${i.id}** ${i.texto}`);
    sec("Aprendizajes", c.aprendizajes, (a) => `- ${a.hecho === false ? "(opinión) " : ""}${a.texto} — ${a.fuente || "sin fuente"}${a.cita ? `\n  > ${a.cita}` : ""}`);
    sec("Preguntas abiertas", added.preguntas, (p) => `- **${p.id}** ${p.texto}`);
    sec("Tareas", c.tareas, (t) => `- ${t.texto}${t.responsable ? ` (${t.responsable})` : ""}`);
  }
  out.push("", "## Resumen de Granola", "", (note.summary_markdown || note.summary_text || "_Sin resumen._").trim());
  if (WITH_TRANSCRIPT && lines.length) out.push("", "## Transcripción", "", ...lines.map((l) => `${l}\n`));
  return out.join("\n").trimEnd() + "\n";
}

// ---------- git / GitHub ----------

function git(...a) {
  return execFileSync("git", ["-C", CLONE, ...a], { encoding: "utf8" }).trim();
}

function freshBranch(branch) {
  if (!existsSync(join(CLONE, ".git"))) execFileSync("gh", ["repo", "clone", REPO, CLONE, "--", "--quiet"]);
  git("fetch", "--quiet", "origin", "main");
  git("switch", "--quiet", "--force-create", branch, "origin/main");
}

function openPr(branch, title, body) {
  const open = execFileSync("gh", ["pr", "list", "--repo", REPO, "--head", branch, "--state", "open", "--json", "url", "--jq", ".[0].url // \"\""], { encoding: "utf8" }).trim();
  if (open) return open;
  return execFileSync("gh", ["pr", "create", "--repo", REPO, "--base", "main", "--head", branch, "--title", title, "--body", body], { cwd: CLONE, encoding: "utf8" }).trim();
}

const prBody = (what, evidence) =>
  [
    `Responsable: Granola sync (Mac de ${PERSON})`,
    "Hilo: canal #reuniones en Discord (mensajes automáticos con este PR)",
    "Done when: el integrador revisa que no hay datos sensibles y mergea.",
    "",
    "## Qué cambia",
    what,
    "",
    "## Evidencia",
    evidence,
  ].join("\n");

function meetingPr(note, file, body) {
  const branch = `agente/${PERSON}/reunion-${file.replace(/\.md$/, "")}`;
  freshBranch(branch);
  mkdirSync(join(CLONE, "docs/meetings"), { recursive: true });
  writeFileSync(join(CLONE, "docs/meetings", file), body);
  git("add", `docs/meetings/${file}`);
  git("commit", "--quiet", "-m", `docs: reunión «${note.title || file}» desde Granola`);
  git("push", "--quiet", "--force", "-u", "origin", branch);
  return openPr(branch, `docs: reunión «${note.title || file}»`,
    prBody(`Agrega \`docs/meetings/${file}\`: conversación «${note.title}» clasificada (decisiones propuestas, ideas, aprendizajes, preguntas) y resumen de Granola.`,
      `Nota de Granola \`${note.id}\`, creada ${chile(note.created_at)} (Chile).`));
}

function rumboPr(md) {
  freshBranch(RUMBO_BRANCH);
  writeFileSync(join(CLONE, "docs/RUMBO.md"), md);
  git("add", "docs/RUMBO.md");
  git("commit", "--quiet", "-m", "docs: rumbo del equipo actualizado desde #reuniones");
  git("push", "--quiet", "--force", "-u", "origin", RUMBO_BRANCH);
  return openPr(RUMBO_BRANCH, "docs: rumbo del equipo (se actualiza solo)",
    prBody("Actualiza `docs/RUMBO.md`. La rama se reescribe sola sobre `main` cada vez que cambia el rumbo; los agentes la leen antes de que se mergee.",
      "Generado desde el estado del sync y las reacciones ✅/❌ en #reuniones."));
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
    if (!res.ok) throw new Error(`Discord ${res.status} on ${method} ${new URL(url).pathname.replace(/\/[\w-]{30,}/g, "/…").replace(/\d{15,}/g, ":id")}`);
    return res.status === 204 ? null : res.json();
  }
  throw new Error("Discord rate limit");
}

const HOOK = () => secret("obra-gruesa-discord-meetings", "DISCORD_MEETINGS_WEBHOOK");
const BOT = () => `Bot ${secret("obra-gruesa-discord-bot", "DISCORD_BOT_TOKEN")}`;
const api = (path) => `https://discord.com/api/v10${path}`;
const say = (content) => discord("POST", `${HOOK()}?wait=true`, { username: "Granola · reuniones", content: content.slice(0, 2000), allowed_mentions: { parse: [] } });

async function humans(channel, msg, emoji) {
  const users = await discord("GET", api(`/channels/${channel}/messages/${msg}/reactions/${encodeURIComponent(emoji)}?limit=100`), null, BOT());
  return users.filter((u) => !u.bot).map((u) => u.global_name || u.username);
}

// Sends lines as few Discord messages as possible (2000 chars each), never cutting a line in half.
async function sayAll(lines) {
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
  const sent = [];
  for (const chunk of chunks) sent.push(await say(chunk));
  return sent;
}

function conversationLines(title, when, prUrl, c, added) {
  const lines = [`📝 **${title}** · ${when} (Chile)`];
  if (prUrl) lines.push(`PR: ${prUrl}`);
  lines.push("", (c.resumen ?? "").trim());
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

async function postConversation(note, prUrl, c, added) {
  const when = chile(note.created_at);
  const title = note.title || "Reunión";
  if (!c) return sayAll([`📝 **${title}** · ${when} (Chile)`, ...(prUrl ? [`PR: ${prUrl}`] : []), "", (note.summary_text || note.summary_markdown || "").trim()]);
  const sent = await sayAll(conversationLines(title, when, prUrl, c, added));
  for (const d of added.decisiones) {
    const m = await say(`🧭 **${d.id} · propuesta** — ${d.texto}${d.cita ? `\n> ${d.cita}` : ""}\nReacciona ${YES} para hacerla vigente o ${NO} para descartarla.`);
    d.msg = m.id;
    d.channel = m.channel_id;
    for (const e of [YES, NO]) {
      await discord("PUT", api(`/channels/${m.channel_id}/messages/${m.id}/reactions/${encodeURIComponent(e)}/@me`), null, BOT()).catch((err) => log(`reaction: ${err.message}`));
    }
  }
  return sent;
}

// Reads ✅/❌ from humans on every decision message and updates its state. Returns announcements.
async function readReactions(r) {
  const news = [];
  for (const d of r.decisiones) {
    if (!d.msg) continue;
    const yes = await humans(d.channel, d.msg, YES);
    const no = await humans(d.channel, d.msg, NO);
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
    await discord("PATCH", `${HOOK()}/messages/${r.pin.id}`, { content: short, allowed_mentions: { parse: [] } });
  } else {
    const m = await say(short);
    r.pin = { id: m.id, channel: m.channel_id };
    await discord("PUT", api(`/channels/${m.channel_id}/pins/${m.id}`), null, BOT()).catch((err) => log(`pin: ${err.message}`));
  }
  r.rendered = body;
  log(`rumbo updated: ${pr}`);
}

// ---------- Main ----------

mkdirSync(HOME, { recursive: true });
const state = existsSync(STATE) ? JSON.parse(readFileSync(STATE, "utf8")) : { done: {} };
state.rumbo ??= emptyRumbo();
const save = () => !DRY && writeFileSync(STATE, JSON.stringify(state, null, 2));

async function handle(note, lines, file, { meetingFile = true } = {}) {
  const when = chile(note.calendar_event?.scheduled_start_time ?? note.created_at);
  const text = lines.length ? lines.join("\n") : (note.summary_markdown || note.summary_text || "").trim();
  let c = null;
  try {
    c = text ? classify(note.title || file, when, text, rumboMarkdown(state.rumbo)) : null;
  } catch (e) {
    log(`classify failed for ${file}, publishing without it: ${e.message}`);
  }
  const added = c ? absorb(state.rumbo, c, file) : { decisiones: [], ideas: [], preguntas: [] };
  const body = meetingMarkdown(note, c, added, lines);
  if (DRY) {
    log(`would add docs/meetings/${file}:\n${body}`);
    return;
  }
  const prUrl = meetingFile ? meetingPr(note, file, body) : null;
  await postConversation(note, prUrl, c, added);
  state.done[note.id] = { file, pr: prUrl, at: new Date().toISOString(), c, added: added && { decisiones: added.decisiones.map((d) => d.id), ideas: added.ideas.map((i) => i.id), preguntas: added.preguntas.map((p) => p.id) } };
  save();
  log(`added ${file}: ${prUrl ?? "(import)"}`);
}

if (IMPORT) {
  const md = readFileSync(IMPORT, "utf8");
  const file = basename(IMPORT);
  const id = `import:${file}`;
  if (state.done[id]) throw new Error(`${file} was already imported.`);
  const title = (md.match(/^# (.+)$/m)?.[1] ?? file).trim();
  const date = md.match(/Fecha: (\d{4}-\d{2}-\d{2} \d{2}:\d{2})/)?.[1];
  const created = date ? new Date(`${date.replace(" ", "T")}:00-03:00`).toISOString() : new Date().toISOString();
  await handle({ id, title, created_at: created, summary_markdown: md }, [], file, { meetingFile: false });
} else {
  const folders = await all("/folders?page_size=30", "folders");
  const folder = folders.find((f) => f.name.trim().toLowerCase() === FOLDER.toLowerCase());
  if (!folder) throw new Error(`No Granola folder named "${FOLDER}" visible to this key.`);
  const notes = await all(`/notes?page_size=30&folder_id=${encodeURIComponent(folder.id)}`, "notes");
  const fresh = notes.filter((n) => !n.deleted_at && !state.done[n.id]).reverse(); // oldest first
  log(`folder "${folder.name}": ${notes.length} notes, ${fresh.length} new`);
  for (const item of fresh) {
    const note = await granola(`/notes/${item.id}`);
    const lines = (await transcript(item.id)).map((t) => `${speaker(t)}: ${t.text}`);
    await handle(note, lines, `${chile(note.created_at).slice(0, 10)}-${slug(note.title ?? "")}.md`);
  }
}

if (!DRY) {
  const news = await readReactions(state.rumbo);
  for (const n of news) await say(n);
  save();
  await publishRumbo(state.rumbo);
  save();
}
