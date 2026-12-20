// Writes the golden example rows of the Clorinda scene to contrato/ejemplos/. Every piece can build
// and test against these files before the piece that produces them exists.
import { writeFileSync } from "node:fs";
import { buildSeed } from "../store/seed.mjs";

const seed = buildSeed();
const out = (name, rows) => writeFileSync(new URL(`./ejemplos/${name}.json`, import.meta.url), JSON.stringify(rows, null, 2) + "\n");

// Expected reading of each group message (photo labels from prototipo/eval/v1_fotos.csv).
const READ = {
  M01: { front_id: "F03", item_id: "P01", role: "avance", what_happened: "Retiro del revestimiento de la escalera en curso", confidence: 0.8 },
  M02: { front_id: "F02", item_id: null, role: "contexto", what_happened: "Acopio de materiales en el patio", confidence: 0.7, useful: false },
  M03: { front_id: "F07", item_id: null, role: "contexto", what_happened: "Dormitorio 2 sin trabajos visibles", confidence: 0.5, useful: false },
  M04: { front_id: "F02", item_id: "P02", role: "material", what_happened: "Llegó la madera para el revestimiento de la escalera", confidence: 0.95 },
  M05: { front_id: "F03", item_id: "P01", role: "avance", what_happened: "Escalera sin revestimiento antiguo: retiro terminado", confidence: 0.85 },
  M06: { front_id: "F01", item_id: null, role: "contexto", what_happened: "Acceso del primer piso, sin trabajos en curso", confidence: 0.75, useful: false },
  M07: { front_id: null, item_id: null, role: "contexto", what_happened: "Saludo en el grupo", confidence: 1, useful: false },
  M08: { front_id: "F07", item_id: "P05", role: "avance", what_happened: "Dormitorio 2 con aseo grueso; falta el aseo final", confidence: 0.55, question: "¿La foto de las 12:10 es del dormitorio 2? ¿Ya partió el aseo final?" },
  M09: { front_id: "F05", item_id: "P03", role: "avance", what_happened: "Puertas del hall del 2º piso con primera mano de pintura", confidence: 0.8 },
  M10: { front_id: "F04", item_id: "P11", role: "avance", what_happened: "Pasarela con la protección del piso de vidrio todavía puesta", confidence: 0.75 },
  M11: { front_id: "F09", item_id: "P06", role: "problema", what_happened: "Canalización de la oficina 7 sin terminar: faltaron cajas de derivación", confidence: 0.95 },
  M12: { front_id: "F05", item_id: "P03", role: "avance", what_happened: "Puertas del hall con primera mano; mañana la segunda", confidence: 0.95 },
  M13: { front_id: "F06", item_id: null, role: "contexto", what_happened: "Recorrido del jefe de obra por el dormitorio 1", confidence: 0.6, useful: false },
  M14: { front_id: "F08", item_id: null, role: "contexto", what_happened: "Recorrido del jefe de obra por el dormitorio 3", confidence: 0.6, useful: false },
  M15: { front_id: "F05", item_id: null, role: "contexto", what_happened: "Recorrido del jefe de obra por el hall del 2º piso", confidence: 0.6, useful: false },
  M16: { front_id: "F05", item_id: "P03", role: "adicional", what_happened: "Pintura volvió a lijar las puertas del hall porque el dueño pidió otro color después de la primera mano", confidence: 0.85, extra: { people: 2, hours: 4.5, hh: 9 } },
};

const updates = seed.messages.map((m) => {
  const r = READ[m.id];
  return {
    id: `U-${m.id}`, source: m.audio ? "audio" : "whatsapp", source_kind: m.photo ? "seen" : m.audio ? "heard" : "entered",
    front_id: r.front_id, item_id: r.item_id, role: r.role, what_happened: r.what_happened,
    useful_for_decisions: r.useful !== false, author_id: m.from_id, occurred_at: m.at, received_at: m.at,
    message_id: m.id, raw: { text: m.text || undefined, photo: m.photo || undefined, audio: m.audio ? m.audio.transcript : undefined },
    confidence: r.confidence, question: r.question || null, extra: r.extra || null,
  };
});
out("site_updates", updates);

// Expected inferred programa: the reference programa, with seen progress at 18:15 on the 21st.
const SEEN = { P01: 100, P02: 0, P03: 50, P04: null, P05: 0, P06: 70, P07: 0, P11: 0 };
const items = seed.program_reference.map((p) => ({
  id: p.id, name: p.name, front_id: p.front_id, specialty: p.specialty, foreman_id: p.foreman_id,
  start: p.start, end: p.end, crew_size: p.crew_size,
  seen_progress: p.id in SEEN ? SEEN[p.id] : 0, source: "inferido",
  confidence: ["P08", "P09", "P10", "P12", "P13"].includes(p.id) ? 0.4 : 0.75,
  evidence_update_ids: updates.filter((u) => u.item_id === p.id).map((u) => u.id), moved_from: null,
}));
out("program_items", items);

const at = (hhmm) => `2026-12-21T${String(Number(hhmm.slice(0, 2)) + 3).padStart(2, "0")}:${hhmm.slice(3)}:00Z`;
const findings = [
  {
    id: "F-oficina7", type: "frente_no_listo", severity: 1, item_id: "P07", front_id: "F09",
    title: "Mañana la tabiquería cerraría la oficina 7 sobre una canalización sin recibir",
    detail: "Tabiquería, segunda cara · Oficina 7 · mañana 08:00 · Tabiques Sur",
    evidence: [
      { kind: "mensaje", text: "Jorge Muñoz, 16:45: \"no alcanzamos a terminar la canalización, faltaron cajas\"", ref: "U-M11" },
      { kind: "restriccion", text: "Protocolo de recepción de la canalización: pendiente, vencía hoy", ref: "R07" },
    ],
    state: "persiguiendo", actions: [{ at: at("18:16"), text: "Le escribí a Jorge Muñoz preguntando a qué hora queda lista la canalización." }],
    proposal: null, decision: null, created_at: at("18:16"),
  },
  {
    id: "F-escalera", type: "cuadrilla_incompleta", severity: 2, item_id: "P02", front_id: "F03",
    title: "Mañana llega 1 de 3 carpinteros a la escalera",
    detail: "Revestimiento con madera nueva · Escalera · mañana 08:00 · Maderas del Valle",
    evidence: [
      { kind: "tarja", text: "Tarja del martes: Hugo Castro con licencia, Iván Torres trasladado de obra", ref: "T02,T03" },
      { kind: "restriccion", text: "La restricción \"cuadrilla de 3 confirmada\" figura liberada desde el 17", ref: "R03" },
    ],
    state: "persiguiendo", actions: [{ at: at("18:16"), text: "Le pregunté a Luis Pérez si consigue 2 carpinteros para mañana." }],
    proposal: null, decision: null, created_at: at("18:16"),
  },
  {
    id: "F-focos", type: "sin_reporte", severity: 3, item_id: "P04", front_id: "F05",
    title: "Los focos del hall no tienen ningún reporte hoy y el programa los cierra mañana",
    detail: "Focos empotrados · Hall 2º piso · Eléctrica Andes",
    evidence: [{ kind: "programa", text: "Ninguna foto ni mensaje de la partida desde que empezó", ref: "P04" }],
    state: "persiguiendo", actions: [{ at: at("18:16"), text: "Lo pregunto a Jorge Muñoz junto con la oficina 7 (mismo capataz)." }],
    proposal: null, decision: null, created_at: at("18:16"),
  },
  {
    id: "F-adicional", type: "posible_adicional", severity: 4, item_id: "P03", front_id: "F05",
    title: "9 HH de pintura por rehacer un trabajo que no está en el programa",
    detail: "Pintura de puertas · Hall 2º piso · cambio pedido por el mandante",
    evidence: [
      { kind: "audio", text: "Marcela Díaz, 17:40: \"tuvimos que lijar de nuevo las puertas, el dueño pidió otro color\"", ref: "U-M16" },
      { kind: "tarja", text: "Tarja: Marcela Díaz y Nicolás Vera presentes; 13:30 a 18:00 = 9 HH", ref: "T04,T05" },
    ],
    state: "espera_decision", actions: [{ at: at("18:16"), text: "Armé la carpeta de respaldo: audio, foto de las 14:20, tarja y hora." }],
    proposal: { text: "Registrar 9 HH como adicional por el cambio de color que pidió el mandante, con su respaldo, y avisar a Andrés Soto.", effects: [] },
    decision: null, created_at: at("18:16"),
  },
];
out("findings", findings);

out("calls", [{
  id: "C-1", finding_ids: ["F-oficina7", "F-focos"], to_id: "A05", provider: "navegador", status: "terminada",
  opening: "Hola Jorge, te habla la torre de control de la obra Clorinda. Esta llamada es automática y queda registrada. Te llamo por la oficina 7.",
  questions: [
    "Mañana a las 8 entra tabiquería a cerrar la oficina 7. ¿A qué hora queda lista la canalización?",
    "Y los focos del hall del segundo piso, ¿quedaron listos hoy?",
  ],
  transcript: [
    { who: "agente", text: "Hola Jorge, te habla la torre de control de la obra Clorinda. Esta llamada es automática y queda registrada.", at: at("18:20") },
    { who: "agente", text: "Mañana a las 8 entra tabiquería a cerrar la oficina 7. ¿A qué hora queda lista la canalización?", at: at("18:20") },
    { who: "persona", text: "Compro las cajas a las 8 y a las 11 está lista.", at: at("18:21") },
    { who: "agente", text: "Y los focos del hall del segundo piso, ¿quedaron listos hoy?", at: at("18:21") },
    { who: "persona", text: "Sí, los focos quedaron listos.", at: at("18:21") },
  ],
  outcome: {
    summary: "Canalización de la oficina 7 lista mañana a las 11:00. Focos del hall terminados hoy.",
    answers: [
      { finding_id: "F-oficina7", text: "Compro las cajas a las 8 y a las 11 está lista.", intent: "reprograma" },
      { finding_id: "F-focos", text: "Sí, los focos quedaron listos.", intent: "confirma" },
    ],
  },
  started_at: at("18:20"), ended_at: at("18:21"),
}]);
console.log("ejemplos:", updates.length, "novedades,", items.length, "partidas,", findings.length, "fallas, 1 llamada");
