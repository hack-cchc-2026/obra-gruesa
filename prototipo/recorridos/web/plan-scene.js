import * as THREE from "/vendor/three.module.js";

const EYE = 1.55;
const WALL = .14;
const RADIUS = .28;
const RISER = .13;
const DIRECTIONS = { forward: [0, 1, 0], back: [0, -1, 0], left: [-1, 0, 0], right: [1, 0, 0], rise: [0, 0, 1], descend: [0, 0, -1] };
const KEYS = { w: "forward", s: "back", a: "left", d: "right", e: "rise", q: "descend", ArrowUp: "forward", ArrowDown: "back", ArrowLeft: "left", ArrowRight: "right" };
const clamp = (value, min, max) => Math.max(min, Math.min(value, max));
const contains = (r, x, z) => x >= r.x && x <= r.x + r.w && z >= r.y && z <= r.y + r.h;
const stairSteps = (room) => room.upper ? 4 : 16;
const stairRise = (room, z) => clamp((z - room.y) / room.h, 0, 1) * stairSteps(room) * RISER;

function wallsFor(rooms) {
  const walls = [];
  for (const horizontal of [true, false]) {
    const start = horizontal ? "x" : "y";
    const size = horizontal ? "w" : "h";
    const axis = horizontal ? "y" : "x";
    const depth = horizontal ? "h" : "w";
    const axes = new Set(rooms.flatMap((r) => [r[axis], r[axis] + r[depth]]).map((n) => +n.toFixed(3)));
    for (const line of axes) {
      const edges = rooms.filter((r) => Math.abs(r[axis] - line) < .001 || Math.abs(r[axis] + r[depth] - line) < .001);
      const marks = [...new Set(edges.flatMap((r) => [r[start], r[start] + r[size]]).map((n) => +n.toFixed(3)))].sort((a, b) => a - b);
      for (let i = 1; i < marks.length; i++) {
        const [lo, hi] = [marks[i - 1], marks[i]];
        const mid = (lo + hi) / 2;
        const neighbors = edges.filter((r) => mid > r[start] && mid < r[start] + r[size]);
        if (!neighbors.length) continue;
        const low = neighbors.every((r) => r.id === "F02") || neighbors.some((r) => r.void);
        const opening = Math.min(1.3, hi - lo);
        const stairs = neighbors.find((r) => r.stairs);
        const opensAtLanding = !stairs || stairRise(stairs, horizontal ? line : mid + opening / 2) <= RISER;
        const gap = neighbors.length === 2 && !low && opensAtLanding ? opening : 0;
        for (const [a, b] of gap ? [[lo, mid - gap / 2], [mid + gap / 2, hi]] : [[lo, hi]]) {
          if (b - a > .04) walls.push({ x: horizontal ? a : line, y: horizontal ? line : a, w: horizontal ? b - a : 0, h: horizontal ? 0 : b - a, low });
        }
      }
    }
  }
  return walls;
}

export function createPlanScene(host, { select, selected, label, status }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute("aria-label", "Modelo de los frentes. En modo Caminar, usa las flechas o WASD.");
  host.append(canvas);
  const tags = document.createElement("div");
  tags.className = "plan-tags";
  host.append(tags);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#17212b");
  const fog = new THREE.Fog("#17212b", 23, 67);
  scene.add(new THREE.HemisphereLight("#eaf4ff", "#657689", 2));
  const sun = new THREE.DirectionalLight("#fff1d8", 2.25);
  sun.position.set(-9, 14, 5);
  scene.add(sun);
  const body = new THREE.Group();
  const wallGroup = new THREE.Group();
  const capture = new THREE.Group();
  scene.add(body, capture);
  const grid = new THREE.GridHelper(100, 100, "#44617a", "#293b4a");
  grid.position.y = -.41;
  scene.add(grid);
  const camera = new THREE.PerspectiveCamera(47, 1, .05, 112);
  camera.rotation.order = "YXZ";
  const projected = new THREE.Vector3();
  const ray = new THREE.Raycaster();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const center = new THREE.Vector3();
  const material = (color) => new THREE.MeshStandardMaterial({ color, roughness: .83 });
  const concrete = material("#c8c0b3"), base = material("#777d83"), neutral = material("#989b98");
  const tread = material("#a49c8d"), lines = new THREE.LineBasicMaterial({ color: "#777b7c" });
  const joint = material("#868880");
  const glass = material("#708c9b");
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const edges = new THREE.EdgesGeometry(geometry);
  let rooms = [], walls = [], markers = [], mode = "orbit", visible = false;
  let floor, scan;
  let distance = 23, yaw = -.66, pitch = .79, drag;
  let walkX = 0, walkZ = 0, walkY = EYE, walkYaw = 0, walkPitch = 0;
  let frame = 0, previous = 0;
  const pressed = new Map();

  function box(parent, mat, x, level, z, w, h, d, outline = false) {
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.position.set(x, level, z);
    mesh.scale.set(w, h, d);
    if (outline) mesh.add(new THREE.LineSegments(edges, lines));
    parent.add(mesh);
    return mesh;
  }
  function update() {
    for (const { room, button, surface } of markers) {
      const reading = status(room.id);
      button.setAttribute("aria-pressed", String(selected() === room.id));
      button.setAttribute("aria-label", `${label(room.id)}, ${reading.label}`);
      button.style.setProperty("--room-tone", reading.color);
      surface.color.set("#777d83").lerp(new THREE.Color(reading.color), selected() === room.id ? .69 : .32);
    }
    draw();
  }
  function setLevel(nextFloor, nextRooms) {
    floor = nextFloor;
    markers.forEach(({ surface }) => surface.dispose());
    tags.replaceChildren();
    markers = [];
    body.clear();
    wallGroup.clear();
    body.add(wallGroup);
    rooms = nextRooms;
    walls = wallsFor(rooms);
    for (const room of rooms) {
      const { x, y, w, h, id } = room;
      if (room.void) continue;
      const cx = x + w / 2, cz = y + h / 2;
      box(body, base, cx, -.2, cz, w, .4, h, true);
      const surface = id ? material("#777d83") : neutral;
      box(body, surface, cx, .01, cz, w - .12, .04, h - .12, true);
      if (id === "F04") {
        for (let i = 1; i < 4; i++) box(body, glass, x + i * w / 4, .044, cz, .025, .014, h - .18);
      }
      if (room.stairs) {
        const count = stairSteps(room);
        for (let i = 1; i <= count; i++) box(body, tread, cx, i * RISER / 2, y + (i - .5) * h / count, w - .35, i * RISER, h / count, true);
      }
      if (!id) continue;
      const button = document.createElement("button");
      button.type = "button";
      const short = document.createElement("span");
      const name = document.createElement("span");
      const [first, second] = label(id).split(" ");
      short.className = "plan-tag-short";
      short.textContent = second && /^\d+$/.test(second) ? `${first.length > 8 ? first.slice(0, 4) + "." : first} ${second}` : first;
      name.className = "plan-tag-name";
      name.textContent = label(id);
      button.append(short, name);
      button.addEventListener("click", () => select(id));
      tags.append(button);
      markers.push({ room, button, surface, x: cx, z: cz });
    }
    for (const wall of walls) {
      const h = wall.low ? .38 : 2.62;
      const cx = wall.x + wall.w / 2, cz = wall.y + wall.h / 2;
      box(wallGroup, concrete, cx, h / 2, cz, wall.w || WALL, h, wall.h || WALL, true);
      box(wallGroup, joint, cx, .08, cz, wall.w || WALL + .024, .11, wall.h || WALL + .024);
      const length = wall.w || wall.h;
      for (let step = 1.3; step < length - .3; step += 1.3) {
        box(wallGroup, joint, wall.w ? wall.x + step : cx, h / 2, wall.h ? wall.y + step : cz,
          wall.w ? .012 : WALL + .005, h * .98, wall.h ? .012 : WALL + .005);
      }
    }
    resetCamera();
    update();
  }
  function disposeModel(model) {
    const resources = new Set();
    model.traverse((object) => {
      if (!object.isMesh) return;
      resources.add(object.geometry);
      for (const mat of [object.material].flat()) {
        resources.add(mat);
        for (const value of Object.values(mat)) if (value?.isTexture) resources.add(value);
      }
    });
    resources.forEach((resource) => resource.dispose());
  }
  function setModel(model, aligned) {
    if (model === capture.children[0] || (!model && !scan)) return;
    if (model) {
      const bounds = new THREE.Box3().setFromObject(model, true);
      if (bounds.isEmpty()) { disposeModel(model); throw new Error("Modelo 3D vacío"); }
      const size = bounds.getSize(new THREE.Vector3()).length();
      const anchor = model.getObjectByName("Recorrido");
      const viewpoints = anchor?.userData.viewpoints ? JSON.parse(anchor.userData.viewpoints) : [];
      const walkBounds = bounds.clone();
      for (const { position } of viewpoints) walkBounds.expandByPoint(new THREE.Vector3(...position));
      walkBounds.expandByScalar(size * .15);
      model.traverse((object) => {
        if (!object.isMesh) return;
        const fromMaterial = (mat) => {
          const unlit = new THREE.MeshBasicMaterial({ map: mat.map, color: mat.color, vertexColors: mat.vertexColors, side: THREE.DoubleSide });
          mat.dispose();
          return unlit;
        };
        object.material = Array.isArray(object.material) ? object.material.map(fromMaterial) : fromMaterial(object.material);
      });
      scan = { bounds, walkBounds, size, aligned, viewpoints };
    } else scan = null;
    for (const previous of capture.children) disposeModel(previous);
    capture.clear();
    if (model) capture.add(model);
    body.visible = grid.visible = !scan;
    tags.hidden = !!scan && !scan.aligned;
    resetCamera();
    draw();
  }
  function resetCamera() {
    if (scan) scan.bounds.getCenter(center);
    else center.set(floor.w / 2, .1, floor.h / 2);
    distance = scan ? scan.size * 1.2 : Math.max(floor.w, floor.h) * 1.67;
    const entry = scan?.viewpoints[0]?.position;
    yaw = entry ? Math.atan2(entry[0] - center.x, entry[2] - center.z) : -.66;
    pitch = scan ? .41 : .79;
    placeWalker();
  }
  function placeWalker() {
    if (!rooms.length) return;
    if (scan) {
      const { position, direction } = scan.viewpoints[0] || {
        position: [center.x, center.y, scan.bounds.max.z],
        direction: [0, 0, -1],
      };
      [walkX, walkY, walkZ] = position;
      walkYaw = Math.atan2(-direction[0], -direction[2]);
      walkPitch = Math.asin(clamp(direction[1], -1, 1));
      return;
    }
    const room = rooms.find((r) => r.id === selected() && !r.stairs) || rooms.find((r) => r.id && !r.stairs);
    walkX = room.x + room.w / 2;
    walkZ = room.y + room.h * .78;
    walkYaw = 0;
    walkPitch = -.1;
  }
  function setMode(next) {
    mode = next;
    if (mode === "walk") placeWalker();
    else stopWalking();
    draw();
  }
  function wallBefore(point) {
    const hit = scan ? ray.intersectObject(capture)[0] : ray.intersectObjects(wallGroup.children, false)[0];
    return hit && hit.distance < ray.ray.origin.distanceTo(point);
  }
  function draw() {
    if (!visible || !rooms.length || !host.clientWidth || !host.clientHeight) return;
    const width = host.clientWidth, height = host.clientHeight;
    if (canvas.width !== Math.floor(width * renderer.getPixelRatio()) || canvas.height !== Math.floor(height * renderer.getPixelRatio())) {
      renderer.setSize(width, height, false);
    }
    camera.aspect = width / height;
    camera.fov = mode === "walk" ? 67 : 47;
    camera.far = scan ? Math.max(scan.size * 5, 112) : 112;
    scene.fog = scan ? null : fog;
    camera.updateProjectionMatrix();
    wallGroup.scale.y = mode === "walk" ? 1 : .34;
    if (mode === "walk") {
      const stairs = !scan && rooms.find((r) => r.stairs && contains(r, walkX, walkZ));
      const rise = stairs ? stairRise(stairs, walkZ) : 0;
      camera.position.set(walkX, scan ? walkY : EYE + rise, walkZ);
      camera.rotation.set(walkPitch, walkYaw, 0);
    } else {
      const sin = Math.cos(pitch) * distance * Math.max(1, .92 / camera.aspect);
      camera.position.set(center.x + Math.sin(yaw) * sin, center.y + Math.sin(pitch) * distance, center.z + Math.cos(yaw) * sin);
      camera.lookAt(center);
    }
    renderer.render(scene, camera);
    if (scan && !scan.aligned) return;
    const labels = [];
    for (const { button, x, z, room } of markers) {
      projected.set(x, mode === "walk" ? .58 : room.stairs ? 1.46 : .36, z);
      const nearby = mode !== "walk" || Math.hypot(walkX - x, walkZ - z) < 4.4;
      let occluded = false;
      if (nearby && mode === "walk") {
        ray.ray.origin.copy(camera.position);
        ray.ray.direction.subVectors(projected, camera.position).normalize();
        occluded = wallBefore(projected);
      }
      projected.project(camera);
      button.hidden = !nearby || occluded || projected.z < -1 || projected.z > 1 || Math.abs(projected.x) > .91 || Math.abs(projected.y) > .82;
      if (!button.hidden) labels.push({ button, x: (projected.x + 1) * width / 2, y: (1 - projected.y) * height / 2 });
    }
    const sizes = labels.map(({ button }) => [button.offsetWidth, button.offsetHeight]);
    const placed = [];
    for (const [i, { button, x, y }] of labels.entries()) {
      const [w, h] = sizes[i];
      const left = clamp(x, w / 2 + 4, width - w / 2 - 4);
      const rows = [y, y + h + 4, y - h - 4].map((row) => clamp(row, h / 2 + 6, height - h / 2 - 25));
      const top = rows.find((row) => placed.every((other) =>
        Math.abs(left - other.left) >= (w + other.w) / 2 + 4 || Math.abs(row - other.top) >= (h + other.h) / 2 + 4));
      button.hidden = top === undefined;
      if (top === undefined) continue;
      placed.push({ left, top, w, h });
      button.style.left = `${left}px`;
      button.style.top = `${top}px`;
    }
  }
  function canStand(x, z) {
    if (!rooms.some((r) => !r.void && contains(r, x, z))) return false;
    for (const wall of walls) {
      const nearX = clamp(x, wall.x, wall.x + wall.w), nearZ = clamp(z, wall.y, wall.y + wall.h);
      if (Math.hypot(x - nearX, z - nearZ) < RADIUS) return false;
    }
    return true;
  }
  function walk(dx, dz, dy, distance) {
    if (scan) {
      const { min, max } = scan.walkBounds;
      const step = distance / Math.max(1, Math.hypot(dx, dz, dy));
      walkX = clamp(walkX + step * (dx * Math.cos(walkYaw) - dz * Math.sin(walkYaw)), min.x, max.x);
      walkZ = clamp(walkZ + step * (-dx * Math.sin(walkYaw) - dz * Math.cos(walkYaw)), min.z, max.z);
      walkY = clamp(walkY + step * dy, min.y, max.y);
      return;
    }
    for (let remaining = distance; remaining > .001; remaining -= .12) {
      const step = Math.min(.12, remaining) / Math.max(1, Math.hypot(dx, dz));
      const x = walkX + step * (dx * Math.cos(walkYaw) - dz * Math.sin(walkYaw));
      const z = walkZ + step * (-dx * Math.sin(walkYaw) - dz * Math.cos(walkYaw));
      if (canStand(x, walkZ)) walkX = x;
      if (canStand(walkX, z)) walkZ = z;
    }
  }
  function step(direction) {
    if (mode !== "walk") return;
    walk(...DIRECTIONS[direction], .57);
    draw();
  }
  function tick(now) {
    const dt = previous ? Math.min(.06, (now - previous) / 1000) : .016;
    previous = now;
    let dx = 0, dz = 0, dy = 0;
    for (const [x, z, y] of pressed.values()) { dx += x; dz += z; dy += y; }
    walk(dx, dz, dy, dt * 3.7);
    draw();
    frame = pressed.size ? requestAnimationFrame(tick) : 0;
  }
  function stopWalking() {
    pressed.clear();
    cancelAnimationFrame(frame);
    frame = previous = 0;
  }
  canvas.addEventListener("keydown", (e) => {
    const direction = KEYS[e.key] || KEYS[e.key.toLowerCase()];
    if (!DIRECTIONS[direction] || mode !== "walk" || (!scan && DIRECTIONS[direction][2])) return;
    e.preventDefault();
    e.stopPropagation();
    pressed.set(e.code, DIRECTIONS[direction]);
    if (!frame) frame = requestAnimationFrame(tick);
  });
  canvas.addEventListener("keyup", (e) => pressed.delete(e.code));
  canvas.addEventListener("blur", stopWalking);
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || drag) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: true };
    if (mode === "walk") {
      walkYaw -= dx * .007;
      walkPitch = clamp(walkPitch - dy * .007, -1.18, 1.18);
    } else {
      yaw -= dx * .011;
      pitch = clamp(pitch + dy * .009, .24, 1.47);
    }
    draw();
  });
  canvas.addEventListener("pointerup", (e) => {
    if (drag?.id !== e.pointerId) return;
    if (!drag.moved) {
      if (scan && !scan.aligned) { drag = null; return; }
      const rect = canvas.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2((e.clientX - rect.left) / rect.width * 2 - 1, 1 - (e.clientY - rect.top) / rect.height * 2), camera);
      const point = ray.ray.intersectPlane(ground, new THREE.Vector3());
      const room = point && rooms.find((r) => r.id && contains(r, point.x, point.z));
      if (room && (mode !== "walk" || !wallBefore(point))) select(room.id);
    }
    drag = null;
  });
  canvas.addEventListener("lostpointercapture", () => { drag = null; });
  canvas.addEventListener("wheel", (e) => {
    if (mode !== "orbit") return;
    e.preventDefault();
    distance = clamp(distance * Math.exp(e.deltaY * .001), scan ? scan.size * .16 : 8, scan ? scan.size * 3 : 43);
    draw();
  }, { passive: false });
  const resize = new ResizeObserver(draw);
  resize.observe(host);
  return {
    setLevel, setMode, setModel, disposeModel, step, update,
    setVisible(next) {
      visible = next;
      if (visible) draw();
      else stopWalking();
    },
  };
}
