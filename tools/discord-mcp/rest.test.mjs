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
