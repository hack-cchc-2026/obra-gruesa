// Radar 3D de la obra: an extruded floor-plan sketch of Clorinda with each frente colored by state,
// the day's photos pinned above it and a pulse on the frente that changes when the call resolves.
// The plan is a schematic built from datos/frentes.csv (the real plan PDFs are not in the repo and
// carry personal names), so the page labels it "esquema del plano, no a escala".
// URL: ?estado=antes|llamada|despues  ?quieto (no motion, for screenshots)  ?angulo=<rad offset>
import * as THREE from "three";

const I = window.ICONOS;
const qs = new URLSearchParams(location.search);
const QUIETO = qs.has("quieto");
const ANGULO = parseFloat(qs.get("angulo") || "0");

const COLOR = {
  red: { dot: 0xf04438, tint: 0xfbd9d4, wall: 0xf7e4e1 },
  amber: { dot: 0xf79009, tint: 0xfbe3bf, wall: 0xf8ecdb },
  green: { dot: 0x17b26a, tint: 0xd3f0df, wall: 0xe5f3ea },
  none: { dot: 0xb3aea6, tint: 0xefede8, wall: 0xffffff },
};
// Volume height encodes urgency: what waits for a decision stands tallest.
const ALTO = { red: 1.7, amber: 1.15, green: 0.55, none: 0 };

// Schematic layout in meters-ish units. x grows right, z grows toward the viewer.
const PISOS = [
  { id: "p1", nombre: "1er piso", x: -18, z: -6, w: 14, d: 12 },
  { id: "p2", nombre: "2º piso", x: 0, z: -6, w: 12.5, d: 12 },
  { id: "of", nombre: "Lote de oficinas", x: 14, z: -6, w: 7, d: 12 },
];

// Frentes from datos/frentes.csv. Neutral rooms (no frente) only give the plan its shape.
const RECINTOS = [
  // 1er piso
  { piso: "p1", x: 0, z: 0, w: 7, d: 6.5 },
  { piso: "p1", x: 7, z: 0, w: 7, d: 4.5 },
  { id: "F03", nombre: "Escalera", piso: "p1", x: 7, z: 4.5, w: 2.4, d: 5.5, escalera: true },
  { id: "F01", nombre: "Acceso 1er piso", piso: "p1", x: 9.4, z: 4.5, w: 4.6, d: 5.5 },
  { id: "F02", nombre: "Patio y acopio", piso: "p1", x: 0, z: 6.5, w: 7, d: 5.5, exterior: true },
  // 2º piso, casa
  { id: "F08", nombre: "Dormitorio 3", piso: "p2", x: 0, z: 0, w: 4.2, d: 5 },
  { id: "F07", nombre: "Dormitorio 2", piso: "p2", x: 4.2, z: 0, w: 4.3, d: 5 },
  { piso: "p2", x: 8.5, z: 0, w: 4, d: 5 },
  { id: "F06", nombre: "Dormitorio 1", piso: "p2", x: 0, z: 5, w: 4.2, d: 7 },
  { id: "F05", nombre: "Hall 2º piso", piso: "p2", x: 4.2, z: 5, w: 4.3, d: 4 },
  { piso: "p2", x: 4.2, z: 9, w: 2.4, d: 3, escalera: true },
  { id: "F04", nombre: "Pasarela", piso: "p2", x: 8.5, z: 5, w: 4, d: 2.6 },
  { piso: "p2", x: 8.5, z: 7.6, w: 4, d: 4.4, vacio: true },
  // Lote de oficinas
  { id: "F09", nombre: "Oficina 7", piso: "of", x: 0, z: 0, w: 4, d: 5 },
  { piso: "of", x: 4, z: 0, w: 3, d: 5 },
  { piso: "of", x: 0, z: 5, w: 7, d: 3.5 },
  { piso: "of", x: 0, z: 8.5, w: 7, d: 3.5 },
];

// State per step. Photos are today's photos from the group (escena.js / mensajes_terreno_simulado.csv).
const FRENTES = {
  F09: { foto: "foto-07.jpg", pie: "Andrés Soto · 18:05",
    antes: ["red", "Frente no listo"], llamada: ["red", "En llamada con Jorge"], despues: ["amber", "Canalización a las 11"] },
  F05: { foto: "foto-09.jpg", pie: "Marcela Díaz · 14:20",
    antes: ["red", "9 HH por respaldar"], llamada: ["red", "9 HH por respaldar"], despues: ["red", "9 HH por respaldar"] },
  F03: { foto: "foto-03.jpg", pie: "Luis Pérez · 08:40",
    antes: ["amber", "1 de 3 carpinteros"], llamada: ["amber", "1 de 3 carpinteros"], despues: ["amber", "1 de 3 carpinteros"] },
  F07: { foto: "foto-06.jpg", pie: "Sofía Navarro · 12:10", antes: ["green", "Listo para el aseo"] },
  F04: { foto: "foto-04.jpg", pie: "Sofía Navarro · 15:00", antes: ["green", "Frente listo"] },
  F02: { foto: "foto-02.jpg", pie: "Rodrigo Silva · 08:05", antes: ["green", "Llegó la madera"] },
  F01: { foto: "foto-01.jpg", pie: "Sofía Navarro · 08:50", antes: ["none", "Sin partida"] },
  F06: { foto: "foto-05.jpg", pie: "Andrés Soto · 18:05", antes: ["none", "Sin partida mañana"] },
  F08: { foto: "foto-08.jpg", pie: "Andrés Soto · 18:05", antes: ["none", "Sin partida mañana"] },
};

const PASOS = [
  { id: "antes", h: "18:16", t: "Revisión de mañana", sub: "18:16" },
  { id: "llamada", h: "18:20", t: "Llamada a Jorge Muñoz", sub: "18:20", toast: ["red", "18:20", "En llamada con Jorge Muñoz por la oficina 7"] },
  { id: "despues", h: "18:21", t: "Jorge responde", sub: "18:21", toast: ["amber", "18:21", "Oficina 7 pasa a ámbar: Jorge dice que la canalización queda a las 11. Falta tu decisión."] },
];

let estado = PASOS.some((p) => p.id === qs.get("estado")) ? qs.get("estado") : "antes";
const estadoDe = (id, e = estado) => FRENTES[id]?.[e] || FRENTES[id]?.antes || ["none", ""];

/* ---------- Scene ---------- */

const canvas = document.getElementById("gl");
const stage = document.getElementById("stage");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: QUIETO });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;

const scene = new THREE.Scene();
const centro = new THREE.Vector3(1.5, 0, 0);
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 400);

scene.add(new THREE.HemisphereLight(0xffffff, 0xe7e3da, 2.1));
const sol = new THREE.DirectionalLight(0xfffaf2, 2.2);
sol.position.set(-20, 30, 26);
sol.target.position.copy(centro);
sol.castShadow = true;
sol.shadow.mapSize.set(2048, 2048);
Object.assign(sol.shadow.camera, { left: -32, right: 32, top: 24, bottom: -24, near: 1, far: 120 });
sol.shadow.bias = -0.0004;
sol.shadow.normalBias = 0.03;
sol.shadow.radius = 9;
sol.shadow.blurSamples = 20;
scene.add(sol, sol.target);

const suelo = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: 0.12 }));
suelo.rotation.x = -Math.PI / 2;
suelo.position.y = -0.36;
suelo.receiveShadow = true;
scene.add(suelo);

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.92, metalness: 0, ...extra });
const lineas = (geo, color, opacity = 1) => new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity }));

// Slabs
for (const p of PISOS) {
  const geo = new THREE.BoxGeometry(p.w + 0.6, 0.35, p.d + 0.6);
  const losa = new THREE.Mesh(geo, mat(0xfcfbf9));
  losa.position.set(p.x + p.w / 2, -0.175, p.z + p.d / 2);
  losa.castShadow = losa.receiveShadow = true;
  const borde = lineas(geo, 0xd9d5cd);
  borde.position.copy(losa.position);
  scene.add(losa, borde);
}

// A rectangular wall ring, extruded upward from the floor.
function muros(x, z, w, d, alto, color) {
  const t = 0.13;
  const s = new THREE.Shape();
  s.moveTo(x, -z); s.lineTo(x + w, -z); s.lineTo(x + w, -(z + d)); s.lineTo(x, -(z + d)); s.lineTo(x, -z);
  const h = new THREE.Path();
  h.moveTo(x + t, -(z + t)); h.lineTo(x + t, -(z + d - t)); h.lineTo(x + w - t, -(z + d - t)); h.lineTo(x + w - t, -(z + t)); h.lineTo(x + t, -(z + t));
  s.holes.push(h);
  const geo = new THREE.ExtrudeGeometry(s, { depth: alto, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, mat(color));
  m.castShadow = m.receiveShadow = true;
  return m;
}

const frentes = {}; // id -> { piso, vol, borde, mats, ancla, anclaFoto, lab }

for (const r of RECINTOS) {
  const p = PISOS.find((q) => q.id === r.piso);
  const x = p.x + r.x, z = p.z + r.z;
  const cx = x + r.w / 2, cz = z + r.d / 2;
  const [st] = r.id ? estadoDe(r.id) : ["none"];
  const c = COLOR[st];

  if (r.vacio) {
    // Double-height void under the glass walkway: a recessed, dashed outline.
    const hueco = new THREE.Mesh(new THREE.PlaneGeometry(r.w - 0.3, r.d - 0.3), new THREE.MeshBasicMaterial({ color: 0xe4e1da }));
    hueco.rotation.x = -Math.PI / 2;
    hueco.position.set(cx, 0.004, cz);
    const pts = [[x + 0.15, z + 0.15], [x + r.w - 0.15, z + 0.15], [x + r.w - 0.15, z + r.d - 0.15], [x + 0.15, z + r.d - 0.15], [x + 0.15, z + 0.15]]
      .map(([a, b]) => new THREE.Vector3(a, 0.01, b));
    const dash = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: 0xa8a39a, dashSize: 0.3, gapSize: 0.2 }));
    dash.computeLineDistances();
    scene.add(hueco, dash);
    continue;
  }

  const piso = new THREE.Mesh(new THREE.PlaneGeometry(r.w - 0.2, r.d - 0.2), mat(r.exterior ? (st === "none" ? 0xeae8e1 : c.tint) : c.tint));
  piso.rotation.x = -Math.PI / 2;
  piso.position.set(cx, 0.003, cz);
  piso.receiveShadow = true;
  scene.add(piso);

  if (r.exterior) {
    // Yard: a low fence instead of walls.
    scene.add(muros(x, z, r.w, r.d, 0.22, 0xf1efea));
  } else {
    scene.add(muros(x, z, r.w, r.d, 0.75, 0xffffff));
  }

  if (r.escalera) {
    for (let i = 0; i < 8; i++) {
      const paso = new THREE.Mesh(new THREE.BoxGeometry(r.w - 0.5, 0.11 * (i + 1), (r.d - 0.6) / 8), mat(0xf4f2ee));
      paso.position.set(cx, 0.055 * (i + 1), z + 0.3 + ((r.d - 0.6) / 8) * (i + 0.5));
      paso.castShadow = paso.receiveShadow = true;
      scene.add(paso);
    }
  }

  if (!r.id) continue;

  // Status volume: translucent, height by urgency, with crisp edges.
  const geo = new THREE.BoxGeometry(r.w - 0.42, 1, r.d - 0.42);
  const vmat = new THREE.MeshStandardMaterial({ color: c.dot, transparent: true, opacity: 0.16, roughness: 0.6, depthWrite: false });
  const vol = new THREE.Mesh(geo, vmat);
  const borde = lineas(geo, c.dot, 0.75);
  const grupo = new THREE.Group();
  grupo.add(vol, borde);
  grupo.position.set(cx, 0, cz);
  scene.add(grupo);

  frentes[r.id] = { r, cx, cz, x, z, piso, grupo, vmat, borde, alto: ALTO[st], altoObjetivo: ALTO[st], color: new THREE.Color(c.dot), colorObjetivo: new THREE.Color(c.dot),
    tint: new THREE.Color(c.tint), tintObjetivo: new THREE.Color(c.tint) };
}

/* ---------- Photo billboards ---------- */

const loader = new THREE.TextureLoader();
function tarjetaFoto(f, pie, alListo) {
  const W = 320, H = 400, R = 20;
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const g = cv.getContext("2d");
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const img = new Image();
  img.onload = () => {
    g.clearRect(0, 0, W, H);
    g.fillStyle = "#ffffff";
    g.beginPath(); g.roundRect(0, 0, W, H, R); g.fill();
    // Cover-crop the photo into a square.
    const s = Math.min(img.width, img.height);
    g.save(); g.beginPath(); g.roundRect(12, 12, W - 24, W - 24, 10); g.clip();
    g.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 12, 12, W - 24, W - 24);
    g.restore();
    // Only the hour: at billboard size a name would not be readable.
    g.fillStyle = "#1c1b19";
    g.font = "700 52px -apple-system, 'SF Pro Text', 'Segoe UI', system-ui, sans-serif";
    g.textBaseline = "middle";
    g.textAlign = "center";
    g.fillText(pie.split(" · ").pop(), W / 2, W + 38);
    tex.needsUpdate = true;
    alListo();
  };
  img.src = `../datos/fotos/${f}`;
  return tex;
}

let pendientes = 0;
const fotos = [];
for (const [id, d] of Object.entries(FRENTES)) {
  const f = frentes[id];
  if (!f || !d.foto) continue;
  pendientes++;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tarjetaFoto(d.foto, d.pie, () => { pendientes--; pedirRender(); }), transparent: true }));
  // Frentes that matter tomorrow get a bigger photo at the back center; quiet rooms a small one
  // in the back-left corner, so the labels at the front stay free.
  const tranquilo = estadoDe(id, "antes")[0] === "none";
  const w = tranquilo ? 1.5 : 2.0;
  sprite.scale.set(w, w * (400 / 320), 1);
  sprite.center.set(0.5, 0);
  const alto = tranquilo ? 1.6 : 2.3, pz = f.z + Math.min(1.1, f.r.d / 3), px = tranquilo ? f.x + 1.0 : f.cx;
  sprite.position.set(px, alto, pz);
  const tallo = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(px, 0.05, pz), new THREE.Vector3(px, alto, pz)]),
    new THREE.LineBasicMaterial({ color: 0x9d988f, transparent: true, opacity: 0.7 }));
  const punto = new THREE.Mesh(new THREE.CircleGeometry(0.1, 20), new THREE.MeshBasicMaterial({ color: 0x4f4b45 }));
  punto.rotation.x = -Math.PI / 2;
  punto.position.set(px, 0.02, pz);
  scene.add(sprite, tallo, punto);
  fotos.push(sprite);
}

/* ---------- Pulse ---------- */

const pulso = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 64), new THREE.MeshBasicMaterial({ color: 0xf04438, transparent: true, opacity: 0, depthWrite: false }));
pulso.rotation.x = -Math.PI / 2;
pulso.position.set(frentes.F09.cx, 0.03, frentes.F09.cz);
scene.add(pulso);
let pulsoDesde = -1; // time when a one-shot burst started (state change)

/* ---------- HTML overlay ---------- */

const capaLab = document.getElementById("labels");
for (const [id, f] of Object.entries(frentes)) {
  const el = document.createElement("div");
  el.className = "rd-lab";
  capaLab.appendChild(el);
  f.lab = el;
}
const capaPisos = document.getElementById("floors");
const etiquetasPiso = PISOS.map((p) => {
  const el = document.createElement("div");
  el.className = "rd-floor";
  el.textContent = p.nombre;
  capaPisos.appendChild(el);
  return { p, el };
});

function pintarLabels(cambio) {
  for (const [id, f] of Object.entries(frentes)) {
    const [st, txt] = estadoDe(id);
    f.lab.className = `rd-lab ${st} ${cambio === id ? "cambio" : ""}`;
    f.lab.innerHTML = `<i></i><b>${f.r.nombre}</b>${txt && st !== "none" ? `<span>${txt}</span>` : ""}`;
    f.prio = { red: 0, amber: 1, green: 2, none: 3 }[st];
  }
}

document.getElementById("rd-ico").innerHTML = I("tower", 16);
const pasosEl = document.getElementById("steps");
function pintarPasos() {
  pasosEl.innerHTML = PASOS.map((p) => `<button type="button" class="rd-step ${p.id === estado ? "on" : ""}" data-e="${p.id}"><time>${p.h}</time>${p.t}</button>`).join("")
    + `<span class="rd-hint">Esquema simulado con los frentes reales de Clorinda</span>`;
  const p = PASOS.find((q) => q.id === estado);
  document.getElementById("rd-sub").textContent = `Obra Clorinda · lunes 21 · ${p.sub}`;
  const toast = document.getElementById("toast");
  if (p.toast) {
    const [cls, h, t] = p.toast;
    toast.hidden = false;
    toast.innerHTML = `<span class="dot ${cls}"></span><time>${h}</time><span>${t}</span>`;
  } else toast.hidden = true;
}
pasosEl.addEventListener("click", (e) => {
  const b = e.target.closest("[data-e]");
  if (b) cambiarEstado(b.dataset.e);
});

function cambiarEstado(nuevo) {
  if (nuevo === estado) return;
  const antes = estadoDe("F09")[0];
  estado = nuevo;
  for (const [id, f] of Object.entries(frentes)) {
    const [st] = estadoDe(id);
    f.colorObjetivo.set(COLOR[st].dot);
    f.tintObjetivo.set(COLOR[st].tint);
    f.altoObjetivo = ALTO[st];
  }
  const cambio = estadoDe("F09")[0] !== antes ? "F09" : null;
  if (cambio) { pulsoDesde = reloj.getElapsedTime(); pulso.material.color.set(COLOR[estadoDe("F09")[0]].dot); }
  pintarLabels(cambio);
  pintarPasos();
  pedirRender();
}

// The presenter and the panel can drive the radar.
window.addEventListener("message", (e) => {
  if (e.data?.tipo === "llamada") cambiarEstado("llamada");
  if (e.data?.tipo === "llamada-fin") cambiarEstado("despues");
  if (e.data?.tipo === "radar") cambiarEstado(e.data.estado);
});

/* ---------- Camera, layout, loop ---------- */

const ELEV = 0.86; // radians above the horizon
const BASE = -0.32 + ANGULO; // azimuth: looking from the front, slightly left
function ubicarCamara(az) {
  const r = 80;
  camera.position.set(centro.x + r * Math.cos(ELEV) * Math.sin(az), r * Math.sin(ELEV), centro.z + r * Math.cos(ELEV) * Math.cos(az));
  camera.lookAt(centro.x, 0.6, centro.z);
}

function ajustar() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h, false);
  // Fit the whole site: at least 45 units wide and 24 tall, whichever binds.
  const halfH = Math.max(22.5 * (h / w), 12);
  const halfW = halfH * (w / h);
  Object.assign(camera, { left: -halfW, right: halfW, top: halfH - 0.6, bottom: -halfH - 0.6 });
  camera.updateProjectionMatrix();
  pedirRender();
}
window.addEventListener("resize", ajustar);

const v = new THREE.Vector3();
function aPantalla(x, y, z) {
  v.set(x, y, z).project(camera);
  return [(v.x * 0.5 + 0.5) * stage.clientWidth, (-v.y * 0.5 + 0.5) * stage.clientHeight];
}

// Each label sits on top of its own volume. If that spot is taken (a photo or a more urgent label),
// it moves to the next free spot around the anchor and a short leader line points back to the volume.
const guias = document.createElementNS("http://www.w3.org/2000/svg", "svg");
guias.setAttribute("class", "rd-guias");
capaLab.prepend(guias);

function moverOverlay() {
  // Photo billboards are fixed obstacles: labels move instead of covering a photo.
  const puestos = fotos.map((sp) => {
    const [x0, yb] = aPantalla(sp.position.x, sp.position.y, sp.position.z);
    const [, yt] = aPantalla(sp.position.x, sp.position.y + sp.scale.y, sp.position.z);
    const hw = ((yb - yt) * (sp.scale.x / sp.scale.y)) / 2; // sprites face the camera, so width follows height
    return { l: x0 - hw, r: x0 + hw, t: yt, b: yb };
  });
  for (const { p, el } of etiquetasPiso) {
    const [sx, sy] = aPantalla(p.x, -0.35, p.z + p.d + 0.3);
    el.style.left = `${sx}px`;
    el.style.top = `${sy + 34}px`;
  }
  let lineas = "";
  const orden = Object.values(frentes).sort((a, b) => a.prio - b.prio);
  for (const f of orden) {
    const [ax, ay] = aPantalla(f.cx, Math.max(f.alto, 0.05), f.cz);
    const w = f.lab.offsetWidth, h = f.lab.offsetHeight, g = 10;
    const opciones = [[0, 0], [0, h / 2 + g + h / 2], [0, -(h + g)], [w / 2 + g + 20, 0], [-(w / 2 + g + 20), 0], [0, 2 * (h + g)], [0, -2 * (h + g)]];
    // First free spot; if none is free, the one that covers the least.
    const tapa = ([dx, dy]) => {
      const l = ax + dx - w / 2, t = ay + dy - h / 2;
      return puestos.reduce((acc, q) => acc + Math.max(0, Math.min(l + w, q.r + 2) - Math.max(l, q.l - 2)) * Math.max(0, Math.min(t + h, q.b + 2) - Math.max(t, q.t - 2)), 0);
    };
    let elegido = opciones.find((o) => tapa(o) === 0) || opciones.reduce((a, o) => (tapa(o) < tapa(a) ? o : a));
    const [dx, dy] = elegido;
    const l = ax + dx - w / 2, t = ay + dy - h / 2;
    puestos.push({ l, r: l + w, t, b: t + h });
    f.lab.style.left = `${ax + dx}px`;
    f.lab.style.top = `${t}px`;
    if (dx || dy) {
      // Leader from the volume's top center to the nearest edge of the label.
      const ex = Math.max(l, Math.min(ax, l + w)), ey = Math.max(t, Math.min(ay, t + h));
      lineas += `<line x1="${ax}" y1="${ay}" x2="${ex}" y2="${ey}"/><circle cx="${ax}" cy="${ay}" r="3"/>`;
    }
  }
  guias.innerHTML = lineas;
}

const t0 = performance.now();
const reloj = { getElapsedTime: () => (performance.now() - t0) / 1000 };
let renderPedido = true;
function pedirRender() { renderPedido = true; }

function cuadro() {
  const t = reloj.getElapsedTime();
  const az = QUIETO ? BASE : BASE + 0.26 * Math.sin(t * 0.09);
  ubicarCamara(az);

  // Ease colors and heights toward the target state.
  for (const f of Object.values(frentes)) {
    f.color.lerp(f.colorObjetivo, 0.06);
    f.alto += (f.altoObjetivo - f.alto) * 0.06;
    f.vmat.color.copy(f.color);
    f.borde.material.color.copy(f.color);
    f.piso.material.color.lerp(f.tintObjetivo, 0.06);
    const h = Math.max(f.alto, 0.001);
    f.grupo.scale.y = h;
    f.grupo.position.y = h / 2;
    f.grupo.visible = f.alto > 0.02;
  }

  // Pulse on oficina 7: steady while red, one bright burst when it changes.
  const o7 = frentes.F09;
  const st7 = estadoDe("F09")[0];
  let fase = QUIETO ? 0.45 : (t % 1.8) / 1.8;
  let fuerza = st7 === "red" ? 0.55 : 0;
  if (pulsoDesde >= 0 && t - pulsoDesde < 2.4) { fase = (t - pulsoDesde) / 2.4; fuerza = 0.9; }
  pulso.visible = fuerza > 0;
  pulso.scale.setScalar(1.2 + fase * 3.4);
  pulso.material.opacity = fuerza * (1 - fase);
  if (st7 === "red") pulso.material.color.set(COLOR.red.dot);
  o7.vmat.opacity = 0.16 + (st7 === "red" && !QUIETO ? 0.08 * Math.sin(t * 3.5) : 0);

  renderer.render(scene, camera);
  moverOverlay();
  renderPedido = false;
  if (!QUIETO) requestAnimationFrame(cuadro);
}

pintarLabels();
pintarPasos();
ajustar();
if (QUIETO) {
  // Settle the eased values, then render once the photos are in.
  for (const f of Object.values(frentes)) { f.color.copy(f.colorObjetivo); f.alto = f.altoObjetivo; f.piso.material.color.copy(f.tintObjetivo); }
  const listo = () => { cuadro(); if (pendientes > 0 || renderPedido) setTimeout(listo, 120); else document.body.dataset.listo = "1"; };
  listo();
} else {
  cuadro();
}
