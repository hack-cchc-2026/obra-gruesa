import assert from "node:assert/strict";
import { basename } from "node:path";
import { test } from "node:test";
import { CONFIANZAS, DEMO, NORMAS, TIPOS, detectarDesperfectos, normalizeHallazgos } from "./desperfectos.mjs";
import { calls } from "./llm.mjs";

const hallazgo = (h) => ({
  tipo: "orden_aseo", descripcion: "Escombros en el piso", box: [0.1, 0.5, 0.3, 0.2],
  confianza: "alta", descartado: false, razon: "Se ven restos", norma: null, ...h,
});

test("one model call per frame, findings follow the contract", async () => {
  const seen = [];
  const ask = async ({ images, cacheKey }) => {
    seen.push({ images, cacheKey });
    return { visto: "", hallazgos: [hallazgo({}), hallazgo({ tipo: "fisura", descartado: true, confianza: "baja" })] };
  };
  const frames = DEMO.slice(0, 2);
  const out = await detectarDesperfectos({ frames, ask });
  assert.equal(seen.length, 2);
  assert.deepEqual(seen.map((s) => s.images), frames.map((f) => [f.path]));
  assert.notEqual(seen[0].cacheKey, seen[1].cacheKey);
  assert.equal(out.length, 4);
  for (const h of out) {
    assert.deepEqual(Object.keys(h).sort(),
      ["box", "confianza", "descartado", "descripcion", "frame", "frame_t", "norma", "razon", "tipo"]);
    assert.ok(TIPOS.includes(h.tipo) && CONFIANZAS.includes(h.confianza));
    assert.equal(h.box.length, 4);
    assert.ok(h.box.every((v) => v >= 0 && v <= 1));
  }
  assert.equal(out[0].frame, frames[0].path);
});

test("a private frame never reaches the model and yields no finding", async () => {
  const seen = [];
  const ask = async ({ images }) => {
    seen.push(images);
    return { visto: "", hallazgos: [hallazgo({})] };
  };
  const out = await detectarDesperfectos({
    frames: [
      { path: "/no/existe/privado.jpg", frame_t: 7, private: true },
      { path: DEMO[0].path, frame_t: DEMO[0].frame_t },
    ],
    ask,
  });
  assert.deepEqual(seen, [[DEMO[0].path]]);
  assert.equal(out.length, 1);
  assert.equal(out[0].frame, DEMO[0].path);
});

test("a missing image fails naming only the file, not the full path", async () => {
  const ask = async () => { throw new Error("the model must not be called"); };
  await assert.rejects(
    detectarDesperfectos({ frames: [{ path: "/no/existe/falta.jpg", frame_t: 0 }], ask }),
    (err) => {
      assert.match(err.message, /No existe la imagen: falta\.jpg$/);
      assert.ok(!err.message.includes("/no/existe"));
      return true;
    },
  );
});

test("unknown tipo, missing box and uncited norma are dropped or nulled", () => {
  const out = normalizeHallazgos([
    hallazgo({ tipo: "humedad" }),
    hallazgo({ box: null }),
    hallazgo({ norma: "NCh 999 inventada" }),
    hallazgo({ norma: NORMAS[0], confianza: "segura" }),
  ], "f.jpg", 4);
  assert.equal(out.length, 2);
  assert.equal(out[0].norma, null);
  assert.equal(out[1].norma, NORMAS[0]);
  assert.equal(out[1].confianza, "baja");
});

test("cached demo set: replays with no live call and keeps the pitch findings", async (t) => {
  const previous = process.env.LLM_MODE;
  process.env.LLM_MODE = "cache";
  const before = calls.length;
  t.after(() => {
    if (previous === undefined) delete process.env.LLM_MODE;
    else process.env.LLM_MODE = previous;
    calls.length = before;
  });

  const out = await detectarDesperfectos({ frames: DEMO });
  const newCalls = calls.slice(before);
  assert.equal(newCalls.length, DEMO.length);
  assert.ok(newCalls.every((c) => c.path === "cache"));

  const of = (name) => out.filter((h) => basename(h.frame) === name);
  assert.ok(of("foto-12.jpg").some((h) => h.tipo === "electrico_expuesto" && !h.descartado),
    "foto-12: the open electrical box and cable on the floor are reported");
  assert.ok(of("t003.jpg").some((h) => h.tipo === "electrico_expuesto" && h.confianza === "alta" && !h.descartado),
    "r1 t003: the boxes without plates are reported with confianza alta");
  assert.ok(of("foto-01.jpg").some((h) => h.tipo === "fisura" && h.descartado),
    "foto-01: the curved line is discarded as a crack");
  assert.ok(!out.some((h) => h.tipo === "fisura" && !h.descartado), "no crack is reported in the demo set");
});
