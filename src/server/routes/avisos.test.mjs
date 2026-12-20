import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { start } from "../main.mjs";
import { createStore } from "../../store/store.mjs";
import { createFakeClock, createRealClock } from "../../avisos/reloj.mjs";
import { configureAvisosService } from "../../avisos/servicio.mjs";

let server;
let store;
let base;

before(async () => {
  store = createStore({ persist: false });
  ({ server } = await start({ port: 0, store }));
  base = `http://localhost:${server.address().port}`;
});

after(() => {
  server.closeAllConnections();
  server.close();
});

const post = async (path, body) => {
  const res = await fetch(base + path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body || {}),
  });
  return { status: res.status, json: await res.json() };
};

const getState = async () => (await fetch(`${base}/api/state`)).json();
const reset = () => post("/api/scene/reset");

function waitForSse(needle) {
  return fetch(`${base}/api/events`).then(async (res) => {
    const reader = res.body.getReader();
    let text = "";
    while (!text.includes(needle)) {
      const { value, done } = await reader.read();
      if (done) break;
      text += new TextDecoder().decode(value);
    }
    reader.cancel();
    return text;
  });
}

test("POST /api/avisos stores aviso, injects chat message per recipient, and emits aviso.creado SSE", async () => {
  await reset();
  const clock = createFakeClock("2026-12-21T21:15:00.000Z");
  configureAvisosService(store, { clock });

  const ssePromise = waitForSse('"aviso.creado"');
  await new Promise((r) => setTimeout(r, 40));

  const { status, json } = await post("/api/avisos", {
    finding_id: "F01",
    to_actor_ids: ["A05", "A07"],
    texto: "Confirmar horario de canalización oficina 7 antes de cerrar tabique.",
    plazo_min: 15,
  });

  assert.equal(status, 201);
  const { aviso } = json;
  assert.equal(aviso.finding_id, "F01");
  assert.deepEqual(aviso.to_actor_ids, ["A05", "A07"]);
  assert.equal(aviso.texto, "Confirmar horario de canalización oficina 7 antes de cerrar tabique.");
  assert.equal(aviso.creado_at, "2026-12-21T21:15:00.000Z");
  assert.equal(aviso.plazo_min, 15);
  assert.equal(aviso.deadline_at, "2026-12-21T21:30:00.000Z");
  assert.deepEqual(aviso.acuses, {});
  assert.equal(aviso.estado, "pendiente");
  assert.equal(aviso.llamada_id, null);

  const sse = await ssePromise;
  assert.match(sse, /"table":"avisos"/);
  assert.match(sse, /"aviso\.creado"/);

  const s = await getState();
  assert.equal(s.avisos.length, 1);
  for (const actorId of ["A05", "A07"]) {
    const msgs = s.messages.filter((m) => m.chat_id === actorId);
    assert.equal(msgs.length, 1);
    assert.equal(msgs[0].text, aviso.texto);
    assert.equal(msgs[0].from_id, s.meta.owner_id);
    assert.equal(msgs[0].finding_id, "F01");
    assert.equal(msgs[0].status, "delivered");
  }
});

test("POST /api/avisos/:id/acuse records partial then full acuse, emits aviso.acusado, and cancels escalation", async () => {
  await reset();
  const clock = createFakeClock("2026-12-21T21:15:00.000Z");
  let called = 0;
  configureAvisosService(store, {
    clock,
    importLlamada: async () => ({
      llamar: async () => {
        called += 1;
        return { id: "call-should-not-happen" };
      },
    }),
  });

  const created = await post("/api/avisos", {
    to_actor_ids: ["A05", "A07"],
    texto: "Confirmar cierre de oficina 7",
    plazo_min: 10,
  });
  const avisoId = created.json.aviso.id;

  const ssePromise = waitForSse('"aviso.acusado"');
  await new Promise((r) => setTimeout(r, 40));

  await clock.advanceBy(3 * 60_000);
  const firstAck = await post(`/api/avisos/${avisoId}/acuse`, { actor_id: "A05" });
  assert.equal(firstAck.status, 200);
  assert.equal(firstAck.json.aviso.estado, "pendiente");
  assert.equal(firstAck.json.aviso.acuses.A05, "2026-12-21T21:18:00.000Z");
  assert.match(await ssePromise, /"aviso\.acusado"/);

  await clock.advanceBy(2 * 60_000);
  const secondAck = await post(`/api/avisos/${avisoId}/acuse`, { actor_id: "A07" });
  assert.equal(secondAck.status, 200);
  assert.equal(secondAck.json.aviso.estado, "acusado");
  assert.equal(secondAck.json.aviso.acuses.A07, "2026-12-21T21:20:00.000Z");

  // Advancing past deadline must not escalate.
  await clock.advanceBy(20 * 60_000);
  const s = await getState();
  const stored = s.avisos.find((a) => a.id === avisoId);
  assert.equal(stored.estado, "acusado");
  assert.equal(stored.llamada_id, null);
  assert.equal(called, 0);
});

test("deadline expiration without full acuse falls back to simulado:true when llamada/servicio.mjs is missing", async () => {
  await reset();
  const clock = createFakeClock("2026-12-21T21:15:00.000Z");
  // Sin servicio de llamada inyectado: debe caer al fallback simulado.
  configureAvisosService(store, { clock, importLlamada: async () => null });

  const created = await post("/api/avisos", {
    to_actor_ids: ["A05", "A07"],
    texto: "Confirmar entrega de cajas de derivación",
    plazo_min: 10,
  });
  const avisoId = created.json.aviso.id;

  // Only one recipient acknowledges.
  await clock.advanceBy(2 * 60_000);
  await post(`/api/avisos/${avisoId}/acuse`, { actor_id: "A05" });

  const ssePromise = waitForSse('"aviso.escalado"');
  await new Promise((r) => setTimeout(r, 40));

  // Advance past the 10-minute deadline.
  await clock.advanceBy(9 * 60_000);

  const sse = await ssePromise;
  assert.match(sse, /"aviso\.escalado"/);

  const s = await getState();
  const stored = s.avisos.find((a) => a.id === avisoId);
  assert.equal(stored.estado, "escalado");
  assert.equal(stored.llamada_id, null);
  assert.equal(stored.simulado, true);
});

test("deadline expiration invokes llamada/servicio.mjs llamar() with jefe de obra and aviso_sin_acuse", async () => {
  await reset();
  const clock = createFakeClock("2026-12-21T21:15:00.000Z");
  const calls = [];
  configureAvisosService(store, {
    clock,
    importLlamada: async () => ({
      llamar: async (payload) => {
        calls.push(payload);
        return { id: "call-jefe-01" };
      },
    }),
  });

  const created = await post("/api/avisos", {
    to_actor_ids: ["A03"],
    texto: "Confirmar cuadrilla de escalera para mañana",
    plazo_min: 5,
  });
  const avisoId = created.json.aviso.id;

  await clock.advanceBy(5 * 60_000);

  assert.equal(calls.length, 1);
  assert.equal(calls[0].to_actor_id, "A02");
  assert.equal(calls[0].motivo, "aviso_sin_acuse");
  assert.equal(calls[0].contexto.aviso.id, avisoId);
  assert.deepEqual(calls[0].acciones_permitidas, ["acusar_recibo", "reenviar"]);

  const stored = (await getState()).avisos.find((a) => a.id === avisoId);
  assert.equal(stored.estado, "escalado");
  assert.equal(stored.llamada_id, "call-jefe-01");
});

test("POST /api/avisos/:id/vigilar calls llamar (or sets simulado:true) at 13:00 if R07 is still pendiente", async () => {
  await reset();
  // 2026-12-22 09:00 Chile (UTC-3) = 2026-12-22T12:00:00Z
  const clock = createFakeClock("2026-12-22T12:00:00.000Z");
  const calls = [];
  configureAvisosService(store, {
    clock,
    importLlamada: async () => ({
      llamar: async (payload) => {
        calls.push(payload);
        return { id: "call-r07-1300" };
      },
    }),
  });

  const created = await post("/api/avisos", {
    to_actor_ids: ["A07"],
    texto: "Paula, recuerda firmar protocolo R07 antes de las 13:00",
    plazo_min: 30,
  });
  const avisoId = created.json.aviso.id;
  await post(`/api/avisos/${avisoId}/acuse`, { actor_id: "A07" });

  const vig = await post(`/api/avisos/${avisoId}/vigilar`, {
    hora: "13:00",
    condicion: { tipo: "restriccion_liberada", constraint_id: "R07" },
  });
  assert.equal(vig.status, 200);
  assert.equal(vig.json.vigilancia.programada_at, "2026-12-22T16:00:00.000Z");

  // Advance to 13:00 Chile (16:00 UTC) with R07 still pendiente.
  await clock.advanceTo("2026-12-22T16:00:00.000Z");

  assert.equal(calls.length, 1);
  assert.equal(calls[0].to_actor_id, "A02");
  assert.equal(calls[0].motivo, "restriccion_no_liberada");
  assert.equal(calls[0].contexto.aviso.id, avisoId);
  assert.equal(calls[0].contexto.constraint.id, "R07");
  assert.deepEqual(calls[0].acciones_permitidas, ["mover_partida", "reenviar"]);

  const stored = (await getState()).avisos.find((a) => a.id === avisoId);
  assert.equal(stored.estado, "escalado");
  assert.equal(stored.llamada_id, "call-r07-1300");
  assert.equal(stored.vigilancias[0].estado, "escalada");
});

test("POST /api/avisos/:id/vigilar sets simulado:true at 13:00 when servicio.mjs is missing and R07 is pendiente", async () => {
  await reset();
  const clock = createFakeClock("2026-12-22T12:00:00.000Z");
  configureAvisosService(store, { clock, importLlamada: async () => null });

  const created = await post("/api/avisos", {
    to_actor_ids: ["A07"],
    texto: "Revisar firma de protocolo R07",
    plazo_min: 30,
  });
  const avisoId = created.json.aviso.id;
  await post(`/api/avisos/${avisoId}/acuse`, { actor_id: "A07" });

  await post(`/api/avisos/${avisoId}/vigilar`, {
    hora: "13:00",
    condicion: { tipo: "restriccion_liberada", constraint_id: "R07" },
  });

  await clock.advanceTo("2026-12-22T16:00:00.000Z");

  const stored = (await getState()).avisos.find((a) => a.id === avisoId);
  assert.equal(stored.estado, "escalado");
  assert.equal(stored.llamada_id, null);
  assert.equal(stored.simulado, true);
  assert.equal(stored.vigilancias[0].simulado, true);
});

test("POST /api/avisos/:id/vigilar does NOT call when R07 is already liberada before 13:00 and records history", async () => {
  await reset();
  const clock = createFakeClock("2026-12-22T12:00:00.000Z");
  let called = 0;
  configureAvisosService(store, {
    clock,
    importLlamada: async () => ({
      llamar: async () => {
        called += 1;
        return { id: "call-unexpected" };
      },
    }),
  });

  const created = await post("/api/avisos", {
    to_actor_ids: ["A07"],
    texto: "Paula, avisa cuando quede firmado el protocolo R07",
    plazo_min: 30,
  });
  const avisoId = created.json.aviso.id;
  await post(`/api/avisos/${avisoId}/acuse`, { actor_id: "A07" });

  await post(`/api/avisos/${avisoId}/vigilar`, {
    hora: "13:00",
    condicion: { tipo: "restriccion_liberada", constraint_id: "R07" },
  });

  // Release R07 at 11:30 Chile (14:30 UTC), before 13:00.
  await clock.advanceTo("2026-12-22T14:30:00.000Z");
  store.update("constraints", "R07", { status: "liberada", released_at: "2026-12-22T14:30:00.000Z" });

  // Advance to 13:00 Chile (16:00 UTC).
  await clock.advanceTo("2026-12-22T16:00:00.000Z");

  assert.equal(called, 0);
  const stored = (await getState()).avisos.find((a) => a.id === avisoId);
  assert.equal(stored.estado, "acusado");
  assert.equal(stored.llamada_id, null);
  assert.equal(stored.vigilancias[0].estado, "cumplida");
  assert.ok(stored.historial.some((h) => h.tipo === "vigilancia.cumplida" && h.constraint_id === "R07"));
});

test("GET /avisos serves the dashboard HTML", async () => {
  const res = await fetch(`${base}/avisos`);
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /Avisos · Torre de control/);
});

test("POST /api/audit preserves pending aviso deadline and watch timers", async () => {
  await reset();
  const clock = createFakeClock("2026-12-22T12:00:00.000Z");
  configureAvisosService(store, { clock });

  const created = await post("/api/avisos", {
    to_actor_ids: ["A05"],
    texto: "Confirmar canalización oficina 7",
    plazo_min: 10,
  });
  const avisoId = created.json.aviso.id;
  await post(`/api/avisos/${avisoId}/vigilar`, {
    hora: "13:00",
    condicion: { tipo: "restriccion_liberada", constraint_id: "R07" },
  });

  // Running audit triggers store.replace(...) which emits a reset event.
  const auditRes = await post("/api/audit");
  assert.equal(auditRes.status, 200);

  await clock.advanceBy(10 * 60_000);
  let stored = (await getState()).avisos.find((a) => a.id === avisoId);
  assert.equal(stored.estado, "escalado");
  assert.equal(stored.simulado, true);

  await clock.advanceTo("2026-12-22T16:00:00.000Z");
  stored = (await getState()).avisos.find((a) => a.id === avisoId);
  assert.equal(stored.vigilancias[0].estado, "escalada");
});

test("reinitializing avisos service rehydrates timers for persisted pending avisos and watches", async () => {
  await reset();
  const clock1 = createFakeClock("2026-12-22T12:00:00.000Z");
  configureAvisosService(store, { clock: clock1 });

  const created = await post("/api/avisos", {
    to_actor_ids: ["A03"],
    texto: "Confirmar cuadrilla de escalera",
    plazo_min: 15,
  });
  const avisoId = created.json.aviso.id;

  // Simulate restart: new service instance with a new clock attached to the same persisted state.
  const clock2 = createFakeClock("2026-12-22T12:05:00.000Z");
  configureAvisosService(store, { clock: clock2 });

  await clock2.advanceBy(10 * 60_000);
  const stored = (await getState()).avisos.find((a) => a.id === avisoId);
  assert.equal(stored.estado, "escalado");
  assert.equal(stored.simulado, true);
});

test("createRealClock preserves elapsed scene time across restarts via persisted meta anchor", async () => {
  await reset();
  const sceneMs = Date.parse(store.now());
  // Anchor the clock 5 minutes in the past (simulating 5 min elapsed before restart).
  const fiveMinAgoWall = Date.now() - 5 * 60_000;
  store.setMeta({ avisos_clock: { scene_ms: sceneMs, wall_ms: fiveMinAgoWall } });

  const restartedClock = createRealClock(store);
  const elapsed = restartedClock.nowMs() - sceneMs;
  assert.ok(elapsed >= 5 * 60_000 - 100 && elapsed < 5 * 60_000 + 5_000, `expected ~5 min elapsed, got ${elapsed}ms`);
});

test("restarting server with an already-expired aviso escalates it on startup and rejects downgrading on late acuse", async () => {
  const { buildSeed } = await import("../../store/seed.mjs");
  const restartedStore = createStore({ persist: false });
  const seeded = buildSeed();
  const sceneMs = Date.parse(seeded.meta.now);
  // Simulate 20 min elapsed since scene start; aviso created at +0m with 10m plazo expired 10 min ago.
  seeded.meta.avisos_clock = { scene_ms: sceneMs, wall_ms: Date.now() - 20 * 60_000 };
  seeded.avisos = [
    {
      id: "avi-expired-restart",
      finding_id: null,
      to_actor_ids: ["A05"],
      texto: "Aviso vencido antes de reiniciar",
      creado_at: new Date(sceneMs).toISOString(),
      plazo_min: 10,
      deadline_at: new Date(sceneMs + 10 * 60_000).toISOString(),
      acuses: {},
      estado: "pendiente",
      llamada_id: null,
      vigilancias: [],
      historial: [],
      evento: "aviso.creado",
    },
  ];
  restartedStore.replace(seeded);

  const { server: restartedServer } = await start({ port: 0, store: restartedStore });
  const restartedBase = `http://localhost:${restartedServer.address().port}`;
  try {
    // Opening /avisos only fetches /api/state (never /api/avisos) — expired aviso must already be escalado.
    const state = await (await fetch(`${restartedBase}/api/state`)).json();
    const expired = state.avisos.find((a) => a.id === "avi-expired-restart");
    assert.equal(expired.estado, "escalado");
    assert.equal(expired.escalamiento_motivo, "aviso_sin_acuse");
    assert.equal(expired.simulado, true);

    // A late acuse must NOT downgrade estado back to "acusado".
    const lateRes = await fetch(`${restartedBase}/api/avisos/avi-expired-restart/acuse`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ actor_id: "A05" }),
    });
    assert.equal(lateRes.status, 200);
    const lateJson = await lateRes.json();
    assert.equal(lateJson.aviso.estado, "escalado");
    assert.equal(lateJson.aviso.escalamiento_motivo, "aviso_sin_acuse");
  } finally {
    restartedServer.closeAllConnections();
    restartedServer.close();
  }
});

test("late acuse arriving after deadline escalates before recording acuse", async () => {
  await reset();
  let currentMs = Date.parse("2026-12-22T12:00:00.000Z");
  // Clock whose timer never fires automatically, simulating a late POST racing ahead of the timer.
  const manualClock = {
    nowMs: () => currentMs,
    nowIso: () => new Date(currentMs).toISOString(),
    schedule: () => () => {},
  };
  configureAvisosService(store, { clock: manualClock, importLlamada: async () => ({ llamar: async () => ({ llamada_id: "llamada-test", simulado: true }) }) });

  const created = await post("/api/avisos", {
    to_actor_ids: ["A05"],
    texto: "Confirmar hormigón",
    plazo_min: 10,
  });
  const avisoId = created.json.aviso.id;

  // Jump past the 10-minute deadline without firing the timer.
  currentMs += 15 * 60_000;
  const late = await post(`/api/avisos/${avisoId}/acuse`, { actor_id: "A05" });
  assert.equal(late.status, 200);
  assert.equal(late.json.aviso.estado, "escalado");
  assert.equal(late.json.aviso.escalamiento_motivo, "aviso_sin_acuse");
  assert.equal(late.json.aviso.simulado, true);
  const tipos = late.json.aviso.historial.map((h) => h.tipo);
  assert.ok(tipos.indexOf("aviso.escalado") >= 0 && tipos.indexOf("aviso.escalado") < tipos.indexOf("aviso.acusado"));
});

test("watch escalation distinguishes restriccion_no_liberada from aviso_sin_acuse in model and UI metadata", async () => {
  await reset();
  // 12:45 Chile = 15:45 UTC; plazo 30 min -> deadline 13:15 Chile (16:15 UTC).
  const clock = createFakeClock("2026-12-22T15:45:00.000Z");
  configureAvisosService(store, { clock, importLlamada: async () => ({ llamar: async () => ({ llamada_id: "llamada-test", simulado: true }) }) });

  const created = await post("/api/avisos", {
    to_actor_ids: ["A05"],
    texto: "Revisar entrega de cajas R07 antes de las 13:00",
    plazo_min: 30,
  });
  const avisoId = created.json.aviso.id;

  // Full acuse at 12:50 Chile (before 13:00 watch and before 13:15 deadline).
  await clock.advanceBy(5 * 60_000);
  await post(`/api/avisos/${avisoId}/acuse`, { actor_id: "A05" });

  // Schedule 13:00 watch on R07 (still pendiente).
  await post(`/api/avisos/${avisoId}/vigilar`, {
    hora: "13:00",
    condicion: { tipo: "restriccion_liberada", constraint_id: "R07" },
  });

  // Advance to 13:00 Chile (16:00 UTC), 15 min BEFORE the 13:15 acuse deadline.
  await clock.advanceTo("2026-12-22T16:00:00.000Z");

  const stored = (await getState()).avisos.find((a) => a.id === avisoId);
  assert.equal(stored.estado, "escalado");
  assert.equal(stored.escalamiento_motivo, "restriccion_no_liberada");
  assert.equal(stored.escalamiento_hora, "13:00");
  assert.equal(stored.escalamiento_constraint_id, "R07");
  assert.equal(stored.escalado_at, "2026-12-22T16:00:00.000Z");
});

for (const watchFirst of [true, false]) {
  test(`the deadline and watch each ring once, watch first: ${watchFirst}`, async () => {
    await reset();
    const clock = createFakeClock("2026-12-22T15:59:00Z");
    const service = configureAvisosService(store, { clock });
    const { aviso } = service.crearAviso({ to_actor_ids: ["A05"], texto: "Revisar la oficina", plazo_min: watchFirst ? 5 : 1 });
    const hora = watchFirst ? "13:00" : "13:04";
    service.programarVigilancia(aviso.id, { hora, condicion: { tipo: "restriccion_liberada", constraint_id: "R07" } });
    await clock.advanceBy(60000);
    const first = store.all("llamadas")[0];
    assert.equal(first.status, "sonando");
    assert.equal((await post(`/api/llamadas/${first.id}/contestar`)).status, 200);
    const restarted = configureAvisosService(store, { clock });
    await restarted.ready;
    await clock.advanceBy(4 * 60000);
    await restarted.escalarPorPlazo(aviso.id);
    const calls = store.all("llamadas");
    assert.deepEqual(calls.map(c => c.status), ["en_curso", "en_espera"]);
    const watch = calls[watchFirst ? 0 : 1];
    const description = store.get("constraints", "R07").description;
    for (const line of [watch.opening, watch.variables.hechos, watch.hechos.title]) {
      assert.ok(line.includes(hora) && line.includes(description));
    }
    assert.deepEqual(watch.acciones, ["reenviar"]);
    const history = store.get("avisos", aviso.id).historial.filter(e => e.tipo === "aviso.escalado");
    assert.deepEqual(history.map(e => e.motivo).sort(), ["aviso_sin_acuse", "restriccion_no_liberada"]);
  });
}
