const E = window.ESCENA;
const I = window.ICONOS;
const params = new URLSearchParams(location.search);
const clampPaso = (n) => Math.min(Math.max(n, 1), E.pasos.length) - 1;
let paso = clampPaso(parseInt(params.get("paso") || "1", 10));
const embed = params.get("embed") === "1";
const decisiones = {}; // local approvals made by clicking in the panel, keyed by falla id

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const foto = (f) => `../datos/fotos/${f}`;

const ESTADO = {
  decidir: { label: "Espera tu decisión", cls: "red", orden: 0 },
  persiguiendo: { label: "El agente persigue", cls: "amber", orden: 1 },
  resuelto: { label: "Resuelto", cls: "green", orden: 2 },
  rechazado: { label: "Rechazado", cls: "gray", orden: 3 },
};

function estadoDe(f) {
  return decisiones[f.id] || f.estados[paso];
}

function render() {
  document.body.classList.toggle("embed", embed);
  const p = E.pasos[paso];
  $("logo").innerHTML = I("tower", 20);
  $("obra").textContent = E.obra;
  $("subtitulo").textContent = E.subtitulo;
  $("fecha").textContent = E.fecha;
  $("hora").textContent = p.hora;
  $("agente").className = `agent-state ${p.agente.cls}`;
  $("agente").innerHTML = `<span class="pulse"></span>${esc(p.agente.texto)}`;
  $("dueno").textContent = E.dueno.nombre;
  $("rol").textContent = E.dueno.rol;
  $("iniciales").textContent = E.dueno.iniciales;
  $("editar-programa").innerHTML = `${I("edit", 13)}Editar`;

  renderKpis();
  renderFallas();
  renderGantt();
  renderManana();
  renderFeed();
  renderStepper();
}

function renderKpis() {
  const activas = E.fallas.map(estadoDe).filter(Boolean);
  const decidir = activas.filter((s) => s.estado === "decidir").length;
  const persigue = activas.filter((s) => s.estado === "persiguiendo").length;
  const resueltas = activas.filter((s) => s.estado === "resuelto").length;

  $("kpis").innerHTML = E.kpis.map((k) => {
    let valor = k.valores?.[paso];
    let sub = esc(k.sub?.[paso] || "");
    let extra = "";
    if (k.id === "fallas") {
      valor = activas.length ? String(decidir + persigue) : "–";
      sub = activas.length && !decidir && !persigue ? `<span class="tag green"><i></i>${resueltas} resueltas hoy</span>` : activas.length
        ? [decidir && `<span class="tag red"><i></i>${decidir} ${decidir === 1 ? "espera" : "esperan"} tu decisión</span>`,
           persigue && `<span class="tag amber"><i></i>${persigue} el agente persigue</span>`,
           resueltas && `<span class="tag green"><i></i>${resueltas} ${resueltas === 1 ? "resuelta" : "resueltas"}</span>`].filter(Boolean).join("")
        : "el agente revisa mañana a las 18:16";
    }
    if (k.id === "reporte") extra = `<div class="meter"><span style="width:${parseInt(valor, 10)}%"></span></div>`;
    const tone = k.id === "hh" && valor !== "0" ? "money" : "";
    return `
    <div class="kpi kpi-${k.id} ${k.opcion ? "opcion" : ""}">
      <div class="kpi-label">${esc(k.label)}${k.opcion ? `<span class="tag-opcion">Opción B</span>` : ""}</div>
      <div class="kpi-row"><div class="kpi-value ${tone}">${esc(valor)}</div><div class="kpi-sub">${sub}</div></div>
      ${extra}
    </div>`;
  }).join("");
}

function renderFallas() {
  const lista = E.fallas
    .map((f) => ({ f, s: estadoDe(f) }))
    .filter((x) => x.s)
    .sort((a, b) => (a.f.opcion ? 1 : 0) - (b.f.opcion ? 1 : 0) || ESTADO[a.s.estado].orden - ESTADO[b.s.estado].orden);
  const abiertas = lista.filter((x) => ["decidir", "persiguiendo"].includes(x.s.estado)).length;
  $("count").textContent = lista.length ? (abiertas ? `${abiertas} abiertas` : "todo resuelto") : "";

  const banner = paso === E.pasos.length - 1 ? `
    <div class="reporte">
      <div class="reporte-ico">${I("doc", 18)}</div>
      <div class="reporte-body"><b>${esc(E.reporte.titulo)}</b><span>${esc(E.reporte.detalle)}</span></div>
      <button class="btn primary sm" type="button">Revisar y enviar</button>
    </div>` : "";

  $("fallas").innerHTML = lista.length ? banner + lista.map(({ f, s }) => card(f, s)).join("") : `
    <div class="empty">
      <div class="empty-ico">${I("sparkle", 20)}</div>
      <div class="empty-title">A las 18:16 el agente revisa mañana</div>
      <p>Cruza el programa con la tarja, las restricciones y lo que llegó hoy. Aquí aparece solo lo que va a fallar o lo que cuesta plata; si una partida va bien, no dice nada.</p>
      <ul class="empty-list">
        <li>${I("table", 14)}Programa: 5 partidas parten mañana</li>
        <li>${I("users", 14)}Tarja del martes 22: 8 presentes, 2 ausentes</li>
        <li>${I("flag", 14)}Restricciones: 2 pendientes</li>
        <li>${I("chat", 14)}Lo que llegó hoy: 12 mensajes</li>
      </ul>
    </div>
    <div class="antes">
      <div class="antes-head">Resuelto esta semana</div>
      ${E.resueltasAntes.map((r) => `
        <div class="antes-item">${I("check", 13)}<div><b>${esc(r.titulo)}</b><span>${esc(r.detalle)}</span></div><time>${esc(r.cuando)}</time></div>`).join("")}
    </div>`;
}

function evidencia(e) {
  if (e.tipo === "mensaje") return `
    <li class="ev">${I("chat", 14)}<div><span class="ev-who">${esc(e.autor)}, ${esc(e.hora)}</span> <q>${esc(e.texto)}</q></div></li>`;
  if (e.tipo === "audio") return `
    <li class="ev">${I("mic", 14)}<div><span class="ev-who">Audio de ${esc(e.autor)}, ${esc(e.hora)} · ${esc(e.dur)}</span> <q>${esc(e.texto)}</q></div></li>`;
  if (e.tipo === "tarja") return `
    <li class="ev">${I("table", 14)}<div class="ev-tarja">
      <span class="ev-who">${esc(e.texto)}</span>
      <table>${e.filas.map(([n, c, d]) => `<tr><td>${esc(n)}</td><td><span class="code ${["L", "TR"].includes(c) ? "bad" : ""}">${esc(c)}</span></td><td>${esc(d)}</td></tr>`).join("")}
      ${e.total ? `<tr class="total"><td>Total</td><td colspan="2"><b>${esc(e.total)}</b></td></tr>` : ""}</table>
    </div></li>`;
  return `<li class="ev">${I("flag", 14)}<div>${esc(e.texto)}</div></li>`;
}

function card(f, s) {
  const st = ESTADO[s.estado];
  const cerrada = s.estado === "resuelto" || s.estado === "rechazado";
  const acciones = s.acciones.map((a) => `
    <li class="${a.vivo ? "vivo" : ""}"><time>${esc(a.h)}</time><span>${a.vivo ? `${I("phone", 12)}` : ""}${esc(a.t)}${a.vivo ? `<span class="dots"><i></i><i></i><i></i></span>` : ""}</span></li>`).join("");

  return `
  <article class="card ${st.cls} ${f.opcion ? "opcion" : ""} ${cerrada ? "cerrada" : ""}" data-id="${f.id}">
    ${f.opcion ? `<div class="opcion-band"><b>Opción B</b> · clímax alternativo, a decidir por el equipo</div>` : ""}
    <div class="card-top">
      <span class="tipo">${I(f.icono, 14)}${esc(f.tipo)}</span>
      <span class="pill ${st.cls}">${s.estado === "resuelto" ? I("check", 12) : "<i></i>"}${esc(st.label)}</span>
    </div>
    <h3>${esc(f.titulo)}</h3>
    <div class="donde">${esc(f.donde)}</div>
    ${cerrada ? `<div class="resumen">${esc(s.resumen || "")}</div>` : `<ul class="evid">${f.evidencia.map(evidencia).join("")}</ul>`}
    <div class="hizo">
      <div class="hizo-head"><span class="tc">${I("tower", 11)}</span>Lo que hizo el agente</div>
      <ol class="tl">${acciones}</ol>
      ${s.espera ? `<div class="espera"><span class="dots"><i></i><i></i><i></i></span>${esc(s.espera)}</div>` : ""}
    </div>
    ${s.propuesta && !cerrada ? `
      <div class="prop">
        <div class="prop-head">Propuesta del agente</div>
        <p class="prop-text">${esc(s.propuesta)}</p>
        <div class="actions">
          <button class="btn primary" type="button" data-accion="aprobar">${I("check", 14)}Aprobar</button>
          <button class="btn" type="button" data-accion="editar">${I("edit", 13)}Editar</button>
          <button class="btn ghost" type="button" data-accion="rechazar">Rechazar</button>
        </div>
      </div>` : ""}
  </article>`;
}

function renderGantt() {
  const n = E.dias.length;
  const pct = (x) => `${(x / n) * 100}%`;
  $("legend").innerHTML = `
    <span><i class="lg plan"></i>Plan</span>
    <span><i class="lg seen"></i>Visto en fotos</span>
    <span><i class="lg mark"></i>Foto o mensaje de hoy</span>
    <span><i class="lg none"></i>Sin reporte</span>
    <span><i class="lg moved"></i>Cambio</span>
    <span><i class="lg libre"></i>No se trabaja</span>`;

  const head = `
    <div class="g-row g-head">
      <div class="g-label">Partida</div>
      <div class="g-track">${E.dias.map((d, i) => `
        <div class="g-day ${i === E.hoy ? "today" : ""} ${d.libre ? "libre" : ""}" title="${esc(d.nota || "")}"><span>${i === E.hoy ? "Hoy" : d.n}</span>${d.d}</div>`).join("")}
      </div>
    </div>`;

  const rows = E.partidas.map((p) => {
    const s = p.falla && E.fallas.find((f) => f.id === p.falla);
    const st = s && estadoDe(s);
    const flag = st ? ESTADO[st.estado].cls : "";
    const visto = p.visto[paso];
    const cambio = p.cambios && p.cambios[paso];
    const aprobado = cambio && cambio.tipo === "aprobado";
    const [a, b] = aprobado ? cambio.tramo : p.plan;
    const len = p.plan[1] - p.plan[0];
    const seenW = visto == null ? 0 : (len * visto) / 100;
    const done = visto === 100;

    let bars = "";
    if (aprobado) bars += `<div class="g-bar ghost" style="left:${pct(p.plan[0])};width:${pct(len)}"></div>`;
    bars += `<div class="g-bar plan ${visto == null ? "none" : ""}" style="left:${pct(a)};width:${pct(b - a)}">
      ${seenW ? `<div class="g-seen ${done ? "done" : ""}" style="width:${(seenW / (b - a)) * 100}%"></div>` : ""}
    </div>`;
    if (cambio && cambio.tipo === "propuesto") bars += `<div class="g-bar proposal" style="left:${pct(cambio.tramo[0])};width:${pct(cambio.tramo[1] - cambio.tramo[0])}"></div>`;
    if (cambio && cambio.tipo === "compromiso") bars += `<div class="g-bar commit" style="left:${pct(p.plan[1])};width:${pct(cambio.tramo[1] - p.plan[1])}"></div>`;

    const endX = Math.max(b, cambio ? cambio.tramo[1] : 0);
    const label = visto == null ? "sin reporte" : done ? "100%" : visto ? `${visto}%` : "";
    const nearEdge = endX > n - 1.4;
    const tag = label ? `<span class="g-pct ${visto == null ? "none" : ""} ${nearEdge ? "inside" : ""}" style="${nearEdge ? `right:${pct(n - endX)}` : `left:calc(${pct(endX)} + 6px)`}">${done ? I("check", 11) : ""}${label}</span>` : "";
    const caption = cambio ? `<span class="g-cap ${cambio.tipo}" style="left:calc(${pct(cambio.tipo === "compromiso" ? p.plan[1] + 0.15 : cambio.tramo[0])} + 2px)">${cambio.tipo === "aprobado" ? I("check", 10) : ""}${esc(cambio.label)}</span>` : "";

    return `
    <div class="g-row ${flag ? `risk-${flag}` : ""}">
      <div class="g-label">
        <div class="g-name">${flag ? `<span class="flag ${flag}">${I("flag", 11)}</span>` : ""}<span>${esc(p.nombre)}</span></div>
        <div class="g-sub">${esc(p.frente)} · ${esc(p.capataz)}</div>
      </div>
      <div class="g-track">
        ${E.dias.map((d, i) => `<div class="g-cell ${i === E.hoy ? "today" : ""} ${d.libre ? "libre" : ""}"></div>`).join("")}
        ${bars}${tag}${caption}
        ${(p.marcas || []).map((m) => `<span class="g-mark ${m.tipo}" style="left:${pct(m.x)}" title="${esc(m.t)}"></span>`).join("")}
      </div>
    </div>`;
  }).join("");

  const x = E.hoy + E.hoyHora;
  $("gantt").innerHTML = head + `<div class="g-body">${rows}
    <div class="g-today" style="--x:${x / n}"></div></div>`;
}

function renderManana() {
  const filas = E.manana.map((m) => {
    const s = m.falla && E.fallas.find((f) => f.id === m.falla);
    const st = s && estadoDe(s);
    const marcar = st && paso >= 1;
    const cls = marcar ? ESTADO[st.estado].cls : "";
    const nota = m.notas ? m.notas[paso] : "";
    const dots = Array.from({ length: m.pide }, (_, i) => `<i class="${i < m.tarja ? "on" : ""}"></i>`).join("");
    return `
    <div class="m-row ${cls}">
      <span class="m-name">${marcar ? `<span class="flag ${cls}">${I("flag", 10)}</span>` : ""}${esc(m.partida)}<small>${esc(m.frente)}</small></span>
      <span class="m-dots ${m.tarja < m.pide ? "short" : ""}">${dots}</span>
      <span class="m-num">${m.tarja} de ${m.pide}</span>
      <span class="m-note ${cls}">${esc(nota || "")}</span>
    </div>`;
  }).join("");
  $("manana").innerHTML = `
    <div class="m-head"><b>Mañana, martes 22</b><span>Personas que pide el programa contra la tarja</span></div>
    ${filas}`;
}

function renderFeed() {
  const items = E.novedades.filter((m) => (m.desde || 0) <= paso);
  const n = E.novedades.filter((m) => !m.desde).length;
  $("feedcount").textContent = `${n} útiles · ${E.descartados}`;
  $("feedsrc").innerHTML = `<span class="src">${I("chat", 12)}Grupo ${esc(E.grupo)}</span><span class="src">${I("table", 12)}Tarja RR. HH.</span><span class="src">${I("doc", 12)}Programa y restricciones</span>`;
  $("feed").innerHTML = items.slice().reverse().map((m) => {
    let thumb;
    if (m.fotos && m.fotos.length > 1) thumb = `<div class="thumb album">${m.fotos.map((f) => `<img src="${foto(f)}" alt="">`).join("")}<span class="count-badge">${m.fotos.length}</span></div>`;
    else if (m.fotos) thumb = `<div class="thumb"><img src="${foto(m.fotos[0])}" alt="Foto de ${esc(m.autor)}"></div>`;
    else if (m.audio) thumb = `<div class="thumb icon audio">${I("play", 14)}<span>${esc(m.audio)}</span></div>`;
    else if (m.llamada) thumb = `<div class="thumb icon call">${I("phone", 18)}</div>`;
    else thumb = `<div class="thumb avatar-thumb">${esc(m.autor.split(" ").map((w) => w[0]).join(""))}</div>`;
    const nuevo = m.desde && m.desde === paso;
    return `
    <div class="item ${nuevo ? "nuevo" : ""}">
      ${thumb}
      <div class="item-body">
        <div class="item-top"><b>${esc(m.autor)}</b><span class="rol">${esc(m.rol)}</span><time>${esc(m.hora)}</time></div>
        ${m.texto ? `<div class="item-text">${m.audio ? `<span class="transc">Transcripción</span> ` : ""}${esc(m.texto)}</div>` : ""}
        <div class="chips">
          ${m.chips.map((c, i) => `<span class="chip ${i === 0 ? "frente" : ""}">${esc(c)}</span>`).join("")}
          ${m.duda ? `<span class="chip warn">${I("question", 11)}${esc(m.duda)}</span>` : ""}
          ${m.marca ? `<span class="chip ${m.marca.cls || "soft"}">${esc(m.marca.texto)}</span>` : ""}
        </div>
      </div>
    </div>`;
  }).join("");
}

function renderStepper() {
  $("stepper").innerHTML = `
    <span class="st-label">Escena de la demo</span>
    ${E.pasos.map((p, i) => `
      <a href="?paso=${i + 1}" data-paso="${i}" class="step ${i === paso ? "on" : ""} ${i < paso ? "done" : ""}">
        <span class="n">${i < paso ? I("check", 11) : i + 1}</span><span class="t"><time>${esc(p.hora)}</time>${esc(p.titulo)}</span>
      </a>`).join("")}
    <span class="st-keys"><kbd>←</kbd><kbd>→</kbd> para avanzar</span>`;
}

function irA(n) {
  paso = Math.min(Math.max(n, 0), E.pasos.length - 1);
  Object.keys(decisiones).forEach((k) => delete decisiones[k]);
  if (!embed) history.replaceState(null, "", `?paso=${paso + 1}`);
  render();
}

document.addEventListener("click", (e) => {
  const step = e.target.closest("[data-paso]");
  if (step) { e.preventDefault(); irA(Number(step.dataset.paso)); return; }
  const btn = e.target.closest("[data-accion]");
  if (!btn) return;
  const id = btn.closest(".card").dataset.id;
  const f = E.fallas.find((x) => x.id === id);
  const s = f.estados[paso];
  const hora = E.pasos[paso].hora;
  if (btn.dataset.accion === "aprobar") {
    const fin = f.estados[E.pasos.length - 1];
    decisiones[id] = { ...fin, acciones: [...s.acciones, { h: hora, t: `${E.dueno.nombre} aprobó.` }] };
  } else if (btn.dataset.accion === "rechazar") {
    decisiones[id] = { estado: "rechazado", resumen: "Propuesta rechazada. El agente no avisa a nadie.", acciones: [...s.acciones, { h: hora, t: `${E.dueno.nombre} rechazó la propuesta.` }] };
  } else {
    const p = btn.closest(".prop").querySelector(".prop-text");
    p.contentEditable = "true";
    p.focus();
    return;
  }
  render();
});

document.addEventListener("keydown", (e) => {
  if (e.target.isContentEditable) return;
  if (embed) { if (e.key.startsWith("Arrow")) window.parent.postMessage({ tipo: "tecla", key: e.key }, "*"); return; }
  if (e.key === "ArrowRight") irA(paso + 1);
  if (e.key === "ArrowLeft") irA(paso - 1);
});

window.addEventListener("message", (e) => {
  if (e.data && e.data.tipo === "paso") irA(e.data.paso);
});

render();
