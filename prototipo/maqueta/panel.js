const E = window.ESCENA;
const I = window.ICONOS;
const params = new URLSearchParams(location.search);
const clampPaso = (n) => Math.min(Math.max(n, 1), E.pasos.length) - 1;
let paso = clampPaso(parseInt(params.get("paso") || "1", 10));
const embed = params.get("embed") === "1";
const decisiones = {}; // local approvals made by clicking in the panel, keyed by falla id
const lineaInicial = params.has("llamada") ? parseInt(params.get("llamada"), 10) : -1;
let enVivo = { linea: lineaInicial, reloj: lineaInicial >= 0 ? `00:${String(window.ESCENA.llamada.lineas[lineaInicial]?.seg ?? 0).padStart(2, "0")}` : "00:00" };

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
  const activas = E.fallas.map((f) => ({ f, s: estadoDe(f) })).filter((x) => x.s);
  const de = (estado) => activas.filter((x) => x.s.estado === estado);
  const decidir = de("decidir");
  const persigue = de("persiguiendo").length;
  const resueltas = de("resuelto").length;

  $("kpis").innerHTML = E.kpis.map((k) => {
    let valor = k.valores?.[paso];
    let sub = esc(k.sub?.[paso] || "");
    let extra = "";
    let destino = "";
    if (k.id === "fallas") {
      valor = activas.length ? String(decidir.length + persigue) : "–";
      sub = activas.length && !decidir.length && !persigue ? `<span class="tag green"><i></i>${resueltas} resueltas hoy</span>` : activas.length
        ? [decidir.length && `<button type="button" class="tag red link" data-ir-card="${decidir[0].f.id}"><i></i>${decidir.length} ${decidir.length === 1 ? "espera" : "esperan"} tu decisión</button>`,
           persigue && `<span class="tag amber"><i></i>${persigue} el agente persigue</span>`,
           resueltas && `<span class="tag green"><i></i>${resueltas} ${resueltas === 1 ? "resuelta" : "resueltas"}</span>`].filter(Boolean).join("")
        : "el agente revisa mañana a las 18:16";
    }
    if (k.id === "hh" && activas.some((x) => x.f.id === "adicional")) destino = "adicional";
    if (k.id === "reporte") extra = `<div class="meter"><span style="width:${parseInt(valor, 10)}%"></span></div>`;
    const tone = k.id === "hh" && valor !== "0" ? "money" : "";
    return `
    <div class="kpi kpi-${k.id} ${k.opcion ? "opcion" : ""} ${destino ? "clickable" : ""}" ${destino ? `data-ir-card="${destino}" role="button" tabindex="0" title="Ver la tarjeta"` : ""}>
      <div class="kpi-label">${esc(k.label)}${k.opcion ? `<span class="tag-opcion">Opción B</span>` : ""}</div>
      <div class="kpi-row"><div class="kpi-value ${tone}">${esc(valor)}</div><div class="kpi-sub">${sub}</div></div>
      ${extra}
    </div>`;
  }).join("");
}

function renderFallas() {
  const scroll = $("fallas").scrollTop;
  const lista = E.fallas
    .map((f, i) => ({ f, i, s: estadoDe(f) }))
    .filter((x) => x.s)
    .sort((a, b) => ESTADO[a.s.estado].orden - ESTADO[b.s.estado].orden || a.i - b.i);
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
  $("fallas").scrollTop = scroll;
  if (paso === 2 && enVivo.linea >= 0) seguirLlamada();
}

// While the call is live, the column follows the card being worked on the phone.
function seguirLlamada() {
  const el = document.querySelector('.card[data-id="oficina7"]');
  if (el) $("fallas").scrollTop = Math.max(el.offsetTop - 10, 0);
}

const EV_ICONO = { mensaje: "chat", audio: "mic", tarja: "table", foto: "camera", restriccion: "flag", programa: "doc" };

function evidencia(f, e, i) {
  let cuerpo;
  if (e.tipo === "mensaje") cuerpo = `<span class="ev-who">${esc(e.autor)}, ${esc(e.hora)}</span> <q>${esc(e.texto)}</q>`;
  else if (e.tipo === "audio") cuerpo = `<span class="ev-who">Audio de ${esc(e.autor)}, ${esc(e.hora)} · ${esc(e.dur)}</span> <q>${esc(e.texto)}</q>`;
  else cuerpo = esc(e.texto);
  return `
    <li><button type="button" class="ev" data-fuente="${f.id}:${i}">${I(EV_ICONO[e.tipo] || "flag", 14)}<span class="ev-body">${cuerpo}</span><span class="ev-go">${I("arrowRight", 12)}</span></button></li>`;
}

const pesos = (n) => `$${n.toLocaleString("es-CL")}`;

function evento(f) {
  const v = f.evento;
  if (!v) return "";
  return `
    <div class="evento">
      <div class="ev-cell"><span class="ev-lbl">Horas</span><b>${v.hh} HH</b><small>${esc(v.detalleHH)}</small></div>
      <div class="ev-cell"><span class="ev-lbl">Monto</span><b>${pesos(v.hh * v.valorHH)}<sup>*</sup></b><small>${v.hh} × ${pesos(v.valorHH)} la HH</small></div>
      <div class="ev-cell"><span class="ev-lbl">Plazo de aviso</span><b class="clock">${I("clock", 15)}${v.plazoDias} días<sup>*</sup></b><small>quedan para avisar</small></div>
      <div class="ev-foot"><span class="sup">supuesto</span>Valor HH y plazo de aviso supuestos hasta tener los del contrato.</div>
    </div>`;
}

const PERSONA = E.llamada.a.split(" ")[0];

// Rows of "Lo que hizo el agente" while the call is live (step 3); `enVivo` comes from the phone.
function accionesEnVivo(f, s) {
  const q = E.llamada.preguntas[f.id];
  if (paso !== 2 || !q || enVivo.linea < 0) return null;
  const L = E.llamada;
  const terminada = enVivo.linea >= L.lineas.length;
  const filas = s.acciones.filter((a) => !a.vivo).map((a) => fila(a.h, esc(a.t)));
  const estado = terminada ? `Llamada terminada · ${esc(L.duracion)}` : `En llamada · <b class="live-clock">${esc(enVivo.reloj)}</b>`;
  const espera = !terminada && enVivo.linea < q.pregunta && f.id !== "oficina7" ? `<span class="live-note">lo pregunto después de la oficina 7</span>` : "";
  filas.push(`<li class="${terminada ? "" : "vivo"} live"><time>${esc(L.hora)}</time><span>${I("phone", 12)}${estado}${terminada ? "" : `<span class="dots"><i></i><i></i><i></i></span>`}${espera}</span></li>`);
  const muestraCaption = !terminada && f.id === "oficina7" && enVivo.linea !== q.respuesta;
  if (muestraCaption) {
    const l = L.lineas[enVivo.linea];
    filas.push(`<li class="caption"><time></time><span><b>${l.who === "agente" ? "Torre de control" : esc(PERSONA)}</b>${esc(l.text)}</span></li>`);
  }
  if (enVivo.linea >= q.respuesta) {
    filas.push(`<li class="respuesta ${enVivo.linea === q.respuesta ? "nueva" : ""}"><time>${esc(L.hora)}</time><span>${I("check", 12)}${esc(PERSONA)} respondió: "${esc(L.lineas[q.respuesta].text)}"</span></li>`);
  }
  return filas.join("");
}

function fila(h, html, cls = "") {
  return `<li class="${cls}"><time>${esc(h)}</time><span>${html}</span></li>`;
}

function card(f, s) {
  const st = ESTADO[s.estado];
  const cerrada = s.estado === "resuelto" || s.estado === "rechazado";
  const vivo = accionesEnVivo(f, s);
  const acciones = vivo ?? s.acciones.map((a) => fila(a.h,
    `${a.vivo ? I("phone", 12) : ""}${esc(a.t)}${a.vivo ? `<span class="dots"><i></i><i></i><i></i></span>` : ""}`, a.vivo ? "vivo" : "")).join("");
  const q = E.llamada.preguntas[f.id];
  const recienRespondida = vivo && q && enVivo.linea === q.respuesta;

  return `
  <article class="card ${st.cls} ${f.opcion ? "opcion" : ""} ${cerrada ? "cerrada" : ""} ${recienRespondida ? "flash" : ""}" data-id="${f.id}">
    ${f.opcion ? `<div class="opcion-band"><b>Opción B</b> · clímax alternativo, a decidir por el equipo</div>` : ""}
    <div class="card-top">
      <span class="tipo">${I(f.icono, 14)}${esc(f.tipo)}</span>
      <span class="pill ${st.cls}">${s.estado === "resuelto" ? I("check", 12) : "<i></i>"}${esc(st.label)}</span>
    </div>
    <h3>${esc(f.titulo)}</h3>
    <div class="donde">${esc(f.donde)}</div>
    ${evento(f)}
    ${cerrada ? `<div class="resumen">${esc(s.resumen || "")}</div>` : `<ul class="evid">${f.evidencia.map((e, i) => evidencia(f, e, i)).join("")}</ul>`}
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

function irACard(id) {
  const el = document.querySelector(`.card[data-id="${id}"]`);
  if (!el) return;
  $("fallas").scrollTo({ top: Math.max(el.offsetTop - 10, 0), behavior: "smooth" });
  el.classList.remove("flash");
  void el.offsetWidth;
  el.classList.add("flash");
}

// Evidence drawer: every line on a card opens its exact source.
const FUENTE_TITULO = { mensaje: "Mensaje del grupo", audio: "Audio del grupo", tarja: "Tarja RR. HH.", foto: "Foto del grupo", restriccion: "Restricción", programa: "Programa" };

function fuenteHtml(src) {
  if (src.tipo === "mensaje") return `
    <div class="src-meta">${esc(E.grupo)} · lunes 21, ${esc(src.hora)}</div>
    <div class="wa-prev"><div class="wa-bubble"><b>${esc(src.autor)}</b><p>${esc(src.texto)}</p><time>${esc(src.hora)}</time></div></div>
    <dl class="kv"><dt>Autor</dt><dd>${esc(src.autor)}, ${esc(src.rol.toLowerCase())}</dd><dt>Canal</dt><dd>WhatsApp, grupo de terreno</dd></dl>`;
  if (src.tipo === "audio") return `
    <div class="src-meta">${esc(E.grupo)} · lunes 21, ${esc(src.hora)} · ${esc(src.autor)}</div>
    <div class="player">
      <button type="button" class="play" data-play aria-label="Reproducir">${I("play", 16)}</button>
      <div class="pl-track"><div class="pl-wave">${Array.from({ length: 48 }, (_, i) => `<i style="height:${5 + Math.round(Math.abs(Math.sin(i * 1.3) * 16 + Math.cos(i * 0.7) * 5))}px"></i>`).join("")}</div><div class="pl-prog" id="plprog"></div></div>
      <span class="pl-dur">${esc(src.dur)}</span>
    </div>
    <div class="transc-box"><div class="src-lbl">Transcripción del agente</div><p>"${esc(src.texto)}"</p></div>
    <div class="src-lbl">Lo que el agente sacó del audio</div>
    <dl class="kv">${src.extraido.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>
    <p class="src-note">Escucha el audio antes de reclamar. La transcripción la hace el agente y puede equivocarse.</p>`;
  if (src.tipo === "tarja") {
    const filas = E.tarja.map((t) => {
      const c = t[src.dia];
      const cls = src.destacar.includes(t.nombre) ? `hl ${["L", "TR", "NJ"].includes(c) ? "bad" : ""}` : t.especialidad === src.especialidad ? "same" : "other";
      return `<tr class="${cls}"><td>${esc(t.nombre)}</td><td>${esc(t.especialidad)}</td><td><span class="code ${["L", "TR", "NJ"].includes(c) ? "bad" : ""}">${esc(c)}</span></td><td>${esc(E.codigosTarja[c])}</td></tr>`;
    }).join("");
    return `
    <div class="src-meta">${esc(src.titulo)} · Excel de RR. HH., cargado a las 08:00</div>
    <table class="tarja-full"><thead><tr><th>Trabajador</th><th>Especialidad</th><th colspan="2">Asistencia</th></tr></thead><tbody>${filas}</tbody></table>
    <p class="src-callout">${esc(src.nota)}</p>`;
  }
  if (src.tipo === "foto") return `
    <div class="src-meta">${esc(E.grupo)} · lunes 21, ${esc(src.hora)} · ${esc(src.autor)}</div>
    <img class="src-photo" src="${foto(src.foto)}" alt="Foto de ${esc(src.autor)}, ${esc(src.hora)}">
    <div class="src-lbl">El agente la asignó a</div>
    <div class="chips"><span class="chip frente">${esc(src.frente)}</span><span class="chip">${esc(src.partida)}</span></div>`;
  return `
    <div class="src-desc">${esc(src.descripcion)}</div>
    <dl class="kv">${src.filas.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`;
}

function abrirFuente(clave) {
  const [id, i] = clave.split(":");
  const f = E.fallas.find((x) => x.id === id);
  const e = f && f.evidencia[Number(i)];
  if (!e || !e.fuente) return;
  $("drawer-tipo").innerHTML = `${I(EV_ICONO[e.fuente.tipo] || "doc", 14)}${esc(FUENTE_TITULO[e.fuente.tipo])}`;
  $("drawer-body").innerHTML = fuenteHtml(e.fuente);
  $("drawer-cita").innerHTML = `Citada en <b>${esc(f.tipo)}</b> · ${esc(f.titulo)}`;
  $("drawer").hidden = false;
  document.querySelectorAll(".ev.on").forEach((x) => x.classList.remove("on"));
  const b = document.querySelector(`[data-fuente="${clave}"]`);
  if (b) b.classList.add("on");
}

function cerrarFuente() {
  $("drawer").hidden = true;
  document.querySelectorAll(".ev.on").forEach((x) => x.classList.remove("on"));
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
  enVivo = { linea: -1, reloj: "00:00" };
  cerrarFuente();
  if (!embed) history.replaceState(null, "", `?paso=${paso + 1}`);
  render();
if (params.get("fuente")) abrirFuente(params.get("fuente"));
}

document.addEventListener("click", (e) => {
  const step = e.target.closest("[data-paso]");
  if (step) { e.preventDefault(); irA(Number(step.dataset.paso)); return; }
  const destino = e.target.closest("[data-ir-card]");
  if (destino) { irACard(destino.dataset.irCard); return; }
  const ev = e.target.closest("[data-fuente]");
  if (ev) { abrirFuente(ev.dataset.fuente); return; }
  if (e.target.closest("[data-cerrar]")) { cerrarFuente(); return; }
  if (e.target.closest("[data-play]")) { $("plprog").classList.remove("run"); void $("plprog").offsetWidth; $("plprog").classList.add("run"); return; }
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
if (params.get("fuente")) abrirFuente(params.get("fuente"));
});

document.addEventListener("keydown", (e) => {
  if (e.target.isContentEditable) return;
  if (e.key === "Escape") { cerrarFuente(); return; }
  if (e.key === "Enter" && e.target.dataset && e.target.dataset.irCard) { irACard(e.target.dataset.irCard); return; }
  if (embed) { if (e.key.startsWith("Arrow")) window.parent.postMessage({ tipo: "tecla", key: e.key }, "*"); return; }
  if (e.key === "ArrowRight") irA(paso + 1);
  if (e.key === "ArrowLeft") irA(paso - 1);
});

window.addEventListener("message", (e) => {
  const d = e.data || {};
  if (d.tipo === "paso") irA(d.paso);
  if (d.tipo === "llamada" && paso === 2) {
    const cambioLinea = d.linea !== enVivo.linea;
    enVivo = { linea: d.linea, reloj: d.reloj };
    if (cambioLinea) { renderFallas(); renderKpis(); }
    else document.querySelectorAll(".live-clock").forEach((x) => { x.textContent = d.reloj; });
  }
});

render();
if (params.get("fuente")) abrirFuente(params.get("fuente"));
