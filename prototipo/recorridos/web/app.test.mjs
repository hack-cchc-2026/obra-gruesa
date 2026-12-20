import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { createContext, runInContext } from "node:vm";

import { matchesFollowup, reviewedRisks } from "../lib/manana.mjs";
import * as scheduleModule from "./holguras.js";
import * as panelModule from "./fuentes-panel.js";
import * as planDiaModule from "./plan-dia.js";

const app = readFileSync(new URL("./app.js", import.meta.url), "utf8");

test("review evidence plays an uploaded video while preserving a frame-only fallback", () => {
  const args = {
    change: { front_id: "F1" }, evidence: [], sources: { fuentes: [] }, obra: { actors: [], items: [], fronts: [] },
    frame: "/t003.jpg", time: "0:04", observed: "Pasarela despejada",
  };
  const options = { obra: args.obra, esc: (value) => value };
  const [video] = panelModule.cardSources({ ...args, video: "/video.mp4" });
  assert.equal(video.titulo, "Video del recorrido");
  assert.match(panelModule.sourceContent(video, options), /<video controls .*src="\/video\.mp4" poster="\/t003\.jpg"/);
  const [frame] = panelModule.cardSources(args);
  assert.match(frame.titulo, /^Cuadro del recorrido/);
  assert.match(panelModule.sourceContent(frame, options), /<img src="\/t003\.jpg"/);
  const [manual] = panelModule.cardSources({ ...args, frame: null, video: "/video.webm" });
  assert.equal(manual.context, true);
  assert.equal(manual.texto, null);
  assert.deepEqual(panelModule.cardSources({ ...args, frame: null }), []);
});

test("the mosaic and scanner show only frames classified as public", () => {
  const tiles = [];
  const scanner = {};
  const context = createContext({
    URLSearchParams, location: { search: "" }, clearInterval() {}, setInterval() {},
    document: {
      querySelectorAll: () => [],
      querySelector: (selector) => ({
        "#mosaic": { insertAdjacentHTML: (_, html) => tiles.push(html) },
        "#scan-img": scanner,
      })[selector] ?? (selector.startsWith(".m-tile") ? null : {}),
    },
    fetch: () => new Promise(() => {}),
  });
  runInContext(app, context);
  runInContext(`
    S.run = { id: "r2" };
    renderTabbar = setLoad = updatePlanReadings = updateReadCounts = () => {};
    for (const [t, file] of [[0, "t001.jpg"], [2, "t002.jpg"], [4, "t003.jpg"]]) {
      HANDLERS["frames.extraido"]({ t, file, total: 3 }, true);
    }
  `, context);
  assert.deepEqual(tiles, []);
  assert.equal(scanner.src, undefined);
  runInContext(`
    HANDLERS["lectura.lote"]({
      frames: [0, 2, 4], observaciones: [],
      cuadros: [{ t: 0, private: true }, { t: 2, private: false }],
    }, true);
    S.front_states = [];
    onListo();
  `, context);
  assert.equal(tiles.length, 1);
  assert.match(tiles[0], /t002\.jpg/);
});

test("an unreadable splat falls back to the walkthrough mesh", async () => {
  const elements = new Map();
  const requests = [];
  const warnings = [];
  const context = createContext({
    URLSearchParams, location: { search: "" }, requests,
    console: { warn: (message) => warnings.push(message) },
    document: {
      querySelectorAll: () => [],
      querySelector(selector) {
        if (!elements.has(selector)) elements.set(selector, {});
        return elements.get(selector);
      },
    },
    fetch: (url) => url.endsWith("/modelos") ? Promise.resolve({
      ok: true,
      json: async () => ({ files: ["modelo.spz", "modelo.ply", "modelo.glb"] }),
    }) : new Promise(() => {}),
  });
  runInContext(app, context);
  await runInContext(`
    S.run = { id: "r2" };
    plan.view = "3d";
    plan.scene = {
      async loadSplat(url) { requests.push(url); throw new Error("Cannot read splat"); },
      setModel(model, aligned) { if (model) requests.push({ model, aligned }); },
    };
    renderPlanNavigation = () => {};
    loadPlanMesh = async (url) => url;
    refreshPlanModel();
  `, context);
  assert.deepEqual(requests.slice(0, 2), [
    "/api/recorridos/r2/modelos/modelo.spz",
    "/api/recorridos/r2/modelos/modelo.ply",
  ]);
  assert.equal(requests[2].model, "/api/recorridos/r2/modelos/modelo.glb");
  assert.equal(requests[2].aligned, false);
  assert.equal(runInContext("plan.hasModel", context), true);
  assert.match(elements.get("#plan-source").textContent, /^Reconstrucción parcial/);
  assert.equal(warnings.length, 2);
});

test("changing the sector does not reload the mounted splat", async () => {
  const updates = [];
  const context = createContext({
    URLSearchParams, location: { search: "" }, updates,
    document: { querySelectorAll: () => [], querySelector: () => ({}) },
    fetch: () => new Promise(() => {}),
  });
  runInContext(app, context);
  await runInContext(`
    plan.view = "3d";
    plan.scene = {
      hasSplat: () => true,
      setLevel: (floor) => updates.push(floor.name),
    };
    planoSvg = () => "";
    closePlanMedia = renderPlanDetail = () => {};
    refreshPlanModel = () => updates.push("reload");
    showPlanLevel(2);
  `, context);
  assert.equal(runInContext("plan.level", context), 2);
  assert.deepEqual(updates, [runInContext("FLOORS[2].name", context)]);
});

function planPlacement(canStandOnPlan = () => true) {
  const listeners = new Map();
  const context = createContext({
    URLSearchParams, location: { search: "" }, canStandOnPlan,
    DOMPoint: class {
      constructor(x, y) { Object.assign(this, { x, y }); }
      matrixTransform() { return this; }
    },
    document: {
      querySelectorAll: () => [],
      querySelector: (selector) => ({
        focus() {},
        addEventListener: (type, listener) => listeners.set(`${selector} ${type}`, listener),
        getScreenCTM: () => ({ inverse() {} }),
      }),
    },
    fetch: () => new Promise(() => {}),
  });
  runInContext(app, context);
  runInContext(`
    setPlanMode = (mode) => { plan.nav = mode; };
    setPlanPlacing = (placing) => { plan.placing = placing; };
    showPlanLevel = () => {};
    loadPlanScene = async () => ({ canStandOnPlan });
    showPlanView = (view, point) => { plan.view = view; entry = [point.x, point.y]; };
    selectPlanFront = (id) => { plan.selected = id; };
    plan.placing = true;
    let entry;
    initPlan();
  `, context);
  return { listeners, read: (expression) => runInContext(expression, context) };
}

test("Ubicar accepts taps and drops in an unlabeled 2D room without changing the selected frente", async () => {
  for (const action of [".plan-wrap click", "#plano-2d drop"]) {
    const { listeners, read } = planPlacement();
    listeners.get(action)({
      target: { closest: (selector) => selector === "#plano-2d svg" },
      dataTransfer: { getData: () => "recorrido" }, preventDefault() {},
      clientX: 3.5, clientY: 3.25,
    });
    await Promise.resolve();
    assert.equal(read('JSON.stringify([plan.view, plan.nav, plan.selected, entry])'), '["3d","walk","F01",[3.5,3.25]]');
  }
});

test("Ubicar leaves the 2D plan and placement state unchanged if the point cannot be entered", async () => {
  const { read } = planPlacement(() => false);
  await read("placeFromPlan(null, { clientX: 13.9, clientY: 7 })");
  assert.equal(read("JSON.stringify([plan.view, plan.nav, plan.placing, entry])"), '["2d","orbit",true,null]');
});

test("the plan keeps mixed readings and only links permitted walkthrough evidence", () => {
  const obra = JSON.parse(readFileSync(new URL("../data/obra.json", import.meta.url), "utf8"));
  const readings = JSON.parse(readFileSync(new URL("../data/lectura/front_states.r2.json", import.meta.url), "utf8"));
  const detail = {};
  const context = createContext({
    URLSearchParams, location: { search: "" }, obra, readings,
    document: { querySelectorAll: () => [], querySelector: () => detail },
    fetch: () => new Promise(() => {}),
  });
  runInContext(app, context);
  runInContext(`
    byId = Object.fromEntries(["fronts", "items", "constraints"].map((key) => [key, Object.fromEntries(obra[key].map((row) => [row.id, row]))]));
    S.front_states = readings;
    plan.selected = "F03";
    renderPlanDetail();
  `, context);
  assert.match(detail.innerHTML, /data-plan-evidence="0">Ver 0:36/);
  assert.match(detail.innerHTML, /Terminado/);
  assert.match(detail.innerHTML, /Sin empezar/);
  assert.match(detail.innerHTML, /Cumplida/);
  assert.equal(runInContext('planStatus("F03").label', context), "Sin empezar");
  assert.match(detail.innerHTML, /class="plan-badge" data-status="sin_empezar">Sin empezar/);
  runInContext('plan.selected = "F07"; renderPlanDetail();', context);
  assert.doesNotMatch(detail.innerHTML, /data-plan-evidence/);
  assert.match(detail.innerHTML, /Cumplida/);
  runInContext('plan.selected = "F09"; renderPlanDetail();', context);
  assert.doesNotMatch(detail.innerHTML, /data-plan-evidence/);
  assert.match(detail.innerHTML, /No visto/);
  assert.match(detail.innerHTML, /class="plan-badge" data-status="no_visto">No visto/);
  runInContext("S.front_states = null; renderPlanDetail();", context);
  assert.match(detail.innerHTML, /class="plan-badge" data-status="no_visto">Sin lectura/);
});

test("uploaded walkthrough evidence opens only the cited frame", () => {
  const media = { scrollIntoView() {} };
  const evidence = { append() {} };
  const file = { size: 100, name: "recorrido.mp4" };
  const xhr = { upload: {}, status: 202, responseText: '{"id":"sub-test"}', open() {}, send() { this.onload(); } };
  const context = createContext({
    URLSearchParams, location: { search: "", hash: "" }, history: { replaceState() {} }, file,
    URL: { createObjectURL: () => "blob:uploaded" },
    XMLHttpRequest: function () { return xhr; },
    document: {
      createElement: () => ({}),
      querySelectorAll: () => [],
      querySelector: (selector) => ({
        "#plan-media": media, ".plan-evidence": evidence, "[data-plan-close]": { focus() {} },
        "#busy-bar": { style: {} },
      })[selector] || {},
    },
    fetch: () => new Promise(() => {}),
  });
  media.querySelector = context.document.querySelector;
  runInContext(app, context);
  runInContext(`
    uploadFile(file);
    S.run = { id: "sub-test" };
    S.front_states = [{ front_id: "F01", state: "terminado", observed: "", frame: "t002.jpg", frame_t: 2 }];
    showPlanEvidence({ dataset: { planEvidence: "0" } });
  `, context);
  assert.match(media.innerHTML, /<img [^>]*src="\/api\/recorridos\/sub-test\/frames\/t002\.jpg"/);
});

function pageContext(extra = {}) {
  const { fetch = () => new Promise(() => {}), ...globals } = extra;
  const elements = new Map();
  const context = createContext({
    URLSearchParams,
    location: { search: "", hash: "" },
    innerWidth: 1440,
    document: {
      querySelectorAll: () => [],
      querySelector(selector) {
        if (!elements.has(selector)) {
          elements.set(selector, { clientWidth: 1200, clientHeight: 600, getBoundingClientRect: () => ({ width: 390 }), style: { setProperty() {} }, querySelectorAll: () => [] });
        }
        return elements.get(selector);
      },
    },
    fetch: (url, options) => url === "/api/revision/decision" ? Promise.resolve({ ok: true }) : fetch(url, options),
    requestAnimationFrame: () => 0,
    ...globals,
  });
  context.scheduleModule = scheduleModule;
  context.panelModule = panelModule;
  context.planDiaModule = planDiaModule;
  context.reviewedRisksModule = reviewedRisks;
  context.matchesFollowupModule = matchesFollowup;
  runInContext(app, context);
  runInContext("schedule = scheduleModule; panel = panelModule; planDia = planDiaModule; reviewedRisks = reviewedRisksModule; matchesFollowup = matchesFollowupModule", context);
  return { context, elements, run: (code) => JSON.parse(runInContext(`JSON.stringify(${code})`, context)) };
}

const GANTT_SETUP = `
  const future = { id: "I1", name: "Pintura", front_id: "F1", responsible_id: "A1", start: "2026-12-22", end: "2026-12-30" };
  const stamped = { ...future, id: "I2", name: "Moldaje", end: "2026-12-23" };
  S.obra = { items: [future, stamped], today: "2026-12-19", tomorrow: "2026-12-20" };
  S.prev = { date: "2026-12-18" };
  byId = { items: { I1: future, I2: stamped }, fronts: { F1: { name: "Hall" } }, actors: { A1: { name: "OT" } } };
  S.plan_update = {
    items: [
      { id: "I1", mark: null, window: "futura", seen_state: "sin_empezar", seen_progress: 0, evidence_change_ids: ["C1"] },
      { id: "I2", mark: "adelantado", window: "futura", seen_state: "en_curso", seen_progress: 50, evidence_change_ids: ["C2"] },
    ],
    constraints: [], unplanned: [],
  };
`;

test("Programa reserves a wider partida column on desktop and keeps the mobile width", () => {
  const { context, elements } = pageContext();
  runInContext(GANTT_SETUP, context);
  const gantt = context.document.querySelector("#gantt");
  const properties = new Map();
  gantt.style.setProperty = (key, value) => properties.set(key, value);
  runInContext("renderGantt();", context);
  assert.equal(properties.get("--lw"), "440px");
  context.innerWidth = 390;
  elements.get("#gantt").clientWidth = 858;
  runInContext("renderGantt();", context);
  assert.equal(properties.get("--lw"), "190px");
});

function reviewKeyboard() {
  const { context, run } = pageContext({ setTimeout: (fn) => fn() });
  let keydown;
  context.document.addEventListener = (type, listener) => {
    if (type === "keydown") keydown = listener;
  };
  const start = app.indexOf('  document.addEventListener("keydown",');
  const end = app.indexOf('  addEventListener("resize",', start);
  assert.ok(start >= 0 && end > start);
  runInContext(app.slice(start, end), context);
  runInContext(`
    S.tab = "revisiones";
    S.changes = ["A", "B"].map((id) => ({ id, front_id: "F01", verdict: "avance" }));
    $("#rv-card").classList = { add() {} };
    renderRevisiones = renderTabbar = () => {};
  `, context);
  return { keydown, run };
}

test("arrow keys in review evidence preserve native scrolling and do not decide the card", () => {
  for (const key of ["ArrowDown", "ArrowLeft", "ArrowRight"]) {
    const { keydown, run } = reviewKeyboard();
    let prevented = false;
    keydown({
      key,
      target: { matches: () => false, closest: (selector) => selector === "#rv-body" ? {} : null },
      preventDefault() { prevented = true; },
    });
    assert.deepEqual(run("S.decisions"), {}, key);
    assert.equal(run("S.reviewIdx"), 0, key);
    assert.equal(prevented, false, key);
  }
});

test("review arrow shortcuts still decide when focus is outside the evidence", async () => {
  for (const [key, expected] of [["ArrowDown", "por_revisar"], ["ArrowLeft", "rechazado"], ["ArrowRight", "aceptado"]]) {
    const { keydown, run } = reviewKeyboard();
    keydown({ key, target: { matches: () => false, closest: () => null }, preventDefault() {} });
    await new Promise((resolve) => setImmediate(resolve));
    assert.deepEqual(run("S.decisions"), { A: expected });
    assert.equal(run("S.reviewIdx"), 1);
  }
});

test("a review from other sources may report a percentage or no state", () => {
  const { context, run } = pageContext();
  runInContext(GANTT_SETUP, context);
  assert.equal(run('changeLabel({ kind: "partida", item_id: "I1", to: "100%" }).label'), "Pintura · 100%");
  assert.equal(run('changeLabel({ kind: "partida", item_id: "I1", to: null }).label'), "Pintura");
});

test("the Gantt proposal banner distinguishes program acceptance from saving decisions", () => {
  const { context, elements } = pageContext();
  runInContext(`${GANTT_SETUP} renderPlanStatus();`, context);
  assert.match(elements.get("#plan-status").innerHTML, /Propuesta: el programa no se actualiza hasta que la OT acepte/);
});

test("both Gantt views show the affected rows' Mañana follow-ups without changing the accepted plan", () => {
  const { context, elements, run } = pageContext();
  runInContext(`${GANTT_SETUP}
    future.blocks_access = true;
    const foco = { ...future, id: "I3", name: "Focos", blocks_access: false };
    const aseo = { ...future, id: "I4", name: "Aseo", start: "2027-01-02", end: "2027-01-02" };
    for (const task of [foco, aseo]) {
      S.obra.items.push(task);
      byId.items[task.id] = task;
    }
    S.manana = [
      { id: "M1", item_id: "I1", status: "en_riesgo", reasons: [{ text: "Falta foto del frente" }, { type: "acceso_bloqueado", refs: ["I2", "I3", "I4"] }], follow: [{ to_id: "A1" }] },
      { id: "M2", item_id: "I2", status: "depende", blocked_by: "M1", follow: [], reasons: [] },
      { id: "M3", item_id: "I3", status: "confirmar", blocked_by: "M1", follow: [{ to_id: "A1" }], reasons: [] },
    ];
    restoreAcceptance({
      aceptado: { accepted_by: "A1", accepted_at: "2026-12-19T16:00:00Z" },
      decisiones: { C2: "aceptado" },
      plan_aceptado: programPlan(),
    });
    renderGantt();
  `, context);
  const gantt = () => elements.get("#gantt").innerHTML;
  const acceptedPlan = run("programPlan()");
  assert.doesNotMatch(gantt(), /g-followup/);
  runInContext('S.seguimiento = [{ manana_id: "M1", to_id: "A1", reply: null }]; renderGantt();', context);
  assert.match(gantt(), /Pintura<\/b>.*g-followup.*En espera.*Falta foto del frente/);
  assert.match(gantt(), /Moldaje<\/b>.*g-followup.*En espera.*Depende de pintura/);
  assert.match(gantt(), /Moldaje<\/b>.*?class="g-bar[^"]*".*?<\/div><div class="g-notes">.*?Depende de pintura/);
  assert.match(gantt(), /data-ref="item:I2"/);
  runInContext('S.seguimiento[0].reply = { simulated: true }; renderGantt();', context);
  for (const name of ["Focos", "Aseo"]) {
    assert.match(gantt(), new RegExp(`${name}</b>(?:(?!class="g-row ).)*?g-followup answered.*?Con respuesta.*?Depende de pintura`));
  }
  runInContext('S.ganttView = "detalle"; renderGantt();', context);
  assert.match(gantt(), /Pintura<\/strong>\s*<small>.*\s*.*g-followup answered.*Con respuesta.*Falta foto del frente/);
  assert.match(gantt(), /Moldaje<\/strong>\s*<small>.*\s*.*g-followup answered.*Con respuesta.*Depende de pintura/);
  assert.match(gantt(), /Hoy · Con respuesta en esta vista/);
  assert.doesNotMatch(gantt(), /simulad/i);
  for (const name of ["Focos", "Aseo"]) {
    assert.match(gantt(), new RegExp(`${name}</strong>(?:(?!class="schedule-row ).)*?g-followup answered.*?Con respuesta.*?Depende de pintura`, "s"));
  }
  assert.deepEqual(run("programPlan()"), acceptedPlan);
});

test("a changed live blocker does not inherit the previous blocker’s Gantt reply", () => {
  const { context, elements } = pageContext();
  runInContext(`${GANTT_SETUP}
    const risk = { id: "M1", item_id: "I1", status: "en_riesgo",
      reasons: [{ type: "bloqueo_informado", text: "Faltan placas", refs: ["wsp-1"] }],
      follow: [{ to_id: "A1", text: "¿Qué falta?", blocker: "Faltan placas" }] };
    S.manana = [risk];
    S.seguimiento = [{ manana_id: "M1", to_id: "A1", blocker: "Faltan placas", reply: { simulated: true } }];
    renderGantt();
  `, context);
  const gantt = () => elements.get("#gantt").innerHTML;
  assert.match(gantt(), /g-followup answered.*Con respuesta.*Faltan placas/);
  runInContext(`
    S.tab = "programa";
    renderTabbar = () => {};
    HANDLERS["manana.listo"]({ manana: [{ ...risk,
      follow: [{ ...risk.follow[0], blocker: "Hay una filtración" }],
      reasons: [{ type: "bloqueo_informado", text: "Hay una filtración", refs: ["wsp-2"] }] }] }, true);
  `, context);
  assert.doesNotMatch(gantt(), /g-followup/);
  runInContext(`
    S.manana[0].follow.push({ to_id: "A2", text: "Confirma el protocolo" });
    S.manana[0].reasons.push({ type: "restriccion_pendiente", text: "Falta el protocolo" });
    S.seguimiento.push({ manana_id: "M1", to_id: "A2", request: "Confirma el protocolo", reply: { simulated: true } });
    renderGantt();
  `, context);
  assert.doesNotMatch(gantt(), /g-followup answered|Hay una filtración/);
  assert.match(gantt(), /g-followup .*Confirma el protocolo/);
  runInContext(`
    S.manana[0].follow.push({ to_id: "A3", text: "Envía una foto de la canalización" });
    S.manana[0].reasons.push({ type: "sin_evidencia", text: "La canalización sigue pendiente" });
    S.seguimiento = [{ manana_id: "M1", to_id: "A3", request: "Envía una foto de la canalización",
      text: "Envía una foto de la canalización", reply: { simulated: true } }];
    renderGantt();
  `, context);
  assert.match(gantt(), /g-followup .*canalización/);
  assert.doesNotMatch(gantt(), /g-followup .*Falta el protocolo/);
});

test("future readings without a mark render without a stamp, in both views", () => {
  const { context, elements } = pageContext();
  runInContext(`${GANTT_SETUP} renderGantt();`, context);

  const main = elements.get("#gantt").innerHTML;
  assert.match(main, /class="g-head"/);
  assert.doesNotMatch(main, /data-ref="item:I1"/);
  assert.match(main, /class="stamp adelantado[^"]*" data-ref="item:I2"/);
  assert.match(main, /g-group cumplido.*Moldaje.*g-group proximas.*Pintura/s);

  runInContext(`S.ganttView = "detalle"; renderGantt();`, context);
  const gantt = elements.get("#gantt").innerHTML;
  assert.match(gantt, /class="schedule"/);
  assert.match(gantt, /Pintura/);
  assert.doesNotMatch(gantt, /data-ref="item:I1"/);
  assert.match(gantt, /data-ref="item:I2"/);
  assert.ok(gantt.indexOf("Pintura") > gantt.lastIndexOf("</section>"));
  assert.match(gantt, /Cumplido.*Moldaje/s);
  const impact = runInContext('impactHtml({ id: "C1" })', context);
  assert.match(impact, /Pintura.*\(sin sello\)/);
  assert.doesNotMatch(impact, /class="im /);
});

test("a partida whose evidence the OT rejected loses its stamp on the Gantt", () => {
  const { context, elements } = pageContext();
  runInContext(`${GANTT_SETUP} S.decisions = { C2: "rechazado" }; renderGantt();`, context);
  const main = elements.get("#gantt").innerHTML;
  assert.doesNotMatch(main, /data-ref="item:I2"/);
  assert.match(main, /Moldaje.*g-unstamped rej">rechazado por la OT/s);
  assert.doesNotMatch(main.slice(main.indexOf("Moldaje")), /g-seen/);

  runInContext(`S.ganttView = "detalle"; renderGantt();`, context);
  const gantt = elements.get("#gantt").innerHTML;
  assert.doesNotMatch(gantt, /data-ref="item:I2"/);
  assert.match(gantt, /Moldaje.*rechazado por la OT/s);
  assert.doesNotMatch(gantt, /50%/);
});

test("the main view lists the four groups of the day in order and Más detalle switches views", () => {
  const { context, elements } = pageContext();
  runInContext(`${GANTT_SETUP}
    const late = { id: "I3", name: "Tabique", front_id: "F1", responsible_id: "A1", start: "2026-12-18", end: "2026-12-19" };
    const unseen = { ...late, id: "I4", name: "Canal" };
    S.obra.items.push(late, unseen);
    Object.assign(byId.items, { I3: late, I4: unseen });
    S.plan_update.items.push(
      { id: "I3", mark: "no_cumplido", window: "debia_terminar", seen_state: "sin_empezar", seen_progress: 0, evidence_change_ids: [] },
      { id: "I4", mark: "sin_evidencia", window: "debia_terminar", seen_state: "no_visto", seen_progress: null, evidence_change_ids: [] });
    S.plan_update.unplanned = [{ change_id: "C9", front_id: "F1", observed: "Piso nuevo" }];
    renderGantt();
  `, context);
  const main = elements.get("#gantt").innerHTML;
  const order = ["g-group por_revisar", "Canal", "g-group no_cumplido", "Tabique", "g-group fuera_de_programa", "g-row star", "g-group cumplido", "Moldaje"];
  const at = order.map((text) => main.indexOf(text));
  assert.ok(at.every((i, k) => i >= 0 && (k === 0 || i > at[k - 1])), `order ${at}`);
  const kpis = elements.get("#kpis").innerHTML;
  assert.equal(kpis.match(/class="kpi count /g).length, 3);
  for (const word of ["Por revisar", "No cumplido", "Fuera de programa"]) assert.match(kpis, new RegExp(`<b>1</b><span>${word}</span>`));
  assert.match(elements.get("#gantt-mode").innerHTML, /Más detalle/);

  runInContext("S.ganttView = 'detalle'; renderGantt();", context);
  assert.match(elements.get("#gantt").innerHTML, /class="schedule"/);
  assert.match(elements.get("#gantt-mode").innerHTML, /Vista principal/);
  assert.equal(elements.get("#gantt-mode").ariaPressed, "true");
});

test("Aplicar lo recomendado queues each undecided card with the agent's option, in deck order", async () => {
  const { context, run } = pageContext({ LIB: await import("../lib/recomendar.mjs") });
  runInContext(`
    R = { ...LIB, recommend: (c) => ({ opcion: { A: "aceptar", B: "rechazar", C: "por_revisar" }[c.id], motivo: "" }) };
    S.changes = ["A", "B", "C", "D"].map((id) => ({ id, front_id: "F01", verdict: "avance" }));
    S.decisions = { C: "aceptado" };
  `, context);
  assert.deepEqual(run("recommendedQueue()"), [{ id: "A", decision: "aceptado" }, { id: "B", decision: "rechazado" }]);
  runInContext("S.auto = { stop: false, done: 0, total: 2 }; S.reviewIdx = 0;", context);
  await runInContext('decide("rechazado")', context);
  assert.equal(run("S.decisions.A ?? null"), null, "a manual press waits while the agent is applying");
});

for (const [scenario, onPoint, onPress] of [
  ["stop during the press", "", "S.auto.stop = true"],
  ["leave during the press", "", 'showTab("programa")'],
  ["leave and return while pointing", 'showTab("programa"); showTab("revisiones")', ""],
  ["finish normally", "", ""],
]) {
  test(`automatic recommendations: ${scenario}`, async () => {
    const { context, run } = pageContext({ setTimeout: (fn) => fn(), history: { replaceState() {} } });
    await runInContext(`
      S.tab = "revisiones";
      S.changes = [{ id: "A", front_id: "F01", verdict: "avance" }];
      R = { recommend: () => ({ opcion: "por_revisar" }) };
      renderView = renderTabbar = renderRevisiones = failure = () => {};
      const classList = { add() {}, toggle() {} };
      document.body = { classList };
      $(".rv-rec").classList = $("#rv-card").classList = classList;
      Object.assign($('.rv-btn[data-decision="por_revisar"]'), {
        scrollIntoView() { ${onPoint} },
        classList: { ...classList, add() { ${onPress} } },
      });
      applyRecommended();
    `, context);
    assert.deepEqual(run("S.decisions"), onPoint || onPress ? {} : { A: "por_revisar" });
    assert.equal(run("S.auto"), null);
  });
}

test("the review deck shows progress first, then setbacks, then overdue partidas that did not move", () => {
  const { run } = pageContext();
  const ids = run(`reviewChanges([
    { id: "late", front_id: "F05", verdict: "avance", after: { frame_t: 74 } },
    { id: "back", front_id: "F01", verdict: "retroceso", after: { frame_t: 2 } },
    { id: "extra", front_id: "F05", verdict: "fuera_de_programa", after: { frame_t: 42 } },
    { id: "bedroom", front_id: "F08", verdict: "avance", after: { frame_t: 96 } },
    { id: "unseen", front_id: "F09", verdict: "no_visto", after: null },
    { id: "still", front_id: "F03", verdict: "sin_cambio", after: { frame_t: 36 } },
    { id: "onTime", front_id: "F04", verdict: "sin_cambio", after: { frame_t: 50 } },
    { id: "stuck", front_id: "F01", verdict: "sin_cambio", after: { frame_t: 4 } },
  ], [
    { id: "P14", mark: "no_cumplido", evidence_change_ids: ["stuck"] },
    { id: "P03", mark: "en_plazo", evidence_change_ids: ["onTime"] },
    { id: "P02", mark: null, evidence_change_ids: ["still"] },
  ]).map((c) => c.id)`);
  assert.deepEqual(ids, ["extra", "late", "back", "stuck"]);
});

test("rejected changes leave the plan update and their stamps", () => {
  const { run } = pageContext();
  const pu = run(`effectivePlan({
    items: [
      { id: "P01", mark: "cumplido", seen_progress: 100, discrepancy: "sub_informado", evidence_change_ids: ["C1"] },
      { id: "P03", mark: "en_plazo", seen_progress: 50, evidence_change_ids: ["C2", "C3"] },
    ],
    constraints: [{ id: "R01", evidence_change_id: "C4" }, { id: "R02", evidence_change_id: "C5" }],
    unplanned: [{ change_id: "C6" }],
  }, { C1: "rechazado", C2: "rechazado", C3: "aceptado", C4: "rechazado", C6: "rechazado" })`);
  assert.deepEqual(pu.items[0], { id: "P01", mark: null, seen_state: null, seen_progress: null, reported_progress: null, gap: null, discrepancy: null, evidence_change_ids: ["C1"], rejected: true });
  assert.equal(pu.items[1].mark, "en_plazo");
  assert.deepEqual(pu.constraints.map((c) => c.id), ["R02"]);
  assert.deepEqual(pu.unplanned, []);
});

test("late partidas are the unmet ones and those with no evidence that should have ended", () => {
  const { run } = pageContext();
  const groups = run(`planGroups([
    { id: "A", mark: "no_cumplido", window: "debia_terminar" },
    { id: "B", mark: "sin_evidencia", window: "debia_terminar" },
    { id: "C", mark: "sin_evidencia", window: "en_ventana" },
    { id: "D", mark: "cumplido" }, { id: "E", mark: "en_plazo" }, { id: "F", mark: "adelantado" },
    { id: "G", mark: null, rejected: true },
  ])`);
  assert.deepEqual(groups.late.map((i) => i.id), ["A", "B"]);
  assert.deepEqual(groups.onTrack.map((i) => i.id), ["D", "E", "F"]);
});

test("each frente on the summary plano takes its color from today's accepted changes", () => {
  const { context, run } = pageContext();
  runInContext(`
    var zoneData = {
      changes: [
        { id: "C1", front_id: "F03", kind: "partida", to: "terminado" },
        { id: "C2", front_id: "F03", kind: "partida", to: "sin_empezar" },
        { id: "C3", front_id: "F05", kind: "partida", to: "terminado" },
        { id: "C4", front_id: "F05", kind: "fuera_de_programa", to: "terminado" },
        { id: "C5", front_id: "F04", kind: "partida", to: "terminado" },
        { id: "C6", front_id: "F02", kind: "restriccion", to: "cumplida" },
        { id: "C7", front_id: "F07", kind: "frente", to: "en_curso" },
      ],
      planItems: [{ id: "P14", mark: "no_cumplido", window: "debia_terminar" }, { id: "P06", mark: "sin_evidencia", window: "en_ventana" }],
      decisions: { C5: "rechazado" },
      frontOfItem: (id) => ({ P14: "F01", P06: "F09" })[id],
    };
  `, context);
  const zone = (id) => run(`zoneStatus("${id}", zoneData)`);
  assert.equal(zone("F01"), "atrasado");
  assert.equal(zone("F03"), "en_curso");
  assert.equal(zone("F05"), "terminado");
  assert.equal(zone("F04"), "sin_empezar");
  assert.equal(zone("F02"), "sin_empezar");
  assert.equal(zone("F07"), "en_curso");
  assert.equal(zone("F09"), "sin_empezar");
});

test("the follow-up draft measures its height after the phone is shown", () => {
  let visible = false;
  let frame;
  const input = { style: {}, get scrollHeight() { return visible ? 150 : 0; } };
  const elements = {
    "#phone": { classList: { add: () => { visible = true; } } },
    "#phone-side": {},
    "#ph-input": input,
    "#ph-chat": { isConnected: true, scrollHeight: 300 },
  };
  const context = createContext({
    URLSearchParams,
    location: { search: "", hash: "" },
    document: { querySelectorAll: () => [], querySelector: (selector) => elements[selector] },
    fetch: () => new Promise(() => {}),
    requestAnimationFrame: (fn) => { frame = fn; },
  });
  runInContext(app, context);
  context.matchesFollowupModule = matchesFollowup;
  runInContext(`
    matchesFollowup = matchesFollowupModule;
    S.phone = { manana_id: "M1", idx: 0 };
    S.manana = [{ id: "M1", item_id: "I1", status: "en_riesgo", follow: [{ to_id: "A1", text: "Confirma el acceso" }] }];
    byId = { items: { I1: { name: "Pintura" } }, actors: { A1: { name: "Luis", role: "Capataz" } } };
    renderPhone();
  `, context);

  frame();
  assert.equal(input.style.height, "152px");
  assert.doesNotMatch(elements["#phone"].innerHTML, /simulad|\bdemo\b|de prueba/i);
});

test("the shared header shows today's date without simulation badges", () => {
  const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
  assert.match(html, /Hoy <b id="today-label">lun 21 dic<\/b>/);
  assert.doesNotMatch(html, /simulad|\bdemo\b|de prueba/i);
});

test("Mañana offers a call for a missing WhatsApp photo", () => {
  const { context } = pageContext();
  const html = runInContext(`
    attendance.photos = [{ capataz_id: "A06", id: "T16", nombre: "Daniel Toribio" }];
    attendanceSection()
  `, context);
  assert.match(html, /Daniel Toribio no ha subido la foto del avance de hoy al grupo de WhatsApp/);
  assert.match(html, /data-worker="T16" data-photo[^>]*>Llamar a Daniel/);
  assert.doesNotMatch(html, /simulad|\bdemo\b|de prueba/i);
});

const attendanceStatus = (call) => {
  const { context } = pageContext({ call });
  return runInContext("attendance.call = call; attendanceSection()", context);
};

test("Mañana says a browser call is ready, not that it dialed a cell phone", () => {
  for (const simulado of [true, false]) {
    const html = attendanceStatus({ transporte: "webrtc", simulado, destinatario: "Pedro Vidal", pantalla: "/llamada/qr", telefono: "/llamada" });
    assert.match(html, /Llamada lista en pantalla · Pedro Vidal/);
    assert.match(html, />Abrir llamada</);
    assert.match(html, />Abrir teléfono en el navegador</);
    assert.doesNotMatch(html, /Llamada iniciada|Llamando al celular|simulad/i);
  }
});

test("Mañana shows the cell phone message for an accepted phone response", () => {
  const html = attendanceStatus({ transporte: "telefono", destinatario: "Daniel Toribio", pantalla: "/llamada/qr" });
  assert.match(html, /Llamando al celular de Daniel Toribio/);
  assert.doesNotMatch(html, /Llamada lista en pantalla|Abrir teléfono en el navegador/);
});

test("Mañana explains a worker fallback without implying an inline reminder dialed the capataz", () => {
  const call = { transporte: "webrtc", destinatario: "Pedro Vidal", apertura: "Hola, Pedro", derivacion: { trabajador: "Daniel Toribio", motivo: "sin_numero" } };
  const html = attendanceStatus(call);
  assert.match(html, /Llamada lista en pantalla · Pedro Vidal/);
  assert.match(html, /Daniel no tiene número autorizado; el recordatorio queda listo para Pedro/);
  assert.match(html, /href="#recordatorio-marcaje"[^>]*>Abrir llamada/);
  assert.match(html, /id="recordatorio-marcaje"[^>]*>Hola, Pedro/);
  assert.doesNotMatch(html, /llamo a Pedro|Llamando al celular/);
  const phone = attendanceStatus({ ...call, transporte: "telefono", apertura: undefined });
  assert.match(phone, /Daniel no tiene número autorizado; llamo a Pedro/);
  const disabled = attendanceStatus({ ...call, derivacion: { ...call.derivacion, motivo: "telefonia_no_disponible" } });
  assert.match(disabled, /No puedo llamar al celular de Daniel; el recordatorio queda listo para Pedro/);
  assert.doesNotMatch(disabled, /no tiene número autorizado/);
});

test("partidas reported only by other sources become cards, without frames for bedrooms", async () => {
  const lib = await import("../lib/recomendar.mjs");
  const { context, run } = pageContext({ LIB: lib });
  runInContext(`
    R = LIB;
    byId = { items: { P05: { front_id: "F07" }, P06: { front_id: "F09" }, P04: { front_id: "F05" }, P14: { front_id: "F01" } } };
  `, context);
  const cards = run(`reviewCards([
    { id: "C04", kind: "partida", item_id: "P04", front_id: "F05", verdict: "avance", to: "terminado", after: { frame_t: 72 } },
    { id: "C08", kind: "partida", item_id: "P14", front_id: "F01", verdict: "sin_cambio", to: "en_curso", after: { frame_t: 0 } },
    { id: "C10", kind: "partida", item_id: "P06", front_id: "F09", verdict: "no_visto", to: "no_visto" },
  ], [], [
    { item_id: "P04", dice: "terminado", confianza: 0.75 },
    { item_id: "P14", dice: "avance", confianza: 0.6 },
    { item_id: "P06", dice: "terminado", confianza: 0.75, media: "x.svg" },
    { item_id: "P05", dice: "avance", confianza: 0.35 },
  ], R.evidenceSignal).map((c) => [c.id, c.verdict, c.after ? "frames" : "none"])`);
  assert.deepEqual(cards, [
    ["C04", "avance", "frames"],
    ["C08", "sin_cambio", "frames"],
    ["fuentes-P06", "avance", "none"],
    ["fuentes-P05", "avance", "none"],
  ]);
});

test("a WhatsApp-only blocker renders without an observed video state", async () => {
  const { context, elements } = pageContext({ LIB: await import("../lib/recomendar.mjs") });
  runInContext(`
    R = LIB;
    const task = { id: "P07", name: "Tabiquería", front_id: "F09" };
    const zone = { id: "F09", name: "Oficina" };
    S.obra = { today: "2026-12-21", items: [task], fronts: [zone] };
    byId = { items: { P07: task }, fronts: { F09: zone } };
    S.fuentes.evidencias = [{ item_id: "P07", dice: "bloqueado", texto: "Faltan placas." }];
    for (const el of [$("#wipe"), $("#rv-card")]) el.classList = { toggle() {}, remove() {} };
    renderReviewCard(false);
  `, context);
  assert.match(elements.get("#wipe-after").innerHTML, /solo lo informan otras fuentes/);
  assert.match(elements.get("#rv-body").innerHTML, /Faltan placas/);
});

test("a change left por revisar keeps the partida's previous state and colors its frente", () => {
  const { context, run } = pageContext();
  const pu = run(`effectivePlan({
    items: [{ id: "P01", mark: "cumplido", seen_progress: 100, evidence_change_ids: ["C1"] }, { id: "P03", mark: "en_plazo", seen_progress: 50, evidence_change_ids: ["C2", "C3"] }],
    constraints: [{ id: "R01", evidence_change_id: "C4" }], unplanned: [{ change_id: "C5" }],
  }, { C1: "por_revisar", C2: "rechazado", C3: "por_revisar", C4: "por_revisar", C5: "por_revisar" })`);
  assert.equal(pu.items[0].mark, null);
  assert.equal(pu.items[0].por_revisar, true);
  assert.equal(pu.items[0].rejected, undefined);
  assert.equal(pu.items[1].por_revisar, true);
  assert.deepEqual(pu.constraints, []);
  assert.deepEqual(pu.unplanned, []);
  runInContext(`var zoneData = { changes: [{ id: "C1", front_id: "F03", kind: "partida", to: "terminado" }], planItems: [], decisions: { C1: "por_revisar" }, frontOfItem: () => null };`, context);
  assert.equal(run(`zoneStatus("F03", zoneData)`), "por_revisar");
});

test("accepting a WhatsApp progress card sends the reported percentage to the server", async () => {
  const { procesar } = await import("../lib/agentes/whatsapp.mjs");
  const { evidenciasDe, porReglas } = await import("../lib/orquestador.mjs");
  const obra = JSON.parse(readFileSync(new URL("../data/obra.json", import.meta.url), "utf8"));
  const { observaciones, mensajes } = await procesar({ texto: "La partida quedó al 35%.", item_id: "P07" }, {
    obra, now: () => new Date("2026-12-21T20:00:00Z"), paso() {},
  });
  const card = { id: "fuentes-P07", kind: "partida", item_id: "P07" };
  const revision = porReglas(card, { observaciones, fuentes: mensajes, changes: [] });
  assert.equal(revision.avance_pct, 35);
  let saved;
  const fetch = (url, options) => {
    if (url !== "/api/plan/aceptar") return new Promise(() => {});
    saved = JSON.parse(options.body).plan_aceptado;
    return Promise.resolve({ ok: true, json: async () => ({ accepted_by: "A01" }) });
  };
  const { context, run } = pageContext({ obra, revision, evidencia: evidenciasDe(observaciones, mensajes), LIB: await import("../lib/recomendar.mjs"), fetch });
  runInContext(`
    R = LIB;
    S.obra = obra;
    byId.items = Object.fromEntries(obra.items.map(i => [i.id, i]));
    S.plan_update = { items: [], constraints: [], unplanned: [] };
    S.decisions["fuentes-P07"] = "aceptado";
    S.fuentes.evidencias = evidencia;
  `, context);
  assert.equal(run("programPlan().items[0].seen_progress"), 35);
  runInContext("S.fuentes.evidencias = []; S.orq = { revisiones: [revision] }; showTab = () => {}", context);
  assert.equal(run("programPlan().items[0].seen_progress"), 35);
  await runInContext("acceptPlan()", context);
  assert.equal(saved.items[0].seen_progress, 35);
});

test("an accepted report from the other sources sets the stamp; por revisar and rejected do not", () => {
  const { run } = pageContext();
  const pu = run(`effectivePlan({
    items: [{ id: "P06", window: "debia_terminar", seen_state: "no_visto", seen_progress: null, mark: "sin_evidencia", evidence_change_ids: ["C14"], reported_progress: 90 }],
    constraints: [], unplanned: [],
  }, { "fuentes-P06": "aceptado", "fuentes-P05": "por_revisar", "fuentes-P09": "rechazado", "fuentes-P04": "aceptado" }, [
    { id: "fuentes-P06", source: "fuentes", item_id: "P06", to: "terminado" },
    { id: "fuentes-P05", source: "fuentes", item_id: "P05", to: "en_curso" },
    { id: "fuentes-P09", source: "fuentes", item_id: "P09", to: "en_curso" },
    { id: "fuentes-P04", source: "fuentes", item_id: "P04", to: "en_curso" },
  ], (id) => ({
    P05: { start: "2026-12-21", end: "2026-12-22", reported_progress: 0 },
    P09: { start: "2026-12-29", end: "2026-12-30", reported_progress: 0 },
    P04: { start: "2026-12-20", end: "2026-12-23", reported_progress: 0 },
  })[id], "2026-12-21")`);
  const byId = Object.fromEntries(pu.items.map((i) => [i.id, i]));
  assert.equal(byId.P06.mark, "cumplido");
  assert.equal(byId.P06.seen_progress, 100);
  assert.equal(byId.P06.report_id, "fuentes-P06");
  assert.deepEqual(byId.P06.evidence_change_ids, ["C14"]);
  assert.equal(byId.P04.mark, "en_plazo");
  assert.equal(byId.P04.window, "en_ventana");
  assert.equal(byId.P04.discrepancy, "sub_informado");
  assert.equal(byId.P05.mark, null);
  assert.equal(byId.P05.por_revisar, true);
  assert.equal(byId.P09, undefined);
  assert.equal(run(`planGroups(${JSON.stringify(pu.items)}).late.length`), 0);
});

test("a dropped event stream without data does not break the page", () => {
  const listeners = {};
  function EventSource() { return { addEventListener: (name, fn) => { listeners[name] = fn; } }; }
  const { context } = pageContext({ EventSource });
  runInContext("connect()", context);
  assert.doesNotThrow(() => listeners.error({}));
});

test("summary counts bedroom cards as pending and keeps walkthrough-only readings informational", async () => {
  const { context, run } = pageContext({ LIB: await import("../lib/recomendar.mjs") });
  runInContext(`
    R = LIB;
    byId = { items: { P05: { front_id: "F07" } } };
    S.changes = [{ id: "C05", kind: "partida", item_id: "P05", front_id: "F07", verdict: "avance" }];
    S.fuentes.evidencias = [{ item_id: "P05", dice: "avance", confianza: 0.35 }];
  `, context);
  assert.deepEqual(run("dayChanges().map(decisionOf)"), ["pendiente", "frente"]);
  runInContext('S.decisions[reviewList()[0].id] = "por_revisar"', context);
  assert.deepEqual(run("dayChanges().map(decisionOf)"), ["por_revisar", "frente"]);
});

test("closing from the last card counts only decisions already made", () => {
  const { context, elements } = pageContext();
  runInContext(`
    S.changes = ["A", "B", "C"].map((id) => ({ id, front_id: "F01", verdict: "avance" }));
    S.decisions.C = "aceptado";
    S.reviewIdx = 3;
    renderDayClose();
  `, context);
  const html = elements.get("#av-done").innerHTML;
  assert.equal(html.match(/<p>[^0-9]*(\d+)/)[1], "1");
  assert.match(html, /class="cc"><b>2<\/b>/);
});

test("only a changed decision reopens acceptance and the next save uses the original proposal", async () => {
  const posts = [];
  const { context, run } = pageContext({
    setTimeout: (fn) => fn(),
    fetch: (url, options) => {
      if (url !== "/api/plan/aceptar") return new Promise(() => {});
      posts.push(JSON.parse(options.body));
      return Promise.resolve({ ok: true, json: async () => ({ accepted_by: "A1" }) });
    },
  });
  runInContext(`${GANTT_SETUP}
    S.changes = [{ id: "C2", kind: "partida", item_id: "I2", front_id: "F1", verdict: "avance" }];
    S.decisions = { C2: "por_revisar" };
    S.aceptado = { accepted_by: "A1", plan_aceptado: programPlan() };
    Object.assign($("#rv-card"), { insertAdjacentHTML() {}, classList: { add() {} } });
    showTab = (tab) => { S.tab = tab; };
  `, context);
  assert.equal(run("programPlan().items[1].mark"), null);
  await runInContext('decide("por_revisar")', context);
  assert.equal(run('tabStatus("resumen").s'), "done");
  await runInContext('S.reviewIdx = 0; decide("aceptado")', context);
  assert.equal(run("S.aceptado"), null);
  assert.equal(run("programPlan().items[1].mark"), "adelantado");
  assert.equal(posts.length, 0);
  await runInContext("Promise.all([acceptPlan(), acceptPlan()])", context);
  assert.equal(posts.length, 1);
  assert.deepEqual(posts[0].decisiones, { C2: "aceptado" });
  assert.deepEqual(posts[0].plan_aceptado, run("S.plan_update"));
  assert.equal(run('tabStatus("resumen").s'), "done");
  assert.equal(run("S.tab"), "manana");
});

test("an acceptance response cannot mark a newer decision as saved", async () => {
  const { context, run } = pageContext({
    setTimeout: (fn) => fn(),
    fetch: async (url) => url === "/api/plan/aceptar"
      ? { ok: true, json: async () => ({ accepted_by: "A1" }) }
      : new Promise(() => {}),
  });
  runInContext(`${GANTT_SETUP}
    S.changes = [{ id: "C2", kind: "partida", item_id: "I2", front_id: "F1", verdict: "avance" }];
    S.decisions = { C2: "aceptado" };
    Object.assign($("#rv-card"), { insertAdjacentHTML() {}, classList: { add() {} } });
  `, context);
  await runInContext('Promise.all([acceptPlan(), decide("rechazado")])', context);
  assert.equal(run("S.aceptado"), null);
  assert.equal(run("S.accepting"), false);
  assert.equal(run("programPlan().items[1].rejected"), true);
});

test("replaying sources after the video keeps a fully decided review closed on reload", async () => {
  const { context, run } = pageContext({ LIB: await import("../lib/recomendar.mjs") });
  runInContext(`${GANTT_SETUP}
    R = LIB;
    S.tab = "fuentes";
    S.changes = [{ id: "C2", kind: "partida", item_id: "I2", front_id: "F1", verdict: "avance" }];
    S.decisions = { C2: "aceptado", "fuentes-I1": "por_revisar" };
    focusFirstOpen();
    setFuentes({ evidencias: [{ item_id: "I1", dice: "avance", confianza: 0.35 }] });
  `, context);
  assert.equal(run("reviewList().length"), 2);
  assert.equal(run("revisionesMode()"), "done");
});

test("editing another item after clearing sources keeps the accepted report through a second save", async () => {
  const posts = [];
  const { context, elements, run } = pageContext({
    LIB: await import("../lib/recomendar.mjs"),
    setTimeout: (fn) => fn(),
    fetch: async (url, options) => {
      if (url !== "/api/plan/aceptar") return new Promise(() => {});
      posts.push(JSON.parse(options.body));
      return { ok: true, json: async () => ({ accepted_by: "A1", accepted_at: "2026-12-19T16:00:00Z" }) };
    },
  });
  runInContext(`${GANTT_SETUP}
    R = LIB;
    S.tab = "fuentes";
    S.changes = [{ id: "C2", kind: "partida", item_id: "I2", front_id: "F1", verdict: "avance" }];
    S.decisions = { "fuentes-I1": "aceptado", C2: "por_revisar" };
    const sources = { evidencias: [{ item_id: "I1", dice: "terminado", confianza: 0.95 }] };
    setFuentes(sources);
    Object.assign($("#rv-card"), { insertAdjacentHTML() {}, classList: { add() {} } });
    showTab = () => {};
    const accepted = programPlan();
  `, context);
  assert.equal(run("accepted.items[0].seen_progress"), 100);
  await runInContext("acceptPlan()", context);
  runInContext("setFuentes({})", context);
  assert.deepEqual(run("programPlan()"), run("accepted"));
  const reload = () => {
    context.saved = posts.at(-1);
    runInContext(`
      restoreAcceptance({ ...saved, aceptado: { accepted_by: "A1", accepted_at: "2026-12-19T16:00:00Z" } });
      renderGantt();
    `, context);
    assert.match(elements.get("#gantt").innerHTML, /data-ref="item:I1"/);
  };
  reload();
  assert.deepEqual(run("reviewList().map(c => c.id)"), ["C2"]);
  await runInContext('S.reviewIdx = 0; decide("aceptado")', context);
  assert.equal(run("S.aceptado"), null);
  assert.equal(run("programPlan().items[1].mark"), "adelantado");
  await runInContext("acceptPlan()", context);
  assert.equal(posts.length, 2);
  assert.deepEqual(posts[1].plan_aceptado.items[0], posts[0].plan_aceptado.items[0]);
  assert.equal(posts[1].decisiones["fuentes-I1"], "aceptado");
  reload();
  assert.equal(run("S.plan_update.items[0].seen_progress"), 0);
  assert.deepEqual(run("S.fuentes.evidencias"), []);
  assert.deepEqual(run("reviewList().map(c => c.id)"), ["C2"]);

  await runInContext('setFuentes(sources); S.reviewIdx = 1; decide("rechazado")', context);
  runInContext("setFuentes({})", context);
  assert.deepEqual(run("programPlan().items[0]"), run("S.plan_update.items[0]"));
});

test("Programa counts only unmet work as late and leaves missing evidence for review", () => {
  const { context, elements, run } = pageContext();
  runInContext(`${GANTT_SETUP}
    Object.assign(S.plan_update.items[0], { mark: "sin_evidencia", window: "debia_terminar", seen_progress: null });
    Object.assign(S.plan_update.items[1], { mark: "no_cumplido", window: "debia_terminar" });
    renderView();
  `, context);
  assert.equal(run('tabStatus("programa").t'), "1 atrasada");
  assert.match(elements.get("#kpis").innerHTML, /por_revisar"><span class="kpi-st"[^>]*>\?<\/span><b>1<\/b><span>Por revisar/);
  assert.match(elements.get("#kpis").innerHTML, /no_cumplido"><span class="kpi-st"[^>]*>✗<\/span><b>1<\/b><span>No cumplido/);
  runInContext("S.ganttView = 'detalle'; renderGantt();", context);
  assert.match(elements.get("#kpis").innerHTML, /por_revisar"><b>1<\/b>Por revisar/);
  assert.match(elements.get("#kpis").innerHTML, /no_cumplido"><b>1<\/b>No cumplido/);
  assert.equal(elements.get("#side").hidden, true);
  assert.equal(elements.get("#side").innerHTML, "");
});

test("with the orchestrator's revisiones the deck follows its order and its recommendation says where the reasoning came from", async () => {
  const { context, run } = pageContext({ LIB: await import("../lib/recomendar.mjs") });
  runInContext(`
    R = LIB;
    byId = { items: { P05: { front_id: "F07" } } };
    S.changes = [{ id: "C01", kind: "partida", item_id: "P01", front_id: "F03", verdict: "avance", to: "terminado" }, { id: "C02", kind: "partida", item_id: "P02", front_id: "F04", verdict: "avance", to: "terminado" }];
    S.plan_update = { items: [], constraints: [], unplanned: [] };
  `, context);
  assert.deepEqual(run("reviewList().map((c) => c.id)"), ["C01", "C02"], "without the orchestrator the local deck stays");
  assert.equal(run("recommendationOf(reviewList()[0]).razonamiento"), "reglas");

  runInContext(`S.orq = { razonamiento: "cache", pendientes: 0, revisiones: [
    { id: "C02", change_id: "C02", recomendacion: { opcion: "rechazar", motivo: "Se ve igual", observacion_ids: [] }, comentarios: [{ caso: "sin_avance", texto: "No avanzó" }], razonamiento: "cache" },
    { id: "fuentes-P05", item_id: "P05", cambio: { de: "en_curso", a: "terminado" }, recomendacion: { opcion: "por_revisar", motivo: "Solo un WhatsApp", observacion_ids: [] }, razonamiento: "modelo" },
  ] };`, context);
  assert.deepEqual(run("reviewList().map((c) => [c.id, c.source ?? null, c.front_id])"), [["C02", null, "F04"], ["fuentes-P05", "fuentes", "F07"]]);
  assert.deepEqual(run("recommendationOf(reviewList()[0])"), { opcion: "rechazar", motivo: "Se ve igual", observacion_ids: [], razonamiento: "cache" });
  assert.match(run("planningNote(reviewList()[0])"), /<p>No avanzó<\/p>/);
  assert.match(run("recommendationHtml(recommendationOf(reviewList()[1]))"), /<span class="rv-src modelo" title="[^"]+">Razonó el modelo<\/span>/);
});

test("the daily report opens with the page's decisions in its address", () => {
  const { context, run } = pageContext();
  assert.equal(run("reportUrl()"), "/api/reporte/diario?formato=html&decisiones=");
  runInContext(`S.decisions = { C01: "aceptado", "fuentes-P05": "por_revisar" };`, context);
  assert.equal(run("reportUrl()"), "/api/reporte/diario?formato=html&decisiones=C01%3Aaceptado%2Cfuentes-P05%3Apor_revisar");
});

test("the agents' log ignores the replay before sync and keeps one row per event", () => {
  const { context, run } = pageContext();
  const step = '{ at: "2026-12-21T12:00:00Z", tipo: "whatsapp", texto: "Leí 7 mensajes" }';
  runInContext(`S.agLive = false; HANDLERS["agente.paso"](${step});`, context);
  assert.equal(run("S.registro.length"), 0, "a replayed step waits for the route's snapshot");
  runInContext(`S.agLive = true; HANDLERS["agente.paso"](${step}); HANDLERS["agente.paso"](${step});`, context);
  assert.equal(run("S.registro.length"), 1);
  runInContext(`HANDLERS["orquestador.paso"]({ at: "2026-12-21T12:00:01Z", texto: "Cruzo", observacion_ids: [] });`, context);
  assert.deepEqual(run("[S.registro.length, S.orqBusy, tabStatus('agentes').t]"), [2, true, "trabajando"]);
});
