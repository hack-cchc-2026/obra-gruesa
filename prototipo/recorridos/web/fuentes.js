// Fuentes tab: upload any information source, load the simulated set, read the simulated WhatsApp
// chat and list what is loaded. Server contract: GET/POST/DELETE /api/fuentes, POST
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
const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

const VIDEO = /\.(mp4|mov|m4v|webm)$/i;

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
  const item = (id) => obra.items.find((i) => i.id === id);
  const persona = (id) => obra.actors.find((a) => a.id === id);

  rootEl.classList.add("fz");
  rootEl.innerHTML = `
    <header class="fz-head">
      <div>
        <h1>Fuentes de información</h1>
        <p>Lo que llega de la obra: el video del recorrido, el WhatsApp del equipo, documentos y la planificación del día. El agente cruza todo para recomendar qué avances aceptar.</p>
      </div>
      <span class="fz-sim">Simulado: todo salvo el video</span>
    </header>

    <section class="fz-card fz-upload" aria-labelledby="fz-up-t">
      <h2 id="fz-up-t">Agregar una fuente</h2>
      <div class="fz-drop" data-drop>
        <p><b>Arrastra aquí un archivo</b><span>Video (.mp4, .mov), chat de WhatsApp (.txt, .zip), planificación, foto (.jpg, .png), orden de compra o plano (.pdf), carta Gantt (.xlsx, .csv)</span></p>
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
        <button type="button" class="fz-btn ghost" data-wsp>Simular chat de WhatsApp</button>
        <button type="button" class="fz-btn quiet" data-vaciar>Vaciar fuentes</button>
      </div>
      <p class="fz-status" data-status role="status" aria-live="polite"></p>
    </section>

    <div class="fz-grid">
      <section class="fz-card" aria-labelledby="fz-list-t">
        <div class="fz-card-h"><h2 id="fz-list-t">Fuentes cargadas</h2><span data-count></span></div>
        <div data-list></div>
      </section>
      <section class="fz-card fz-chat-card" aria-labelledby="fz-chat-t">
        <div class="fz-card-h"><h2 id="fz-chat-t">Chat de WhatsApp</h2><span class="fz-sim">Chat simulado</span></div>
        <div data-chat></div>
      </section>
    </div>`;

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
    $("[data-count]").textContent = data.fuentes.length ? `${data.fuentes.length} ${data.fuentes.length === 1 ? "fuente" : "fuentes"}` : "";
    $("[data-list]").innerHTML = groups.length
      ? groups.map(([nombre, list]) => `<h3 class="fz-group">${nombre} <span>${list.length}</span></h3><ul class="fz-srcs">${list.map(sourceHtml).join("")}</ul>`).join("")
      : `<p class="fz-empty">Todavía no hay fuentes. Sube un archivo o carga las fuentes de ejemplo.</p>`;
  }

  function bubbleHtml(f) {
    const who = persona(f.autor_id);
    const evs = data.evidencias.filter((e) => e.fuente_id === f.id);
    let body = "";
    if (f.formato === "foto") body = `<img class="fz-photo" src="${esc(f.media)}" alt="Foto simulada enviada por ${esc(who?.name ?? "el equipo")}">`;
    if (f.formato === "audio") {
      body = `<div class="fz-audio" aria-label="Audio de ${mmss(f.duracion_s ?? 0)}"><span class="fz-play" aria-hidden="true"></span><span class="fz-wave" aria-hidden="true"></span><small>${mmss(f.duracion_s ?? 0)}</small></div>
        <p class="fz-transcript"><span>Transcripción simulada</span>${esc(f.transcripcion)}</p>`;
    }
    if (f.texto) body += `<p>${esc(f.texto)}</p>`;
    const link = evs.map((e) => `<span class="${MALO.has(e.dice) ? "bad" : ""}">${esc(item(e.item_id)?.name ?? "Partida sin nombre")} · ${DICE[e.dice] ?? e.dice}${e.avance_pct != null ? ` ${e.avance_pct} %` : ""}</span>`).join("");
    return `<li class="fz-bub">
      <b class="fz-who c-${esc(f.autor_id)}">${esc(who?.name ?? "Equipo")} <small>${esc(who?.role ?? "")}</small></b>
      ${body}
      <time datetime="${esc(f.recibido_at)}">${hora(f.recibido_at)}</time>
      ${link ? `<div class="fz-link"><small>El agente lo asocia a</small>${link}</div>` : ""}
    </li>`;
  }

  function renderChat() {
    const msgs = data.fuentes.filter((f) => f.tipo === "whatsapp").sort((a, b) => a.recibido_at.localeCompare(b.recibido_at));
    if (!msgs.length) {
      $("[data-chat]").innerHTML = `<p class="fz-empty">Sin mensajes. Usa “Simular chat de WhatsApp” o sube el chat exportado (.txt o .zip).</p>`;
      return;
    }
    let day = "";
    const rows = msgs.map((f) => {
      const d = dia(f.recibido_at);
      const pill = d !== day ? `<li class="fz-day">${d}</li>` : "";
      day = d;
      return pill + bubbleHtml(f);
    });
    $("[data-chat]").innerHTML = `<div class="fz-phone"><div class="fz-phone-h"><b>${esc(msgs[0].chat ?? "Chat de la obra")}</b><small>${msgs.length} mensajes</small></div><ol class="fz-msgs">${rows.join("")}</ol></div>`;
  }

  let last = "";
  function apply(next) {
    const key = JSON.stringify(next);
    if (key === last) return;
    last = key;
    data = next;
    renderList();
    renderChat();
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
  }, "Fuentes de ejemplo cargadas: WhatsApp, planificación, documentos y el recorrido de ejemplo."));
  $("[data-wsp]").addEventListener("click", (e) => action(e.currentTarget, async () => {
    apply(await call("/api/fuentes", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ tipo: "whatsapp", nombre: "chat-terreno-simulado.txt" }) }));
  }, "Chat de WhatsApp simulado cargado."));
  $("[data-vaciar]").addEventListener("click", (e) => action(e.currentTarget, async () => {
    apply(await call("/api/fuentes", { method: "DELETE" }));
  }, "Fuentes vaciadas."));

  renderList();
  renderChat();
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
