const E = window.ESCENA;
const params = new URLSearchParams(location.search);
let paso = Math.min(Math.max(parseInt(params.get("paso") || "1", 10), 1), E.pasos.length) - 1;

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const ESTADO = {
  persiguiendo: { label: "El agente está persiguiendo", cls: "amber" },
  decidir: { label: "Espera tu decisión", cls: "red" },
  resuelto: { label: "Resuelto", cls: "green" },
};
const TIPO_ICON = { "Frente no listo": "⛔", "Cuadrilla incompleta": "👷", "Sin reporte": "❔", "Posible adicional": "$" };

function render() {
  $("obra").textContent = E.obra;
  $("subtitulo").textContent = E.subtitulo;
  $("fecha").textContent = E.fecha;
  $("hora").textContent = E.pasos[paso].hora;
  $("dueno").textContent = E.dueno;

  $("kpis").innerHTML = E.kpis.map((k) => `
    <div class="kpi kpi-${k.id}">
      <div class="kpi-label">${esc(k.label)}</div>
      <div class="kpi-value">${esc(k.valores[paso])}</div>
      <div class="kpi-sub">${esc(k.sub[paso])}</div>
      ${k.id === "reporte" ? `<div class="bar"><span style="width:${parseInt(k.valores[paso], 10)}%"></span></div>` : ""}
    </div>`).join("");

  const fallas = E.fallas.filter((f) => f.estados[paso]);
  const abiertas = fallas.filter((f) => f.estados[paso].estado !== "resuelto").length;
  $("count").textContent = fallas.length ? `${abiertas} abiertas` : "";
  $("fallas").innerHTML = fallas.length ? fallas.map(card).join("") : `
    <div class="empty">
      <div class="empty-title">Revisando mañana…</div>
      <div class="muted">El agente cruza el programa con la tarja, las restricciones y lo que llegó hoy.
      Si una partida va bien, no aparece aquí.</div>
    </div>`;

  renderGantt();
  renderFeed();

  $("stepper").innerHTML = E.pasos.map((p, i) => `
    <a href="?paso=${i + 1}" class="step ${i === paso ? "on" : ""} ${i < paso ? "done" : ""}">
      <span class="n">${i + 1}</span><span class="t">${esc(p.hora)} · ${esc(p.titulo)}</span>
    </a>`).join("");
}

function card(f) {
  const s = f.estados[paso];
  const st = ESTADO[s.estado];
  return `
  <article class="card ${st.cls} ${f.opcion ? "opcion" : ""}">
    <div class="card-top">
      <span class="tipo"><span class="ico">${TIPO_ICON[f.tipo] || "•"}</span>${esc(f.tipo)}</span>
      ${f.opcion ? `<span class="tag-opcion">Opción B, a decidir</span>` : ""}
      <span class="estado ${st.cls}">${s.llamando ? `<span class="ring"></span>` : ""}${esc(st.label)}</span>
    </div>
    <h3>${esc(f.titulo)}</h3>
    <div class="partida">${esc(f.partida)}</div>
    <ul class="evid">${f.evidencia.map((e) => `<li class="ev-${e.tipo}">${esc(e.texto)}</li>`).join("")}</ul>
    <div class="hizo"><span class="who">Lo que hizo el agente</span>${esc(s.hizo)}</div>
    ${s.propuesta ? `
      <div class="prop"><span class="who">Propone</span>${esc(s.propuesta)}</div>
      <div class="actions">
        <button class="btn primary">Aprobar</button>
        <button class="btn">Editar</button>
        <button class="btn ghost">Rechazar</button>
      </div>` : ""}
  </article>`;
}

function renderGantt() {
  const n = E.dias.length;
  const head = `<div class="g-row g-head"><div class="g-label"></div>${E.dias.map((d, i) =>
    `<div class="g-day ${i === E.hoy ? "today" : ""}"><span>${E.diasNombre[i]}</span>${d}</div>`).join("")}</div>`;
  const rows = E.partidas.map((p) => {
    const visto = p.visto[paso];
    const conFalla = p.falla && paso >= 1 && !(paso === 4);
    const left = (p.ini / n) * 100;
    const width = ((p.fin - p.ini + 1) / n) * 100;
    const seenW = visto == null ? 0 : (width * visto) / 100;
    const shift = p.mueve && p.mueve[paso] ? (p.mueve[paso] / n) * 100 : 0;
    return `
    <div class="g-row ${conFalla ? "risk" : ""}">
      <div class="g-label">
        <div class="g-name">${conFalla ? `<span class="flag"></span>` : ""}${esc(p.nombre)}</div>
        <div class="g-sub">${esc(p.frente)} · ${esc(p.capataz)}</div>
      </div>
      <div class="g-track" style="--n:${n}">
        ${E.dias.map((_, i) => `<div class="g-cell ${i === E.hoy ? "today" : ""}"></div>`).join("")}
        <div class="g-plan ${shift ? "moved" : ""}" style="left:calc(${left + shift}% + 3px);width:calc(${width}% - 6px)">
          ${visto == null ? `<div class="g-none"></div>` : `<div class="g-seen" style="width:${visto}%"></div>`}
          <span class="g-pct">${visto == null ? "sin reporte" : visto === 0 ? "" : visto + "%"}</span>
        </div>
        ${shift ? `<div class="g-ghost" style="left:calc(${left}% + 3px);width:calc(${width}% - 6px)"></div>` : ""}
      </div>
    </div>`;
  }).join("");
  $("gantt").innerHTML = head + rows + `<div class="g-todayline" style="--pos:${E.hoy}; --n:${n}"></div>`;
}

function renderFeed() {
  const items = E.novedades;
  $("feedcount").textContent = `${items.length} útiles · 3 descartadas (saludos)`;
  $("feed").innerHTML = items.slice().reverse().map((m) => `
    <div class="item t-${m.tipo}">
      ${m.foto ? `<img src="../datos/fotos/${m.foto}" alt="">` : m.audio ? `<div class="audio">▶<span>${m.audio}</span></div>` : `<div class="txt-ico">“</div>`}
      <div class="item-body">
        <div class="item-top"><b>${esc(m.autor)}</b><span class="muted">${esc(m.rol)} · ${esc(m.hora)}</span></div>
        ${m.texto ? `<div class="item-text">${esc(m.texto)}</div>` : ""}
        <div class="chips">
          <span class="chip">${esc(m.frente)}</span>
          <span class="chip">${esc(m.partida)}</span>
          ${m.duda ? `<span class="chip warn">¿Seguro? Pregunté</span>` : ""}
          ${m.tipo === "problema" ? `<span class="chip red">Problema</span>` : ""}
          ${m.tipo === "adicional" ? `<span class="chip money">Posible adicional</span>` : ""}
        </div>
      </div>
    </div>`).join("");
}

document.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight" && paso < E.pasos.length - 1) { paso++; history.replaceState(null, "", `?paso=${paso + 1}`); render(); }
  if (e.key === "ArrowLeft" && paso > 0) { paso--; history.replaceState(null, "", `?paso=${paso + 1}`); render(); }
});
render();
