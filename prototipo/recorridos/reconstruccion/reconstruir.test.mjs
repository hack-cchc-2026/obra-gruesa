import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

test("splat frame extraction rejects soft and unapproved video intervals", (t) => {
  const python = process.env.RECONSTRUCTION_PYTHON || "python3";
  if (spawnSync(python, ["-c", "import cv2, numpy"]).status !== 0 ||
      spawnSync("ffmpeg", ["-version"]).status !== 0) return t.skip("Requiere FFmpeg y OpenCV");
  const work = mkdtempSync(path.join(tmpdir(), "recorridos-splat-frames-"));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  const video = path.join(work, "test.mp4"), approved = path.join(work, "approved");
  const make = spawnSync("ffmpeg", [
    "-v", "error", "-f", "lavfi", "-i", "testsrc2=s=160x96:r=24:d=2",
    "-f", "lavfi", "-i", "color=black:s=160x96:r=24:d=1",
    "-filter_complex", "[0:v][1:v]concat=n=2:v=1:a=0", "-c:v", "libx264", video,
  ], { encoding: "utf8" });
  assert.equal(make.status, 0, make.stderr);
  const extract = spawnSync(python, [
    "-B", fileURLToPath(new URL("./extraer-splats.py", import.meta.url)),
    video, approved, "--keep", "0", ".8", "--keep", "2", "3",
  ], { encoding: "utf8" });
  assert.equal(extract.status, 0, extract.stderr);
  const frames = readdirSync(approved).map((name) => Number.parseInt(name, 10));
  assert.equal(frames.length, 3);
  assert.ok(frames.every((stamp) => stamp < 800));

  const rotated = path.join(work, "rotated.mp4"), upright = path.join(work, "upright");
  let rotate = spawnSync("ffmpeg", [
    "-v", "error", "-display_rotation:v:0", "90", "-i", video, "-c", "copy", rotated,
  ], { encoding: "utf8" });
  if (rotate.stderr?.includes("Unrecognized option 'display_rotation")) {
    rotate = spawnSync("ffmpeg", [
      "-v", "error", "-i", video, "-c", "copy", "-metadata:s:v:0", "rotate=90", rotated,
    ], { encoding: "utf8" });
  }
  assert.equal(rotate.status, 0, rotate.stderr);
  const extractRotated = spawnSync(python, [
    "-B", fileURLToPath(new URL("./extraer-splats.py", import.meta.url)),
    rotated, upright, "--keep", "0", ".8",
  ], { encoding: "utf8" });
  assert.equal(extractRotated.status, 0, extractRotated.stderr);
  const dimensions = spawnSync(python, [
    "-c", "import cv2, sys; print(cv2.imread(sys.argv[1]).shape[:2])",
    path.join(upright, readdirSync(upright)[0]),
  ], { encoding: "utf8" });
  assert.equal(dimensions.stdout.trim(), "(160, 96)");
});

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

test("splat walking stops stay in the largest group of shared 3D points", (t) => {
  const python = process.env.RECONSTRUCTION_PYTHON || "python3";
  if (spawnSync(python, ["-c", "import pycolmap"]).status !== 0) return t.skip("Requiere PyCOLMAP");
  const run = spawnSync(python, ["-B", "-c", `
import pycolmap as colmap
from importlib import import_module

viewpoints = import_module("poses-splats").viewpoints
model = colmap.Reconstruction()
model.add_camera_with_trivial_rig(colmap.Camera.create_from_model_name(1, "SIMPLE_PINHOLE", 50, 100, 100))
for image_id in (6, 4, 1, 2, 5, 3):
    image = colmap.Image(name=f"{image_id}.jpg", camera_id=1, image_id=image_id,
                         keypoints=[[45, 50], [55, 50]])
    model.add_image_with_trivial_frame(image, colmap.Rigid3d(colmap.Rotation3d(), [-image_id, 0, 0]))
for left, right in ((1, 3), (3, 5), (2, 4)):
    track = colmap.Track([colmap.TrackElement(left, 1), colmap.TrackElement(right, 0)])
    model.add_point3D([0, 0, 10], track)
stops = [pose["position"][0] for pose in viewpoints(model)]
assert stops == [1, 3, 5], stops
anchored_stops = [pose["position"][0] for pose in viewpoints(model, "4.jpg")]
assert anchored_stops == [2, 4], anchored_stops
`], { cwd: fileURLToPath(new URL(".", import.meta.url)), encoding: "utf8" });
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

test("sequential matching only enables loop detection when supplied a vocabulary tree", (t) => {
  const run = spawnSync("python3", ["-B", "-c", `
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import Mock, patch

from reconstruir import prepare_global_features

options = lambda **values: SimpleNamespace(loop_detection=False, vocab_tree_path=None, **values)
colmap = Mock(SequentialPairingOptions=options)
with patch.dict("sys.modules", pycolmap=colmap):
    for vocab in (None, Path("vocab-faiss.bin")):
        prepare_global_features(Path("frames"), Path("frames.db"), 3, vocab)
        pairing = colmap.match_sequential.call_args.args[2]
        assert pairing.overlap == 14
        assert pairing.loop_detection == (vocab is not None)
        assert pairing.vocab_tree_path == vocab
`], { cwd: fileURLToPath(new URL(".", import.meta.url)), encoding: "utf8" });
  if (run.error?.code === "ENOENT") return t.skip("python3 no está instalado");
  assert.ifError(run.error);
  assert.equal(run.status, 0, run.stderr);
});

test("full resolution disables all pipeline downscaling for a video or frame folder", (t) => {
  const run = spawnSync("python3", ["-B", "-c", `
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from unittest.mock import patch
from reconstruir import reconstruct

for full, video in [(True, True), (True, False), (False, True)]:
    with TemporaryDirectory() as directory:
        work = Path(directory)
        frames = work / "source"
        frames.mkdir()
        for i in range(3):
            (frames / f"{i}.jpg").touch()
        calls = {}

        def fake_run(*args, cwd=None):
            calls[args[:2] if args[0] == "colmap" else args[0]] = args
            if args[0] == "ffmpeg":
                for i in range(3):
                    (args[-1].parent / f"{i}.jpg").touch()
            if args[:2] == ("colmap", "model_converter"):
                (args[args.index("--output_path") + 1] / "images.txt").write_text(
                    "".join(f"1 1 1 1 1 1 1 1 1 {i}.jpg\\n\\n" for i in range(3)))
            if args[0] == "blender":
                (work / "modelo.glb").touch()

        def fake_mapper(images, db, sparse, inputs, threads):
            model = sparse / "0"
            model.mkdir()
            (model / "images.bin").touch()

        args = SimpleNamespace(input=work / "video.mp4" if video else frames, fps=3, global_mapper=False,
                               threads="1", full=full, anchor=None, max_faces=100, align=None, output=work / "out.glb")
        with patch("reconstruir.run", fake_run), patch("reconstruir.incremental_models", fake_mapper):
            reconstruct(args, work)
        if video:
            ffmpeg = calls["ffmpeg"]
            assert ("scale=" in ffmpeg[ffmpeg.index("-vf") + 1]) != full
        else:
            assert "ffmpeg" not in calls
        undistort = calls["colmap", "image_undistorter"]
        assert undistort[undistort.index("--max_image_size") + 1] == ("-1" if full else "1280")
        densify = calls["DensifyPointCloud"]
        assert densify[densify.index("--resolution-level") + 1] == ("0" if full else "2")
        if full:
            assert int(densify[densify.index("--max-resolution") + 1]) > 3840
`], { cwd: fileURLToPath(new URL(".", import.meta.url)), encoding: "utf8" });
  if (run.error?.code === "ENOENT") return t.skip("python3 no está instalado");
  assert.ifError(run.error);
  assert.equal(run.status, 0, run.stderr);
});
