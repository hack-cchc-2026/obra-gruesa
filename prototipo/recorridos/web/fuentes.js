// Fuentes tab: three actions in a row. Add files (or the simulated set), see what is loaded, and add
// the WhatsApp contacts that connect the work chat (simulated, kept only in sessionStorage). Server contract: GET/POST/DELETE /api/fuentes, POST
// /api/fuentes/ejemplo and the SSE event `fuentes` with the whole payload.

const TIPOS = [
  ["video", "Video del recorrido"],
  ["planificacion", "Planificación del día"],
  ["whatsapp", "WhatsApp"],
  ["foto", "Foto de obra"],
  ["orden_compra", "Orden de compra"],
  ["plano", "Plano"],
  ["gantt", "Carta Gantt"],
];
const NOMBRE_TIPO = Object.fromEntries(TIPOS);
const DICE = { avance: "avanzó", terminado: "terminado", sin_cambio: "sin cambio", retroceso: "retrocedió", no_iniciado: "no empezó", bloqueado: "bloqueado" };
const MALO = new Set(["retroceso", "bloqueado", "no_iniciado"]);

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const TZ = "America/Santiago";
const hora = (iso) => new Intl.DateTimeFormat("es-CL", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(iso));
const dia = (iso) => new Intl.DateTimeFormat("es-CL", { timeZone: TZ, weekday: "short", day: "numeric", month: "short" }).format(new Date(iso)).replace(/\./g, "");
const cuando = (iso) => `${dia(iso)} · ${hora(iso)}`;

const VIDEO = /\.(mp4|mov|m4v|webm)$/i;
const svg = (d) => `<svg class="fz-big-ico" viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONO = {
  agregar: svg('<path d="M12 16V4M6 10l6-6 6 6"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>'),
  cargadas: svg('<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>'),
  contactos: svg('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>'),
};

// Contacts never leave the browser: no request, no log, gone when the demo tab closes.
const CONTACTOS = "recorridos.contactos";
export function cleanPhone(raw) {
  const text = String(raw ?? "").trim();
  if (!/^\+?[\d\s().-]+$/.test(text)) return null;
  const digits = text.replace(/\D/g, "");
  return digits.length >= 8 && digits.length <= 15 ? (text.startsWith("+") ? "+" : "") + digits : null;
}
function readContacts() {
  try { return JSON.parse(sessionStorage.getItem(CONTACTOS)) || []; } catch { return []; }
}
function saveContacts(list) {
  try { sessionStorage.setItem(CONTACTOS, JSON.stringify(list)); } catch { /* private mode: they last until reload */ }
}

function ensureStyles() {
  if (document.querySelector("link[data-fuentes-css]")) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = new URL("./fuentes.css", import.meta.url).href;
  link.dataset.fuentesCss = "";
  document.head.append(link);
}

async function call(url, init) {
  const res = await fetch(url, init);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.mensaje || `El servidor respondió ${res.status}.`);
  return body;
}

export function mountFuentes(rootEl, { onVideo, onVideoEjemplo, onCambio } = {}) {
  ensureStyles();
  let data = { fuentes: [], evidencias: [], planificacion: null };
  let obra = { items: [], actors: [] };
  let contacts = readContacts();
  const item = (id) => obra.items.find((i) => i.id === id);
  const persona = (id) => obra.actors.find((a) => a.id === id);

  rootEl.classList.add("fz");
  rootEl.innerHTML = `
    <header class="fz-head">
      <div>
        <h1>Fuentes de información</h1>
        <p>Lo que llega de la obra: el video del recorrido, fotos, documentos y los mensajes del equipo. El agente cruza todo para recomendar qué avances aceptar.</p>
      </div>
      <span class="fz-sim">Simulado: todo salvo el video</span>
    </header>

    <div class="fz-menu" role="group" aria-label="Fuentes">
      <button type="button" class="fz-big" data-open="agregar" aria-controls="fz-p-agregar">${ICONO.agregar}<span><b>Agregar archivos</b><small>Video, fotos o documentos</small></span></button>
      <button type="button" class="fz-big" data-open="cargadas" aria-controls="fz-p-cargadas">${ICONO.cargadas}<span><b>Ver fuentes cargadas</b><small data-count>Ninguna todavía</small></span></button>
      <button type="button" class="fz-big" data-open="contactos" aria-controls="fz-p-contactos">${ICONO.contactos}<span><b>Agregar contactos</b><small data-ccount>Para conectar el WhatsApp</small></span></button>
    </div>
    <p class="fz-status" data-status role="status" aria-live="polite"></p>

    <section class="fz-card" id="fz-p-agregar" data-panel="agregar" aria-label="Agregar archivos">
      <div class="fz-drop" data-drop>
        <p><b>Arrastra aquí un archivo</b><span>Video (.mp4, .mov), foto (.jpg, .png), planificación, orden de compra o plano (.pdf), carta Gantt (.xlsx, .csv) o el chat exportado de WhatsApp (.txt, .zip)</span></p>
        <div class="fz-row">
          <label class="fz-field">Tipo de fuente
            <select data-tipo>
              <option value="">Detectar por el archivo</option>
              ${TIPOS.map(([v, t]) => `<option value="${v}">${t}</option>`).join("")}
            </select>
          </label>
          <button type="button" class="fz-btn primary" data-elegir>Elegir archivo</button>
          <input type="file" data-file hidden>
        </div>
      </div>
      <div class="fz-row fz-actions">
        <button type="button" class="fz-btn ghost" data-ejemplo>Cargar fuentes de ejemplo</button>
      </div>
    </section>

    <section class="fz-card" id="fz-p-cargadas" data-panel="cargadas" aria-labelledby="fz-list-t" hidden>
      <div class="fz-card-h"><h2 id="fz-list-t">Fuentes cargadas</h2><button type="button" class="fz-btn quiet" data-vaciar>Vaciar fuentes</button></div>
      <div data-list></div>
    </section>

    <section class="fz-card" id="fz-p-contactos" data-panel="contactos" aria-labelledby="fz-con-t" hidden>
      <div class="fz-card-h"><h2 id="fz-con-t">Contactos de WhatsApp</h2><span class="fz-sim">Simulado: no se envía nada</span></div>
      <p class="fz-note">Agrega a quienes escriben por WhatsApp para conectar el chat de la obra. Sus mensajes llegan como fuentes de las revisiones. Los números quedan solo en este navegador mientras dure la demo.</p>
      <div class="fz-who" data-autores></div>
      <form class="fz-row fz-contact-form" data-contacto novalidate>
        <label class="fz-field">Nombre<input name="nombre" maxlength="60" autocomplete="off" required></label>
        <label class="fz-field">Teléfono<input name="telefono" type="tel" inputmode="tel" maxlength="20" placeholder="+56 9 1234 5678" autocomplete="off" required></label>
        <button type="submit" class="fz-btn primary">Agregar contacto</button>
      </form>
      <ul class="fz-contacts" data-contactos></ul>
    </section>`;

  const $ = (sel) => rootEl.querySelector(sel);
  const fileInput = $("[data-file]");
  const tipoSelect = $("[data-tipo]");
  const status = (text, kind = "") => {
    const el = $("[data-status]");
    el.textContent = text;
    el.className = `fz-status ${kind}`;
  };

  function evidenceHtml(e) {
    const it = item(e.item_id);
    const pct = e.avance_pct != null ? ` ${e.avance_pct} %` : "";
    return `<li class="fz-ev ${MALO.has(e.dice) ? "bad" : ""}"><b>${esc(it?.name ?? "Partida sin nombre")}</b><span>${DICE[e.dice] ?? e.dice}${pct}</span></li>`;
  }

  function sourceHtml(f) {
    const evs = data.evidencias.filter((e) => e.fuente_id === f.id);
    const who = persona(f.autor_id);
    const plan = f.tipo === "planificacion" && data.planificacion?.fuente_id === f.id ? data.planificacion : null;
    return `<li class="fz-src">
      ${f.media && f.formato !== "audio" ? `<img class="fz-thumb" src="${esc(f.media)}" alt="">` : `<span class="fz-ico t-${esc(f.tipo)}" aria-hidden="true"></span>`}
      <div class="fz-src-b">
        <div class="fz-src-top"><b>${esc(f.titulo)}</b>${f.simulado ? `<span class="fz-tag">Simulado</span>` : `<span class="fz-tag real">Real</span>`}</div>
        <small>${cuando(f.recibido_at)}${who ? ` · ${esc(who.name)}` : ""}${f.archivo ? ` · ${esc(f.archivo)}` : ""}</small>
        ${f.resumen ? `<p>${esc(f.resumen)}</p>` : ""}
        ${plan ? `<ol class="fz-plan">${plan.items.map((p) => `<li><b>${esc(item(p.item_id)?.name ?? "Partida sin nombre")}</b><span>${esc(p.meta)}</span></li>`).join("")}</ol>` : ""}
        ${evs.length ? `<ul class="fz-evs" aria-label="Lo que dice sobre el avance">${evs.map(evidenceHtml).join("")}</ul>` : ""}
      </div>
    </li>`;
  }

  function renderList() {
    const groups = TIPOS.map(([tipo, nombre]) => [nombre, data.fuentes.filter((f) => f.tipo === tipo).sort((a, b) => a.recibido_at.localeCompare(b.recibido_at))]).filter(([, list]) => list.length);
    $("[data-count]").textContent = data.fuentes.length ? `${data.fuentes.length} ${data.fuentes.length === 1 ? "fuente cargada" : "fuentes cargadas"}` : "Ninguna todavía";
    $("[data-list]").innerHTML = groups.length
      ? groups.map(([nombre, list]) => `<h3 class="fz-group">${nombre} <span>${list.length}</span></h3><ul class="fz-srcs">${list.map(sourceHtml).join("")}</ul>`).join("")
      : `<p class="fz-empty">Todavía no hay fuentes. Sube un archivo o carga las fuentes de ejemplo.</p>`;
  }

  // WhatsApp authors already in the sources: tapping one fills the name.
  function renderContacts() {
    const autores = [...new Set(data.fuentes.filter((f) => f.tipo === "whatsapp" && f.autor_id).map((f) => f.autor_id))].map(persona).filter(Boolean);
    const known = new Set(contacts.map((c) => c.nombre.toLowerCase()));
    const pending = autores.filter((p) => !known.has(p.name.toLowerCase()));
    $("[data-autores]").innerHTML = pending.length
      ? `<small>Escriben en el chat de la obra</small>${pending.map((p) => `<button type="button" class="fz-chip" data-autor="${esc(p.name)}">${esc(p.name)} · ${esc(p.role)}</button>`).join("")}`
      : "";
    $("[data-contactos]").innerHTML = contacts.length
      ? contacts.map((c, i) => `<li><span class="fz-avatar" aria-hidden="true">${esc(c.nombre.slice(0, 1).toUpperCase())}</span><div><b>${esc(c.nombre)}</b><small>${esc(c.telefono)} · chat conectado (simulado)</small></div><button type="button" class="fz-btn quiet" data-quitar="${i}" aria-label="Quitar a ${esc(c.nombre)}">Quitar</button></li>`).join("")
      : `<li class="fz-empty">Sin contactos todavía.</li>`;
    $("[data-ccount]").textContent = contacts.length ? `${contacts.length} ${contacts.length === 1 ? "contacto conectado" : "contactos conectados"}` : "Para conectar el WhatsApp";
  }

  function open(name) {
    for (const btn of rootEl.querySelectorAll("[data-open]")) btn.setAttribute("aria-pressed", String(btn.dataset.open === name));
    for (const panel of rootEl.querySelectorAll("[data-panel]")) panel.hidden = panel.dataset.panel !== name;
  }

  let last = "";
  function apply(next) {
    const key = JSON.stringify(next);
    if (key === last) return;
    last = key;
    data = next;
    renderList();
    renderContacts();
    onCambio?.(data);
  }

  async function upload(file) {
    if (!file) return;
    const tipo = tipoSelect.value;
    if (tipo === "video" || (!tipo && (VIDEO.test(file.name) || file.type.startsWith("video/")))) {
      status(`Subiendo el recorrido ${file.name}…`);
      onVideo?.(file);
      return;
    }
    status(`Leyendo ${file.name}…`);
    const qs = new URLSearchParams({ nombre: file.name, ...(tipo && { tipo }) });
    try {
      const next = await call(`/api/fuentes?${qs}`, { method: "POST", body: file });
      apply(next);
      const added = next.fuentes.find((f) => f.archivo === file.name);
      status(`Se agregó ${file.name} (${NOMBRE_TIPO[added?.tipo] ?? "fuente"}). Lectura simulada.`, "ok");
    } catch (e) {
      status(e.message, "err");
    }
  }

  async function action(btn, fn, okText) {
    btn.disabled = true;
    try {
      await fn();
      status(okText, "ok");
    } catch (e) {
      status(e.message, "err");
    } finally {
      btn.disabled = false;
    }
  }

  $("[data-elegir]").addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", () => { upload(fileInput.files[0]); fileInput.value = ""; });
  const drop = $("[data-drop]");
  drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("over"); });
  drop.addEventListener("dragleave", () => drop.classList.remove("over"));
  drop.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("over"); upload(e.dataTransfer.files[0]); });

  $("[data-ejemplo]").addEventListener("click", (e) => action(e.currentTarget, async () => {
    apply(await call("/api/fuentes/ejemplo", { method: "POST" }));
    await onVideoEjemplo?.();
  }, "Fuentes de ejemplo cargadas: mensajes de WhatsApp, planificación, documentos y el recorrido de ejemplo."));
  $("[data-vaciar]").addEventListener("click", (e) => action(e.currentTarget, async () => {
    apply(await call("/api/fuentes", { method: "DELETE" }));
  }, "Fuentes vaciadas."));

  for (const btn of rootEl.querySelectorAll("[data-open]")) btn.addEventListener("click", () => open(btn.dataset.open));
  const form = $("[data-contacto]");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const nombre = form.nombre.value.trim().slice(0, 60);
    const telefono = cleanPhone(form.telefono.value);
    if (!nombre) return status("Falta el nombre del contacto.", "err");
    if (!telefono) return status("El teléfono necesita entre 8 y 15 dígitos, por ejemplo +56 9 1234 5678.", "err");
    contacts = [...contacts.filter((c) => c.telefono !== telefono), { nombre, telefono }];
    saveContacts(contacts);
    form.reset();
    renderContacts();
    status(`${nombre} quedó conectado al chat de la obra (simulado: no se envía nada).`, "ok");
  });
  $("[data-autores]").addEventListener("click", (e) => {
    const chip = e.target.closest("[data-autor]");
    if (!chip) return;
    form.nombre.value = chip.dataset.autor;
    form.telefono.focus();
  });
  $("[data-contactos]").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-quitar]");
    if (!btn) return;
    const [gone] = contacts.splice(Number(btn.dataset.quitar), 1);
    saveContacts(contacts);
    renderContacts();
    status(`Se quitó a ${gone.nombre}.`, "ok");
  });

  open("agregar");
  renderList();
  renderContacts();
  (async () => {
    try {
      const estado = await call("/api/estado");
      obra = estado.obra;
      apply(await call("/api/fuentes"));
    } catch (e) {
      status(`No pude leer las fuentes: ${e.message}`, "err");
    }
    const es = new EventSource("/api/eventos");
    es.addEventListener("fuentes", (ev) => apply(JSON.parse(ev.data)));
  })();
}
