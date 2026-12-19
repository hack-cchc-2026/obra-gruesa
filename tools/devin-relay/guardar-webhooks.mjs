#!/usr/bin/env node
// Saves the Devin webhooks JSON in the macOS Keychain (obra-gruesa-devin-webhooks).
// The prompt of `security add-generic-password -w` keeps only the first 128 characters, and `-w <value>`
// would put the value in `ps` and the shell history. This reads the value from stdin and hands it to
// `security -i` on stdin, hex-encoded:  pbpaste | node tools/devin-relay/guardar-webhooks.mjs
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { userInfo } from "node:os";
import { parseHooks, usableHooks } from "./relay.mjs";

const SERVICE = "obra-gruesa-devin-webhooks";
const run = (args, input) => execFileSync("security", args, { input, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"], timeout: 10_000 });

const hooks = parseHooks(readFileSync(0, "utf8").trim());
if (!hooks) {
  console.error("Lo que llegó por la entrada no es un JSON válido; no guardé nada.");
  process.exit(1);
}
const { usable, rejected } = usableHooks(hooks);
if (!Object.keys(usable).length) {
  console.error("Ningún bot tiene una URL y un secreto válidos; no guardé nada.");
  process.exit(1);
}
const value = JSON.stringify(usable);
try {
  run(["-i"], `add-generic-password -U -a ${userInfo().username} -s ${SERVICE} -X ${Buffer.from(value).toString("hex")}\n`);
  if (run(["find-generic-password", "-s", SERVICE, "-w"]).trim() !== value) throw new Error("mismatch");
} catch {
  console.error(`No pude guardar o releer "${SERVICE}" en el llavero; no quedó verificado.`);
  process.exit(1);
}
console.log(`Guardado en el llavero (${value.length} caracteres). Con webhook: ${Object.keys(usable).join(", ")}.`);
if (rejected.length) console.log(`Sin webhook válido, no se despiertan por el relay: ${rejected.join(", ")}.`);
