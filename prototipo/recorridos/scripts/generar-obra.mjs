// Builds data/obra.json from the simulated Clorinda CSVs in prototipo/datos/, plus the changes this
// prototype needs (listed in VARIANT and in SPEC.md, "Datos"). Re-run: node scripts/generar-obra.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const DATOS = join(HERE, "..", "..", "datos");

function parseCsv(text) {
  const [head, ...rows] = text.trim().split(/\r?\n/).map((l) => l.split(","));
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""])));
}
const csv = (n) => parseCsv(readFileSync(join(DATOS, n), "utf8"));

// The two real videos show the stair cladding still on in recorrido 1 and removed in recorrido 2,
// so P01 ends today in this prototype. P14 is added: recorrido 2 shows the entrance still protected.
const VARIANT = {
  items: { P01: { end: "2026-12-21", blocks_access: false }, P02: { blocks_access: true } },
  depends_on: { P02: ["P01"], P07: ["P06"], P12: ["P02"] },
  extra_items: [
    { id: "P14", name: "Retiro de protección y limpieza acceso 1er piso", front_id: "F01", specialty: "Aseo",
      responsible_id: "A09", start: "2026-12-18", end: "2026-12-21", crew_size: 1, depends_on: [], blocks_access: false, reported_progress: 100 },
  ],
  // Avance informado en el gestor del programa (simulado): lo que el capataz o la OT declaró antes del
  // recorrido de hoy. El prototipo lo contrasta con lo visto (Diego F., 19 dic: "el avance debería
  // medirse a partir de la Gantt o el gestor de avances del proyecto").
  reported_progress: { P01: 100, P03: 30, P04: 30, P06: 90, P11: 0, P14: 100, P02: 0, P05: 0, P07: 0 },
  // Floor-2 fronts of the house are reached only through the stair (F03: "único acceso al 2º piso").
  // Oficina 7 (F09) is in the office lot, a separate building on the plan, so it does not depend on F03.
  access_via: { F04: "F03", F05: "F03", F06: "F03", F07: "F03", F08: "F03" },
};

const fronts = csv("frentes.csv").map((f) => ({
  id: f.frente_id, name: f.nombre, floor: f.piso, description: f.descripcion,
  access_via: VARIANT.access_via[f.frente_id] ?? null,
}));
const actors = csv("actores_simulado.csv").map((a) => ({
  id: a.actor_id, name: a.nombre, role: a.rol, specialty: a.especialidad || null, company: a.empresa,
}));
const items = csv("programa_lookahead_simulado.csv").map((p) => ({
  id: p.partida_id, name: p.nombre, front_id: p.frente_id, specialty: p.especialidad,
  responsible_id: p.responsable_id, start: p.inicio, end: p.fin, crew_size: Number(p.personas),
  depends_on: VARIANT.depends_on[p.partida_id] ?? [], blocks_access: false,
  reported_progress: VARIANT.reported_progress[p.partida_id] ?? null,
  ...(VARIANT.items[p.partida_id] ?? {}),
}));
items.push(...VARIANT.extra_items);
const constraints = csv("restricciones_simulado.csv").map((r) => ({
  id: r.restriccion_id, item_id: r.partida_id, category: r.categoria, description: r.descripcion,
  owner_id: r.responsable_id, needed_by: r.fecha_necesaria, status: r.estado,
}));
const commitments = csv("plan_semanal_simulado.csv").map((k) => ({
  id: k.compromiso_id, item_id: k.partida_id, date: k.fecha, crew_size: Number(k.personas), start_time: k.hora_inicio,
}));

const obra = {
  name: "Obra Clorinda", subtitle: "Remodelación, terminaciones",
  labels: { program: "Programa simulado para la demo", dates: "Fechas de la demo" },
  today: "2026-12-21", tomorrow: "2026-12-22",
  fronts, actors, items, constraints, commitments,
};
writeFileSync(join(HERE, "..", "data", "obra.json"), JSON.stringify(obra, null, 2) + "\n");
console.log(`obra.json: ${fronts.length} frentes, ${items.length} partidas, ${constraints.length} restricciones`);
