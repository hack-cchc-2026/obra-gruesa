import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import * as THREE from "../../maqueta/vendor/three.module.js";

const source = readFileSync(new URL("./plan-scene.js", import.meta.url), "utf8");
const wallsFor = runInNewContext(source.slice(source.indexOf("const EYE"), source.indexOf("export function")) + "\nwallsFor");

test("schematic entries reject the wall margin and accept the interior of a room", () => {
  const canStandOnPlan = runInNewContext(
    source.slice(source.indexOf("const EYE"), source.indexOf("export function createPlanScene"))
      .replace("export function", "function") + "\ncanStandOnPlan",
  );
  const rooms = [{ x: 9.4, y: 4.5, w: 4.6, h: 5.5 }];
  assert.equal(canStandOnPlan(rooms, 13.9, 7), false);
  assert.equal(canStandOnPlan(rooms, 13, 7), true);
});

test("a staircase has an opening at its foot but not onto the lower floor at its top", () => {
  const stairs = { x: 7, y: 4.5, w: 2.4, h: 5.5, stairs: true };
  const before = { x: 7, y: 0, w: 7, h: 4.5 };
  const after = { x: 7, y: 10, w: 7, h: 2 };
  const walls = wallsFor([stairs, before, after]);
  const wallAt = (z) => walls.some((w) => w.y === z && w.x <= 8.2 && w.x + w.w >= 8.2);
  assert.equal(wallAt(4.5), false);
  assert.equal(wallAt(10), true);
});

function testScene() {
  const listeners = new Map();
  let frame;
  const element = () => ({
    append() {}, replaceChildren() {}, addEventListener() {}, setAttribute() {},
    style: { setProperty() {} }, clientWidth: 640, clientHeight: 400,
    offsetWidth: 30, offsetHeight: 20,
  });
  let camera;
  class WebGLRenderer {
    domElement = { ...element(), getBoundingClientRect: () => ({ left: 0, top: 0, width: 640, height: 400 }),
      addEventListener: (name, listener) => listeners.set(name, listener) };
    getPixelRatio() { return 1; }
    setPixelRatio() {}
    setSize() {}
    render(scene, activeCamera) {
      scene.updateMatrixWorld();
      activeCamera.updateMatrixWorld();
      camera = activeCamera;
    }
  }
  const createPlanScene = runInNewContext(
    source.slice(source.indexOf("const EYE")).replaceAll("export function", "function") + "\ncreatePlanScene",
    {
      THREE: { ...THREE, WebGLRenderer }, document: { createElement: element },
      devicePixelRatio: 1, cancelAnimationFrame() {},
      requestAnimationFrame: (callback) => (frame = callback, 1),
      ResizeObserver: class { observe() {} },
    },
  );
  const view = createPlanScene(element(), {
    select() {}, selected: () => "F01", label: () => "Acceso", status: () => ({ label: "En curso", color: "#fff" }),
  });
  view.setLevel({ w: 4, h: 4 }, [{ id: "F01", x: 0, y: 0, w: 4, h: 4 }]);
  let now = 0;
  const nextFrame = () => {
    const callback = frame;
    frame = null;
    callback?.(now += 16);
  };
  return { view, camera: () => camera, nextFrame, tap(key) {
    const event = { key, code: `Key${key.toUpperCase()}`, preventDefault() {}, stopPropagation() {} };
    listeners.get("keydown")(event);
    nextFrame();
    listeners.get("keyup")(event);
    nextFrame();
  } };
}

test("a calibrated reconstruction preserves a downward pitch while facing +Z", () => {
  const { view, camera } = testScene();
  const direction = new THREE.Vector3(0, -.6, .8);
  const scan = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2));
  scan.name = "Recorrido";
  scan.userData.viewpoints = JSON.stringify([{ position: [0, 1, 0], direction: direction.toArray() }]);
  view.setModel(scan, true);
  view.setMode("walk");
  view.setVisible(true);
  assert.ok(camera().getWorldDirection(new THREE.Vector3()).distanceTo(direction) < 1e-10);
});

test("a splat uses its supplied route and releases its buffers when switching periods", () => {
  const { view, camera, nextFrame } = testScene();
  const splat = new THREE.Group();
  splat.getBoundingBox = () => new THREE.Box3(new THREE.Vector3(-2000, -2000, -2000), new THREE.Vector3(2000, 2000, 2000));
  let disposed = false;
  splat.dispose = () => { disposed = true; };
  view.setVisible(true);
  view.setMode("walk");
  view.setModel(splat, false, [
    { position: [0, 0, 1], direction: [0, 0, -1] },
    { position: [0, 0, -1], direction: [0, 0, -1] },
    { position: [0, 0, -3], direction: [0, 0, -1] },
  ]);
  assert.equal(view.hasRoute(), true);
  assert.equal(camera().position.z, 1);
  view.followRoute(1);
  for (let i = 0; i < 30; i++) nextFrame();
  assert.equal(camera().position.z, -1);
  view.setModel(null);
  assert.equal(view.hasRoute(), false);
  assert.equal(disposed, true);
});

test("a splat levels the model and recorded walk together", () => {
  const { view, camera } = testScene();
  const splat = new THREE.Group();
  splat.getBoundingBox = () => new THREE.Box3(new THREE.Vector3(-2, -2, -2), new THREE.Vector3(2, 2, 2));
  view.setVisible(true);
  view.setMode("walk");
  view.setModel(splat, false, [{ position: [1, 0, 0], direction: [0, 0, -1], up: [1, 0, 0] }]);
  const up = new THREE.Vector3(1, 0, 0).applyQuaternion(splat.quaternion);
  assert.ok(up.distanceTo(new THREE.Vector3(0, 1, 0)) < 1e-10);
  assert.ok(camera().position.distanceTo(up) < 1e-10);
  assert.ok(camera().getWorldDirection(new THREE.Vector3()).distanceTo(new THREE.Vector3(0, 0, -1)) < 1e-10);
});

test("changing the sector preserves the current splat stop and camera", () => {
  const { view, camera, nextFrame } = testScene();
  const stops = [1, -1, -3].map((z) => ({ position: [0, 0, z], direction: [0, 0, -1] }));
  const splat = new THREE.Group();
  splat.getBoundingBox = () => new THREE.Box3(new THREE.Vector3(-4, -4, -4), new THREE.Vector3(4, 4, 4));
  view.setVisible(true);
  view.setMode("walk");
  view.setModel(splat, false, stops);
  view.followRoute(1);
  for (let i = 0; i < 30; i++) nextFrame();
  assert.deepEqual(camera().position.toArray(), stops[1].position);

  view.setLevel({ w: 6, h: 6 }, [{ id: "F01", x: 0, y: 0, w: 6, h: 6 }]);
  assert.deepEqual(camera().position.toArray(), stops[1].position);
  view.followRoute(1);
  for (let i = 0; i < 30; i++) nextFrame();
  assert.deepEqual(camera().position.toArray(), stops[2].position);
});

test("route arrows glide through the registered camera stops and back", () => {
  const { view, camera, nextFrame } = testScene();
  const scan = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 3));
  scan.name = "Recorrido";
  scan.userData.viewpoints = JSON.stringify([
    { position: [0, 1, 0], direction: [0, 0, -1] },
    { position: [.01, 1, 0], direction: [0, 0, -1] },
    { position: [1, 1.25, 0], direction: [1, 0, 0] },
  ]);
  view.setModel(scan, false);
  view.setMode("walk");
  view.setVisible(true);
  assert.equal(view.hasRoute(), true);
  view.followRoute(1);
  nextFrame();
  nextFrame();
  assert.ok(camera().position.x > 0 && camera().position.x < 1);
  for (let frame = 0; frame < 30; frame++) nextFrame();
  assert.deepEqual(camera().position.toArray(), [1, 1.25, 0]);
  assert.ok(camera().getWorldDirection(new THREE.Vector3()).distanceTo(new THREE.Vector3(0, 0, -1)) < 1e-10);
  view.followRoute(-1);
  for (let frame = 0; frame < 30; frame++) nextFrame();
  assert.deepEqual(camera().position.toArray(), [.01, 1, 0]);
});

test("a floor click snaps to a nearby recorded viewpoint", () => {
  const { view, camera, nextFrame } = testScene();
  const scan = new THREE.Group();
  scan.name = "Recorrido";
  scan.userData.viewpoints = JSON.stringify([
    { position: [0, 2, 0], direction: [0, -.6, -.8] },
    { position: [0, 2, -2.66], direction: [0, -.6, -.8] },
  ]);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(12, .1, 12));
  slab.position.y = -.05;
  scan.add(slab);
  view.setModel(scan, false);
  view.setMode("walk");
  view.setVisible(true);
  assert.equal(view.goToDestination({ clientX: 320, clientY: 200 }), true);
  for (let frame = 0; frame < 30; frame++) nextFrame();
  assert.deepEqual(camera().position.toArray(), [0, 2, -2.66]);
});

test("a calibrated reconstruction starts at its own viewpoint and allows exploration across gaps", () => {
  const { view, camera } = testScene();
  const scan = new THREE.Group();
  scan.name = "Recorrido";
  scan.userData.viewpoints = JSON.stringify([{ position: [20, 1.55, 20], direction: [0, 0, -1] }]);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(1, .1, 1));
  slab.position.set(20, -.05, 20);
  const railing = new THREE.Mesh(new THREE.BoxGeometry(.05, .9, 1));
  railing.position.set(20.25, .45, 20);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(.05, 3, 1));
  wall.position.set(20.4, 1.5, 20);
  const otherSlab = slab.clone();
  otherSlab.position.x = 23;
  scan.add(slab, railing, wall, otherSlab);
  view.setModel(scan, true);
  view.setMode("walk");
  view.setVisible(true);
  const { position } = camera();
  assert.deepEqual(position.toArray(), [20, 1.55, 20]);
  view.step("right");
  assert.ok(position.x > 20.5, "incomplete geometry does not block movement across a gap");
  for (let i = 0; i < 12; i++) view.step("right");
  assert.ok(position.x > 23 && position.x < 25, "the camera stays near the reconstruction");
  view.setModel(null);
  view.step("right");
  assert.ok(position.x > 2 && position.x < 4, "the schematic keeps its own spawn and navigation");
});

test("vertical controls clear taller geometry on a mesh but do not lift the schematic camera", () => {
  const { view, camera, tap } = testScene();
  const stairs = new THREE.Mesh(new THREE.BoxGeometry(4, 3, 4));
  stairs.name = "Recorrido";
  stairs.userData.viewpoints = JSON.stringify([{ position: [0, 1, 0], direction: [0, 0, -1] }]);
  view.setModel(stairs, true);
  view.setMode("walk");
  view.setVisible(true);
  view.step("rise");
  const { position } = camera();
  assert.ok(Math.abs(position.y - 1.57) < 1e-10);
  tap("e");
  assert.ok(position.y > 1.57);
  for (let i = 0; i < 12; i++) view.step("rise");
  assert.ok(position.y > 1.5 && position.y < 3);
  const top = position.y;
  view.step("descend");
  assert.ok(position.y < top);
  const lower = position.y;
  tap("q");
  assert.ok(position.y < lower);
  view.setModel(null);
  view.step("rise");
  tap("e");
  assert.equal(position.y, 1.55);
});
