import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { createContext, runInContext } from "node:vm";

const app = readFileSync(new URL("./app.js", import.meta.url), "utf8");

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
  for (const action of [".plan-wrap click", "#plano-leer drop"]) {
    const { listeners, read } = planPlacement();
    listeners.get(action)({
      target: { closest: (selector) => selector === "#plano-leer svg" },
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
  runInContext('plan.selected = "F07"; renderPlanDetail();', context);
  assert.doesNotMatch(detail.innerHTML, /data-plan-evidence/);
  assert.match(detail.innerHTML, /Cumplida/);
  runInContext('plan.selected = "F09"; renderPlanDetail();', context);
  assert.doesNotMatch(detail.innerHTML, /data-plan-evidence/);
  assert.match(detail.innerHTML, /No visto/);
});

test("uploaded walkthrough evidence opens only the cited frame", () => {
  const media = { scrollIntoView() {} };
  const evidence = { append() {} };
  const file = { size: 100, name: "recorrido.mp4" };
  const xhr = { upload: {}, status: 202, responseText: '{"id":"sub-test"}', open() {}, send() { this.onload(); } };
  const context = createContext({
    URLSearchParams, location: { search: "" }, file,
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

test("future readings without a mark render without a stamp", () => {
  const elements = new Map();
  const context = createContext({
    URLSearchParams,
    location: { search: "" },
    document: {
      querySelectorAll: () => [],
      querySelector(selector) {
        if (!elements.has(selector)) {
          elements.set(selector, { clientWidth: 1200, clientHeight: 600, style: { setProperty() {} } });
        }
        return elements.get(selector);
      },
    },
    fetch: () => new Promise(() => {}),
  });
  runInContext(app, context);
  runInContext(`
    const future = { id: "I1", name: "Pintura", front_id: "F1", responsible_id: "A1", start: "2026-12-22", end: "2026-12-30" };
    const stamped = { ...future, id: "I2", name: "Moldaje", end: "2026-12-23" };
    S.obra = { items: [future, stamped], today: "2026-12-19", tomorrow: "2026-12-20" };
    S.prev = { date: "2026-12-18" };
    byId = { items: { I1: future, I2: stamped }, fronts: { F1: { name: "Hall" } }, actors: { A1: { name: "OT" } } };
    S.plan_update = {
      items: [
        { id: "I1", mark: null, window: "futura", seen_state: "sin_empezar", seen_progress: 0, evidence_change_ids: ["C1"] },
        { id: "I2", mark: "adelantado", seen_state: "en_curso", seen_progress: 50 },
      ],
      constraints: [], unplanned: [],
    };
    renderGantt(false);
    renderAccept();
  `, context);

  const gantt = elements.get("#gantt").innerHTML;
  assert.match(gantt, /Pintura/);
  assert.match(gantt, /\(sin sello\)/);
  assert.doesNotMatch(gantt, /data-ref="item:I1"/);
  assert.match(gantt, /data-ref="item:I2"/);
  assert.match(gantt, /class="g-lab"><b[^>]*>Pintura<\/b><span>[^<]+<\/span><i class="g-unstamped">\(sin sello\)<\/i>/);
  const accept = elements.get("#accept").innerHTML;
  assert.match(accept, /<span aria-hidden="true"><\/span><span>Pintura<\/span><em>\(sin sello\)<\/em>/);
  assert.match(accept, /<i class="adelantado"/);
  const impact = runInContext('impactHtml({ id: "C1" })', context);
  assert.match(impact, /Pintura.*\(sin sello\)/);
  assert.doesNotMatch(impact, /class="im /);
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
    location: { search: "" },
    document: { querySelectorAll: () => [], querySelector: (selector) => elements[selector] },
    fetch: () => new Promise(() => {}),
    requestAnimationFrame: (fn) => { frame = fn; },
  });
  runInContext(app, context);
  runInContext(`
    S.phone = { mananaId: "M1", idx: 0 };
    S.manana = [{ id: "M1", item_id: "I1", status: "en_riesgo", follow: [{ to_id: "A1", text: "Confirma el acceso" }] }];
    byId = { items: { I1: { name: "Pintura" } }, actors: { A1: { name: "Luis", role: "Capataz" } } };
    renderPhone();
  `, context);

  frame();
  assert.equal(input.style.height, "152px");
});
