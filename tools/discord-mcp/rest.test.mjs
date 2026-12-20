import assert from "node:assert/strict";
import { test } from "node:test";
import { discord } from "./rest.mjs";

test("every Discord request carries a timeout signal, so a stalled connection fails instead of hanging", async () => {
  const realFetch = globalThis.fetch;
  let signal;
  globalThis.fetch = async (url, init) => {
    signal = init.signal;
    return new Response(JSON.stringify({ id: "1" }), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  try {
    await discord("/webhooks/1/x", { auth: false, method: "POST", json: {} });
    assert.ok(signal instanceof AbortSignal);
    assert.equal(signal.aborted, false);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("thread creation propagates a timeout while reading the response body", async t => {
  const timeout = new DOMException("Body timed out", "TimeoutError");
  t.mock.method(globalThis, "fetch", async () => new Response(new ReadableStream({
    start(controller) {
      controller.error(timeout);
    },
  })));
  await assert.rejects(
    discord("/channels/1/threads", { auth: false, method: "POST", json: { name: "demo" } }),
    error => error === timeout,
  );
});

test("Discord returns thread data and accepts no-content responses", async t => {
  const thread = { id: "123", name: "demo" };
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json(thread));
  assert.deepEqual(await discord("/channels/1/threads", { auth: false, method: "POST", json: { name: "demo" } }), thread);
  fetch.mock.mockImplementation(async () => new Response(null, { status: 204 }));
  assert.deepEqual(await discord("/webhooks/1/x", { auth: false, method: "POST", json: {} }), {});
});
