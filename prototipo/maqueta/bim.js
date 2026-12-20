// Simulated BIM model for D2 ("BIM sin computador" and "Interferencia avisada"): a small concrete
// structure with ejes A-D / 1-4 and niveles N1-N3, one slab bay still in rebar, a 6" pipe of another
// specialty and an electrical tray. It stands in for a Navisworks model, so the page says "Modelo simulado".
// URL: ?vista=modelo|recorte|foto|interferencia. The page renders once (no animation) and sets
// body[data-listo] when the frame is drawn, for screenshots and for the componentes page.
import * as THREE from "three";

const qs = new URLSearchParams(location.search);
const VISTA = qs.get("vista") || "modelo";
document.body.dataset.vista = VISTA;

const EJES_X = { A: 0, B: 6, C: 12, D: 18 };
const EJES_Z = { 1: 0, 2: 6, 3: 12, 4: 18 };
const N2 = 4.5;
const BAY = { x0: 12, x1: 18, z0: 6, z1: 12 }; // Losa N2, ejes C-D / 2-3: still in rebar.
const PASADA = new THREE.Vector3(14.6, N2, 9.2); // Where the 6" pipe crosses the slab.

const canvas = document.getElementById("gl");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = VISTA !== "recorte";
renderer.shadowMap.type = THREE.VSMShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color(VISTA === "foto" ? 0xc9d3dc : 0xf3f2ee);
if (VISTA === "foto") scene.fog = new THREE.Fog(0xc9d3dc, 30, 120);

scene.add(new THREE.HemisphereLight(0xffffff, 0xd8d2c4, VISTA === "foto" ? 1.6 : 2.1));
const sol = new THREE.DirectionalLight(0xffffff, VISTA === "foto" ? 2.4 : 1.6);
sol.position.set(-14, 30, 22);
sol.castShadow = true;
sol.shadow.mapSize.set(2048, 2048);
Object.assign(sol.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 90 });
sol.target.position.set(9, 0, 9);
scene.add(sol, sol.target);

// Context elements fade when the view focuses on one element.
const foco = VISTA === "recorte" || VISTA === "interferencia";
const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0, ...extra });
const hormigon = mat(0xc9c6bf, foco ? { transparent: true, opacity: 0.28 } : {});
const hormigonCerca = mat(0xc9c6bf);
const moldaje = mat(0xd8b27a);
const fierro = mat(0x8a5a3c, { roughness: 0.6, metalness: 0.3 });
const fierroMal = mat(0xf04438, { emissive: 0x7a1408, roughness: 0.5 });
const tubo = mat(0x2e90fa, { roughness: 0.45, metalness: 0.2 });
const bandeja = mat(0xeab308, foco ? { transparent: true, opacity: 0.35 } : {});

function caja(w, h, d, m, x, y, z, sombra = true) {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  o.position.set(x, y, z);
  o.castShadow = sombra; o.receiveShadow = true;
  scene.add(o);
  return o;
}
const cerca = (x, z) => Math.abs(x - 15) <= 3.1 && Math.abs(z - 9) <= 3.1;

// Ground slab, columns, beams and the finished N2 bays.
caja(24, 0.3, 24, mat(0xe2dfd8, foco ? { transparent: true, opacity: 0.4 } : {}), 9, -0.15, 9, false);
for (const [ex, x] of Object.entries(EJES_X)) for (const [ez, z] of Object.entries(EJES_Z)) {
  const alto = ex === "A" || ex === "B" ? 9 : N2;
  caja(0.5, alto, 0.5, cerca(x, z) ? hormigonCerca : hormigon, x, alto / 2, z);
}
for (const x of Object.values(EJES_X)) caja(0.4, 0.6, 18, hormigon, x, N2 - 0.3, 9);
for (const z of Object.values(EJES_Z)) caja(18, 0.6, 0.4, hormigon, 9, N2 - 0.3, z);
for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
  const x0 = i * 6, z0 = j * 6;
  if (x0 === BAY.x0 && z0 === BAY.z0) continue;
  const lejos = foco && !(Math.abs(x0 + 3 - 15) <= 6 && Math.abs(z0 + 3 - 9) <= 6);
  if (lejos && VISTA === "interferencia") continue;
  caja(6, 0.2, 6, lejos ? hormigon : (foco ? mat(0xd9d6cf, { transparent: true, opacity: 0.55 }) : hormigonCerca), x0 + 3, N2 + 0.1, z0 + 3);
}
// Upper level started on ejes A-B only.
for (const z of Object.values(EJES_Z)) caja(6, 0.5, 0.35, hormigon, 3, 9 - 0.25, z);

// The rebar bay: formwork, two layers of bars every 30 cm, and one bar laid 15 cm off its place.
caja(6, 0.05, 6, moldaje, 15, N2 - 0.02, 9);
const paso = 0.3;
for (let k = 1; k < 20; k++) {
  const t = BAY.x0 + k * paso;
  const mal = VISTA === "interferencia" && k === 9;
  caja(0.035, 0.035, 6, mal ? fierroMal : fierro, mal ? t - 0.15 + 0.15 : t, N2 + 0.06, 9, false);
}
for (let k = 1; k < 20; k++) caja(6, 0.035, 0.035, fierro, 15, N2 + 0.1, BAY.z0 + k * paso, false);
// Chairs around the bay edges so the mesh reads as rebar from a distance.
const marco = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(6, 0.3, 6)), new THREE.LineBasicMaterial({ color: 0xf79009 }));
marco.position.set(15, N2 + 0.05, 9);
if (VISTA !== "foto") scene.add(marco);
if (VISTA === "modelo" || VISTA === "recorte") {
  const velo = new THREE.Mesh(new THREE.BoxGeometry(6, 0.32, 6), new THREE.MeshBasicMaterial({ color: 0xf79009, transparent: true, opacity: 0.18, depthWrite: false }));
  velo.position.copy(marco.position);
  scene.add(velo);
}

// 6" pipe of the piping specialty, running under N2 and rising through the slab at the pasada.
const r = 0.085;
const tramo = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 22, 20), tubo);
tramo.rotation.x = Math.PI / 2; tramo.position.set(PASADA.x, N2 - 0.9, 9); tramo.castShadow = true;
const sube = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 2.6, 20), tubo);
sube.position.set(PASADA.x, N2 + 0.4, PASADA.z); sube.castShadow = true;
scene.add(tramo, sube);
if (VISTA === "interferencia") {
  const manga = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 10, 32), mat(0x2e90fa, { emissive: 0x0b3d8a }));
  manga.rotation.x = Math.PI / 2; manga.position.set(PASADA.x, N2 + 0.12, PASADA.z);
  const choque = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 16), new THREE.MeshBasicMaterial({ color: 0xf04438, transparent: true, opacity: 0.22, depthWrite: false }));
  choque.position.set(PASADA.x - 0.05, N2 + 0.1, PASADA.z);
  scene.add(manga, choque);
}
// Electrical tray on N1, another specialty that only shows as context.
caja(18, 0.12, 0.5, bandeja, 9, 3.3, 3.2);

// Site context only for the fake photo: hills behind the faena and rebar bundles on the slab.
if (VISTA === "foto") {
  const cerro = mat(0xa58a6c);
  for (const [x, z, r, h] of [[-30, 60, 26, 14], [10, 70, 30, 18], [45, 58, 24, 12], [-5, 50, 18, 9]]) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), cerro); c.position.set(x, h / 2 - 1, z); scene.add(c);
  }
  for (let k = 0; k < 6; k++) caja(2.8, 0.05, 0.05, fierro, 9.4, N2 + 0.25 + (k % 3) * 0.06, 4.3 + Math.floor(k / 3) * 0.06);
  caja(0.6, 0.04, 2.2, mat(0x6f6a62), 10.2, N2 + 0.22, 2.4);
}

// Cameras per view.
const W = () => canvas.clientWidth, H = () => canvas.clientHeight;
let camera;
function orto(objetivo, dir, mitad) {
  const a = W() / H();
  camera = new THREE.OrthographicCamera(-mitad * a, mitad * a, mitad, -mitad, 0.1, 200);
  camera.position.copy(objetivo).add(dir.clone().normalize().multiplyScalar(60));
  camera.lookAt(objetivo);
}
if (VISTA === "foto") {
  camera = new THREE.PerspectiveCamera(58, W() / H(), 0.1, 120);
  camera.position.set(17.2, N2 + 1.6, 2.6);
  camera.lookAt(11.5, N2 + 0.2, 10.5);
  // The photographer: a phone held by a capataz standing on the finished bay C-D / 1-2.
} else if (VISTA === "recorte") {
  orto(new THREE.Vector3(15, N2, 9), new THREE.Vector3(0.9, 1.5, 1.25), 5.2);
} else if (VISTA === "interferencia") {
  orto(new THREE.Vector3(PASADA.x - 0.2, N2 + 0.1, PASADA.z), new THREE.Vector3(0.8, 1.15, 1.3), 1.9);
} else {
  orto(new THREE.Vector3(9, 3, 9), new THREE.Vector3(1, 0.95, 1.25), Math.max(13.5, 26 * H() / W() * 0.62));
}

// Where the photo was taken, shown on the full model.
if (VISTA === "modelo") {
  const cono = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.2, 4), new THREE.MeshBasicMaterial({ color: 0x1c1b19 }));
  cono.position.set(13.2, N2 + 1.2, 2.2); cono.rotation.x = Math.PI / 2.4; cono.rotation.z = -0.3;
  scene.add(cono);
}

// HTML labels anchored to 3D points, with a leader line from the label to the point.
const LABELS = {
  modelo: [
    { p: [15, N2 + 0.3, 9], t: "Losa N2 · ejes C–D / 2–3", s: "Hormigón losa N2 · fierro instalado", cls: "hi", dy: -70, dx: 40 },
    { p: [13.2, N2 + 1.6, 2.2], t: "Foto de las 10:42", s: "sin texto, grupo de capataces", dy: -40, dx: -110 },
    { p: [PASADA.x, N2 - 0.9, 17], t: "Cañería 6''", s: "otra especialidad", cls: "pipe", dy: 50, dx: -20 },
    { p: [3, 3.3, 3.2], t: "Bandeja eléctrica", s: "N1", cls: "elec", dy: 46, dx: -30 },
  ],
  interferencia: [
    { p: [PASADA.x - 0.15, N2 + 0.08, PASADA.z + 1.2], t: "Fierro corrido 15 cm", s: "según la foto de las 16:20", cls: "bad", dy: -60, dx: -120 },
    { p: [PASADA.x, N2 + 1.2, PASADA.z], t: "Pasada cañería 6''", s: "del modelo de piping", cls: "pipe", dy: -40, dx: 110 },
  ],
  recorte: [],
  foto: [],
};
const EJES = VISTA === "modelo" || VISTA === "recorte";

function dibujar() {
  renderer.setSize(W(), H(), false);
  if (camera.isPerspectiveCamera) camera.aspect = W() / H();
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
  const toScreen = (v) => { const p = v.clone().project(camera); return [(p.x + 1) / 2 * W(), (1 - p.y) / 2 * H()]; };
  const labels = document.getElementById("labels"), guias = document.getElementById("guias");
  let html = "", svg = "";
  for (const l of LABELS[VISTA]) {
    const [x, y] = toScreen(new THREE.Vector3(...l.p));
    const lx = Math.min(Math.max(x + l.dx, 90), W() - 90), ly = Math.min(Math.max(y + l.dy, 44), H() - 8);
    svg += `<line x1="${lx}" y1="${ly}" x2="${x}" y2="${y}"/><circle cx="${x}" cy="${y}" r="3"/>`;
    html += `<div class="bim-lbl ${l.cls || ""}" style="left:${lx}px;top:${ly}px">${l.t}${l.s ? `<span>${l.s}</span>` : ""}</div>`;
  }
  if (EJES) {
    for (const [n, x] of Object.entries(EJES_X)) { if (VISTA === "recorte" && x < 12) continue; const [sx, sy] = toScreen(new THREE.Vector3(x, 0, 21)); html += `<span class="bim-eje" style="left:${sx}px;top:${sy}px">${n}</span>`; }
    for (const [n, z] of Object.entries(EJES_Z)) { if (VISTA === "recorte" && (z < 6 || z > 12)) continue; const [sx, sy] = toScreen(new THREE.Vector3(21, 0, z)); html += `<span class="bim-eje" style="left:${sx}px;top:${sy}px">${n}</span>`; }
  }
  labels.innerHTML = html;
  guias.innerHTML = svg;
  requestAnimationFrame(() => { document.body.dataset.listo = "1"; });
}
dibujar();
addEventListener("resize", dibujar);
