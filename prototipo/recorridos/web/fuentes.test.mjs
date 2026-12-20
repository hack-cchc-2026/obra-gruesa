import assert from "node:assert/strict";
import { test } from "node:test";

import { cleanPhone } from "./fuentes.js";

test("a WhatsApp contact needs 8 to 15 digits and keeps only the leading plus", () => {
  assert.equal(cleanPhone("+56 9 1234 5678"), "+56912345678");
  assert.equal(cleanPhone("(9) 1234-5678"), "912345678");
  assert.equal(cleanPhone("1234567"), null);
  assert.equal(cleanPhone("1234567890123456"), null);
  assert.equal(cleanPhone("+56 9 abc"), null);
  assert.equal(cleanPhone(""), null);
});
