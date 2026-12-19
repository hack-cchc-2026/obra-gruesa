const E = window.ESCENA;
const I = window.ICONOS;
const T = E.telefono;
const params = new URLSearchParams(location.search);
let vista = params.get("vista") || "grupo";
let con = params.get("con") || "luis";
let paso = Math.min(Math.max(parseInt(params.get("paso") || "1", 10), 1), E.pasos.length) - 1;
let fase = params.get("fase") || "entrante";
const rapido = params.get("rapido") === "1";
let timers = [];

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const foto = (f) => `../datos/fotos/${f}`;
const iniciales = (n) => n.split(" ").map((w) => w[0]).join("").slice(0, 2);

const CHECKS = `<svg class="checks" width="16" height="11" viewBox="0 0 16 11" aria-label="Leído"><path d="M11.07.65 5.2 7.9 2.6 5.5l-.9 1 3.6 3.3L12 1.5z" fill="currentColor"/><path d="M15.07.65 9.2 7.9l-.9-.8-.8 1 1.8 1.7L16 1.5z" fill="currentColor"/></svg>`;

const DOODLE = (() => {
  const c = "#dcd4c6";
  const s = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160" fill="none" stroke="${c}" stroke-opacity="0.75" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">
    <path d="M18 22h18v14H18z M22 22v-4h10v4"/><circle cx="120" cy="20" r="7"/><path d="M116 20l3 3 5-6"/>
    <path d="M70 40l6-10 6 10z"/><path d="M140 60c0-6 8-6 8 0s-8 10-8 10-8-4-8-10 8-6 8 0"/>
    <path d="M20 80c8-8 16 8 24 0"/><rect x="88" y="78" width="20" height="14" rx="3"/><path d="M92 78v-3h12v3"/>
    <circle cx="50" cy="120" r="9"/><path d="M47 118h.01M53 118h.01M46 123c2 2 6 2 8 0"/>
    <path d="M120 112l4 8 8 1-6 6 2 8-8-4-8 4 2-8-6-6 8-1z"/><path d="M10 140h14l-3 10H13z"/><path d="M84 138v14M78 144h12"/>
  </svg>`;
  return `url('data:image/svg+xml,${encodeURIComponent(s)}')`;
})();

function statusBar(hora, oscuro) {
  return `
  <div class="band">Simulación de ${vista === "llamada" ? "llamada" : "WhatsApp"} para la demo</div>
  <div class="status ${oscuro ? "dark" : ""}">
    <span class="st-time">${esc(hora)}</span>
    <span class="st-icons">
      <svg width="17" height="11" viewBox="0 0 17 11"><rect x="0" y="7" width="3" height="4" rx="1" fill="currentColor"/><rect x="4.5" y="5" width="3" height="6" rx="1" fill="currentColor"/><rect x="9" y="2.5" width="3" height="8.5" rx="1" fill="currentColor"/><rect x="13.5" y="0" width="3" height="11" rx="1" fill="currentColor"/></svg>
      <svg width="15" height="11" viewBox="0 0 15 11"><path d="M7.5 2.2c2.1 0 4 .8 5.4 2.2l1.1-1.1A9.2 9.2 0 0 0 7.5.7 9.2 9.2 0 0 0 1 3.3l1.1 1.1a7.6 7.6 0 0 1 5.4-2.2zm0 3c1.3 0 2.4.5 3.3 1.3l1.1-1.1a6.2 6.2 0 0 0-8.8 0l1.1 1.1c.9-.8 2-1.3 3.3-1.3zm0 3a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8z" fill="currentColor"/></svg>
      <span class="batt"><i style="width:72%"></i></span>
    </span>
  </div>`;
}

function waHeader({ avatar, nombre, sub }) {
  return `
  <header class="wa-head">
    <a class="ic-btn" href="#" aria-label="Volver">${I("back", 22)}</a>
    ${avatar}
    <div class="wa-title"><b>${esc(nombre)}</b><span class="${sub === "escribiendo…" ? "typing" : ""}">${esc(sub)}</span></div>
    <a class="ic-btn" href="#" aria-label="Llamar">${I("phone", 19)}</a>
    <a class="ic-btn" href="#" aria-label="Más opciones">${I("dots", 21)}</a>
  </header>`;
}

function composer() {
  return `
  <footer class="wa-foot">
    <div class="wa-input">
      <a class="ic-btn sm" href="#" aria-label="Emoji">${I("smile", 22)}</a>
      <span class="ph">Mensaje</span>
      <a class="ic-btn sm" href="#" aria-label="Adjuntar">${I("clip", 20)}</a>
      <a class="ic-btn sm" href="#" aria-label="Cámara">${I("camera", 20)}</a>
    </div>
    <a class="mic" href="#" aria-label="Grabar audio">${I("mic", 22)}</a>
  </footer>`;
}

function meta(m, sobreFoto) {
  return `<span class="meta ${sobreFoto ? "on-photo" : ""}">${esc(m.h)}${m.yo ? CHECKS : ""}</span>`;
}

function burbuja(m, prev, enGrupo) {
  if (m.dia) return `<div class="day"><span>${esc(m.dia)}</span></div>`;
  if (m.aviso) return `<div class="notice">${I("tower", 12)}${esc(m.aviso)}</div>`;
  const mismo = prev && !prev.dia && !prev.aviso && (prev.de || (prev.yo ? "yo" : "")) === (m.de || (m.yo ? "yo" : ""));
  const lado = m.yo ? "out" : "in";
  const ancla = m.de === "Torre de control" ? "id=\"ancla\"" : "";
  const nombre = enGrupo && !m.yo && !mismo ? `<div class="who" style="color:${T.colores[m.de] || "#555"}">${esc(m.de)}</div>` : "";
  let cuerpo = "";

  if (m.album) {
    cuerpo = `<div class="album">${m.album.map((f) => `<img src="${foto(f)}" alt="Foto">`).join("")}${meta(m, true)}</div>`;
  } else if (m.foto) {
    cuerpo = `${nombre}<div class="photo"><img src="${foto(m.foto)}" alt="Foto de ${esc(m.de)}">${m.texto ? "" : meta(m, true)}</div>${m.texto ? `<div class="txt">${esc(m.texto)}${meta(m)}</div>` : ""}`;
    return `<div class="row ${lado}"><div class="bubble media ${mismo ? "cont" : "tail"}">${cuerpo}</div></div>`;
  } else if (m.audio) {
    cuerpo = `${nombre}<div class="voice">
      <span class="v-ava">${esc(iniciales(m.de))}<i>${I("mic", 10)}</i></span>
      <span class="v-play">${I("play", 18)}</span>
      <span class="v-wave">${Array.from({ length: 30 }, (_, i) => `<i style="height:${4 + Math.round(Math.abs(Math.sin(i * 1.7) * 14 + Math.cos(i * 0.6) * 4))}px"></i>`).join("")}</span>
    </div><div class="v-meta"><span>${esc(m.audio)}</span>${meta(m)}</div>`;
  } else if (m.doc) {
    cuerpo = `<div class="doc"><span class="doc-ico">PDF</span><span class="doc-t"><b>${esc(m.doc.nombre)}</b><small>${esc(m.doc.meta)}</small></span></div>${meta(m)}`;
  } else {
    const cita = m.cita ? `<div class="quote" style="--q:${T.colores[m.cita.de] || "#888"}"><div><b>${esc(m.cita.de)}</b><span>${I("camera", 12)}${esc(m.cita.texto)}</span></div>${m.cita.foto ? `<img src="${foto(m.cita.foto)}" alt="">` : ""}</div>` : "";
    cuerpo = `${nombre}${cita}<div class="txt">${esc(m.texto).replace(/\n/g, "<br>")}${meta(m)}</div>`;
  }
  const respondido = m.respondidoDesde !== undefined && paso >= m.respondidoDesde;
  const botones = m.botones && !respondido ? `<div class="quick">${m.botones.map((b) => `<a href="#" class="qr">${esc(b)}</a>`).join("")}</div>` : "";
  return `<div class="row ${lado}" ${ancla}><div class="stack"><div class="bubble ${m.album ? "media" : ""} ${mismo ? "cont" : "tail"}">${cuerpo}</div>${botones}</div></div>`;
}

function chat(mensajes, enGrupo) {
  const visibles = mensajes.filter((m) => (m.desde || 0) <= paso);
  return visibles.map((m, i) => burbuja(m, visibles[i - 1], enGrupo)).join("");
}

function renderGrupo() {
  const avatar = `<img class="wa-ava" src="${foto("foto-03.jpg")}" alt="">`;
  $("phone").className = "phone wa";
  $("phone").innerHTML = statusBar(E.pasos[paso].hora) +
    waHeader({ avatar, nombre: E.grupo, sub: "Andrés, Jorge, Luis y 5 más" }) +
    `<main class="wa-chat" id="chat" style="background-image:${DOODLE}">${chat(T.grupo, true)}</main>` + composer();
}

function renderPrivado() {
  const c = T.privados[con] || T.privados.luis;
  const avatar = `<span class="wa-ava tc">${I("tower", 22)}</span>`;
  const sub = c.escribe && c.escribe[paso] ? "escribiendo…" : c.estado[paso];
  $("phone").className = "phone wa";
  $("phone").innerHTML = statusBar(E.pasos[paso].hora) +
    waHeader({ avatar, nombre: c.contacto, sub }) +
    `<main class="wa-chat" id="chat" style="background-image:${DOODLE}">${chat(c.mensajes, false)}${sub === "escribiendo…" ? `<div class="row out"><div class="bubble tail typing-b"><span class="tdots"><i></i><i></i><i></i></span></div></div>` : ""}</main>` + composer();
}

function renderLlamada() {
  const L = E.llamada;
  timers.forEach((t) => { clearTimeout(t); clearInterval(t); });
  timers = [];
  $("phone").className = `phone call ${fase}`;
  const fondo = `<div class="call-bg" style="background-image:url(${foto("foto-03.jpg")})"></div>`;
  const quien = `
    <div class="call-id">
      <div class="call-ava">${I("tower", fase === "entrante" ? 46 : 30)}</div>
      <div class="call-name">Torre de control</div>
      <div class="call-sub" id="callsub">${fase === "entrante" ? "Obra Clorinda · llamada entrante" : fase === "fin" ? `Llamada terminada · ${esc(L.duracion)}` : "00:00"}</div>
    </div>`;

  if (fase === "entrante") {
    $("phone").innerHTML = fondo + statusBar(L.hora, true) + quien + `
      <div class="call-note">${I("doc", 13)}Llamada automática del agente de la obra. Queda registrada.</div>
      <div class="call-mini">
        <a href="#" class="mini"><span class="mini-ico">${I("chat", 20)}</span>Mensaje</a>
        <a href="#" class="mini"><span class="mini-ico">${I("clock", 20)}</span>Recordarme</a>
      </div>
      <div class="call-actions">
        <a href="#" class="cbtn" data-accion="rechazar"><span class="round red">${I("phone", 28, "hang")}</span>Rechazar</a>
        <a href="#" class="cbtn" data-accion="contestar"><span class="round green ring">${I("phone", 28)}</span>Contestar</a>
      </div>
      <div class="home"></div>`;
    return;
  }

  const lineas = L.lineas.map((l, i) => `
    <div class="cap ${l.who}" data-i="${i}">
      <span class="cap-who">${l.who === "agente" ? "Torre de control" : esc(L.a.split(" ")[0])}</span>
      <span class="cap-text">${rapido || fase === "fin" ? esc(l.text) : ""}</span>
    </div>`).join("");
  const fin = `
    <div class="call-done" id="calldone">
      <div class="cd-head">${I("check", 14)}Anotado en el panel</div>
      <div class="cd-text">${esc(L.resumen)}</div>
    </div>`;

  $("phone").innerHTML = fondo + statusBar(L.hora, true) + quien + `
    <div class="call-rec"><span class="rec-dot"></span>Llamada automática · queda registrada</div>
    <div class="captions">
      <div class="cap-label">Subtítulos en vivo</div>
      <div class="cap-list" id="caps">${lineas}</div>
      ${fase === "fin" ? fin : ""}
    </div>
    <div class="call-ctrl">
      <a href="#" class="ctl"><span class="c-ico">${I("micoff", 22)}</span>Silenciar</a>
      <a href="#" class="ctl"><span class="c-ico">${I("keypad", 22)}</span>Teclado</a>
      <a href="#" class="ctl on"><span class="c-ico">${I("speaker", 22)}</span>Altavoz</a>
    </div>
    <div class="call-end"><a href="#" class="cbtn" data-accion="colgar" aria-label="Colgar"><span class="round red">${I("phone", 28, "hang")}</span></a></div>
    <div class="home"></div>`;

  const caps = [...document.querySelectorAll(".cap")];
  if (fase === "fin") { caps.forEach((c) => c.classList.add("shown")); return; }
  if (rapido) {
    caps.forEach((c, i) => c.classList.add("shown", i === caps.length - 1 ? "now" : "past"));
    $("callsub").textContent = "01:08";
    scrollCaps();
    return;
  }
  reproducir(caps);
}

const mmss = (seg) => `${String(Math.floor(seg / 60)).padStart(2, "0")}:${String(seg % 60).padStart(2, "0")}`;

function avisarPanel(linea, seg) {
  if (window.parent !== window) window.parent.postMessage({ tipo: "llamada", linea, reloj: mmss(seg) }, "*");
}

// Plays the captions word by word. The clock follows the real call: each line starts at its `seg`.
function reproducir(caps) {
  const L = E.llamada;
  const ms = 170;
  const pausa = 900;
  const inicios = [];
  let total = 600;
  L.lineas.forEach((l) => { inicios.push(total); total += l.text.split(" ").length * ms + pausa; });
  const marcas = [[0, 0], ...inicios.map((t, i) => [t, L.lineas[i].seg]), [total, L.segFin]];
  const segEn = (t) => {
    for (let k = 1; k < marcas.length; k++) {
      const [t0, s0] = marcas[k - 1];
      const [t1, s1] = marcas[k];
      if (t <= t1) return Math.round(s0 + ((t - t0) / (t1 - t0)) * (s1 - s0));
    }
    return L.segFin;
  };
  let linea = -1;
  let ultimo = "";
  const inicio = Date.now();
  const reloj = setInterval(() => {
    const el = $("callsub");
    if (!el || fase !== "curso") return clearInterval(reloj);
    const seg = segEn(Date.now() - inicio);
    el.textContent = mmss(seg);
    const clave = `${linea}|${seg}`;
    if (clave !== ultimo) { ultimo = clave; avisarPanel(linea, seg); }
  }, 250);
  timers.push(reloj);
  caps.forEach((c, i) => {
    const palabras = L.lineas[i].text.split(" ");
    timers.push(setTimeout(() => {
      linea = i;
      caps.forEach((x) => x.classList.replace("now", "past"));
      c.classList.add("shown", "now");
      const span = c.querySelector(".cap-text");
      palabras.forEach((w, k) => timers.push(setTimeout(() => { span.textContent += (k ? " " : "") + w; scrollCaps(); }, k * ms)));
    }, inicios[i]));
  });
  timers.push(setTimeout(terminar, total + 1200));
}

function scrollCaps() {
  const el = $("caps");
  if (el) el.scrollTop = el.scrollHeight;
}

function terminar() {
  fase = "fin";
  renderLlamada();
  avisarPanel(E.llamada.lineas.length, E.llamada.segFin + 2);
  if (window.parent !== window) window.parent.postMessage({ tipo: "llamada-fin" }, "*");
}

function render() {
  if (vista === "llamada") renderLlamada();
  else if (vista === "privado") renderPrivado();
  else renderGrupo();
  const c = $("chat");
  if (!c) return;
  const scroll = params.get("scroll");
  const ancla = $("ancla");
  if (scroll === "top") c.scrollTop = 0;
  else if (scroll === "agente" && ancla) c.scrollTop = ancla.offsetTop - c.offsetTop - 300;
  else c.scrollTop = c.scrollHeight;
}

document.addEventListener("click", (e) => {
  const a = e.target.closest("a");
  if (!a) return;
  e.preventDefault();
  const accion = a.dataset.accion;
  if (accion === "contestar") { fase = "curso"; renderLlamada(); }
  if (accion === "colgar" || accion === "rechazar") terminar();
});

window.addEventListener("message", (e) => {
  const d = e.data;
  if (!d || d.tipo !== "telefono") return;
  vista = d.vista; con = d.con || "luis"; paso = d.paso; fase = d.fase || "entrante";
  render();
});

render();
