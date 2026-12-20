import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

test("publishing a GLB preserves the previous model across a partial copy", (t) => {
  const run = spawnSync("python3", ["-B", "-c", `
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
from reconstruir import publish_model

with TemporaryDirectory() as directory:
    root = Path(directory)
    source, destination = root / "new.glb", root / "modelo.glb"
    source.write_bytes(b"new complete GLB")
    destination.write_bytes(b"previous complete GLB")

    def copy_then_fail(src, target):
        Path(target).write_bytes(b"partial GLB")
        assert destination.read_bytes() == b"previous complete GLB"
        raise OSError("disk full")

    with patch("reconstruir.shutil.copyfile", side_effect=copy_then_fail):
        try:
            publish_model(source, destination)
        except OSError as error:
            assert str(error) == "disk full"
        else:
            raise AssertionError("copy failure was not reported")

    assert destination.read_bytes() == b"previous complete GLB"
    assert set(root.iterdir()) == {source, destination}
    publish_model(source, destination)
    assert destination.read_bytes() == b"new complete GLB"
`], { cwd: fileURLToPath(new URL(".", import.meta.url)), encoding: "utf8" });
  if (run.error?.code === "ENOENT") return t.skip("python3 no está instalado");
  assert.ifError(run.error);
  assert.equal(run.status, 0, run.stderr);
});

test("global mapping reports its optional dependency when PyCOLMAP is missing", (t) => {
  const run = spawnSync("python3", ["-B", "-S", "-c", `
from reconstruir import global_models

global_models(None, None, None, 1)
`], { cwd: fileURLToPath(new URL(".", import.meta.url)), encoding: "utf8" });
  if (run.error?.code === "ENOENT") return t.skip("python3 no está instalado");
  assert.ifError(run.error);
  assert.equal(run.status, 1);
  assert.equal(run.stderr.trim(), "El modo --global requiere pycolmap 4.2.1. Consulta README.md.");
});
