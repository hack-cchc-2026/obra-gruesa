import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import * as THREE from "../../maqueta/vendor/three.module.js";

const source = readFileSync(new URL("./plan-scene.js", import.meta.url), "utf8");
const wallsFor = runInNewContext(source.slice(source.indexOf("const EYE"), source.indexOf("export function")) + "\nwallsFor");

test("a staircase has an opening at its foot but not onto the lower floor at its top", () => {
  const stairs = { x: 7, y: 4.5, w: 2.4, h: 5.5, stairs: true };
  const before = { x: 7, y: 0, w: 7, h: 4.5 };
  const after = { x: 7, y: 10, w: 7, h: 2 };
  const walls = wallsFor([stairs, before, after]);
  const wallAt = (z) => walls.some((w) => w.y === z && w.x <= 8.2 && w.x + w.w >= 8.2);
  assert.equal(wallAt(4.5), false);
  assert.equal(wallAt(10), true);
});

test("walking on a calibrated reconstruction follows the visible mesh, not schematic walls", () => {
  const element = () => ({
    append() {}, replaceChildren() {}, addEventListener() {}, setAttribute() {},
    style: { setProperty() {} }, clientWidth: 640, clientHeight: 400,
    offsetWidth: 30, offsetHeight: 20,
  });
  let position;
  class WebGLRenderer {
    domElement = element();
    getPixelRatio() { return 1; }
    setPixelRatio() {}
    setSize() {}
    render(scene, camera) {
      scene.updateMatrixWorld();
      camera.updateMatrixWorld();
      position = camera.position.clone();
    }
  }
  const createPlanScene = runInNewContext(
    source.slice(source.indexOf("const EYE")).replace("export function", "function") + "\ncreatePlanScene",
    {
      THREE: { ...THREE, WebGLRenderer }, document: { createElement: element },
      devicePixelRatio: 1, cancelAnimationFrame() {}, ResizeObserver: class { observe() {} },
    },
  );
  const view = createPlanScene(element(), {
    select() {}, selected: () => "F01", label: () => "Acceso", status: () => ({ label: "En curso", color: "#fff" }),
  });
  view.setLevel({ w: 4, h: 4 }, [{ id: "F01", x: 0, y: 0, w: 4, h: 4 }]);
  const scan = new THREE.Group();
  const slab = new THREE.Mesh(new THREE.BoxGeometry(8, .1, 8));
  slab.position.set(2, -.05, 2);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(.05, 3, 1));
  wall.position.set(2.35, 1.5, 3.12);
  scan.add(slab, wall);
  view.setModel(scan, true);
  view.setMode("walk");
  view.setVisible(true);
  view.step("right");
  const stoppedAtWall = position.x < 2.35;
  view.setMode("walk");
  view.step("back");
  view.step("back");
  assert.deepEqual({ stoppedAtWall, crossedOpening: position.z > 4 }, { stoppedAtWall: true, crossedOpening: true });
});
