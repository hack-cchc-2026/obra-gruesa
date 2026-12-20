// Fuentes tab: three actions in a row. Add files (or the simulated set) and create the agent of a new
// kind of source, see what each agent read, and add the WhatsApp contacts that connect the work chat
// (simulated, kept only in sessionStorage). Server contract: GET/POST/DELETE /api/fuentes, POST
// /api/fuentes/ejemplo, the SSE event `fuentes` with the whole payload, and the creator routes of
// routes/creador.mjs (POST /api/agentes/crear, POST /api/agentes/:tipo/activar, GET /api/agentes/creados).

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
const DICE = { avance: "avanzó", terminado: "terminado", sin_cambio: "sin cambio", retroceso: "retrocedió", no_iniciado: "no empezó", bloqueado: "bloqueado", informa: "informa" };

// Subtitles of «Ver fuentes cargadas», in this order; created agents come after.
export const AGENTES_FABRICA = [
  ["video", "Agente video"],
  ["whatsapp", "Agente WhatsApp"],
  ["orden_compra", "Agente órdenes de compra"],
  ["plano", "Agente plano"],
  ["gantt", "Agente Gantt"],
  ["planificacion", "Agente planificación"],
  ["foto", "Agente foto"],
];
const ULTIMOS = 5;
const ESTADO = { procesando: "Procesando", listo: "Listo", error: "Error" };
const AUDIO_VIDEO = /\.(mp3|m4a|ogg|opus|wav|aac|amr|mp4|mov|m4v|webm|avi|mkv|3gp)$/i;
const EJEMPLO_OK = /\.(pdf|jpe?g|png|csv|txt)$/i;
const EJEMPLO_DEMO = { tipo: "Guía de despacho", archivo: "guia-despacho-simulada.txt" };

/** The plain message for an example the creator cannot read, or null when it can. */
export function rechazoEjemplo(file) {
  if (!file) return "Elige un archivo de ejemplo.";
  if (AUDIO_VIDEO.test(file.name) || /^(audio|video)\//.test(file.type || "")) {
    return "Audio y video no sirven de ejemplo: ya tienen su agente. Sube un PDF, una imagen, un CSV o un texto.";
  }
  if (!EJEMPLO_OK.test(file.name)) return "El ejemplo tiene que ser un PDF, una imagen (.jpg o .png), un CSV o un texto (.txt).";
  return null;
}

// The walkthrough video's observations come from the pipeline, not from /api/fuentes: no count to show.
function contarObservaciones(f, mensajes, evidencias) {
  if (Number.isFinite(f.n_observaciones)) return f.n_observaciones;
  if (f.tipo === "video") return null;
  const ids = new Set([f.id, ...mensajes.map((m) => m.id)]);
  return evidencias.filter((e) => ids.has(e.fuente_id)).length;
}

/**
 * subidas(fuentes) → [{ fuente, mensajes }]: one entry per uploaded file. A WhatsApp upload lists its
 * chat (formato null) and its messages (formato texto, foto or audio); lib/agentes/whatsapp.mjs ends
 * each message id of an upload with "-<chat id>", and the example chat keeps the example message ids.
 */
export function subidas(fuentes) {
  const chats = fuentes.filter((f) => f.tipo === "whatsapp" && f.formato == null);
  const mensajes = new Map(chats.map((c) => [c.id, []]));
  const sueltas = [];
  for (const f of fuentes) {
    if (chats.includes(f)) continue;
    if (f.tipo !== "whatsapp") { sueltas.push(f); continue; }
    const chat = chats.find((c) => f.id.endsWith(`-${c.id}`)) ?? chats.find((c) => !c.archivo && !f.archivo);
    if (chat) mensajes.get(chat.id).push(f);
    else sueltas.push(f);
  }
  return [...chats.map((c) => ({ fuente: c, mensajes: mensajes.get(c.id) })), ...sueltas.map((f) => ({ fuente: f, mensajes: [] }))];
}

/**
 * agruparPorAgente(data, creados, pendientes) → [{ tipo, nombre, creado, ficha, total, archivos }]:
 * one group per agent that read something (or was created), with its last 5 files, newest first.
 * creados: fichas of /api/agentes/creados. pendientes: uploads still running or failed, from the page.
 */
export function agruparPorAgente(data, creados = [], pendientes = []) {
  const nombres = new Map([...AGENTES_FABRICA, ...creados.map((f) => [f.tipo, f.nombre]), ["", "Sin agente asignado"]]);
  const tipos = [...new Set([...nombres.keys(), ...data.fuentes.map((f) => f.tipo), ...pendientes.map((p) => p.tipo)])];
  return tipos.map((tipo) => {
    const ficha = creados.find((f) => f.tipo === tipo) ?? null;
    const archivos = [
      ...subidas(data.fuentes).filter(({ fuente: f }) => f.tipo === tipo).map(({ fuente: f, mensajes }) => ({ id: f.id, nombre: f.archivo || f.titulo || "Archivo sin nombre", recibido_at: f.recibido_at, observaciones: contarObservaciones(f, mensajes, data.evidencias), estado: "listo", fuente: f, mensajes })),
      ...pendientes.filter((p) => p.tipo === tipo).map((p) => ({ ...p, observaciones: null })),
      ...(ficha?.ejemplo ? [{ id: `prueba-${tipo}`, nombre: ficha.ejemplo.archivo, recibido_at: ficha.creado_at, observaciones: ficha.ejemplo.observaciones.length, estado: "listo", prueba: ficha }] : []),
    ].sort((a, b) => b.recibido_at.localeCompare(a.recibido_at));
    return { tipo, nombre: nombres.get(tipo) ?? "Otro agente", creado: Boolean(ficha), ficha, total: archivos.length, archivos: archivos.slice(0, ULTIMOS) };
  }).filter((g) => g.total || g.creado);
}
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
  let creados = [];
  let pendientes = [];
  let ejemploNuevo = null;
  const item = (id) => obra.items.find((i) => i.id === id);
  const frente = (id) => obra.fronts?.find((f) => f.id === id);
  const restriccion = (id) => obra.constraints?.find((c) => c.id === id);
  const persona = (id) => obra.actors.find((a) => a.id === id);

  rootEl.classList.add("fz");
  rootEl.innerHTML = `
    <header class="fz-head">
      <div>
        <h1>Fuentes de información</h1>
        <p>Lo que llega de la obra: el video del recorrido, fotos, documentos y los mensajes del equipo. El agente cruza todo para recomendar qué avances aceptar.</p>
      </div>
      <span class="fz-sim">WhatsApp de demo · sin conexión a Meta</span>
    </header>

    <section class="fz-card" aria-labelledby="fz-wsp-title">
      <h2 id="fz-wsp-title">Mensaje de terreno</h2>
      <form data-wsp>
        <div class="fz-row">
          <label class="fz-field">Quién escribe <select name="actor_id" required></select></label>
          <label class="fz-field">Partida <select name="item_id" required></select></label>
        </div>
        <label class="fz-field">Mensaje <textarea name="texto" rows="2" required placeholder="Ej.: Quedó al 60 %; faltan placas."></textarea></label>
        <button class="fz-btn primary" type="submit">Enviar al chat de la obra</button>
      </form>
    </section>

    <details class="fz-card">
      <summary><b>Contraste Clorinda · Antes y después</b></summary>
      ${[["escalera", "Escalera"], ["hall", "Hall"], ["pasarela", "Pasarela"], ["patio", "Patio"]].map(([id, name]) => `
        <figure class="fz-contrast">
          <figcaption>${name}</figcaption>
          ${[["r1", "Antes"], ["r2", "Después"]].map(([round, label]) => `<div><b>${label}</b><img loading="lazy" src="/api/recorridos/contraste/${round}-${id}.jpg" alt="${name} · ${label}"></div>`).join("")}
        </figure>`).join("")}
    </details>

    <div class="fz-menu" role="group" aria-label="Fuentes">
      <button type="button" class="fz-big" data-open="agregar" aria-controls="fz-p-agregar">${ICONO.agregar}<span><b>Agregar archivos</b><small>Video, fotos, documentos o un tipo nuevo</small></span></button>
      <button type="button" class="fz-big" data-open="cargadas" aria-controls="fz-p-cargadas">${ICONO.cargadas}<span><b>Ver fuentes cargadas</b><small data-count>Ninguna todavía</small></span></button>
      <button type="button" class="fz-big" data-open="contactos" aria-controls="fz-p-contactos">${ICONO.contactos}<span><b>Agregar contactos</b><small data-ccount>Para conectar el WhatsApp</small></span></button>
    </div>
    <p class="fz-status" data-status role="status" aria-live="polite"></p>

    <section class="fz-card" id="fz-p-agregar" data-panel="agregar" aria-label="Agregar archivos">
      <div class="fz-drop" data-drop>
        <p><b>Arrastra aquí un archivo</b><span>Video (.mp4, .mov), foto (.jpg, .png), planificación, orden de compra o plano (.pdf), carta Gantt (.xlsx, .csv) o el chat de WhatsApp exportado sin archivos (.txt)</span></p>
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

      <div class="fz-nuevo" aria-labelledby="fz-nuevo-t">
        <h2 id="fz-nuevo-t">Nuevo tipo de fuente</h2>
        <p class="fz-note">¿Llega un archivo que ningún agente lee? Escribe qué es y sube un ejemplo: un PDF, una imagen, un CSV o un texto. El creador arma un agente nuevo, lo prueba con ese ejemplo y tú lo activas.</p>
        <form class="fz-row" data-nuevo novalidate>
          <label class="fz-field fz-grow">Qué tipo de archivo es<input name="tipo" maxlength="60" placeholder="Por ejemplo: guía de despacho" autocomplete="off" required></label>
          <div class="fz-field">Archivo de ejemplo
            <button type="button" class="fz-btn ghost fz-pick" data-nuevo-elegir><span data-nuevo-nombre>Elegir ejemplo</span></button>
          </div>
          <input type="file" data-nuevo-file accept=".pdf,.jpg,.jpeg,.png,.csv,.txt" hidden>
          <button type="submit" class="fz-btn primary" data-nuevo-crear>Crear agente</button>
        </form>
        <button type="button" class="fz-btn quiet fz-demo" data-nuevo-demo>Probar con una guía de despacho de ejemplo (simulada)</button>
        <div data-propuesta></div>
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
  const nuevoForm = $("[data-nuevo]");
  const nuevoFile = $("[data-nuevo-file]");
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

  function detalleFuente(f, mensajes = []) {
    const ids = new Set([f.id, ...mensajes.map((m) => m.id)]);
    const evs = data.evidencias.filter((e) => ids.has(e.fuente_id));
    const who = persona(f.autor_id);
    const plan = f.tipo === "planificacion" && data.planificacion?.fuente_id === f.id ? data.planificacion : null;
    return `${f.media && f.tipo === "video" ? `<video class="fz-thumb" controls playsinline preload="metadata" src="${esc(f.media)}"></video>`
      : f.media && f.formato !== "audio" ? `<img class="fz-thumb" src="${esc(f.media)}" alt="">` : ""}
      <p><b>${esc(f.titulo)}</b>${who ? ` · ${esc(who.name)}` : ""}</p>
      ${f.resumen ? `<p>${esc(f.resumen)}</p>` : ""}
      ${mensajes.length ? `<p>${mensajes.length} ${mensajes.length === 1 ? "mensaje" : "mensajes"} del chat.</p>` : ""}
      ${f.simulado === false && mensajes.length ? `<ul class="fz-evs">${mensajes.map((m) => `<li><b>${esc(m.titulo)}</b><p>${esc(m.texto)}</p></li>`).join("")}</ul>` : ""}
      ${plan ? `<ol class="fz-plan">${plan.items.map((p) => `<li><b>${esc(item(p.item_id)?.name ?? "Partida sin nombre")}</b><span>${esc(p.meta)}</span></li>`).join("")}</ol>` : ""}
      ${evs.length ? `<ul class="fz-evs" aria-label="Lo que dice sobre el avance">${evs.map(evidenceHtml).join("")}</ul>` : ""}`;
  }

  function sobre(o) {
    const partes = [
      o.item_id && (item(o.item_id)?.name ?? "Partida sin nombre"),
      o.constraint_id && `Restricción: ${restriccion(o.constraint_id)?.description ?? "sin nombre"}`,
      o.front_id && `Frente: ${frente(o.front_id)?.name ?? "sin nombre"}`,
    ].filter(Boolean);
    return partes.join(" · ") || "Sin partida";
  }

  function obsHtml(o) {
    return `<li class="fz-obs">
      <div class="fz-obs-top"><b>${esc(sobre(o))}</b><span class="fz-dice ${MALO.has(o.dice) ? "bad" : ""}">${DICE[o.dice] ?? esc(o.dice)}${o.avance_pct != null ? ` ${esc(o.avance_pct)} %` : ""}</span></div>
      <p>${esc(o.texto)}</p>
      ${o.evidencia?.cita ? `<blockquote>${esc(o.evidencia.cita)}</blockquote>` : ""}
      <small>Confianza ${Math.round(o.confianza * 100)} %</small>
    </li>`;
  }

  const contarTexto = (n) => (n == null ? "Sin conteo de observaciones" : `${n} ${n === 1 ? "observación" : "observaciones"}`);

  function boxHtml(a) {
    const sim = a.fuente ? a.fuente.simulado : a.prueba ? a.prueba.ejemplo.simulado : false;
    const detalle = a.fuente ? detalleFuente(a.fuente, a.mensajes)
      : a.prueba ? `<p>Ejemplo con el que el creador probó el agente.</p><ul class="fz-obss">${a.prueba.ejemplo.observaciones.map(obsHtml).join("")}</ul>`
      : `<p>${esc(a.mensaje || "El agente está leyendo el archivo.")}</p>`;
    return `<li class="fz-box ${a.estado}">
      <div class="fz-box-top"><b class="fz-box-name">${esc(a.nombre)}</b><span class="fz-estado ${a.estado}">${ESTADO[a.estado]}</span></div>
      <small>${cuando(a.recibido_at)} · ${contarTexto(a.observaciones)}</small>
      <div class="fz-box-tags">${a.prueba ? `<span class="fz-tag">Ejemplo de prueba</span>` : ""}${sim ? `<span class="fz-tag">Simulado</span>` : a.fuente ? `<span class="fz-tag real">Real</span>` : ""}</div>
      <details class="fz-more"><summary>Ver más</summary><div class="fz-more-b">${detalle}</div></details>
    </li>`;
  }

  function renderList() {
    const groups = agruparPorAgente(data, creados, pendientes);
    $("[data-count]").textContent = data.fuentes.length ? `${data.fuentes.length} ${data.fuentes.length === 1 ? "fuente cargada" : "fuentes cargadas"}` : "Ninguna todavía";
    $("[data-list]").innerHTML = groups.length
      ? groups.map((g) => `<section class="fz-agente" aria-label="${esc(g.nombre)}">
          <h3 class="fz-group">${esc(g.nombre)}${g.creado ? ` <em class="fz-estado ${g.ficha.estado}">${g.ficha.estado === "activo" ? "Creado · activo" : "Creado · borrador"}</em>` : ""}
            <span>${g.total > ULTIMOS ? `Últimos ${ULTIMOS} de ${g.total}` : `${g.total} ${g.total === 1 ? "archivo" : "archivos"}`}</span></h3>
          ${g.archivos.length ? `<ul class="fz-boxes">${g.archivos.map(boxHtml).join("")}</ul>` : `<p class="fz-empty">Todavía no procesa archivos.</p>`}
        </section>`).join("")
      : `<p class="fz-empty">Todavía no hay fuentes. Sube un archivo o carga las fuentes de ejemplo.</p>`;
  }

  function renderTipos() {
    const activos = creados.filter((f) => f.estado === "activo");
    const elegido = tipoSelect.value;
    tipoSelect.innerHTML = `<option value="">Detectar por el archivo</option>${[...TIPOS, ...activos.map((f) => [f.tipo, f.nombre.replace(/^Agente /, "").replace(/^./, (c) => c.toUpperCase())])].map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join("")}`;
    tipoSelect.value = elegido;
  }

  function fichaHtml(ficha, prueba) {
    const borrador = ficha.estado === "borrador";
    return `<article class="fz-ficha" aria-labelledby="fz-ficha-t">
      <div class="fz-card-h"><h3 id="fz-ficha-t">${esc(ficha.nombre)}</h3><span class="fz-estado ${ficha.estado}">${borrador ? "Borrador" : "Activo"}</span></div>
      ${ficha.simulado ? `<span class="fz-sim">Ejemplo simulado: no es un documento real</span>` : ""}
      <p>${esc(ficha.descripcion)}</p>
      <dl class="fz-dl"><dt>Lee</dt><dd>${[...new Set(ficha.acepta.map((e) => e.slice(1).toUpperCase().replace("JPEG", "JPG")))].map(esc).join(", ")}</dd><dt>Ejemplo</dt><dd>${esc(ficha.ejemplo.archivo)}</dd></dl>
      <details class="fz-more"><summary>Ver lo que el agente busca</summary><p class="fz-pre">${esc(ficha.instrucciones)}</p></details>
      <h4>Prueba con el ejemplo · ${contarTexto(ficha.ejemplo.observaciones.length)}</h4>
      ${ficha.ejemplo.observaciones.length ? `<ul class="fz-obss">${ficha.ejemplo.observaciones.map(obsHtml).join("")}</ul>` : `<p class="fz-empty">El agente no sacó observaciones de este ejemplo. Prueba con otro antes de activarlo.</p>`}
      ${prueba?.pasos?.length ? `<details class="fz-more"><summary>Ver los pasos del creador</summary><ol class="fz-pasos">${prueba.pasos.map((p) => `<li>${esc(p.texto)}</li>`).join("")}</ol></details>` : ""}
      ${borrador ? `<button type="button" class="fz-btn primary" data-activar="${esc(ficha.tipo)}">Activar agente</button>` : `<p class="fz-status ok">Agente activo. Aparece en Ver fuentes cargadas.</p>`}
    </article>`;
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
    const pendiente = { id: `subida-${Date.now()}`, tipo, nombre: file.name, recibido_at: new Date().toISOString(), estado: "procesando" };
    pendientes = [...pendientes.filter((p) => p.nombre !== file.name), pendiente];
    renderList();
    try {
      const next = await call(`/api/fuentes?${qs}`, { method: "POST", body: file });
      pendientes = pendientes.filter((p) => p !== pendiente);
      last = "";
      apply(next);
      const added = next.fuentes.find((f) => f.archivo === file.name);
      status(`Se agregó ${file.name} (${NOMBRE_TIPO[added?.tipo] ?? creados.find((c) => c.tipo === added?.tipo)?.nombre ?? "fuente"}).`, "ok");
    } catch (e) {
      Object.assign(pendiente, { estado: "error", mensaje: e.message });
      renderList();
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
    pendientes = [];
    last = "";
    apply(await call("/api/fuentes", { method: "DELETE" }));
  }, "Fuentes vaciadas."));

  async function cargarCreados() {
    const res = await fetch("/api/agentes/creados");
    // 404: this server does not load routes/ yet, so there is no creator and no created agent.
    if (res.status === 404) return;
    const body = await res.json();
    if (!res.ok) throw new Error(body.mensaje || `El servidor respondió ${res.status}.`);
    creados = body.agentes;
    renderTipos();
    renderList();
  }

  function elegirEjemplo(file) {
    ejemploNuevo = file ?? null;
    $("[data-nuevo-nombre]").textContent = file ? file.name : "Elegir ejemplo";
    const problema = file && rechazoEjemplo(file);
    if (problema) status(problema, "err");
  }

  async function crearAgente(nombreTipo, file) {
    const problema = !nombreTipo ? "Escribe qué tipo de archivo es, por ejemplo «Guía de despacho»." : rechazoEjemplo(file);
    if (problema) return status(problema, "err");
    const botones = rootEl.querySelectorAll("[data-nuevo-crear], [data-nuevo-demo]");
    for (const b of botones) b.disabled = true;
    status(`El creador está leyendo ${file.name} y probando el agente…`);
    try {
      const qs = new URLSearchParams({ nombre_tipo: nombreTipo, archivo: file.name });
      const { ficha, prueba } = await call(`/api/agentes/crear?${qs}`, { method: "POST", body: file });
      $("[data-propuesta]").innerHTML = fichaHtml(ficha, prueba);
      status(`El creador propuso el ${ficha.nombre}. Revisa la prueba y actívalo.`, "ok");
      $("[data-propuesta]").scrollIntoView({ block: "nearest", behavior: "smooth" });
    } catch (e) {
      status(e.message, "err");
    } finally {
      for (const b of botones) b.disabled = false;
    }
  }

  $("[data-nuevo-elegir]").addEventListener("click", () => nuevoFile.click());
  nuevoFile.addEventListener("change", () => { elegirEjemplo(nuevoFile.files[0]); nuevoFile.value = ""; });
  nuevoForm.addEventListener("submit", (e) => {
    e.preventDefault();
    crearAgente(nuevoForm.tipo.value.trim(), ejemploNuevo);
  });
  $("[data-nuevo-demo]").addEventListener("click", async () => {
    try {
      const res = await fetch(`/api/agentes/ejemplos/${EJEMPLO_DEMO.archivo}`);
      if (!res.ok) throw new Error("No encontré la guía de despacho de ejemplo en el servidor.");
      const file = new File([await res.blob()], EJEMPLO_DEMO.archivo, { type: "text/plain" });
      nuevoForm.tipo.value = EJEMPLO_DEMO.tipo;
      elegirEjemplo(file);
      await crearAgente(EJEMPLO_DEMO.tipo, file);
    } catch (e) {
      status(e.message, "err");
    }
  });
  $("[data-propuesta]").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-activar]");
    if (!btn) return;
    action(btn, async () => {
      const { ficha } = await call(`/api/agentes/${encodeURIComponent(btn.dataset.activar)}/activar`, { method: "POST" });
      $("[data-propuesta]").innerHTML = fichaHtml(ficha);
      await cargarCreados();
    }, "Agente activado. Ya aparece en Ver fuentes cargadas.");
  });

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
  const composer = $("[data-wsp]");
  composer.addEventListener("submit", (event) => {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(composer));
    action(composer.querySelector("button"), async () => {
      apply(await call("/api/fuentes/whatsapp", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(fields) }));
      composer.elements.texto.value = "";
    }, "Mensaje recibido. Ya forma parte de las fuentes de la revisión.");
  });
  (async () => {
    try {
      const estado = await call("/api/estado");
      obra = estado.obra;
      for (const [field, rows] of [["actor_id", obra.actors], ["item_id", obra.items]]) {
        composer.elements[field].replaceChildren(new Option("Seleccionar", ""), ...rows.map((row) => new Option(row.name, row.id)));
      }
      apply(await call("/api/fuentes"));
      await cargarCreados();
    } catch (e) {
      status(`No pude leer las fuentes: ${e.message}`, "err");
    }
    const es = new EventSource("/api/eventos");
    es.addEventListener("fuentes", (ev) => apply(JSON.parse(ev.data)));
  })();
}
