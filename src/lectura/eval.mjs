// Throwaway tests V1 (photos), V3 (free answers), V7 (causa de no cumplimiento) and the scene
// readings. Usage: node lectura/eval.mjs v1|v3|v7|escena|all [--prune]
// --prune (with all) deletes cached answers this run did not use.
import { readFileSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSeed, parseCsv } from "../store/seed.mjs";
import { CACHE_DIR, calls } from "./llm.mjs";
import { readPhoto } from "./fotos.mjs";
import { proposeCause, readMessage, readText } from "./texto.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const EVAL_DIR = join(HERE, "..", "..", "prototipo", "eval");
const EXPECTED_UPDATES = join(HERE, "..", "contrato", "ejemplos", "site_updates.json");
const RESULTS = join(HERE, "resultados.md");
const CONCURRENCY = 4;

const state = buildSeed();
const fronts = state.fronts;
const items = state.program_reference;
const csv = (name) => parseCsv(readFileSync(join(EVAL_DIR, name), "utf8"));

async function pool(rows, fn) {
  const out = new Array(rows.length);
  let next = 0;
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
    while (next < rows.length) {
      const i = next++;
      out[i] = await fn(rows[i], i);
    }
  }));
  return out;
}

async function v1() {
  const rows = csv("v1_fotos.csv");
  const results = await pool(rows, async (row) => {
    const msg = state.messages.find((m) => m.photo === row.foto);
    const author = state.actors.find((a) => a.id === msg?.from_id) || null;
    const r = await readPhoto({ file: row.foto, fronts, items, author, at: msg?.at || null });
    const expItem = row.partida_esperada === "ninguna" ? null : row.partida_esperada;
    const frontOk = r.front_id === row.frente_esperado;
    return {
      row, r, frontOk, itemOk: r.item_id === expItem,
      confidentWrong: !frontOk && !r.question,
      safe: frontOk || Boolean(r.question),
    };
  });
  const hard = results.filter((x) => x.row.dificultad === "alta");
  const lines = [
    "| Foto | Dificultad | Autor | Frente (esperado → leído) | Partida (esperada → leída) | Confianza | Pregunta | Qué se ve |",
    "|---|---|---|---|---|---|---|---|",
    ...results.map(({ row, r, frontOk, itemOk }) => {
      const msg = state.messages.find((m) => m.photo === row.foto);
      return `| ${row.foto} | ${row.dificultad} | ${msg?.from_id || "-"} | ${row.frente_esperado} → ${r.front_id} ${frontOk ? "✓" : "✗"} | ${row.partida_esperada} → ${r.item_id ?? "ninguna"} ${itemOk ? "✓" : "✗"} | ${r.confidence.toFixed(2)} | ${r.question ?? ""} | ${r.what_happened} |`;
    }),
  ];
  const frontHits = results.filter((x) => x.frontOk).length;
  const totals = {
    frente: `${frontHits}/${rows.length}`,
    partida: `${results.filter((x) => x.itemOk).length}/${rows.length}`,
    fotos_dificiles_sin_error_confiado: `${hard.filter((x) => x.safe).length}/${hard.length}`,
    errores_confiados: results.filter((x) => x.confidentWrong).map((x) => x.row.foto),
    pasa: frontHits >= 8 && hard.every((x) => x.safe),
  };
  return { name: "V1 · fotos sin texto", lines, totals };
}

// The agent's open questions for the V3 answers: one per kind of question it asks a capataz.
const V3_PENDING = [
  { finding_id: "F-cuadrilla", item_id: "P02", text: "¿Mañana vienen los 3 carpinteros a la escalera a las 08:00?" },
  { finding_id: "F-protocolo", item_id: "P07", text: "El protocolo de recepción de la canalización de la oficina 7 sigue pendiente. ¿Cuándo queda firmado?" },
  { finding_id: "F-material", item_id: "P06", text: "¿Cuándo llegan las cajas de derivación que faltan para la oficina 7?" },
];

async function v3() {
  const rows = csv("v3_respuestas.csv");
  const author = state.actors.find((a) => a.id === "A03");
  const results = await pool(rows, async (row) => {
    const updates = await readText({ text: row.texto, author, fronts, items, pending_questions: V3_PENDING, at: "2026-12-21T21:30:00Z" });
    const answers = updates.flatMap((u) => u.answers);
    const first = answers[0] || null;
    return { row, updates, first, ok: first?.intent === row.intencion_esperada };
  });
  const lines = [
    "| Id | Texto | Intención (esperada → leída) | Personas | Hora | Fecha | Roles |",
    "|---|---|---|---|---|---|---|",
    ...results.map(({ row, first, ok, updates }) =>
      `| ${row.respuesta_id} | ${row.texto} | ${row.intencion_esperada} → ${first?.intent ?? "sin respuesta"} ${ok ? "✓" : "✗"} | ${row.personas || "-"} → ${first?.people ?? "-"} | ${row.hora || "-"} → ${first?.time ?? "-"} | ${row.fecha || "-"} → ${first?.date ?? "-"} | ${updates.map((u) => u.role).join(", ")} |`),
  ];
  const hits = results.filter((x) => x.ok).length;
  return {
    name: "V3 · respuestas libres", lines,
    totals: { intencion: `${hits}/${rows.length}`, fallas: results.filter((x) => !x.ok).map((x) => x.row.respuesta_id), pasa: hits >= 18 },
  };
}

async function v7() {
  const rows = csv("v7_causas.csv");
  const results = await pool(rows, async (row) => {
    const r = await proposeCause({ item: null, evidence: [row.texto] });
    return { row, r, ok: r.category === row.categoria_esperada };
  });
  const lines = [
    "| Id | Evidencia | Causa (esperada → propuesta) | Razón |",
    "|---|---|---|---|",
    ...results.map(({ row, r, ok }) => `| ${row.causa_id} | ${row.texto} | ${row.categoria_esperada} → ${r.category} ${ok ? "✓" : "✗"} | ${r.reason} |`),
  ];
  const hits = results.filter((x) => x.ok).length;
  return {
    name: "V7 · causa de no cumplimiento", lines,
    totals: { causa: `${hits}/${rows.length}`, fallas: results.filter((x) => !x.ok).map((x) => x.row.causa_id), pasa: hits >= 10 },
  };
}

async function escena() {
  const expected = JSON.parse(readFileSync(EXPECTED_UPDATES, "utf8"));
  const read = await pool(state.messages, (message) => readMessage({ message, state }));
  const rows = state.messages.map((m, i) => {
    const got = read[i][0] || null;
    const exp = expected.find((u) => u.message_id === m.id) || null;
    const same = (k) => (exp ? got?.[k] === exp[k] : null);
    return { m, got, exp, front: same("front_id"), item: same("item_id"), role: same("role"), n: read[i].length };
  });
  const mark = (v) => (v === null ? "-" : v ? "✓" : "✗");
  const lines = [
    "| Mensaje | Entrada | Frente (ejemplo → leído) | Partida | Papel | Confianza | Pregunta | Qué pasó (leído) |",
    "|---|---|---|---|---|---|---|---|",
    ...rows.map(({ m, got, exp, front, item, role, n }) => {
      const input = [m.photo, m.text && `"${m.text}"`, m.audio && `audio: "${m.audio.transcript}"`].filter(Boolean).join(" + ");
      return `| ${m.id} | ${input} | ${exp?.front_id ?? "-"} → ${got?.front_id ?? "-"} ${mark(front)} | ${exp?.item_id ?? "-"} → ${got?.item_id ?? "-"} ${mark(item)} | ${exp?.role ?? "-"} → ${got?.role ?? "-"} ${mark(role)} | ${got ? got.confidence.toFixed(2) : "-"} | ${got?.question ?? ""} | ${got?.what_happened ?? "(sin novedad)"}${n > 1 ? ` (+${n - 1} novedades)` : ""}${got?.extra ? ` · extra ${JSON.stringify(got.extra)}` : ""} |`;
    }),
  ];
  const compared = rows.filter((r) => r.exp);
  const count = (k) => `${compared.filter((r) => r[k]).length}/${compared.length}`;
  return {
    name: "Escena · lectura de los 16 mensajes vs. src/contrato/ejemplos/site_updates.json", lines,
    totals: { mensajes_leidos: `${rows.filter((r) => r.got).length}/${rows.length}`, frente: count("front"), partida: count("item"), papel: count("role") },
  };
}

function costSummary() {
  const unique = [...new Map(calls.map((c) => [c.cacheKey, c])).values()];
  const real = unique.map((c) => (c.path === "cache" ? c.original : c)).filter((c) => c && c.ms);
  if (!real.length) return { llamadas: calls.length, nota: "sin datos de latencia" };
  const ms = real.map((c) => c.ms).sort((a, b) => a - b);
  const costs = real.map((c) => c.cost_usd).filter((x) => x != null);
  const paths = [...new Set(real.map((c) => c.path))];
  return {
    lecturas: calls.length,
    llamadas_distintas: unique.length,
    desde_cache: calls.filter((c) => c.path === "cache").length,
    camino_original: paths.join(", "),
    latencia_mediana_s: (ms[Math.floor(ms.length / 2)] / 1000).toFixed(1),
    latencia_p90_s: (ms[Math.floor(ms.length * 0.9)] / 1000).toFixed(1),
    costo_por_llamada_usd: costs.length ? (costs.reduce((a, b) => a + b, 0) / costs.length).toFixed(4) : "sin dato",
    costo_total_usd: costs.length ? costs.reduce((a, b) => a + b, 0).toFixed(3) : "sin dato",
  };
}

const TARGETS = { v1, v3, v7, escena };
const target = process.argv[2] || "all";
const names = target === "all" ? Object.keys(TARGETS) : [target];
if (!names.every((n) => TARGETS[n])) {
  console.error("Uso: node lectura/eval.mjs v1|v3|v7|escena|all [--prune]");
  process.exit(1);
}

const sections = [];
for (const n of names) {
  const s = await TARGETS[n]();
  sections.push(s);
  console.log(`\n## ${s.name}\n`);
  console.log(s.lines.join("\n"));
  console.log("\nTotales:", JSON.stringify(s.totals));
}
const cost = costSummary();
console.log("\nLlamadas al modelo:", JSON.stringify(cost));

if (target === "all") {
  const md = [
    "# Lectura: resultados de V1, V3, V7 y la escena",
    "",
    `Generado por \`node lectura/eval.mjs all\`. Modelo: Claude Sonnet 5.5. Datos de la obra Clorinda (fotos y frentes reales; personas, programa y mensajes simulados).`,
    "",
    "## Resumen",
    "",
    ...sections.map((s) => `- **${s.name}**: ${Object.entries(s.totals).map(([k, v]) => `${k} ${Array.isArray(v) ? (v.length ? v.join(", ") : "ninguna") : v}`).join(" · ")}`),
    `- **Llamadas al modelo**: ${Object.entries(cost).map(([k, v]) => `${k} ${v}`).join(" · ")}`,
    "",
    ...sections.flatMap((s) => [`## ${s.name}`, "", ...s.lines, ""]),
  ].join("\n");
  writeFileSync(RESULTS, md);
  console.log(`\nEscrito ${RESULTS}`);
  if (process.argv.includes("--prune")) {
    const used = new Set(calls.map((c) => `${c.cacheKey}.json`));
    const stale = readdirSync(CACHE_DIR).filter((f) => f.endsWith(".json") && !used.has(f));
    for (const f of stale) unlinkSync(join(CACHE_DIR, f));
    console.log(`Borradas ${stale.length} respuestas guardadas que esta corrida no usó`);
  }
}
