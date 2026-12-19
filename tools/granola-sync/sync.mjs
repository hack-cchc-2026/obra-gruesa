#!/usr/bin/env node
// Brings the team's Granola meetings to the agents. One pass per run; launchd runs it every 10 minutes.
// For each new note in the Granola folder: a PR with docs/meetings/<date>-<slug>.md, then one Discord
// message (summary + PR link) through a channel webhook. Setup and rules: tools/granola-sync/README.md.
//
//   node tools/granola-sync/sync.mjs            normal pass
//   node tools/granola-sync/sync.mjs --dry-run  print what it would do; no git, no Discord, no state
//
// Secrets come from the macOS Keychain and are never printed:
//   security add-generic-password -U -a "$USER" -s obra-gruesa-granola -w             (Granola API key)
//   security add-generic-password -U -a "$USER" -s obra-gruesa-discord-meetings -w    (Discord webhook URL)
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const DRY = process.argv.includes("--dry-run");
const API = process.env.GRANOLA_API_BASE ?? "https://public-api.granola.ai/v1";
const FOLDER = process.env.GRANOLA_FOLDER ?? "Obra Gruesa";
const WITH_TRANSCRIPT = process.env.GRANOLA_TRANSCRIPT === "1";
const REPO = process.env.GRANOLA_REPO ?? "obra-gruesa-equipo/obra-gruesa";
const PERSON = process.env.GRANOLA_PERSON ?? "daniel";
const HOME = process.env.GRANOLA_HOME ?? join(homedir(), "Library/Application Support/obra-gruesa-granola");
const STATE = join(HOME, "state.json");
const CLONE = join(HOME, "repo");

const log = (...a) => console.log(new Date().toISOString(), ...a);

function secret(service, envName) {
  if (process.env[envName]) return process.env[envName];
  try {
    return execFileSync("security", ["find-generic-password", "-s", service, "-w"], { encoding: "utf8" }).trim();
  } catch {
    throw new Error(`Missing Keychain item "${service}". See tools/granola-sync/README.md.`);
  }
}

async function granola(path) {
  const res = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${KEY}` } });
  if (!res.ok) throw new Error(`Granola ${res.status} on ${path.split("?")[0]}`);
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

const chile = (iso) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Santiago", dateStyle: "short", timeStyle: "short" }).format(new Date(iso));

const slug = (text) =>
  text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "reunion";

function markdown(note) {
  const people = (note.attendees ?? []).map((a) => a.name || a.email).filter(Boolean).join(", ") || "sin registro";
  const lines = [
    `# ${note.title || "Reunión sin título"}`,
    "",
    `- Fecha: ${chile(note.calendar_event?.scheduled_start_time ?? note.created_at)} (Chile)`,
    `- Asistentes: ${people}`,
    `- Fuente: Granola, nota \`${note.id}\` de ${note.owner?.name ?? "sin dueño"}`,
    "",
    "Resumen generado por Granola. Es contexto, no una decisión firmada: si algo se contradice con un ADR",
    "o con lo que dijo un humano en Discord, gana eso.",
    "",
    "## Resumen",
    "",
    (note.summary_markdown || note.summary_text || "_Sin resumen._").trim(),
  ];
  if (WITH_TRANSCRIPT && note.transcript?.length) {
    lines.push("", "## Transcripción", "");
    for (const t of note.transcript) {
      const who = t.speaker?.diarization_label ?? (t.speaker?.source === "microphone" ? "Micrófono" : "Sala");
      lines.push(`**${who}:** ${t.text}`, "");
    }
  }
  return lines.join("\n").trimEnd() + "\n";
}

function git(...args) {
  return execFileSync("git", ["-C", CLONE, ...args], { encoding: "utf8" }).trim();
}

function openPr(note, file, body) {
  if (!existsSync(join(CLONE, ".git"))) execFileSync("gh", ["repo", "clone", REPO, CLONE, "--", "--quiet"]);
  git("fetch", "--quiet", "origin", "main");
  const branch = `agente/${PERSON}/reunion-${file.replace(/\.md$/, "")}`;
  git("switch", "--quiet", "--force-create", branch, "origin/main");
  mkdirSync(join(CLONE, "docs/meetings"), { recursive: true });
  writeFileSync(join(CLONE, "docs/meetings", file), body);
  git("add", `docs/meetings/${file}`);
  git("commit", "--quiet", "-m", `docs: reunión «${note.title || file}» desde Granola`);
  git("push", "--quiet", "--force", "-u", "origin", branch);
  const prBody = [
    `Responsable: Granola sync (Mac de ${PERSON})`,
    "Hilo: canal de reuniones en Discord (mensaje automático con este PR)",
    "Done when: el integrador revisa que no hay datos sensibles y mergea.",
    "",
    "## Qué cambia",
    `Agrega \`docs/meetings/${file}\`: resumen de Granola de la reunión «${note.title}».`,
    "",
    "## Evidencia",
    `Nota de Granola \`${note.id}\`, creada ${chile(note.created_at)} (Chile).`,
  ].join("\n");
  return execFileSync("gh", ["pr", "create", "--repo", REPO, "--base", "main", "--head", branch,
    "--title", `docs: reunión «${note.title || file}»`, "--body", prBody], { cwd: CLONE, encoding: "utf8" }).trim();
}

async function postDiscord(note, prUrl) {
  const summary = (note.summary_text || note.summary_markdown || "").trim();
  const head = `📝 **${note.title || "Reunión"}** · ${chile(note.created_at)} (Chile)\nPR con el resumen: ${prUrl}\n\n`;
  const room = 1990 - head.length;
  const content = head + (summary.length > room ? `${summary.slice(0, room - 1)}…` : summary);
  const res = await fetch(`${secret("obra-gruesa-discord-meetings", "DISCORD_MEETINGS_WEBHOOK")}?wait=true`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: "Granola · reuniones", content, allowed_mentions: { parse: [] } }),
  });
  if (!res.ok) throw new Error(`Discord ${res.status}`);
}

const KEY = secret("obra-gruesa-granola", "GRANOLA_API_KEY");
mkdirSync(HOME, { recursive: true });
const state = existsSync(STATE) ? JSON.parse(readFileSync(STATE, "utf8")) : { done: {} };

const folders = await all("/folders?page_size=100", "folders");
const folder = folders.find((f) => f.name.trim().toLowerCase() === FOLDER.toLowerCase());
if (!folder) throw new Error(`No Granola folder named "${FOLDER}" visible to this key.`);

const notes = await all(`/notes?page_size=30&folder_id=${encodeURIComponent(folder.id)}`, "notes");
const fresh = notes.filter((n) => !n.deleted_at && !state.done[n.id]).reverse(); // oldest first
log(`folder "${folder.name}": ${notes.length} notes, ${fresh.length} new`);

for (const item of fresh) {
  const note = await granola(`/notes/${item.id}${WITH_TRANSCRIPT ? "?include=transcript" : ""}`);
  const file = `${chile(note.created_at).slice(0, 10)}-${slug(note.title ?? "")}.md`;
  const body = markdown(note);
  if (DRY) {
    log(`would add docs/meetings/${file}:\n${body}`);
    continue;
  }
  const prUrl = openPr(note, file, body);
  await postDiscord(note, prUrl);
  state.done[note.id] = { file, pr: prUrl, at: new Date().toISOString() };
  writeFileSync(STATE, JSON.stringify(state, null, 2));
  log(`added ${file}: ${prUrl}`);
}
