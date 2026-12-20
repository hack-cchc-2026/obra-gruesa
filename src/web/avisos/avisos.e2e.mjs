// Run with Playwright and Chromium installed: LLM_MODE=cache node src/web/avisos/avisos.e2e.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { start } from "../../server/main.mjs";
import { createStore } from "../../store/store.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
assert.equal(process.env.LLM_MODE, "cache");
const browser = await chromium.launch();
const { server, store } = await start({ port: 0, host: "127.0.0.1", store: createStore({ persist: false }) });
const origin = `http://127.0.0.1:${server.address().port}`;
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  await context.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  const page = await context.newPage();
  const other = await context.newPage();
  context.setDefaultTimeout(5000);
  await other.goto(origin + "/avisos");
  await other.locator(".head .btn").click();
  await other.fill("#aviso-texto", "Primer aviso de prueba");
  await other.uncheck('[data-pick-actor="A07"]');
  await other.click("button[type=submit]");
  await other.waitForSelector(".ack-btn");
  await page.goto(origin + "/avisos");
  await page.locator(".head .btn").tap();
  await page.fill("#aviso-plazo", "30");
  await page.fill("#aviso-hora", "14:00");
  await page.selectOption("#aviso-constraint", "R10");
  await page.uncheck('[data-pick-actor="A05"]');
  await page.fill("#aviso-texto", "Segundo mensaje");
  await other.click(".ack-btn");
  await page.waitForSelector(".aviso.acusado");
  const draft = await page.evaluate(() => [
    ...Array.from(document.querySelectorAll("textarea, input:not([type=checkbox]), select"), el => el.value),
    ...Array.from(document.querySelectorAll(":checked[data-pick-actor]"), el => el.dataset.pickActor),
    document.activeElement.id,
  ]);
  assert.deepEqual(draft, ["Segundo mensaje", "30", "14:00", "R10", "A07", "aviso-texto"]);
  await checkControls(page);
  await page.tap("button[type=submit]");
  await other.waitForSelector(".watch-hora");
  const sent = store.all("avisos").find(a => a.texto === "Segundo mensaje");
  assert.equal(sent.vigilancias[0].hora, "14:00");
  assert.equal(sent.vigilancias[0].condicion.constraint_id, "R10");
  assert.deepEqual(sent.to_actor_ids, ["A07"]);
  assert.equal(Date.parse(sent.deadline_at) - Date.parse(sent.creado_at), 30 * 60000);
  await checkControls(page);
  await page.tap(".ack-btn");
  await other.waitForFunction(() => document.querySelectorAll(".aviso.acusado").length === 2);
} finally {
  await browser.close();
  server.close();
}

async function checkControls(page) {
  for (const width of [320, 360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    const dimensions = await page.evaluate(() => {
      const controls = document.querySelectorAll("button, a, .actor-chip, textarea, select, input:not([type=checkbox])");
      const boxes = Array.from(controls, el => el.getBoundingClientRect());
      return [document.documentElement.scrollWidth, Math.min(...boxes.map(b => b.height)),
        boxes.every(b => b.left >= 0 && b.right <= innerWidth && b.width >= 44)];
    });
    console.log(width, dimensions);
    assert.equal(dimensions[0], width);
    assert.ok(dimensions[1] >= 44 && dimensions[2]);
  }
  await page.setViewportSize({ width: 390, height: 844 });
}
