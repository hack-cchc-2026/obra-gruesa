import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { createContext, runInContext } from "node:vm";

const app = readFileSync(new URL("./app.js", import.meta.url), "utf8");

test("future readings without a mark render without a stamp", () => {
  const unstampedTail = { offsetWidth: 84, style: {} };
  const ganttElement = {
    clientWidth: 1200,
    clientHeight: 600,
    style: { setProperty() {} },
    querySelectorAll(selector) {
      const anchor = this.innerHTML.match(/class="stamp-tail unstamped[^"]*" style="left:([\d.]+)px/);
      if (selector !== ".stamp-tail.unstamped" || !anchor) return [];
      unstampedTail.offsetLeft = Number(anchor[1]);
      return [unstampedTail];
    },
  };
  const elements = new Map([["#gantt", ganttElement]]);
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
  assert.equal(unstampedTail.style.left, "1108px");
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
