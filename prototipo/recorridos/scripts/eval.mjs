// Compares the model reading (data/lectura/) with the hand labels (data/fixtures/) and writes
// data/lectura/resultados.md. Usage: node scripts/eval.mjs
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { stateKey } from "../lib/leer.mjs";

const DATA = join(dirname(fileURLToPath(import.meta.url)), "..", "data");
const IDS = ["r1", "r2"];
const readJson = (p) => JSON.parse(readFileSync(p, "utf8"));

/** State accuracy over the labeled keys; rows the labels do not have are listed as extra. */
export function stateAccuracy(read, labels) {
  const byKey = new Map(read.map((s) => [stateKey(s), s]));
  const labelKeys = new Set(labels.map(stateKey));
  const rows = labels.map((l) => {
    const r = byKey.get(stateKey(l)) || null;
    return { key: stateKey(l), expected: l.state, read: r?.state ?? null, ok: r?.state === l.state, label: l, reading: r };
  });
  const extra = read.filter((s) => !labelKeys.has(stateKey(s)));
  return { rows, correct: rows.filter((r) => r.ok).length, total: rows.length, extra };
}

/** A change is a key present in both recorridos, seen in both, with a different state. */
export function changes(before, after) {
  const prev = new Map(before.map((s) => [stateKey(s), s]));
  const out = new Map();
  for (const s of after) {
    const p = prev.get(stateKey(s));
    if (!p || p.state === "no_visto" || s.state === "no_visto" || p.state === s.state) continue;
    out.set(stateKey(s), { from: p.state, to: s.state });
  }
  return out;
}

export function changeScores(expected, predicted) {
  const hits = [...predicted.keys()].filter((k) => expected.has(k));
  const exact = hits.filter((k) => expected.get(k).to === predicted.get(k).to);
  return {
    hits: hits.length, exact: exact.length, expected: expected.size, predicted: predicted.size,
    recall: expected.size ? hits.length / expected.size : null,
    precision: predicted.size ? hits.length / predicted.size : null,
  };
}

function callStats(id) {
  const file = join(DATA, "lectura", `llamadas.${id}.json`);
  if (!existsSync(file)) return null;
  const { calls } = readJson(file);
  const metas = calls.map((c) => (c.path === "cache" ? c.original : c)).filter(Boolean);
  const sum = (f) => metas.reduce((a, m) => a + (Number(m[f]) || 0), 0);
  return {
    calls: calls.length, fromCache: calls.filter((c) => c.path === "cache").length,
    cost: metas.some((m) => m.cost_usd != null) ? sum("cost_usd") : null,
    seconds: sum("ms") / 1000, model: [...new Set(metas.map((m) => m.model))].join(", "),
  };
}

const pct = (x) => (x == null ? "sin dato" : `${Math.round(x * 100)} %`);
const label = (s) => [s.kind, s.front_id, s.item_id || s.constraint_id].filter(Boolean).join(" · ");

function main() {
  const read = Object.fromEntries(IDS.map((id) => [id, readJson(join(DATA, "lectura", `front_states.${id}.json`))]));
  const labels = Object.fromEntries(IDS.map((id) => [id, readJson(join(DATA, "fixtures", `front_states.${id}.json`))]));
  const acc = Object.fromEntries(IDS.map((id) => [id, stateAccuracy(read[id], labels[id])]));
  const expected = changes(labels.r1, labels.r2);
  const predicted = changes(read.r1, read.r2);
  const ch = changeScores(expected, predicted);
  const stats = Object.fromEntries(IDS.map((id) => [id, callStats(id)]));

  const md = [
    "# Lectura de los recorridos: resultados",
    "",
    "Las etiquetas son el análisis de Diego L. de los dos videos, **sin confirmar con quien grabó**. Un",
    "desacuerdo puede ser error del modelo o de la etiqueta. Salida de `node scripts/eval.mjs`.",
    "",
    "## Resumen",
    "",
    "| Medida | Valor |",
    "|---|---|",
    ...IDS.map((id) => `| Acierto de estado ${id} (claves etiquetadas) | ${acc[id].correct} de ${acc[id].total} (${pct(acc[id].correct / acc[id].total)}) |`),
    `| Cambios r1 → r2: recall | ${ch.hits} de ${ch.expected} (${pct(ch.recall)}) |`,
    `| Cambios r1 → r2: precisión | ${ch.hits} de ${ch.predicted} (${pct(ch.precision)}) |`,
    `| Cambios acertados con el mismo estado final | ${ch.exact} de ${ch.expected} |`,
    ...IDS.map((id) => {
      const s = stats[id];
      if (!s) return `| Costo y tiempo ${id} | sin dato |`;
      const cost = s.cost == null ? "costo sin dato" : `USD ${s.cost.toFixed(2)}`;
      return `| Costo y tiempo del modelo ${id} | ${s.calls} llamadas (${s.model}), ${cost}, ${Math.round(s.seconds)} s |`;
    }),
    "",
    "Un cambio es una clave `(kind, frente, partida, restricción)` vista en los dos recorridos con un",
    "estado distinto; `no_visto` no cuenta como cambio. El costo y el tiempo son los de la llamada original",
    "aunque hoy la respuesta salga de la caché. Las cajas no se miden aquí: las etiquetadas son aproximadas.",
    "",
  ];
  for (const id of IDS) {
    md.push(`## Estado por clave, ${id}`, "", "| Clave | Etiqueta | Modelo | Cuadro | Lo que vio el modelo |", "|---|---|---|---|---|");
    for (const r of acc[id].rows) {
      md.push(`| ${label(r.label)} | ${r.expected} | ${r.read ?? "falta"}${r.ok ? " ✓" : " ✗"} | ${r.reading?.frame ?? "—"} | ${r.reading?.observed ?? "—"} |`);
    }
    if (acc[id].extra.length) {
      md.push("", "Filas del modelo sin etiqueta:", "");
      for (const s of acc[id].extra) md.push(`- ${label(s)}: ${s.state} (${s.frame ?? "sin cuadro"}). ${s.observed}`.trimEnd());
    }
    md.push("");
  }
  md.push("## Cambios r1 → r2", "", "| Clave | Etiqueta | Modelo |", "|---|---|---|");
  const keys = [...new Set([...expected.keys(), ...predicted.keys()])].sort();
  const fmt = (c) => (c ? `${c.from} → ${c.to}` : "sin cambio");
  for (const k of keys) md.push(`| ${k.split("|").filter((x) => x && x !== "null").join(" · ")} | ${fmt(expected.get(k))} | ${fmt(predicted.get(k))} |`);
  md.push("");

  writeFileSync(join(DATA, "lectura", "resultados.md"), md.join("\n"));
  console.log(md.slice(0, 20).join("\n"));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
