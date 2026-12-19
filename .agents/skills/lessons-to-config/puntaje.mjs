#!/usr/bin/env node
// Estimated puntaje of the lesson cards on a git ref, to decide when to run phase 1.
//
//   node .agents/skills/lessons-to-config/puntaje.mjs [--ref origin/main] [--desde <sha>]
//
// Prints JSON: {ref, desde, total, nuevo, cartas: [{path, gravedad, ocurrencias, nuevas}]}.
// puntaje = gravedad × ocurrencias, with the gravedad the card's author estimated (`gravedad:` in the
// frontmatter; 2 when missing). `nuevo` counts only Ocurrencias lines added since `--desde`
// (all of them without it).
// Phase 1 recomputes gravedad itself; this number only says whether a run is due.
import { execFileSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

const LEVELS = { critica: 10, crítica: 10, alta: 4, media: 2, baja: 1 };
const DEFAULT_GRAVEDAD = 2;

export function gravedad(card) {
  const fm = card.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
  const value = fm.match(/^gravedad:\s*(.+?)\s*$/m)?.[1]?.toLowerCase();
  if (!value) return DEFAULT_GRAVEDAD;
  if (value in LEVELS) return LEVELS[value];
  const n = Number(value.match(/\d+/)?.[0]);
  return [10, 4, 2, 1].includes(n) ? n : DEFAULT_GRAVEDAD;
}

export function ocurrencias(card) {
  const section = card.split(/^## /m).find((s) => /^Ocurrencias\s*$/m.test(s.split("\n")[0]));
  if (section === undefined) return 1;
  return section.split("\n").filter((l) => /^- \S/.test(l)).length;
}

export function score(cardsNow, cardsBefore = null) {
  const cartas = Object.entries(cardsNow).map(([path, text]) => {
    const g = gravedad(text);
    const o = ocurrencias(text);
    const before = cardsBefore ? (path in cardsBefore ? ocurrencias(cardsBefore[path]) : 0) : 0;
    return { path, gravedad: g, ocurrencias: o, nuevas: Math.max(0, o - before) };
  });
  return {
    total: cartas.reduce((s, c) => s + c.gravedad * c.ocurrencias, 0),
    nuevo: cartas.reduce((s, c) => s + c.gravedad * c.nuevas, 0),
    cartas,
  };
}

const git = (...a) => execFileSync("git", a, { encoding: "utf8" });

export function isCard(path) {
  return /^docs\/lessons\/\d{4}-\d{2}-\d{2}-[^/]+\.md$/.test(path);
}

function cardsAt(ref) {
  const paths = git("ls-tree", "--name-only", ref, "docs/lessons/").split("\n").filter(isCard);
  return Object.fromEntries(paths.map((p) => [p, git("show", `${ref}:${p}`)]));
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
  const ref = arg("--ref") ?? "origin/main";
  const desde = arg("--desde");
  const result = score(cardsAt(ref), desde ? cardsAt(desde) : null);
  console.log(JSON.stringify({ ref, desde, ...result }, null, 2));
}
