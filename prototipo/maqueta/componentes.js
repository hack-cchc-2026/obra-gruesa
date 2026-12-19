// Proposal mockups for the team meeting: one entry per item of each dolor (prototipo/dolor-features.md
// and catalogo-wow.md). Each item renders a self-contained component at its real size.
const E = window.ESCENA;
const I = window.ICONOS;
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const foto = (f) => `../datos/fotos/${f}`;

// Team rule: every cost is in HH (horas-hombre), never in pesos.
const sup = (t = "supuesto") => `<span class="sup">${esc(t)}</span>`;

/* ---------- Shared building blocks (same classes as panel.css) ---------- */

const PILL = {
  red: ["red", "Espera tu decisión"],
  amber: ["amber", "El agente persigue"],
  green: ["green", "Resuelto"],
};

function pill(estado, texto) {
  const [cls, label] = PILL[estado];
  return `<span class="pill ${cls}">${estado === "green" ? I("check", 12) : "<i></i>"}${esc(texto || label)}</span>`;
}

function tarjeta({ estado, icono, tipo, titulo, donde, cuerpo = "", evidencia = [], acciones = [], espera, propuesta, botones, extraTop = "", cls = "" }) {
  const tl = acciones.map((a) => `<li class="${a.cls || ""}"><time>${esc(a.h)}</time><span>${a.html || esc(a.t)}</span></li>`).join("");
  const ev = evidencia.map((e) => `<li><button type="button" class="ev">${I(e.icono, 14)}<span class="ev-body">${e.html || esc(e.t)}</span><span class="ev-go">${I("arrowRight", 12)}</span></button></li>`).join("");
  return `
  <article class="card ${PILL[estado][0]} ${cls}">
    ${extraTop}
    <div class="card-top"><span class="tipo">${I(icono, 14)}${esc(tipo)}</span>${pill(estado)}</div>
    <h3>${esc(titulo)}</h3>
    ${donde ? `<div class="donde">${esc(donde)}</div>` : ""}
    ${ev ? `<ul class="evid">${ev}</ul>` : ""}
    ${cuerpo}
    ${tl ? `<div class="hizo"><div class="hizo-head"><span class="tc">${I("tower", 11)}</span>Lo que hizo el agente</div><ol class="tl">${tl}</ol>
      ${espera ? `<div class="espera"><span class="dots"><i></i><i></i><i></i></span>${esc(espera)}</div>` : ""}</div>` : ""}
    ${propuesta ? `<div class="prop"><div class="prop-head">Propuesta del agente</div><p class="prop-text">${esc(propuesta)}</p>
      <div class="actions">${botones || `<button class="btn primary" type="button">${I("check", 14)}Aprobar</button><button class="btn" type="button">${I("edit", 13)}Editar</button><button class="btn ghost" type="button">Rechazar</button>`}</div></div>` : ""}
  </article>`;
}

function waBurbuja(m) {
  const cls = m.yo ? "out" : "in";
  return `<div class="w-row ${cls}"><div class="w-stack">
    <div class="w-bubble">${m.de ? `<b class="w-who" style="color:${m.color || "#0f6f86"}">${esc(m.de)}</b>` : ""}${m.html || esc(m.texto).replace(/\n/g, "<br>")}<span class="w-meta">${esc(m.h)}${m.yo ? `<svg width="16" height="11" viewBox="0 0 16 11"><path d="M11.07.65 5.2 7.9 2.6 5.5l-.9 1 3.6 3.3L12 1.5z" fill="#53bdeb"/><path d="M15.07.65 9.2 7.9l-.9-.8-.8 1 1.8 1.7L16 1.5z" fill="#53bdeb"/></svg>` : ""}</span></div>
    ${m.botones ? `<div class="w-quick">${m.botones.map((b) => `<a href="#" class="w-qr">${esc(b)}</a>`).join("")}</div>` : ""}
  </div></div>`;
}

function telefono({ hora, contacto, sub, mensajes, alto = 780, llamada }) {
  return `
  <div class="ph" style="height:${alto}px">
    <div class="ph-band">Simulación de WhatsApp para la demo</div>
    <div class="ph-status"><span>${esc(hora)}</span><span class="ph-icons" aria-hidden="true"><svg width="17" height="11" viewBox="0 0 17 11"><rect x="0" y="7" width="3" height="4" rx="0.8" fill="#fff"/><rect x="4.5" y="5" width="3" height="6" rx="0.8" fill="#fff"/><rect x="9" y="2.5" width="3" height="8.5" rx="0.8" fill="#fff"/><rect x="13.5" y="0" width="3" height="11" rx="0.8" fill="#fff"/></svg><svg width="24" height="11" viewBox="0 0 24 11"><rect x="0.5" y="0.5" width="20" height="10" rx="2.5" fill="none" stroke="#fff" opacity="0.6"/><rect x="2" y="2" width="14" height="7" rx="1.5" fill="#fff"/><rect x="21.5" y="3.5" width="1.6" height="4" rx="0.8" fill="#fff" opacity="0.6"/></svg></span></div>
    <header class="ph-head">
      <a class="ph-btn" href="#" aria-label="Volver">${I("back", 22)}</a>
      <span class="ph-ava">${I("tower", 22)}</span>
      <div class="ph-title"><b>${esc(contacto)}</b><span>${esc(sub)}</span></div>
      <a class="ph-btn" href="#" aria-label="Llamar">${I("phone", 19)}</a>
      <a class="ph-btn" href="#" aria-label="Más opciones">${I("dots", 21)}</a>
    </header>
    ${llamada ? `<a class="ph-callbar" href="#">${I("phone", 15)}<span>${esc(llamada)}</span><em>Toca para volver a la llamada</em></a>` : ""}
    <main class="ph-chat">${mensajes.map((m) => (m.dia ? `<div class="w-day"><span>${esc(m.dia)}</span></div>` : waBurbuja(m))).join("")}</main>
    <footer class="ph-foot"><div class="ph-input"><span>Mensaje</span></div><a class="ph-mic" href="#" aria-label="Grabar audio">${I("mic", 22)}</a></footer>
  </div>`;
}

/* ---------- D1. Comprometer trabajo que no se puede cumplir ---------- */

// D1.a: tomorrow's compromisos en riesgo, one card at a time. Same cases, ids and people as
// prototipo/recorridos/data/fixtures/manana.json on agente/diego/recorridos (M1 to M4).
const PILA = [
  {
    id: "M1", estado: "riesgo", partida: "Revestimiento escalera", cuando: "08:00 · Luis Pérez · 3 personas",
    titulo: "La escalera es la única subida y mañana se reviste",
    vis: () => `<figure class="pl-foto"><img src="${frameR("r2-escalera")}" alt=""><figcaption>Recorrido 2 · frente despejado</figcaption></figure>`,
    ev: [
      { k: "red", i: "users", t: "Arriba trabajan 3 partidas", s: "pintura 08:00 · focos 09:00 · aseo 14:00" },
      { k: "green", i: "check", t: "Frente despejado", s: "recorrido 2" },
      { k: "green", i: "check", t: "Madera nueva en obra", s: "recorrido 2, patio" },
    ],
    opciones: [
      { t: "Parten por el tramo de abajo y dejan paso hasta las 10:00", pro: "Pintura y focos suben", contra: "El aseo de las 14:00 no sube", rec: true },
      { t: "Revestir desde el miércoles", pro: "Arriba trabajan sin cruce", contra: "3 carpinteros sin frente el martes" },
    ],
    acciones: [
      { i: "chat", t: "WhatsApp a Luis", s: "con la opción 1", cls: "primary" },
      { i: "phone", t: "Llamar a Luis" },
    ],
  },
  {
    id: "M2", estado: "riesgo", partida: "Tabique oficina 7", cuando: "08:00 · Pedro Vidal · 2 personas",
    titulo: "Se cierra el tabique sin la canalización recibida",
    cadena: [
      { k: "amber", i: "eyeoff", t: "Canalización eléctrica", q: "Jorge Muñoz", s: "debía terminar hoy; el recorrido no la muestra" },
      { k: "red", i: "flag", t: "Protocolo firmado", q: "Paula Fuentes", s: "sin firmar" },
      { k: "gris", i: "clock", t: "Cierre del tabique", q: "Pedro Vidal", s: "mañana 08:00" },
    ],
    ev: [{ k: "green", i: "check", t: "Placas en obra y Tabiques Sur confirmado", s: "" }],
    acciones: [
      { i: "chat", t: "WhatsApp a Jorge", s: "pide foto del muro", cls: "primary" },
      { i: "chat", t: "WhatsApp a Paula", s: "¿firma hoy?" },
      { i: "phone", t: "Llamar a Jorge" },
    ],
    sigue: "Si no hay foto a las 18:00, te aviso",
  },
  {
    id: "M3", estado: "riesgo", partida: "Aseo dormitorio 2", cuando: "14:00 · Sofía Navarro · 2 personas",
    titulo: "Sofía tiene dos frentes mañana",
    vis: () => `<div class="pl-dos">
        <div class="pd-f amber"><b>Acceso 1er piso</b><span>quedó pendiente hoy</span></div>
        <div class="pd-f"><b>Dormitorio 2</b><span>14:00 · 2 personas</span></div>
      </div>`,
    ev: [
      { k: "amber", i: "users", t: "Dos frentes, una cuadrilla", s: "el acceso debía terminar hoy" },
      { k: "green", i: "check", t: "Dormitorio 2 listo para el aseo", s: "pintura y piso terminados" },
    ],
    acciones: [
      { i: "chat", t: "WhatsApp a Sofía", s: "¿alcanzan las dos?", cls: "primary" },
      { i: "phone", t: "Llamar a Sofía" },
    ],
  },
  {
    id: "M4", estado: "confirmar", partida: "Retiro protección pasarela", cuando: "programada mié 23 · Sofía Navarro",
    titulo: "La pasarela se ve lista un día antes",
    vis: () => `<div class="pl-par"><figure><img src="${frameR("r1-pasarela")}" alt=""><figcaption>Recorrido 1</figcaption></figure><figure><img src="${frameR("r2-pasarela")}" alt=""><figcaption>Recorrido 2</figcaption></figure></div>`,
    ev: [
      { k: "amber", i: "eyeoff", t: "Se ve sin protección", s: "confianza media" },
    ],
    acciones: [
      { i: "chat", t: "WhatsApp a Sofía", s: "foto desde la escalera", cls: "primary" },
      { i: "check", t: "Ya está hecho" },
    ],
  },
];
const PILA_ESTADO = { riesgo: ["red", "Compromiso en riesgo"], confirmar: ["amber", "Por confirmar"] };

// One stack card. `modo` "panel" is the OT dashboard; "tel" is the phone version (no visual column).
function cartaPila(c, n, modo = "panel") {
  const [k, label] = PILA_ESTADO[c.estado];
  return `
  <article class="pc ${k} ${modo}">
    <header class="pc-top"><span class="pc-pill ${k}"><i></i>${label}</span><span class="pc-n">${n} de ${PILA.length}</span></header>
    <div class="pc-partida"><b>${esc(c.partida)}</b><span>${esc(c.cuando)}</span></div>
    <h3 class="pc-t">${esc(c.titulo)}</h3>
    ${c.cadena ? `<ol class="pc-cad">${c.cadena.map((n) => `<li class="${n.k}"><span class="pc-ei">${I(n.i, 15)}</span><b>${esc(n.t)}</b><em>${esc(n.q)}</em><span>${esc(n.s)}</span></li>`).join(`<li class="pc-fl" aria-hidden="true">${I("arrowRight", 16)}</li>`)}</ol>` : ""}
    <div class="pc-body ${c.vis ? "" : "solo"}">
      ${c.vis ? `<div class="pc-vis">${c.vis()}</div>` : ""}
      <ul class="pc-ev">${c.ev.map((e) => `<li class="${e.k}"><span class="pc-ei">${I(e.i, 14)}</span><div><b>${esc(e.t)}</b>${e.s ? `<span>${esc(e.s)}</span>` : ""}</div></li>`).join("")}</ul>
    </div>
    ${c.opciones && modo === "panel" ? `<div class="pc-ops">${c.opciones.map((o, i) => `
      <div class="op2 ${o.rec ? "rec" : ""}"><div class="op2-h"><span class="op2-n">${i + 1}</span>${o.rec ? `<span class="op2-rec">Recomendada</span>` : ""}</div>
        <b>${esc(o.t)}</b><span class="op2-pro">${I("check", 12)}${esc(o.pro)}</span><span class="op2-con">${I("x", 12)}${esc(o.contra)}</span></div>`).join("")}
      <div class="op2 abierta"><div class="op2-h"><span class="op2-n">3</span></div><b>Otra opción</b><span class="op2-in">Escríbela o díctala${I("mic", 14)}</span></div>
    </div>` : ""}
    ${modo === "tel" ? "" : `<footer class="pc-acts">${c.acciones.map((a) => `<button type="button" class="pa ${a.cls || ""} ${a.i === "chat" ? "wa" : ""}">${I(a.i, 16)}<span><b>${esc(a.t)}</b>${a.s ? `<em>${esc(a.s)}</em>` : ""}</span></button>`).join("")}</footer>`}
    ${c.sigue ? `<div class="pc-sigue">${I("clock", 12)}${esc(c.sigue)}</div>` : ""}
  </article>`;
}

// The OT dashboard: header, progress through the 4 cards, and the stack on card `idx`.
function panelPila(idx) {
  const c = PILA[idx];
  return `
  <section class="pila">
    <header class="pi-head">
      <div class="pi-t"><b>Mañana, martes 22</b><span>Programa y restricciones, revisados a las 16:45</span></div>
      <div class="pi-stats"><span class="pi-s red"><b>3</b>en riesgo</span><span class="pi-s amber"><b>1</b>por confirmar</span><span class="pi-s green"><b>2</b>sin problema</span></div>
    </header>
    <ol class="pi-prog">${PILA.map((p, i) => `<li class="${i < idx ? "hecho" : i === idx ? "ahora" : ""} ${PILA_ESTADO[p.estado][0]}"><i>${i < idx ? I("check", 11) : i + 1}</i><span>${esc(p.partida)}</span>${i < idx ? `<em>WhatsApp enviado</em>` : ""}</li>`).join("")}</ol>
    <div class="pi-stage">
      <button type="button" class="pi-nav" aria-label="Anterior" ${idx === 0 ? "disabled" : ""}>${I("back", 20)}</button>
      <div class="pi-stack">
        ${PILA.slice(idx + 1, idx + 3).map((_, j) => `<div class="pi-ghost g${j + 1}"></div>`).reverse().join("")}
        ${cartaPila(c, idx + 1)}
      </div>
      <button type="button" class="pi-nav" aria-label="Siguiente">${I("arrowRight", 20)}</button>
    </div>
    <p class="pi-hint">Flechas del teclado o desliza · nada se envía sin tu toque</p>
  </section>`;
}

// Phone version for the jefe de obra: the same stack, card 3 being swiped right.
function telPila() {
  return `
  <div class="ph tp" style="height:800px">
    <div class="tp-status"><span>17:02</span><span>Torre de control</span></div>
    <header class="tp-head"><span class="ph-ava">${I("tower", 20)}</span><div><b>Mañana, martes 22</b><span>3 en riesgo · 1 por confirmar</span></div></header>
    <ol class="tp-prog">${PILA.map((p, i) => `<li class="${i < 2 ? "hecho" : i === 2 ? "ahora" : ""}"></li>`).join("")}</ol>
    <div class="tp-stack">
      <div class="pi-ghost g1"></div>
      <div class="tp-drag">${cartaPila(PILA[2], 3, "tel")}<span class="tp-stamp">${I("chat", 15)}WhatsApp a Sofía</span></div>
    </div>
    <div class="tp-env"><div class="jg-lbl">Al deslizar se envía</div>
      <div class="draft-bubble">Sofía, mañana tienes el aseo del dormitorio 2 y quedó pendiente la limpieza del acceso. ¿Con 2 personas alcanzan las dos, o movemos el acceso al miércoles?</div></div>
    <div class="tp-next">${I("arrowRight", 12)}Sigue: ${esc(PILA[3].partida)}</div>
    <div class="tp-bar"><a class="tp-b no" href="#" aria-label="Después">${I("x", 22)}</a><span>Desliza a la derecha para enviar</span><a class="tp-b si" href="#" aria-label="WhatsApp a Sofía">${I("chat", 22)}</a></div>
  </div>`;
}

const D1 = {
  id: "D1",
  titulo: "Comprometer trabajo que no se puede cumplir",
  cita: "\"Lo que importa es cuando se equivoca\" (mentor de producto); frente no listo cuando llega el hormigón (mentor de hormigón).",
  items: [
    {
      id: "a", titulo: "Revisa mañana antes de comprometer", donde: "Panel de la oficina técnica · tarjeta 2 de 4", ancho: 980,
      marcas: ["datos de la escena", "programa reconstruido para la demo"],
      html: () => panelPila(1),
    },
    {
      id: "a2", titulo: "Una tarjeta con opciones", donde: "Panel de la oficina técnica · tarjeta 1 de 4", ancho: 980,
      marcas: ["datos de la escena", "foto real del recorrido"],
      html: () => panelPila(0),
    },
    {
      id: "a3", titulo: "La misma pila en el teléfono", donde: "Teléfono del jefe de obra · 390 px", ancho: 420,
      marcas: ["datos de la escena"],
      html: () => telPila(),
    },
    {
      id: "b", titulo: "Subcontrato sin confirmar", donde: "Panel de la oficina técnica · tarjeta de falla", ancho: 448,
      marcas: ["variante simulada"],
      nota: "En los datos de Clorinda el subcontrato sí confirmó el 18; aquí se muestra el caso en que no lo hizo.",
      html: () => tarjeta({
        estado: "red", icono: "users", tipo: "Subcontrato sin confirmar",
        titulo: "La tabiquería de mañana (oficina 7) no tiene confirmado al subcontrato",
        donde: "Tabiquería, segunda cara · Tabiques Sur · mar 08:00 · 2 personas",
        evidencia: [
          { icono: "chat", html: `<span class="ev-who">Pedro Vidal, vie 18, 17:20</span> <q>el lunes te confirmo si vamos el martes</q> <span class="ev-age">sin mensajes desde entonces</span>` },
          { icono: "flag", t: "Restricción \"subcontrato de tabiquería confirmado para el 22\": pendiente, responsable Pedro Vidal" },
        ],
        acciones: [{ h: "16:45", t: "Lo encontré en la revisión de mañana. No le escribo sin tu visto bueno porque es un subcontrato." }],
        cuerpo: `
          <div class="draft">
            <div class="draft-head">${I("chat", 13)}Mensaje que le mandaría a Pedro Vidal</div>
            <div class="draft-wa"><div class="draft-bubble">Hola Pedro, te escribe la torre de control de la obra Clorinda. ¿Confirmas que mañana martes a las 8 entran 2 de Tabiques Sur a cerrar la oficina 7?</div>
            <div class="draft-btns"><span>Sí, confirmo</span><span>No podemos</span></div></div>
          </div>`,
        propuesta: "Escribirle a Pedro Vidal ahora. Si no contesta a las 18:00, llamarlo.",
        botones: `<button class="btn primary" type="button">${I("send", 14)}Escribirle al subcontrato</button><button class="btn" type="button">${I("edit", 13)}Editar</button><button class="btn ghost" type="button">Ahora no</button>`,
      }),
    },
    {
      id: "c", titulo: "Opciones con su costo", donde: "Teléfono del jefe de obra (Andrés Soto) y tarjeta compacta del panel", ancho: 880,
      marcas: ["HH estimadas"],
      html: () => {
        const op = OPCIONES_OFICINA7;
        const panel = `
          <article class="card red opts-card">
            <div class="card-top"><span class="tipo">${I("alert", 14)}Frente no listo · Oficina 7</span>${pill("red")}</div>
            <h3>La canalización queda a las 11 y la tabiquería entra a las 8. Elige cómo seguir</h3>
            <div class="opts">${op.filter((o) => !o.bloqueada).map((o) => `
              <div class="opt ${o.recomendada ? "rec" : ""}">
                <div class="opt-head"><span class="opt-id">${o.id}</span>${o.recomendada ? `<span class="opt-rec">Recomendada</span>` : ""}</div>
                <b class="opt-t">${esc(o.titulo)}</b>
                <dl class="opt-kv">${o.kv.map(([k, v, s]) => `<dt>${esc(k)}</dt><dd>${esc(v)}${s ? "*" : ""}</dd>`).join("")}</dl>
                <ul class="opt-cons">${o.consecuencias.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
                <button class="btn ${o.recomendada ? "primary" : ""}" type="button">Elegir ${o.id}</button>
              </div>`).join("")}
            </div>
            ${op.filter((o) => o.bloqueada).map((o) => `<div class="opt-block">${I("x", 13)}<span><b>No la propongo:</b> ${esc(o.titulo)}. ${esc(o.consecuencias[0])}</span></div>`).join("")}
            <div class="foot-sup">${sup()}<span>* HH estimadas por la torre; las confirma el capataz antes de elegir.</span></div>
          </article>`;
        const tel = telefono({
          hora: "16:50", contacto: "Torre de control", sub: "en línea", alto: 820,
          mensajes: [
            { dia: "Hoy" },
            { h: "16:49", texto: "Andrés, mañana la tabiquería entra a las 8 a la oficina 7, pero Jorge tiene la canalización lista recién a las 11. Te dejo dos opciones:" },
            ...op.filter((o) => !o.bloqueada).map((o) => ({ h: "16:49", html: `<div class="w-opt"><b>${o.id}. ${esc(o.titulo)}</b>${o.kv.map(([k, v, s]) => `<span>${esc(k)}: <b>${esc(v)}${s ? "*" : ""}</b></span>`).join("")}<em>${esc(o.consecuencias[0])}</em></div>` })),
            { h: "16:49", texto: "Yo iría por A. *HH estimadas.", botones: ["Elegir A", "Elegir B", "Llámame"] },
          ],
        });
        return `<div class="pair"><div class="pair-cap">Teléfono · 390 px</div>${tel}</div><div class="pair"><div class="pair-cap">Panel · tarjeta de 448 px</div>${panel}</div>`;
      },
    },
    {
      id: "d", titulo: "Cada falla en HH", donde: "Panel · franja en cada tarjeta de falla", ancho: 448,
      marcas: [],
      nota: "La fórmula se abre al tocar el ícono ? de la franja; aquí se muestra abierta.",
      html: () => tarjeta({
        estado: "red", icono: "alert", tipo: "Frente no listo",
        titulo: "Mañana la tabiquería cerraría la oficina 7 sobre una canalización sin recibir",
        donde: "Tabiquería, segunda cara · Oficina 7 · mar 08:00",
        cuerpo: `
          <div class="costo">
            <div class="costo-row">${I("clock", 15)}<span><b>Si nadie hace nada:</b> 2 tabiqueros × 3 h parados = <b>6 HH</b></span><button type="button" class="costo-i" aria-label="Ver la fórmula">${I("question", 14)}</button></div>
            <div class="costo-row sub"><span>Y si cierran igual y hay que abrir el tabique: +18 HH</span>${sup()}</div>
            <div class="costo-pop">
              <div class="src-lbl">Cómo lo calculo</div>
              <table>
                <tr><td>Personas</td><td>2</td><td>tarja del martes: Pedro Vidal y Matías Herrera</td></tr>
                <tr><td>Horas paradas</td><td>3 h</td><td>de 08:00 a 11:00, cuando Jorge dice que está la canalización</td></tr>
                <tr class="tot"><td>Total</td><td colspan="2">2 personas × 3 h = 6 HH</td></tr>
              </table>
              <p>Rehacer: abrir y volver a cerrar 2 caras, 2 personas × 9 h = 18 HH (estimado).</p>
            </div>
          </div>`,
        acciones: [{ h: "16:46", t: "Le escribí a Jorge Muñoz para saber a qué hora termina." }],
      }),
    },
    {
      id: "e", titulo: "Consigue reemplazo con el vecino", donde: "Panel de la oficina técnica · la misma tarjeta, antes y después de la llamada", ancho: 960,
      marcas: ["escenario simulado"],
      nota: "Supone que Pedro Vidal no contesta y que Matías Herrera, de Tabiques Sur, hoy trabaja en la oficina 6 del mismo lote.",
      html: () => {
        const base = { icono: "users", tipo: "Cuadrilla incompleta", titulo: "Mañana no hay tabiquero confirmado para la oficina 7", donde: "Tabiquería, segunda cara · Oficina 7 · mar 08:00 · pide 2" };
        const antes = tarjeta({
          ...base, estado: "amber",
          acciones: [
            { h: "16:46", t: "Le escribí a Pedro Vidal (Tabiques Sur). Sin respuesta." },
            { h: "16:58", t: "Busqué quién está cerca: Matías Herrera, de Tabiques Sur, trabaja hoy en la oficina 6." },
            { h: "17:00", cls: "vivo", html: `${I("phone", 12)}Llamando a Matías Herrera, tabiquero en oficina 6<span class="dots"><i></i><i></i><i></i></span>` },
            { h: "", cls: "caption", html: `<b>Torre de control</b>Matías, mañana la oficina 7 necesita 2 tabiqueros desde temprano. ¿Puedes ir con alguien?` },
          ],
        });
        const despues = tarjeta({
          ...base, estado: "green",
          cuerpo: `<div class="resumen">Tabiquería parte mañana a las 9 con 2 de Tabiques Sur.</div>`,
          acciones: [
            { h: "17:00", t: "Llamé a Matías Herrera (40 s)." },
            { h: "17:01", cls: "respuesta", html: `${I("check", 12)}Matías respondió: "Sí, mañana a las 9 con dos."` },
            { h: "17:02", t: "Camila Rojas aprobó. Avisé a Pedro Vidal y a Andrés Soto; programa movido a las 9:00." },
          ],
        });
        return `<div class="seq"><div class="seq-col"><div class="seq-lbl">1 · Antes, 17:00</div>${antes}</div><div class="seq-arrow">${I("arrowRight", 22)}</div><div class="seq-col"><div class="seq-lbl">2 · Después, 17:02</div>${despues}</div></div>`;
      },
    },
    {
      id: "f", titulo: "Efecto dominó", donde: "Panel de la oficina técnica · Gantt con una falla seleccionada", ancho: 860,
      marcas: ["escenario: +1 día"],
      html: () => domino(),
    },
    {
      id: "g", titulo: "Confiabilidad por subcontrato", donde: "Panel de la oficina técnica · tabla y chip en la tarjeta", ancho: 640,
      marcas: ["historial simulado"],
      html: () => {
        const filas = CONFIABILIDAD.map((c) => {
          const pct = Math.round((c.cumplio / c.total) * 100);
          const nivel = pct < 60 ? ["red", "alto"] : pct < 80 ? ["amber", "medio"] : ["green", "bajo"];
          return `<tr><td><b>${esc(c.empresa)}</b><small>${esc(c.especialidad)}</small></td><td class="num">${c.cumplio} de ${c.total}</td>
            <td><div class="bar-pct"><span class="${nivel[0]}" style="width:${pct}%"></span></div></td><td class="num">${pct}%</td>
            <td><span class="tag ${nivel[0]}"><i></i>riesgo ${nivel[1]}</span></td><td class="mañana">${esc(c.manana || "")}</td></tr>`;
        }).join("");
        return `
        <section class="conf">
          <header class="conf-head"><b>Cumplimiento de compromisos por subcontrato · diciembre</b><span>Cuenta lo que cada empresa prometió en la reunión semanal y cumplió. Solo por empresa, nunca por persona.</span></header>
          <table class="conf-t"><thead><tr><th>Empresa</th><th>Cumplió</th><th></th><th></th><th>Riesgo</th><th>Mañana</th></tr></thead><tbody>${filas}</tbody></table>
          <div class="conf-chip-demo"><span class="conf-cap">Así se ve en la tarjeta de mañana:</span>
            <span class="rel-chip">${I("flag", 12)}Tabiques Sur cumplió 4 de 9 compromisos este mes (44%) · riesgo alto</span></div>
        </section>`;
      },
    },
    {
      id: "h", titulo: "Restricciones sin dueño", donde: "Panel de la oficina técnica · lookahead de 3 semanas", ancho: 900,
      marcas: ["3 filas simuladas"],
      html: () => {
        const filas = RESTRICCIONES_LOOKAHEAD.map((r, i) => `
          <tr class="${r.responsable ? "" : "huerfana"}">
            <td>${r.responsable ? "" : `<span class="flag red">${I("flag", 10)}</span>`}<b>${esc(r.descripcion)}</b>${r.simulada ? ` ${sup("simulada")}` : ""}<small>${esc(r.partida)}</small></td>
            <td>${esc(r.necesaria)}</td>
            <td class="resp">${r.responsable ? esc(r.responsable) : `
              <div class="asignar ${i === 2 ? "open" : ""}"><button type="button" class="asignar-btn">¿A quién se la asigno?${I("arrowRight", 11, "rot")}</button>
              ${i === 2 ? `<div class="menu"><div class="menu-sug">${I("sparkle", 12)}Sugerencia del agente</div>
                <a href="#" class="menu-it sel"><b>Camila Rojas</b><span>Oficina técnica · ve los temas con el mandante</span></a>
                <a href="#" class="menu-it"><b>Andrés Soto</b><span>Jefe de obra</span></a>
                <a href="#" class="menu-it"><b>Marcela Díaz</b><span>Capataz de pintura · la partida es suya</span></a></div>` : ""}</div>`}</td>
            <td><span class="tag ${r.estado === "pendiente" ? (r.responsable ? "amber" : "red") : "green"}"><i></i>${r.responsable ? esc(r.estado) : "sin dueño"}</span></td>
          </tr>`).join("");
        return `
        <section class="lk">
          <header class="lk-head"><div><b>Restricciones de las próximas 3 semanas</b><span>21 de diciembre al 8 de enero · 5 abiertas</span></div><span class="tag red"><i></i>3 sin dueño</span></header>
          <table class="lk-t"><thead><tr><th>Restricción</th><th>Se necesita</th><th>Responsable</th><th>Estado</th></tr></thead><tbody>${filas}</tbody></table>
        </section>`;
      },
    },
    {
      id: "i", titulo: "Pantalla dividida", donde: "Pitch y panel · el mismo día con y sin torre de control", ancho: 900,
      marcas: ["contrafactual simulado"],
      html: () => {
        const col = (t, cls, eventos, fin) => `
          <div class="split-col ${cls}">
            <div class="split-head">${cls === "con" ? `<span class="tc">${I("tower", 12)}</span>` : I("x", 14)}<b>${esc(t)}</b></div>
            <ol class="split-tl">${eventos.map((e) => `<li class="${e.cls || ""}"><time>${esc(e.h)}</time><span>${esc(e.t)}</span></li>`).join("")}</ol>
            <div class="split-end">${fin}</div>
          </div>`;
        return `<div class="split">
          ${col("Sin torre", "sin", SPLIT.sin, `${I("alert", 16)}<span><b>09:00 mar: cuadrilla parada en oficina 7</b><small>2 tabiqueros × 3 h = 6 HH paradas</small></span>`)}
          ${col("Con torre", "con", SPLIT.con, `${I("check", 16)}<span><b>16:52 lun: resuelto, tabiquería a las 14:00</b><small>0 HH paradas · Pedro Vidal avisado la tarde anterior</small></span>`)}
        </div>`;
      },
    },
    {
      id: "j", titulo: "Hormigón contra frente", donde: "Panel de la oficina técnica · tarjeta de falla", ancho: 448,
      marcas: ["visión", "no aplica a Clorinda"],
      nota: "Clorinda es una remodelación sin hormigón; la tarjeta muestra el caso del mentor de hormigón en una obra con losas.",
      html: () => tarjeta({
        estado: "red", icono: "alert", tipo: "Frente no listo · hormigón",
        titulo: "Pedido de hormigón 14:00 (8 m³) y el frente sin inspección de armadura",
        donde: "Losa piso 3, eje C · hoy 14:00 · planta hormigonera",
        evidencia: [
          { icono: "doc", t: "Pedido a la planta: 8 m³ H-30, camión a las 14:00, confirmado ayer" },
          { icono: "mic", html: `<span class="ev-who">Audio del capataz, 11:20</span> <q>falta que pase calidad a ver la armadura</q>` },
          { icono: "flag", t: "Protocolo de inspección de armadura: pendiente (Paula Fuentes, calidad)" },
        ],
        cuerpo: `<div class="costo"><div class="costo-row">${I("clock", 15)}<span><b>Si llega y no se puede vaciar:</b> 8 m³ perdidos y la cuadrilla esperando, 6 × 2 h = <b>12 HH</b></span>${sup()}</div></div>`,
        acciones: [{ h: "11:22", t: "Le pregunté a Paula Fuentes si alcanza a inspeccionar antes de las 13:00. Sin respuesta." }],
        propuesta: "Proponer a la planta reprogramar el camión a las 16:00 y avisar a Andrés Soto.",
        botones: `<button class="btn primary" type="button">${I("send", 14)}Proponer reprogramar a la planta</button><button class="btn ghost" type="button">Esperar a calidad</button>`,
      }),
    },
  ],
};

const OPCIONES_OFICINA7 = [
  { id: "A", recomendada: true, titulo: "Mover la tabiquería a las 14:00",
    kv: [["HH extra", "0"], ["Atraso", "6 h"], ["HH paradas", "0"]],
    consecuencias: ["La tabiquería termina el jueves 24 a mediodía en vez del miércoles 23.", "La pintura de la oficina 7 no se mueve: parte el lunes 28."] },
  { id: "B", titulo: "Adelantar la canalización a las 9",
    kv: [["HH extra", "4 eléctricas", true], ["Atraso", "1 h"], ["HH paradas", "2 tabiquería", true]],
    consecuencias: ["Jorge compra las cajas a las 7:30 y suma un ayudante de Eléctrica Andes.", "Depende de que la ferretería tenga las cajas a esa hora."] },
  { id: "C", bloqueada: true, titulo: "cerrar a las 8 sin recibir la canalización",
    consecuencias: ["Rompe el protocolo de calidad y, si algo falla, hay que abrir el tabique."] },
];

const CONFIABILIDAD = [
  { empresa: "Tabiques Sur", especialidad: "Tabiquería", cumplio: 4, total: 9, manana: "Oficina 7, 08:00" },
  { empresa: "Eléctrica Andes", especialidad: "Electricidad", cumplio: 6, total: 8, manana: "Focos del hall" },
  { empresa: "Maderas del Valle", especialidad: "Carpintería", cumplio: 7, total: 8, manana: "Escalera, 08:00" },
  { empresa: "Pisos Centro", especialidad: "Pisos", cumplio: 3, total: 3, manana: "" },
];

const RESTRICCIONES_LOOKAHEAD = [
  { descripcion: "Protocolo de recepción de la canalización firmado", partida: "Tabiquería oficina 7", necesaria: "mar 22", responsable: "Paula Fuentes", estado: "pendiente" },
  { descripcion: "Piso flotante y zócalos en obra", partida: "Piso flotante dormitorio 3", necesaria: "lun 28", responsable: "Rodrigo Silva", estado: "pendiente" },
  { descripcion: "Color de la oficina 7 aprobado por el mandante", partida: "Pintura oficina 7", necesaria: "lun 28", responsable: "", estado: "pendiente", simulada: true },
  { descripcion: "Modelo de guardapolvo definido", partida: "Guardapolvos dormitorio 1", necesaria: "mar 29", responsable: "", estado: "pendiente", simulada: true },
  { descripcion: "Lista de observaciones del mandante", partida: "Recepción final con el mandante", necesaria: "jue 7 ene", responsable: "", estado: "pendiente", simulada: true },
];

const SPLIT = {
  sin: [
    { h: "16:45", t: "Jorge Muñoz escribe en el grupo que faltaron cajas. Nadie lo cruza con el programa." },
    { h: "17:30", t: "Camila Rojas arma el reporte del día. Marca con ✗ los focos del hall." },
    { h: "18:30", t: "Se cierra el día. Tabiques Sur sigue citado a las 8." },
    { h: "08:00", t: "Martes: llegan Pedro Vidal y Matías Herrera a la oficina 7." },
    { h: "08:20", t: "Ven la canalización abierta. Llaman a Jorge, que está comprando cajas.", cls: "bad" },
  ],
  con: [
    { h: "16:45", t: "Llega el mensaje de Jorge Muñoz al grupo." },
    { h: "16:46", t: "La torre lo cruza: la tabiquería cierra esa oficina mañana a las 8." },
    { h: "16:47", t: "Le escribe a Jorge. Sin respuesta en 2 minutos, lo llama." },
    { h: "16:50", t: "Jorge: \"compro las cajas a las 8 y a las 11 está lista\"." },
    { h: "16:51", t: "Camila Rojas aprueba mover la tabiquería a las 14:00.", cls: "good" },
  ],
};

function domino() {
  const dias = [
    { d: 21, n: "L" }, { d: 22, n: "M" }, { d: 23, n: "M" }, { d: 24, n: "J" }, { d: 25, n: "V", libre: true }, { d: 26, n: "S" },
    { d: 27, n: "D", libre: true }, { d: 28, n: "L" }, { d: 29, n: "M" }, { d: 30, n: "M" },
  ];
  const n = dias.length;
  const pct = (x) => `${(x / n) * 100}%`;
  const filas = [
    { nombre: "Canalización eléctrica", sub: "Oficina 7 · Eléctrica Andes", plan: [-4, 1], nuevo: [-4, 2], rol: "origen", nota: "+1 día" },
    { nombre: "Tabiquería, segunda cara", sub: "Oficina 7 · Tabiques Sur", plan: [1, 3], nuevo: [2, 4], rol: "arrastra", nota: "+1 día" },
    { nombre: "Pintura oficina 7", sub: "Oficina 7 · Marcela Díaz", plan: [7, 10], nuevo: [7, 10], rol: "holgura", nota: "holgura: 1 día (era 2)" },
    { nombre: "Revestimiento madera", sub: "Escalera · Luis Pérez", plan: [1, 4], rol: "nada" },
    { nombre: "Piso flotante", sub: "Dormitorio 3 · Pisos Centro", plan: [7, 10], rol: "nada" },
  ];
  const barra = (f) => {
    const [a, b] = f.plan.map((x) => Math.max(x, 0));
    let h = `<div class="g-bar plan ${f.rol}" style="left:${pct(a)};width:${pct(b - a)}"></div>`;
    if (f.nuevo && f.rol !== "holgura") {
      const [c, d] = f.nuevo.map((x) => Math.max(x, 0));
      h = `<div class="g-bar ghost" style="left:${pct(a)};width:${pct(b - a)}"></div><div class="g-bar plan ${f.rol}" style="left:${pct(c)};width:${pct(d - c)}"></div>`;
    }
    // Working days between the tabiquería and the pintura: Thu 24 (now taken by the delay) and Sat 26.
    if (f.rol === "holgura") {
      h += `<div class="g-bar slack lost" style="left:${pct(3)};width:${pct(1)}"></div><div class="g-bar slack" style="left:${pct(5)};width:${pct(1)}"></div>`;
      h += `<span class="dom-note holgura" style="left:${pct(3)};width:${pct(4)}">${esc(f.nota)}</span>`;
    } else if (f.nota) {
      const [c, d] = f.nuevo.map((x) => Math.max(x, 0));
      h += `<span class="dom-note" style="left:${pct(c)};width:${pct(d - c)}">${esc(f.nota)}</span>`;
    }
    return h;
  };
  return `
  <section class="dom">
    <header class="dom-head">
      <div><span class="tipo">${I("alert", 14)}Falla seleccionada</span><b>Canalización eléctrica · oficina 7</b></div>
      <div class="dom-sum"><b>+1 día de atraso arrastra la tabiquería y deja a la pintura con 1 día de holgura (era 2)</b><span>18 HH si Tabiques Sur llega igual: 2 × 9 h esperando ${sup()}</span></div>
    </header>
    <div class="gantt dom-g" style="--lw: 210px">
      <div class="g-row g-head"><div class="g-label">Partida</div><div class="g-track" style="grid-template-columns:repeat(${n},1fr)">${dias.map((d, i) => `<div class="g-day ${i === 0 ? "today" : ""} ${d.libre ? "libre" : ""}"><span>${i === 0 ? "Hoy" : d.n}</span>${d.d}</div>`).join("")}</div></div>
      <div class="g-body">${filas.map((f, k) => `
        <div class="g-row dom-row ${f.rol}">
          <div class="g-label"><div class="g-name">${f.rol === "origen" ? `<span class="flag red">${I("flag", 11)}</span>` : f.rol !== "nada" ? `<span class="dom-n">${k}</span>` : ""}<span>${esc(f.nombre)}</span></div><div class="g-sub">${esc(f.sub)}</div></div>
          <div class="g-track" style="grid-template-columns:repeat(${n},1fr)">${dias.map((d) => `<div class="g-cell ${d.libre ? "libre" : ""}"></div>`).join("")}${barra(f)}</div>
        </div>`).join("")}
        <svg class="dom-arrows" viewBox="0 0 1000 235" preserveAspectRatio="none" aria-hidden="true"></svg>
      </div>
    </div>
    <footer class="dom-foot">${I("arrowRight", 12)}Canalización → tabiquería → pintura oficina 7. La pintura parte igual el lunes 28, pero solo queda el sábado 26 de colchón (el 25 es feriado). Las partidas en gris no dependen de esta falla.</footer>
  </section>`;
}

/* ---------- Shared pieces for D2 onward ---------- */

const pair = (cap, html) => `<div class="pair"><div class="pair-cap">${esc(cap)}</div>${html}</div>`;
const fotoBurbuja = (f, texto) => `<img class="w-img" src="${foto(f)}" alt="">${texto ? `<span>${esc(texto)}</span>` : ""}`;

// Phone screen of an incoming or ongoing WhatsApp voice call, as the person called sees it.
function llamadaTel({ nombre = "Torre de control", sub, nota, fase = "entrante", lineas = [], alto = 700 }) {
  const botones = fase === "entrante"
    ? `<div class="lt-actions"><a href="#" class="lt-round red" aria-label="Rechazar">${I("phone", 26, "rot135")}</a><a href="#" class="lt-round green" aria-label="Contestar">${I("phone", 26)}</a></div>`
    : `<div class="lt-actions"><a href="#" class="lt-round dim" aria-label="Silenciar">${I("mic", 24)}</a><a href="#" class="lt-round red" aria-label="Colgar">${I("phone", 26, "rot135")}</a></div>`;
  return `
  <div class="ph lt ${fase}" style="height:${alto}px">
    <div class="ph-band">Simulación de llamada para la demo</div>
    <div class="lt-id"><span class="lt-ava">${I("tower", fase === "entrante" ? 46 : 30)}</span><b>${esc(nombre)}</b><span>${esc(sub)}</span></div>
    ${nota ? `<p class="lt-nota">${I("sparkle", 14)}<span>${esc(nota)}</span></p>` : ""}
    ${lineas.length ? `<ol class="lt-subs">${lineas.map((l) => `<li class="${l.who}"><b>${l.who === "agente" ? "Torre" : esc(l.de || "Tú")}</b>${esc(l.t)}</li>`).join("")}</ol>` : ""}
    ${botones}
  </div>`;
}

/* ---------- D2. Conseguir la información que hace falta para decidir ---------- */

const CALLADOS = [
  { h: "08:05", de: "Rodrigo Silva", que: "Foto: llegó la madera", por: "Liberó la restricción de la madera; ya está en el lookahead" },
  { h: "08:40", de: "Luis Pérez", que: "Foto de la escalera", por: "Retiro del revestimiento terminado; ya está en el Gantt" },
  { h: "08:50", de: "Sofía Navarro", que: "Foto del acceso", por: "Ese frente no tiene partida esta semana" },
  { h: "09:30", de: "Sofía Navarro", que: "\"buenos días a todos\"", por: "Saludo" },
  { h: "12:10", de: "Sofía Navarro", que: "Foto del dormitorio 2", por: "Frente listo para el aseo de mañana" },
  { h: "14:20", de: "Marcela Díaz", que: "Foto de las puertas del hall", por: "Avance 50%, coincide con el programa" },
  { h: "15:00", de: "Sofía Navarro", que: "Foto de la pasarela", por: "Frente listo para el miércoles" },
  { h: "17:50", de: "Marcela Díaz", que: "\"primera mano, mañana segunda\"", por: "Coincide con el programa" },
  { h: "18:05", de: "Andrés Soto", que: "3 fotos del recorrido", por: "Sin avance nuevo respecto de la mañana" },
];

// Directory of the obra: actores_simulado.csv plus the WhatsApp group members (escena.telefono.miembros).
const DIRECTORIO = [
  { n: "Andrés Soto", rol: "Jefe de obra", emp: "Clorinda", fr: "Todos", tel: true, grupo: true },
  { n: "Luis Pérez", rol: "Capataz carpintería", emp: "Maderas del Valle", fr: "Escalera, Dorm. 1", tel: true, grupo: true },
  { n: "Marcela Díaz", rol: "Capataz pintura", emp: "Clorinda", fr: "Hall, Dorm. 1 y 2, Of. 7", tel: true, grupo: true },
  { n: "Jorge Muñoz", rol: "Capataz eléctrico", emp: "Eléctrica Andes", fr: "Hall, Of. 7", tel: true, grupo: true },
  { n: "Pedro Vidal", rol: "Capataz tabiquería", emp: "Tabiques Sur", fr: "Of. 7", tel: true, grupo: true },
  { n: "Sofía Navarro", rol: "Capataz aseo", emp: "Clorinda", fr: "Acceso, Pasarela, Dorm. 2, Escalera", tel: true, grupo: true },
  { n: "Rodrigo Silva", rol: "Bodega", emp: "Clorinda", fr: "Patio y acopio", tel: true, grupo: true },
  { n: "Paula Fuentes", rol: "Calidad", emp: "Clorinda", fr: "Todos", tel: true, grupo: false, hueco: "amber", nota: "No está en el grupo; firma el protocolo de la oficina 7 mañana" },
  { n: "Tomás Reyes", rol: "Capataz pisos", emp: "Pisos Centro", fr: "Dorm. 3", tel: false, grupo: false, hueco: "red", nota: "Sin teléfono y fuera del grupo; parte el lunes 28" },
];

// Clauses of the contract bases that a daily decision uses. The bases are simulated: we have no real ones.
const BASES = [
  { tema: "Aviso de adicionales", dice: "Por escrito al mandante dentro de 2 días hábiles desde el hecho", art: "Art. 14.2, p. 37", usa: "Reloj del adicional (D7)" },
  { tema: "Horario de obra", dice: "Lunes a viernes de 08:00 a 18:00, 1 h de colación", art: "Art. 6.1, p. 12", usa: "HH de la tarja: 9 h por persona" },
  { tema: "Multa por atraso", dice: "Por cada día corrido de atraso del término de obra", art: "Art. 22.1, p. 58", usa: "Si conviene recuperar un día perdido" },
  { tema: "Quién aprueba cambios", dice: "La ITO, por escrito en el libro de obra", art: "Art. 15.3, p. 39", usa: "A quién llama la torre (D6)" },
  { tema: "Aumento de plazo", dice: "Se pide dentro de 5 días hábiles desde la causa", art: "Art. 16.1, p. 41", usa: "Reloj de la petición de plazo" },
];

// Partida states from said to verified, with the age of the newest piece of evidence.
const VALIDA = [
  { p: "Pasarela, lista para retirar la protección", f: "Pasarela doble altura", e: 3, ev: "Marcela Díaz la liberó el 20 dic y la foto de Sofía Navarro de las 15:00 lo muestra", hace: "3 h" },
  { p: "Madera para la escalera", f: "Patio y acopio", e: 2, ev: "Foto de Rodrigo Silva, 08:05", hace: "10 h" },
  { p: "Puertas del hall, primera mano", f: "Hall 2º piso", e: 2, ev: "Foto 14:20 y mensaje 17:50 de Marcela Díaz", hace: "31 min" },
  { p: "Focos del hall", f: "Hall 2º piso", e: 1, ev: "Jorge Muñoz en la llamada: \"quedaron listos\"", hace: "Ahora", pide: true },
  { p: "Canalización oficina 7", f: "Oficina 7", e: 1, ev: "Jorge Muñoz: \"a las 11 está lista\" · mañana", hace: "Ahora" },
];
const ESTADOS = ["Dicho", "Con evidencia", "Verificado"];

// ---- D2 v3 data ----
const MONTAJE = "obra de montaje simulada";

const CARGA_ARCHIVOS = [
  { i: "table", n: "Linea_base_rev4.xer", s: "Primavera P6 · 1.284 actividades" },
  { i: "table", n: "Lookahead_semana_51.xlsx", s: "Excel · 3 semanas · 212 filas" },
  { i: "chat", n: "Chat de WhatsApp Capataces.zip", s: "3.906 mensajes · 1.120 fotos · 214 audios" },
  { i: "users", n: "Tarja_RRHH_diciembre.xlsx", s: "300 trabajadores · 14 códigos" },
  { i: "doc", n: "Bases_administrativas.pdf", s: "300 páginas" },
];
const CARGA_PASOS = [
  { t: "0:06", q: "Línea base: 1.284 actividades, camino crítico de 41", usa: "Qué atraso importa" },
  { t: "0:11", q: "Lookahead: 212 partidas; 9 sin actividad en la línea base", usa: "Te pregunto a cuál van" },
  { t: "0:29", q: "Directorio: 46 personas del grupo; 6 sin especialidad", usa: "A quién llamar" },
  { t: "0:47", q: "Fotos: 884 de 1.120 ubicadas en su frente", usa: "Avance visto" },
  { t: "0:52", q: "Tarja: 300 trabajadores, 14 códigos de ausencia", usa: "Quién está mañana" },
  { t: "1:04", q: "Bases: 5 cláusulas que usa la torre, de 300 páginas", usa: "Plazos de aviso" },
  { t: "1:10", q: "37 compromisos y 58 restricciones abiertas; 12 sin dueño", usa: "El lookahead (D1.h)" },
];

const TRASPASO = {
  cambio: [
    { t: "Línea base rev 4 aprobada el 11 dic: el hormigonado de la losa N2 pasa del 15 al 19", f: "P6 · Aconex" },
    { t: "Nota de cambio 07: la fundación F-12 baja 20 cm", f: "Aconex TRN-0412" },
    { t: "El georradar encontró una tubería no prevista en el eje 4: excavación detenida 2 días", f: "WhatsApp, 9 dic" },
  ],
  abierto: [
    { t: "Adicional de la sala de cambio: 486 HH armadas, falta enviarlo", d: "Administrador de contrato" },
    { t: "ART de altura de la losa N3: ingresado el 17, sin liberar", d: "Prevencionista" },
    { t: "Fierro corrido sobre la pasada de la losa N2", d: "Capataz de enfierradura" },
    { t: "Horómetros de la semana: faltan 3 de 5 equipos", d: "Operadores" },
  ],
  viene: [
    { d: "sáb 19", t: "Hormigonado de la losa N2 · compromiso en riesgo" },
    { d: "dom 20", t: "Llega el fierro de la losa N3" },
    { d: "lun 21", t: "Reunión mensual de contrato" },
  ],
};

const REPORTE = [
  { c: "Dotación", v: "14", e: "venia" },
  { c: "HH del día", v: "126 = 14 × 9 h", e: "completo", f: "tarja de RR.HH." },
  { c: "Actividades", v: "Enfierradura losa N2; moldaje losa N3", e: "venia" },
  { c: "Fotos", v: "3", e: "completo", f: "grupo, 10:42 a 16:20" },
  { c: "Avance losa N2", v: "fierro 100%", e: "completo", f: "foto de las 16:20" },
  { c: "Restricciones", v: "Pasada de la cañería sin resolver", e: "completo", f: "interferencia de las 16:21" },
  { c: "Moldaje losa N3", v: "", e: "pregunto", f: "al capataz de moldaje, 18:00" },
  { c: "Horómetro excavadora 320", v: "", e: "pregunto", f: "al operador, 18:00" },
  { c: "Horómetro camión pluma", v: "6,5 h", e: "venia" },
  { c: "Clima", v: "Despejado, viento 25 km/h", e: "venia" },
];

// Freshness and confidence per frente (same facts as k and the scene).
const SABE = [
  { id: "F04", n: "Pasarela", e: "green", t: "Verificado", h: "hace 3 h" },
  { id: "F02", n: "Patio y acopio", e: "blue", t: "Con evidencia", h: "hace 10 h" },
  { id: "F03", n: "Escalera", e: "blue", t: "Con evidencia", h: "hace 9 h" },
  { id: "F01", n: "Acceso", e: "blue", t: "Con evidencia", h: "hace 9 h" },
  { id: "F07", n: "Dormitorio 2", e: "blue", t: "Con evidencia", h: "hace 6 h" },
  { id: "F05", n: "Hall 2º piso", e: "amber", t: "Dicho", h: "ahora" },
  { id: "F09", n: "Oficina 7", e: "amber", t: "Dicho", h: "ahora" },
  { id: "F06", n: "Dormitorio 1", e: "gray", t: "Sin dato", h: "sin partida" },
  { id: "F08", n: "Dormitorio 3", e: "gray", t: "Sin dato", h: "desde el 14 dic" },
];

// Real Clorinda recorridos (no recording date in the files): state per frente and confidence.
const RECO = [
  { fr: "Escalera", a: "r1-escalera", b: "r2-escalera", de: "Revestimiento antiguo", a2: "Sin revestimiento, despejada", conf: "alta" },
  { fr: "Patio y acopio", a: "r1-patio", b: "r2-patio", de: "Sin madera", a2: "Llegó la madera nueva", conf: "alta" },
  { fr: "Hall 2º piso", a: "r1-hall", b: "r2-hall", de: "Piso protegido con papel", a2: "Piso nuevo; focos encendidos", conf: "alta", conf2: "media" },
  { fr: "Pasarela", a: "r1-pasarela", b: "r2-pasarela", de: "Vidrio cubierto con papel", a2: "Protección retirada", conf: "media" },
];
// Positions in days of the lookahead window; RECO_CORTE is where recorrido 2 was filmed.
const RECO_CORTE = 3.5;
const RECO_GANTT = [
  { p: "Retiro revestimiento escalera", plan: [0, 2], visto: [0, 2], v: "terminado", ok: true },
  { p: "Revestimiento madera escalera", plan: [2.5, 5], visto: null, v: "sin empezar", riesgo: true },
  { p: "Pintura puertas hall", plan: [2, 4], visto: [2, 3.5], v: "en curso" },
  { p: "Focos hall", plan: [2, 4], visto: [2, 3.5], v: "en curso" },
  { p: "Retiro protección pasarela", plan: [4.5, 5.2], visto: [3, 3.5], v: "adelantado", ok: true },
];
const frameR = (n) => `../datos/recorridos/${n}.jpg`;
const confChip = (c) => `<span class="cfz ${c}">confianza ${c}</span>`;

function encuadre() {
  return `<div class="enc">
    ${telefono({
      hora: "18:24", contacto: "Torre de control", sub: "Obra Clorinda", alto: 770,
      mensajes: [
        { h: "18:22", html: `Jorge, para cerrar los focos del hall mándame una foto desde la escalera, como esta:<img class="w-img enc-ref" src="${frameR("r2-hall")}" alt=""><span class="enc-cap">Cuadro del último recorrido</span>` },
        { h: "18:24", yo: true, html: `<img class="w-img enc-ref yo" src="${frameR("r2-hall-b")}" alt="">` },
      ],
    })}
    <section class="enc-res">
      <div class="jg-lbl">Lo que revisa la torre</div>
      <div class="enc-cmp"><figure><img src="${frameR("r2-hall")}" alt=""><figcaption>Encuadre pedido</figcaption></figure><figure><img src="${frameR("r2-hall-b")}" alt=""><figcaption>Foto de Jorge, 18:24</figcaption></figure></div>
      <ul class="enc-checks"><li>${I("check", 13)}Mismo lugar: baranda, ventanal y pasillo coinciden</li><li>${I("check", 13)}Los focos del cielo se ven encendidos</li></ul>
      <div class="enc-paso"><span class="va-k k1"><i></i>Dicho</span>${I("arrowRight", 12)}<span class="va-k k3"><i></i>Verificado</span></div>
      <p class="dif-nota">Foto de ejemplo: otro cuadro real del recorrido 2.</p>
    </section>
  </div>`;
}

const NUEVOS = {
  carga: {
    id: "a", titulo: "La obra se carga sola", donde: "Panel · primer día de la torre en la obra", ancho: 900, bloque: "Información base",
    marcas: ["simulado", MONTAJE],
    html: () => `
      <section class="carga">
        <header class="cr-head"><div><b>Cargando la obra · 1 min 10 s</b><span>Arrastraste 5 archivos; nada se digita</span></div>
          <div class="cr-stats"><span class="cr-stat"><b>6.822</b> leídos</span><span class="cr-stat amber"><b>143</b> no entendí</span></div></header>
        <div class="ca-body">
          <ul class="ca-files">${CARGA_ARCHIVOS.map((f) => `<li>${I(f.i, 15)}<div><b>${esc(f.n)}</b><span>${esc(f.s)}</span></div><i class="ca-ok">${I("check", 11)}</i></li>`).join("")}</ul>
          <ol class="ca-pasos">${CARGA_PASOS.map((p) => `<li><time>${p.t}</time><span>${esc(p.q)}</span><em>${I("arrowRight", 11)}${esc(p.usa)}</em></li>`).join("")}</ol>
        </div>
        <footer class="cr-foot">No entendí 143: 96 audios con ruido, 31 fotos borrosas y 16 stickers. Te los muestro en una lista; no invento lo que dicen.</footer>
      </section>`,
  },
  traspaso: {
    id: "e", titulo: "Traspaso de turno en 1 pantalla", donde: "Panel · quien entra al turno 14×14", ancho: 900, bloque: "Información base",
    marcas: ["simulado", MONTAJE],
    nota: "Reemplaza el PDF de 5 páginas que a la OT le tomó 3 días asimilar. Cada línea abre su fuente.",
    html: () => `
      <section class="tras">
        <header class="cr-head"><div><b>Lo que pasó del 5 al 18 de diciembre</b><span>Para quien entra el sábado 19 · se lee en 4 minutos</span></div></header>
        <div class="tr-cols">
          <div><div class="jg-lbl">Cambió · 3</div><ul class="tr-list">${TRASPASO.cambio.map((c) => `<li><span>${esc(c.t)}</span><span class="chip">${I("doc", 11)}${esc(c.f)}</span></li>`).join("")}</ul></div>
          <div><div class="jg-lbl">Sigue abierto · 4</div><ul class="tr-list">${TRASPASO.abierto.map((c) => `<li><span>${esc(c.t)}</span><span class="tr-dueno">${I("users", 11)}${esc(c.d)}</span></li>`).join("")}</ul></div>
          <div><div class="jg-lbl">Viene · 3 días</div><ul class="tr-list viene">${TRASPASO.viene.map((c) => `<li><time>${c.d}</time><span>${esc(c.t)}</span></li>`).join("")}</ul></div>
        </div>
      </section>`,
  },
  bim: {
    id: "f", titulo: "BIM sin computador", donde: "Panel de la OT y WhatsApp del capataz", ancho: 1120, bloque: "Información viva",
    marcas: ["modelo simulado", "foto simulada", MONTAJE],
    nota: "El capataz nunca abre el modelo: la torre ubica su foto en él y le manda el recorte por WhatsApp. La foto es un render del mismo modelo, para la demo.",
    html: () => pair("Panel de la OT · foto ubicada en el modelo", `
        <section class="bim-card">
          <iframe class="bim-frame" src="bim.html?vista=modelo" width="640" height="390" title="Modelo simulado"></iframe>
          <dl class="ub-kv bim-kv">
            <dt>Elemento</dt><dd>Losa N2 · ejes C–D / 2–3</dd>
            <dt>Partida</dt><dd>3.2.4 Hormigón losa N2 · fierro instalado</dd>
            <dt>Programa</dt><dd>Hormigonado mañana 08:00 <span class="tag amber"><i></i>lookahead sem. 51</span></dd>
            <dt>Cómo lo sé</dt><dd>Fierro, moldaje y una cañería vertical: solo esta losa calza en el modelo</dd>
          </dl>
        </section>`)
      + pair("WhatsApp del capataz de enfierradura · 390 px", telefono({
        hora: "10:44", contacto: "Torre de control", sub: "Montaje · Área 2", alto: 870,
        mensajes: [
          { dia: "Hoy" },
          { h: "10:42", yo: true, html: `<iframe class="w-bim foto" src="bim.html?vista=foto" title="Foto"></iframe>` },
          { h: "10:43", html: `Ubiqué tu foto: <b>losa N2, ejes C–D / 2–3</b>. Así se ve en el modelo:<iframe class="w-bim" src="bim.html?vista=recorte" title="Recorte del modelo"></iframe>¿Hormigonan mañana a las 8?`, botones: ["Sí, a las 8", "Falta fierro"] },
        ],
      })),
  },
  interf: {
    id: "g", titulo: "Interferencia avisada", donde: "Panel de la OT · antes del hormigonado", ancho: 1000, bloque: "Información viva",
    marcas: ["modelo simulado", MONTAJE],
    nota: "Es el caso de la OT: el fierro que va al otro lado y se descubre ya instalado. Cada especialidad mira solo lo suyo; el modelo mira las dos.",
    html: () => `<div class="interf">
      ${tarjeta({
        estado: "red", icono: "alert", tipo: "Interferencia",
        titulo: "Una barra de la losa N2 quedó 15 cm corrida y tapa la pasada de la cañería de 6''",
        donde: "Losa N2 · ejes C–D / 2–3 · hormigonado mañana 08:00",
        evidencia: [
          { icono: "camera", t: "Foto del capataz de enfierradura, 16:20: \"listo el fierro de la losa\"" },
          { icono: "doc", t: "Modelo: la pasada de piping va justo en esa barra" },
        ],
        acciones: [
          { h: "16:21", t: "Comparé la foto con el modelo y encontré la barra corrida." },
          { h: "16:22", t: "Le mandé el recorte al capataz de piping. Acusó a las 16:30." },
        ],
        propuesta: "Correr la barra antes de hormigonar y marcar el hormigonado como compromiso en riesgo hasta que enfierradura confirme con foto.",
        botones: `<button class="btn primary" type="button">${I("check", 14)}Aprobar</button><button class="btn" type="button">Llamar a los dos</button>`,
      })}
      <iframe class="bim-frame" src="bim.html?vista=interferencia" width="480" height="430" title="Interferencia en el modelo"></iframe>
    </div>`,
  },
  correo: {
    id: "h", titulo: "Correo que sí llega", donde: "Panel · bandeja de Aconex y correo", ancho: 940, bloque: "Información viva",
    marcas: ["simulado", MONTAJE],
    html: () => `
      <section class="mail">
        <ul class="ml-list">
          <li class="sel"><b>Aconex · TRN-0412</b><span>Mandante · Revisión C planos de fundaciones</span><em>46 páginas · 17:52</em></li>
          <li><b>ITO</b><span>Observaciones a la nota de cambio 06</span><em>sin cambio al lookahead · 16:10</em></li>
          <li><b>Proveedor de fierro</b><span>Confirmación de despacho losa N3</span><em>libera 1 restricción · 15:30</em></li>
        </ul>
        <div class="ml-main">
          <div class="jg-lbl">Lo que cambia para la obra, de 46 páginas</div>
          <p class="ml-que">Hoja 12: la fundación F-12 baja 20 cm.</p>
          <div class="ml-afecta">
            <div><b>Excavación eje 4</b><span>mañana 08:00 · capataz de excavación</span><span class="tag green"><i></i>acusó 18:03</span></div>
            <div><b>Enfierradura F-12</b><span>jueves · capataz de enfierradura</span><span class="tag amber"><i></i>enviado</span></div>
          </div>
          <ul class="tt-pros"><li>${I("send", 12)}A cada uno le mandé solo la hoja 12 por WhatsApp, no el correo</li><li>${I("check", 12)}Las otras 45 hojas no cambian nada del lookahead</li></ul>
          <div class="actions"><button class="btn sm" type="button">${I("doc", 12)}Ver la hoja 12</button><button class="btn ghost sm" type="button">Ver el transmittal</button></div>
        </div>
      </section>`,
  },
  reporte: {
    id: "i", titulo: "Completa el reporte a medias", donde: "Panel · reporte diario de la app", ancho: 900, bloque: "Información viva",
    marcas: ["simulado", MONTAJE],
    nota: "La OT: con la información estandarizada el reporte le toma 10 minutos; dispersa, 4 horas. Sale en su Excel.",
    html: () => `
      <section class="rep">
        <header class="cr-head"><div><b>Reporte diario · área 2 · viernes 18</b><span>Llegó desde la app con la mitad vacía</span></div>
          <div class="cr-stats"><span class="cr-stat gris"><b>4</b> venían</span><span class="cr-stat"><b>4</b> los completé</span><span class="cr-stat amber"><b>2</b> los pregunté</span></div></header>
        <ul class="rep-list">${REPORTE.map((r) => `
          <li class="${r.e}"><span class="rep-c">${esc(r.c)}</span>
            <span class="rep-v">${r.v ? esc(r.v) : "—"}</span>
            <span class="rep-e">${r.e === "venia" ? "venía" : r.e === "completo" ? `${I("check", 11)}lo completé · ${esc(r.f)}` : `${I("chat", 11)}lo pregunté ${esc(r.f)}`}</span></li>`).join("")}
        </ul>
        <footer class="ci-foot"><span>Faltan 2 datos para el Excel del reporte. El horómetro se lo pido al operador cada día a las 18:00.</span><button class="btn sm" type="button">${I("table", 12)}Ver el Excel</button></footer>
      </section>`,
  },
  mapa: {
    id: "l", titulo: "Mapa de lo que se sabe", donde: "Panel · plano de la obra a las 18:21", ancho: 960, bloque: "Información viva",
    marcas: ["datos de la escena"],
    html: () => `
      <section class="mapa">
        <div class="mp-plano">${planoSVG({ colores: Object.fromEntries(SABE.map((s) => [s.id, s.e])), escala: 14, rotulos: { F03: "Esc." } })}
          <div class="va-leyenda mp-ley"><span class="va-k k3"><i></i>Verificado</span><span class="va-k k2"><i></i>Con evidencia</span><span class="va-k k1"><i></i>Dicho</span><span class="va-k k0"><i></i>Sin dato</span></div></div>
        <div class="mp-side">
          <ul class="mp-list">${SABE.map((s) => `<li><span class="mp-dot ${s.e}"></span><b>${esc(s.n)}</b><span>${esc(s.t)}</span><em>${esc(s.h)}</em></li>`).join("")}</ul>
          <div class="mp-gris"><b>Voy por los grises</b><span>Dormitorio 3 tiene piso flotante el lunes 28 y no sé nada desde el 14. Tomás Reyes no tiene teléfono: le pido la foto a Andrés Soto.</span></div>
        </div>
      </section>`,
  },
  reco: {
    id: "m", titulo: "Recorrido al programa", donde: "Panel de la OT · dos videos reales de Clorinda", ancho: 1180, bloque: "Información viva",
    marcas: ["real, sin validar con quien grabó", "programa reconstruido para la demo"],
    nota: "Recorrido 1 y recorrido 2: los videos no traen fecha de grabación, así que no se la inventamos. Solo frentes sin datos personales. Nada se aplica hasta que la OT presione Aceptar.",
    html: () => {
      const n = 6, pct = (x) => `${(x / n) * 100}%`;
      return `
      <section class="reco2">
        <div class="rc-step"><span>1</span>Estado por frente en cada recorrido</div>
        <div class="rc-frentes">${RECO.map((r) => `
          <article class="rc-fr">
            <header><b>${esc(r.fr)}</b>${confChip(r.conf)}</header>
            <div class="rc-imgs"><figure><img src="${frameR(r.a)}" alt=""><figcaption>Recorrido 1</figcaption></figure><figure><img src="${frameR(r.b)}" alt=""><figcaption>Recorrido 2</figcaption></figure></div>
            <p><s>${esc(r.de)}</s><br>${esc(r.a2)}${r.conf2 ? ` <span class="cfz ${r.conf2}">focos: ${r.conf2}</span>` : ""}</p>
          </article>`).join("")}
        </div>
        <div class="rc-step"><span>2</span>Lo que propongo cambiar en el programa</div>
        <div class="rc-plan">
          <div class="rc-gantt">
            <div class="jg-lbl">Gantt · plan contra lo visto</div>
            <div class="rg-row rg-head"><span></span><div class="rg-axis"><span style="left:${pct(RECO_CORTE)}">Recorrido 2</span></div><em></em></div>
            ${RECO_GANTT.map((g) => `<div class="rg-row ${g.riesgo ? "riesgo" : ""}"><span class="rg-p">${esc(g.p)}</span>
              <div class="rg-track"><i class="rg-corte" style="left:${pct(RECO_CORTE)}"></i><span class="rg-plan" style="left:${pct(g.plan[0])};width:${pct(g.plan[1] - g.plan[0])}"></span>${g.visto ? `<span class="rg-visto ${g.ok ? "ok" : ""}" style="left:${pct(g.visto[0])};width:${pct(g.visto[1] - g.visto[0])}"></span>` : ""}</div>
              <em>${esc(g.v)}</em></div>`).join("")}
            <div class="rg-ley"><span><i class="p"></i>Plan</span><span><i class="v"></i>Visto, en curso</span><span><i class="v ok"></i>Visto, terminado</span></div>
          </div>
          <div class="rc-lp">
            <div class="jg-lbl">Last Planner · lookahead</div>
            <div class="lp-row"><b>Revestimiento madera escalera</b><span>carpintería · Luis Pérez</span>
              <ul><li class="ok">${I("check", 12)}Frente despejado <em>liberada · recorrido 2, escalera</em></li><li class="ok">${I("check", 12)}Madera en obra <em>liberada · recorrido 2, patio</em></li></ul>
              <div class="lp-listo">Frente escalera listo para el carpintero</div></div>
            <div class="lp-riesgo">${I("alert", 14)}<div><b>Compromiso en riesgo</b><span>El revestimiento debía partir y la escalera sigue sin revestir. ¿Viene mañana el carpintero?</span></div></div>
          </div>
        </div>
        <footer class="ci-foot"><span>5 cambios al programa, 2 restricciones liberadas y 1 compromiso en riesgo. Nada se guarda sin tu Aceptar.</span><div class="actions"><button class="btn primary" type="button">${I("check", 14)}Aceptar</button><button class="btn ghost" type="button">Revisar uno por uno</button></div></footer>
      </section>`;
    },
  },
};

const D2 = {
  id: "D2",
  titulo: "Conseguir la información que hace falta para decidir",
  cita: "\"La información no llega… no está solucionado\"; \"tengo que ver el plan para saber qué toca\" (OT). Cada fuente entra solo si una decisión la usa.",
  items: [
    NUEVOS.carga,
    {
      id: "b", titulo: "Importa el programa", donde: "Panel · primera carga de la obra", ancho: 860, bloque: "Información base",
      marcas: ["programa reconstruido para la demo"],
      nota: "El programa ya existe en la obra y se importa. Para Clorinda lo reconstruimos: es el programa_lookahead_simulado.csv.",
      html: () => `
        <section class="imp">
          <ol class="imp-steps"><li class="ok"><i>${I("check", 11)}</i>Archivo</li><li class="ok"><i>${I("check", 11)}</i>Columnas</li><li class="now"><i>3</i>Revisar</li></ol>
          <div class="imp-body">
            <div class="imp-col">
              <div class="imp-file">${I("table", 18)}<div><b>Clorinda_programa.xlsx</b><span>Hoja "Programa" · 13 filas · también lee XER y XML de Primavera</span></div></div>
              <div class="jg-lbl">Columnas del archivo → campos de la torre</div>
              <table class="imp-map"><tbody>
                ${[["Actividad", "Partida"], ["Inicio", "Inicio"], ["Fin", "Término"], ["Sector", "Frente"], ["Subcontrato", "Responsable"], ["Dotación", "Personas"]].map(([a, b]) => `<tr><td><code>${a}</code></td><td>${I("arrowRight", 12)}</td><td>${b}</td><td>${I("check", 13)}</td></tr>`).join("")}
              </tbody></table>
            </div>
            <div class="imp-col">
              <div class="imp-ok"><b>Programa cargado: 13 partidas</b><span>Lookahead de 3 semanas: 21 dic a 10 ene · 9 frentes</span></div>
              <div class="imp-warn"><div class="imp-wh">${I("alert", 14)}<b>3 partidas sin frente: ¿a cuál van?</b></div>
                <ul>
                  <li><span>Retiro protección y limpieza pasarela<em>Sector: "Terminaciones 2º piso"</em></span><button class="btn sm" type="button">Pasarela doble altura</button></li>
                  <li><span>Aseo final escalera y hall<em>Sector: "Escalera y hall"</em></span><button class="btn sm" type="button">Escalera</button></li>
                  <li><span>Recepción final con el mandante<em>Sector vacío</em></span><button class="btn sm" type="button">Acceso 1er piso</button></li>
                </ul>
                <p class="imp-sug">El botón es la sugerencia de la torre; tocarlo la acepta.</p>
              </div>
            </div>
          </div>
        </section>`,
    },
    {
      id: "c", titulo: "Directorio de la obra", donde: "Panel · contactos que usan las llamadas y D1.e", ancho: 860, bloque: "Información base",
      marcas: ["simulado", "teléfonos ocultos"],
      html: () => `
        <section class="dir">
          <header class="cr-head"><div><b>Directorio de la obra</b><span>Planilla de contratistas + miembros del grupo de WhatsApp · 9 personas</span></div>
            <div class="cr-stats"><span class="cr-stat">${I("check", 12)}<b>7</b> completos</span><span class="cr-stat amber"><b>2</b> con huecos</span></div></header>
          <table class="cr-t dir-t">
            <thead><tr><th>Persona</th><th>Empresa</th><th>Frentes</th><th>Teléfono</th><th>Grupo</th></tr></thead>
            <tbody>${DIRECTORIO.map((d) => `
              <tr class="${d.hueco || ""}"><td><b>${esc(d.n)}</b><span>${esc(d.rol)}</span>${d.nota ? `<div class="dir-nota">${I("alert", 11)}${esc(d.nota)}</div>` : ""}</td>
                <td>${esc(d.emp)}</td><td>${esc(d.fr)}</td>
                <td>${d.tel ? `<span class="dir-tel">+56 9 •••• ••••</span>` : `<span class="tag red"><i></i>falta</span>`}</td>
                <td>${d.grupo ? `<span class="dir-ok">${I("check", 13)}</span>` : `<span class="dir-no">${I("x", 13)}</span>`}</td></tr>`).join("")}
            </tbody>
          </table>
          <footer class="cr-foot">Camila Rojas, oficina técnica, usa el panel. La torre pide los huecos una vez, al cargar, y no de nuevo.</footer>
        </section>`,
    },
    {
      id: "d", titulo: "Lo que dicen las bases", donde: "Panel · cláusulas que usan las decisiones del día", ancho: 860, bloque: "Información base",
      marcas: ["bases simuladas"],
      nota: "No es una caja de preguntas: es una tabla corta sacada de las bases. No tenemos las bases reales de la obra; estas son inventadas para la demo.",
      html: () => `
        <section class="bases">
          <header class="cr-head"><div><b>Bases administrativas · 5 cláusulas que usa la torre</b><span>Bases_Clorinda.pdf · 74 páginas · leídas el 14 dic</span></div></header>
          <table class="cr-t bases-t">
            <thead><tr><th>Tema</th><th>Lo que dice</th><th>Dónde</th><th>Lo usa</th></tr></thead>
            <tbody>${BASES.map((b) => `<tr><td><b>${esc(b.tema)}</b></td><td>${esc(b.dice)}</td><td><a class="bases-art" href="#">${I("doc", 12)}${esc(b.art)}</a></td><td class="bases-usa">${esc(b.usa)}</td></tr>`).join("")}</tbody>
          </table>
          <footer class="cr-foot">La multa queda en días a propósito: el monto está en las bases y la torre no lo calcula.</footer>
        </section>`,
    },
    NUEVOS.traspaso,
    NUEVOS.bim,
    NUEVOS.interf,
    NUEVOS.correo,
    NUEVOS.reporte,
    {
      id: "j", titulo: "Persigue lo que falta para decidir", donde: "Panel y teléfono de Jorge Muñoz", ancho: 900, bloque: "Información viva",
      marcas: ["en la maqueta"],
      html: () => `
        <div class="falta">
          <section class="falta-card">
            <div class="jg-lbl">Decisión de mañana</div>
            <b class="falta-q">¿Entra la tabiquería a cerrar la oficina 7 a las 8?</b>
            <ul class="falta-list">
              <li class="ok">${I("check", 13)}<span>Placas de yeso-cartón en obra<em>guía de despacho, 19 dic</em></span></li>
              <li class="ok">${I("check", 13)}<span>Tabiques Sur confirmado para el 22<em>WhatsApp de Pedro Vidal, 18 dic</em></span></li>
              <li class="no">${I("question", 13)}<span>Hora de término de la canalización<em>el mensaje de Jorge de las 16:45 no la dice</em></span></li>
              <li class="dep">${I("clock", 13)}<span>Protocolo de Paula Fuentes<em>depende de la canalización</em></span></li>
            </ul>
            <div class="falta-tl">
              <div><time>18:16</time>Le escribí a Jorge Muñoz con 3 botones.</div>
              <div><time>18:19</time>Sin respuesta en 3 min.</div>
              <div class="vivo"><time>18:20</time>${I("phone", 12)}Llamando a Jorge, con la foto de la oficina 7 en el chat<span class="dots"><i></i><i></i><i></i></span></div>
            </div>
          </section>
          ${telefono({
            hora: "18:20", contacto: "Torre de control", sub: "Obra Clorinda", alto: 700, llamada: "En llamada · 00:12",
            mensajes: [
              { dia: "Hoy" },
              { h: "18:16", texto: "Jorge, mañana a las 8 entra la tabiquería a cerrar la oficina 7. ¿A qué hora queda lista la canalización?", botones: ["A las 11", "En la tarde", "Te mando un audio"] },
              { h: "18:20", html: fotoBurbuja("foto-07.jpg", "La oficina 7 a las 18:05. ¿Las cajas que faltan son las de este muro?").replace('class="w-img"', 'class="w-img corta"') },
            ],
          })}
        </div>`,
    },
    {
      id: "k", titulo: "Validación con evidencia", donde: "Panel y teléfono de Jorge Muñoz · lo que se sabe de mañana", ancho: 900, bloque: "Información viva",
      marcas: ["datos de la escena", "foto de ejemplo del recorrido real"],
      html: () => `<div class="vstack">
        <section class="valida">
          <header class="cr-head"><div><b>Lo que se sabe para mañana, y cuánto se sabe</b><span>"Listo" no cierra nada: cada dato sube de estado con evidencia</span></div>
            <div class="va-leyenda">${ESTADOS.map((e, i) => `<span class="va-k k${i + 1}"><i></i>${e}</span>`).join("")}</div></header>
          <ol class="va-list">${VALIDA.map((v) => `
            <li>
              <div class="va-p"><b>${esc(v.p)}</b><span>${esc(v.f)}</span></div>
              <div class="va-steps">${ESTADOS.map((e, i) => `<span class="va-s ${i < v.e ? "on k" + v.e : ""}"></span>`).join("")}<em class="k${v.e}">${ESTADOS[v.e - 1]}</em></div>
              <div class="va-ev">${esc(v.ev)}${v.pide ? `<div class="va-pide">${I("camera", 12)}Le pedí a Jorge una foto de los focos para cerrarlo</div>` : ""}</div>
              <span class="va-h">${esc(v.hace)}</span>
            </li>`).join("")}
          </ol>
          <footer class="cr-foot">Dicho: alguien lo afirma. Con evidencia: hay foto, guía o documento. Verificado: dos fuentes coinciden o lo firma calidad.</footer>
        </section>${encuadre()}</div>`,
    },
    NUEVOS.mapa,
    NUEVOS.reco,
    {
      id: "n", titulo: "El agente calla", donde: "Panel de la oficina técnica · franja sobre las tarjetas", ancho: 780, bloque: "Información viva",
      marcas: [],
      html: () => `
        <section class="calla">
          <header class="calla-head">
            <span class="rev-ico">${I("tower", 16)}</span>
            <div><b>Hoy llegaron 13 mensajes al grupo y 2 piden algo</b>
              <span>Además encontré 2 fallas que nadie reportó: la cuadrilla de la escalera (en la tarja) y los focos del hall (sin mensajes).</span></div>
          </header>
          <div class="calla-pide">
            <div class="calla-it red"><time>16:45</time><span><b>Jorge Muñoz:</b> "faltaron cajas de derivación". No dice cuándo termina.</span><span class="tag red"><i></i>Tarjeta</span></div>
            <div class="calla-it red"><time>17:40</time><span><b>Marcela Díaz, audio de 0:18:</b> "el dueño pidió otro color después de la primera mano"</span><span class="tag red"><i></i>Tarjeta</span></div>
          </div>
          <div class="calla-sub">${I("eyeoff", 13)}Lo que no te muestro: 11 mensajes, y por qué</div>
          <ol class="calla-list">${CALLADOS.map((c) => `<li><time>${esc(c.h)}</time><span class="calla-q"><b>${esc(c.de)}</b> · ${esc(c.que)}</span><span class="calla-r">${esc(c.por)}</span></li>`).join("")}</ol>
        </section>`,
    },
  ],
};

/* ---------- D3. Fotos sin texto: hay que adivinar qué es ---------- */

// 2D version of the radar's schematic plan (same layout as radar.js), for small inline plans.
const PLANO = {
  pisos: [
    { id: "p1", nombre: "1er piso", x: 0, z: 0, w: 14, d: 12 },
    { id: "p2", nombre: "2º piso", x: 16, z: 0, w: 12.5, d: 12 },
    { id: "of", nombre: "Oficinas", x: 30, z: 0, w: 7, d: 12 },
  ],
  recintos: [
    { piso: "p1", x: 0, z: 0, w: 7, d: 6.5 }, { piso: "p1", x: 7, z: 0, w: 7, d: 4.5 },
    { id: "F03", n: "Escalera", piso: "p1", x: 7, z: 4.5, w: 2.4, d: 5.5 }, { id: "F01", n: "Acceso", piso: "p1", x: 9.4, z: 4.5, w: 4.6, d: 5.5 },
    { id: "F02", n: "Patio", piso: "p1", x: 0, z: 6.5, w: 7, d: 5.5 },
    { id: "F08", n: "Dorm. 3", piso: "p2", x: 0, z: 0, w: 4.2, d: 5 }, { id: "F07", n: "Dorm. 2", piso: "p2", x: 4.2, z: 0, w: 4.3, d: 5 },
    { piso: "p2", x: 8.5, z: 0, w: 4, d: 5 }, { id: "F06", n: "Dorm. 1", piso: "p2", x: 0, z: 5, w: 4.2, d: 7 },
    { id: "F05", n: "Hall", piso: "p2", x: 4.2, z: 5, w: 4.3, d: 4 }, { piso: "p2", x: 4.2, z: 9, w: 2.4, d: 3 },
    { id: "F04", n: "Pasarela", piso: "p2", x: 8.5, z: 5, w: 4, d: 2.6 }, { piso: "p2", x: 8.5, z: 7.6, w: 4, d: 4.4, vacio: true },
    { id: "F09", n: "Of. 7", piso: "of", x: 0, z: 0, w: 4, d: 5 }, { piso: "of", x: 4, z: 0, w: 3, d: 5 },
    { piso: "of", x: 0, z: 5, w: 7, d: 3.5 }, { piso: "of", x: 0, z: 8.5, w: 7, d: 3.5 },
  ],
};
const TINTE = { red: "#fbd9d4", amber: "#fbe3bf", green: "#d3f0df", yellow: "#fff0a8", blue: "#d8e9fd", gray: "#e4e2dc" };

function planoSVG({ pisos = ["p1", "p2", "of"], colores = {}, pin, escala = 14, nombres = true, rotulos = {}, cls = "" }) {
  const ps = PLANO.pisos.filter((p) => pisos.includes(p.id));
  const x0 = Math.min(...ps.map((p) => p.x)) - 0.6, x1 = Math.max(...ps.map((p) => p.x + p.w)) + 0.6;
  const W = (x1 - x0) * escala, H = 13.8 * escala;
  const X = (x) => (x - x0) * escala, Z = (z) => (z + 0.6) * escala;
  let g = ps.map((p) => `<rect class="pl-losa" x="${X(p.x - 0.3)}" y="${Z(-0.3)}" width="${(p.w + 0.6) * escala}" height="${(p.d + 0.6) * escala}" rx="4"/>
    <text class="pl-piso" x="${X(p.x)}" y="${Z(p.d + 0.3) + 13}">${esc(p.nombre)}</text>`).join("");
  for (const r of PLANO.recintos.filter((q) => pisos.includes(q.piso))) {
    const p = ps.find((q) => q.id === r.piso);
    const x = X(p.x + r.x), z = Z(p.z + r.z), w = r.w * escala, d = r.d * escala;
    const fill = r.vacio ? "#e9e6df" : TINTE[colores[r.id]] || "#fbfaf8";
    g += `<rect class="pl-rec ${r.vacio ? "vacio" : ""}" x="${x}" y="${z}" width="${w}" height="${d}" fill="${fill}"/>`;
    const conPin = pin && pin === r.id;
    if (r.n && nombres) g += `<text class="pl-n" x="${x + w / 2}" y="${z + d / 2 + (conPin ? 20 : 4)}">${esc(rotulos[r.id] || r.n)}</text>`;
    if (conPin) g += `<g class="pl-pin" transform="translate(${x + w / 2} ${z + d / 2 - 12})"><circle r="15" class="halo"/><path d="M0 9c-5-6-8-9.5-8-13a8 8 0 1 1 16 0c0 3.5-3 7-8 13z"/><circle r="3" cy="-4" fill="#fff"/></g>`;
  }
  return `<svg class="plano ${cls}" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${g}</svg>`;
}

const DIA = [
  { h: "08:05", m: 8 * 60 + 5, f: "foto-02.jpg", fr: "Patio" }, { h: "08:40", m: 8 * 60 + 40, f: "foto-03.jpg", fr: "Escalera" },
  { h: "08:50", m: 8 * 60 + 50, f: "foto-01.jpg", fr: "Acceso" }, { h: "12:10", m: 12 * 60 + 10, f: "foto-06.jpg", fr: "Dorm. 2" },
  { h: "14:20", m: 14 * 60 + 20, f: "foto-09.jpg", fr: "Hall" }, { h: "15:00", m: 15 * 60, f: "foto-04.jpg", fr: "Pasarela" },
  { h: "18:05", m: 18 * 60 + 5, f: "foto-07.jpg", fr: "Of. 7" },
];

const RECORRIDO = [
  { t: "0:04", frase: "Acá en la escalera ya sacamos todo el revestimiento.", frente: "Escalera", dato: "Retiro revestimiento: terminado", ok: "coincide con la foto de las 08:40" },
  { t: "0:16", frase: "La madera está en el patio, mañana empezamos a cortar.", frente: "Patio y acopio", dato: "Madera en obra para el revestimiento", ok: "libera la restricción R01" },
  { t: "0:29", frase: "En el hall la Marcela va en la segunda puerta.", frente: "Hall 2º piso", dato: "Pintura puertas: en curso", ok: "coincide con el programa" },
];

const D3 = {
  id: "D3",
  titulo: "Fotos sin texto: hay que adivinar qué es",
  cita: "\"Tengo que ver el plan para saber qué toca\", \"adivinar\" (OT 22:56). El programa se importa; las fotos dan el avance real.",
  items: [
    {
      id: "a", titulo: "La foto se ubica sola", donde: "Panel de la oficina técnica · lo que llegó hoy", ancho: 760,
      marcas: ["probado 10 de 12"],
      nota: "El programa ya existe en la obra y se importa (Excel o Primavera); en la demo es un programa reconstruido para la demo. La foto da el avance real contra él.",
      html: () => `
        <section class="ubica">
          <div class="ub-foto"><img src="${foto("foto-09.jpg")}" alt=""><span class="ub-meta">${I("camera", 12)}Marcela Díaz · 14:20 · sin texto</span></div>
          <div class="ub-main">
            <div class="ub-top"><span class="tipo">${I("sparkle", 13)}Foto ubicada</span><span class="tag green"><i></i>Segura</span></div>
            <dl class="ub-kv">
              <dt>Frente</dt><dd>Hall 2º piso</dd>
              <dt>Partida</dt><dd>Pintura puertas · Marcela Díaz</dd>
              <dt>Avance visto</dt><dd>1 de 2 puertas con primera mano, 50%</dd>
              <dt>Programa</dt><dd>21 al 22 de diciembre: hoy tocaba 50% <span class="tag green"><i></i>al día</span></dd>
            </dl>
            <div class="ub-por">${I("question", 12)}<span>Por qué: se ven las puertas del hall con la baranda; Marcela es la capataz de pintura y su única partida de hoy es esa.</span></div>
            <div class="ub-acc"><button class="btn sm" type="button">${I("edit", 12)}Cambiar frente</button><span>Se corrige con un toque si me equivoco.</span></div>
          </div>
          <div class="ub-plano">${planoSVG({ pisos: ["p2"], pin: "F05", escala: 13, colores: { F05: "green" } })}</div>
        </section>`,
    },
    {
      id: "b", titulo: "Si duda, pregunta", donde: "Teléfono de Sofía Navarro, capataz de aseo", ancho: 406,
      marcas: ["en la maqueta"],
      nota: "Con un \"Sí\" la foto queda en el dormitorio 2 y el frente pasa a listo para el aseo de mañana.",
      html: () => telefono({
        hora: "12:11", contacto: "Torre de control", sub: "Obra Clorinda", alto: 720,
        mensajes: [
          { dia: "Hoy" },
          { h: "12:10", yo: true, html: `<img class="w-img corta" src="${foto("foto-06.jpg")}" alt="">` },
          { h: "12:11", html: `<div class="w-cita"><div><b>Tú</b><span>${I("camera", 12)}Foto</span></div><img src="${foto("foto-06.jpg")}" alt=""></div>Sofía, ¿esta foto de las 12:10 es del dormitorio 2? Dudo entre ese y el dormitorio 3: los dos tienen ventanal.`, botones: ["Sí, dormitorio 2", "No, es otro"] },
        ],
      }),
    },
    {
      id: "c", titulo: "Radar 3D de la obra", donde: "Panel de la oficina técnica · vista de la obra (three.js)", ancho: 1120,
      marcas: ["esquema del plano", "wow"],
      nota: "Abajo, los 3 pasos de la escena: al responder Jorge, la oficina 7 pasa de rojo a ámbar con un pulso. Gira despacio solo. Página: radar.html.",
      html: () => `<iframe class="radar-frame" src="radar.html?quieto&estado=llamada" title="Radar 3D de la obra" style="height:660px"></iframe>`,
    },
    {
      id: "d", titulo: "El día en 15 segundos", donde: "Panel · barra de tiempo bajo el radar (usa D3.c)", ancho: 960,
      marcas: [],
      html: () => {
        const ini = 7.5 * 60, fin = 18.5 * 60, pos = (m) => ((m - ini) / (fin - ini)) * 100;
        const ahora = 14 * 60 + 20;
        return `
        <section class="tl-dia">
          <header class="tl-head"><button type="button" class="tl-play" aria-label="Reproducir">${I("play", 16)}</button>
            <div><b>Lunes 21, de 08:00 a 18:30 en 15 segundos</b><span>Las fotos caen en el radar a su hora y los frentes cambian de color</span></div>
            <span class="tl-now">${I("clock", 13)}14:20</span></header>
          <div class="tl-track">
            <div class="tl-fill" style="width:${pos(ahora)}%"></div>
            ${[8, 10, 12, 14, 16, 18].map((h) => `<span class="tl-tick" style="left:${pos(h * 60)}%">${h}:00</span>`).join("")}
            ${DIA.map((d, i) => `<figure class="tl-ph ${d.m <= ahora ? "on" : ""} ${i % 2 ? "alto" : ""}" style="left:${pos(d.m)}%"><img src="${foto(d.f)}" alt=""><figcaption>${esc(d.h)}<br>${esc(d.fr)}</figcaption></figure>`).join("")}
            <span class="tl-head-pin" style="left:${pos(ahora)}%"></span>
          </div>
        </section>`;
      },
    },
    {
      id: "e", titulo: "Recorrido hablado", donde: "Panel · lo que llegó hoy, un video de 40 s", ancho: 860,
      marcas: ["recorrido simulado"],
      html: () => `
        <section class="reco">
          <div class="reco-vid"><img src="${foto("foto-03.jpg")}" alt=""><span class="reco-play">${I("play", 22)}</span><span class="reco-dur">0:40</span>
            <div class="reco-who"><b>Luis Pérez</b><span>Video sin texto · 17:55</span></div></div>
          <ol class="reco-list">${RECORRIDO.map((r) => `
            <li><time>${esc(r.t)}</time>
              <div><q>${esc(r.frase)}</q>
                <div class="reco-dato"><span class="chip">${I("flag", 11)}${esc(r.frente)}</span><b>${esc(r.dato)}</b><span class="reco-ok">${I("check", 11)}${esc(r.ok)}</span></div></div></li>`).join("")}
          </ol>
        </section>`,
    },
    {
      id: "f", titulo: "El plano se enciende", donde: "Mesa del jurado · plano impreso con anillos de luz", ancho: 860,
      marcas: ["kit de Daniel", "ilustración"],
      nota: "Un ESP32 lee el estado de cada frente cada 2 s y prende el anillo bajo ese frente, con los colores del radar.",
      html: () => {
        const colores = { F09: "red", F05: "red", F03: "amber", F07: "green", F04: "green", F02: "green" };
        return `
        <section class="mesa">
          <div class="hoja">${planoSVG({ colores: {}, escala: 19, cls: "impreso", nombres: false })}
            ${Object.entries(colores).map(([id, c]) => {
              const r = PLANO.recintos.find((q) => q.id === id), p = PLANO.pisos.find((q) => q.id === r.piso);
              return `<span class="led ${c}" style="left:${(p.x + r.x + r.w / 2 + 0.6) * 19}px;top:${(r.z + r.d / 2 + 0.6) * 19}px"></span>`;
            }).join("")}
          </div>
          <div class="esp">${I("tower", 13)}ESP32 · anillos WS2812B</div>
        </section>`;
      },
    },
  ],
};

/* ---------- D4. Los maestros no reportan y no se les puede capacitar ---------- */

// Deterministic waveform bars, so screenshots do not change between runs.
function onda(n = 42, semilla = 7) {
  let x = semilla;
  return Array.from({ length: n }, () => { x = (x * 9301 + 49297) % 233280; return 5 + Math.round((x / 233280) * 20); })
    .map((h) => `<i style="height:${h}px"></i>`).join("");
}

const D4 = {
  id: "D4",
  titulo: "Los maestros no reportan y no se les puede capacitar",
  cita: "\"Capacitarlos es imposible\"; los capataces reportan por ellos y la cuadrilla aparece inflada (OT 17:27).",
  items: [
    {
      id: "a", titulo: "El audio se vuelve dato", donde: "Panel · fuente de una tarjeta, al tocar el audio", ancho: 760,
      marcas: ["probado 19 de 20", "en la maqueta"],
      html: () => `
        <section class="aud">
          <header class="aud-head"><button type="button" class="aud-play" aria-label="Escuchar">${I("play", 16)}</button>
            <div class="aud-onda">${onda(96, 3)}</div><span class="aud-dur">0:18</span></header>
          <div class="aud-who"><b>Marcela Díaz</b> · capataz de pintura · grupo de la obra, 17:40</div>
          <p class="aud-tx">"Tuvimos que <mark class="trabajo">lijar de nuevo las puertas del hall</mark>, <mark class="causa">el dueño pidió otro color después de la primera mano</mark>. <mark class="personas">Los dos</mark> toda la tarde, <mark class="tiempo">desde la una y media</mark>."</p>
          <dl class="aud-kv">
            <dt><i class="trabajo"></i>Trabajo</dt><dd>Lijar de nuevo las puertas del hall</dd>
            <dt><i class="causa"></i>Causa</dt><dd>Cambio de color pedido por el mandante después de la primera mano</dd>
            <dt><i class="personas"></i>Personas</dt><dd>2: Marcela Díaz y Nicolás Vera <span class="aud-src">según la tarja de hoy</span></dd>
            <dt><i class="tiempo"></i>Tiempo</dt><dd>13:30 a 18:00 = 4,5 h × 2 = <b>9 HH</b></dd>
          </dl>
          <footer class="aud-foot">${I("arrowRight", 12)}Quedó como posible adicional de 9 HH en el panel. Escucha el audio antes de reclamar: la transcripción puede equivocarse.</footer>
        </section>`,
    },
    {
      id: "b", titulo: "Habla como habla", donde: "Panel · audio del capataz y lo que entendió la torre", ancho: 860,
      marcas: ["audio simulado", "variante de D1.a"],
      html: () => `
        <section class="jerga">
          <div class="jg-in">
            <div class="jg-lbl">Lo que dijo Luis Pérez · audio de 0:11, 17:10</div>
            <div class="jg-audio"><span class="aud-play sm">${I("play", 12)}</span><div class="aud-onda">${onda(34, 11)}</div><span>0:11</span></div>
            <p class="jg-tx">"Jefe, mañana vamos a <mark>andar cortos</mark>: el Hugo está con licencia y al Iván <mark>se lo llevaron pa' otra obra</mark>. Quedo yo <mark>no más</mark>."</p>
            <ul class="jg-glos"><li><b>andar cortos</b> faltar gente</li><li><b>se lo llevaron pa' otra obra</b> trasladado</li><li><b>no más</b> solo</li></ul>
          </div>
          <div class="jg-arrow">${I("arrowRight", 20)}</div>
          <div class="jg-out">
            <div class="jg-lbl">Lo que entendió la torre</div>
            <div class="jg-res"><span class="tipo">${I("users", 13)}Cuadrilla incompleta</span>
              <b>Escalera: mañana llega 1 de 3 carpinteros</b>
              <dl class="ub-kv"><dt>Partida</dt><dd>Revestimiento madera · mar 08:00</dd><dt>Causa</dt><dd>Hugo Castro con licencia, Iván Torres trasladado</dd><dt>Tarja</dt><dd>Coincide: L y TR el martes 22 <span class="tag green"><i></i>calza</span></dd></dl></div>
          </div>
        </section>`,
    },
    {
      id: "c", titulo: "La torre contesta con audio", donde: "Teléfono de Luis Pérez · grupo de la obra", ancho: 406,
      marcas: ["simulado"],
      html: () => telefono({
        hora: "17:11", contacto: "Obra Clorinda · Terreno", sub: "Andrés, Camila, Jorge, Luis, Marcela…", alto: 480,
        mensajes: [
          { dia: "Hoy" },
          { h: "17:10", yo: true, html: `<div class="w-aud"><span class="w-aud-p">${I("play", 14)}</span><div class="aud-onda">${onda(28, 11)}</div><span class="w-aud-d">0:11</span></div>` },
          { h: "17:11", de: "Torre de control", color: "#b7791f", html: `<div class="w-aud"><span class="w-aud-p">${I("play", 14)}</span><div class="aud-onda">${onda(22, 5)}</div><span class="w-aud-d">0:07</span></div><div class="w-aud-tx">"Anotado, Luis. Mañana eres uno en la escalera; le aviso a Camila para ver si se consigue gente."</div>` },
        ],
      }),
    },
    {
      id: "d", titulo: "Foto del papel", donde: "Panel · foto de una libreta convertida en HH por persona", ancho: 900,
      marcas: ["libreta simulada"],
      html: () => `
        <section class="papel">
          <div class="libreta"><div class="lib-hoja">
            <p class="lib-t">Lun 21 · pintura</p>
            <p>Marcela  8:30 a 13  ptas 1ª mano</p>
            <p>Marcela  13:30 a 18  lijar (color)</p>
            <p>Nicolás  8:30 a 13  ptas 1ª mano</p>
            <p>Nicolás  13:30 a <span class="borron">18?</span>  lijar</p>
          </div><span class="lib-meta">${I("camera", 12)}Foto de Marcela Díaz · 18:02</span></div>
          <div class="papel-out">
            <div class="jg-lbl">HH por persona, lunes 21</div>
            <table class="hh-t">
              <thead><tr><th>Persona</th><th>Actividad</th><th>Horario</th><th>HH</th></tr></thead>
              <tbody>
                <tr><td>Marcela Díaz</td><td>Pintura puertas, 1ª mano</td><td>08:30 a 13:00</td><td>4,5</td></tr>
                <tr class="adi"><td>Marcela Díaz</td><td>Lijar de nuevo (cambio de color)</td><td>13:30 a 18:00</td><td>4,5</td></tr>
                <tr><td>Nicolás Vera</td><td>Pintura puertas, 1ª mano</td><td>08:30 a 13:00</td><td>4,5</td></tr>
                <tr class="adi duda"><td>Nicolás Vera</td><td>Lijar de nuevo (cambio de color)</td><td>13:30 a <b>18:00?</b></td><td>4,5?</td></tr>
              </tbody>
            </table>
            <div class="hh-duda">${I("question", 13)}<span>No leo bien la hora de término de Nicolás. ¿Era 18:00?</span><button class="btn sm" type="button">Sí, 18:00</button><button class="btn sm ghost" type="button">Corregir</button></div>
            <div class="hh-tot"><span>Total 18 HH</span><span class="chip money">9 HH de posible adicional</span></div>
          </div>
        </section>`,
    },
    {
      id: "e", titulo: "El jurado es el capataz", donde: "Celular de un jurado · app de la demo", ancho: 406,
      marcas: ["en vivo con el jurado"],
      nota: "El jurado escanea un QR, aprieta el botón y habla. Si lo que dice es ambiguo, la torre le pregunta: eso también sirve para la demo.",
      html: () => `
        <div class="ph pwa" style="height:600px">
          <div class="ph-band">App de la demo · Torre de control</div>
          <div class="pwa-top"><span class="ph-ava sm">${I("tower", 18)}</span><div><b>Cuéntale a la torre</b><span>Obra Clorinda · capataz invitado</span></div></div>
          <div class="pwa-body">
            <p class="pwa-live"><span class="pwa-st">Escuchando…</span>"faltó un carpintero en la escalera y la madera <span class="pwa-cursor">quedó</span>"</p>
            <div class="pwa-onda">${onda(30, 17)}</div>
            <a class="pwa-rec" href="#" aria-label="Detener">${I("mic", 34)}</a>
            <span class="pwa-t">0:06</span>
            <div class="pwa-chips"><span class="chip">${I("flag", 11)}Escalera</span><span class="chip">${I("users", 11)}Cuadrilla incompleta</span></div>
          </div>
        </div>`,
    },
    {
      id: "f", titulo: "Tótem que escucha", donde: "Frente de la escalera · tótem del kit de Daniel", ancho: 760,
      marcas: ["kit de Daniel", "ilustración"],
      html: () => `
        <section class="totem-sc">
          <div class="totem">
            <div class="tt-ring amber"></div>
            <div class="tt-screen"><b>ESCALERA</b><span>Aprieta y habla</span></div>
            <div class="tt-btn">${I("mic", 34)}</div>
            <div class="tt-grill">${"<i></i>".repeat(24)}</div>
          </div>
          <div class="tt-side">
            <div class="jg-lbl">Llega al panel como cualquier audio</div>
            <div class="tt-nov"><span class="aud-play sm">${I("play", 12)}</span><div><b>Tótem escalera · 0:09 · mar 10:05</b><q>llegó la madera cortada, partimos con la segunda grada</q>
              <div class="reco-dato"><span class="chip">${I("flag", 11)}Escalera</span><b>Revestimiento madera: en curso</b></div></div></div>
            <ul class="tt-pros"><li>${I("check", 12)}Sin WhatsApp ni celular: un botón</li><li>${I("check", 12)}Identifica el frente, no a la persona</li><li>${I("x", 12)}Ruido de obra: hay que probar el micrófono</li></ul>
          </div>
        </section>`,
    },
    {
      id: "g", titulo: "Andon de obra", donde: "Panel · tarjeta que abre el botón rojo del frente", ancho: 448,
      marcas: ["simulado", "kit de Daniel"],
      html: () => tarjeta({
        estado: "amber", icono: "alert", tipo: "Andon · frente parado",
        titulo: "En la escalera apretaron \"estamos parados\"",
        donde: "Revestimiento madera · Escalera · mar 22, 10:05",
        acciones: [
          { h: "10:05", t: "Se apretó el botón rojo del tótem de la escalera." },
          { h: "10:05", t: "Nadie escribió nada en 10 s. Llamo a Luis Pérez, el capataz." },
          { h: "10:05", cls: "vivo", html: `${I("phone", 12)}Llamando a Luis Pérez<span class="dots"><i></i><i></i><i></i></span>` },
        ],
      }),
    },
  ],
};

/* ---------- D5. La tarja no calza con terreno ---------- */

// Tarja of Monday 21 (datos/tarja_simulado.csv) against what each person sent that day (mensajes_terreno_simulado.csv).
const CRUCE = [
  { n: "Luis Pérez", e: "Carpintería", c: "P", s: "Foto de la escalera, 08:40" },
  { n: "Hugo Castro", e: "Carpintería", c: "P", s: "En la cuadrilla de Luis; sin señal propia", gris: true },
  { n: "Iván Torres", e: "Carpintería", c: "NJ", s: "Nada", gris: true },
  { n: "Marcela Díaz", e: "Pintura", c: "P", s: "Foto 14:20, audio 17:40, mensaje 17:50" },
  { n: "Nicolás Vera", e: "Pintura", c: "P", s: "\"Los dos\" en el audio de Marcela", gris: true },
  { n: "Jorge Muñoz", e: "Electricidad", c: "P", s: "Mensaje de la oficina 7, 16:45" },
  { n: "Pedro Vidal", e: "Tabiquería", c: "–", s: "Nada", gris: true },
  { n: "Matías Herrera", e: "Tabiquería", c: "–", s: "Nada", gris: true },
  { n: "Sofía Navarro", e: "Aseo", c: "P", s: "3 fotos y un mensaje desde las 08:50" },
  { n: "Carla Ibáñez", e: "Aseo", c: "P", s: "En la cuadrilla de Sofía; sin señal propia", gris: true },
  { n: "Tomás Reyes", e: "Pisos", c: "–", s: "Nada", gris: true },
];
const codigo = (c) => `<span class="cod ${c === "P" ? "p" : c === "NJ" ? "nj" : "nd"}">${esc(c)}</span>`;

// Escalera headcount by the LD2450, every 10 min from 08:00 to 18:00 (simulated).
const CONTEO = (() => {
  const out = [];
  for (let m = 0; m <= 600; m += 10) {
    let n = 2;
    if (m >= 300 && m < 360) n = 0; // 13:00 to 14:00, colación
    else if (m >= 420 && m < 520) n = 0; // 15:00 to 16:40, empty
    else if ((m >= 120 && m < 140) || (m >= 210 && m < 220) || (m >= 570 && m < 580)) n = 1;
    out.push([m, n]);
  }
  return out;
})();

function radarConteo() {
  const W = 470, H = 210, L = 34, R = 22, T = 16, B = 30;
  const x = (m) => L + (m / 600) * (W - L - R), y = (n) => T + (1 - n / 3) * (H - T - B);
  let d = `M${x(0)} ${y(CONTEO[0][1])}`;
  for (let i = 1; i < CONTEO.length; i++) d += ` H${x(CONTEO[i][0])} V${y(CONTEO[i][1])}`;
  const horas = [8, 10, 12, 14, 16, 18].map((h) => `<text x="${x((h - 8) * 60)}" y="${H - 10}" text-anchor="middle">${h}:00</text>`).join("");
  const ejes = [0, 1, 2, 3].map((n) => `<line x1="${L}" x2="${W - R}" y1="${y(n)}" y2="${y(n)}" class="ln-g"/><text x="${L - 8}" y="${y(n) + 4}" text-anchor="end">${n}</text>`).join("");
  return `<svg class="ld-chart" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
    ${ejes}${horas}
    <rect x="${x(300)}" y="${T}" width="${x(360) - x(300)}" height="${H - T - B}" class="ln-col"/>
    <text x="${(x(300) + x(360)) / 2}" y="${T + 12}" text-anchor="middle" class="ln-colt">colación</text>
    <rect x="${x(420)}" y="${T}" width="${x(520) - x(420)}" height="${H - T - B}" class="ln-gap"/>
    <line x1="${L}" x2="${W - R}" y1="${y(2)}" y2="${y(2)}" class="ln-tarja"/>
    <path d="${d}" class="ln-cuenta"/>
  </svg>`;
}

const D5 = {
  id: "D5",
  titulo: "La tarja no calza con terreno",
  cita: "\"A veces no coincide con terreno\": marca en obra a gente de descanso, o al revés (OT 22:56).",
  items: [
    {
      id: "a", titulo: "Cruce del día", donde: "Panel de la oficina técnica · tarja del lunes contra terreno", ancho: 860,
      marcas: ["datos de la escena"],
      nota: "Sale de la tarja y los mensajes simulados de la escena, sin inventar filas. Si bodega va en otra tarja, la torre lo aprende y deja de marcarlo.",
      html: () => `
        <section class="cruce">
          <header class="cr-head"><div><b>Tarja del lunes 21 contra lo que llegó de terreno</b><span>11 personas en la tarja · 13 mensajes, fotos y audios del día</span></div>
            <div class="cr-stats"><span class="cr-stat"><b>11</b> calzan</span><span class="cr-stat amber"><b>1</b> fuera de la tarja</span></div></header>
          <div class="cr-dif">
            <span class="cr-ico">${I("alert", 15)}</span>
            <div class="cr-dif-t"><b>Rodrigo Silva no está en la tarja y mandó una foto a las 08:05</b><span>"Llegó la madera para la escalera", desde el acopio · Bodega</span></div>
            <div class="actions"><button class="btn primary sm" type="button">${I("check", 13)}Agregar como presente</button><button class="btn ghost sm" type="button">Va en otra tarja</button></div>
          </div>
          <table class="cr-t">
            <thead><tr><th>Persona</th><th>Tarja</th><th>Lo que llegó hoy</th><th></th></tr></thead>
            <tbody>${CRUCE.map((r) => `<tr class="${r.gris ? "gris" : ""}"><td><b>${esc(r.n)}</b><span>${esc(r.e)}</span></td><td>${codigo(r.c)}</td><td>${esc(r.s)}</td><td><span class="tag green"><i></i>calza</span></td></tr>`).join("")}</tbody>
          </table>
          <footer class="cr-foot">P presente · NJ falta sin justificar · – sin turno. "Sin señal propia" calza porque su capataz mandó señal del frente. Andrés Soto, jefe de obra, no va en la tarja.</footer>
        </section>`,
    },
    {
      id: "b", titulo: "Gente sin frente", donde: "Panel · revisión de mañana, después de aprobar el cambio de la oficina 7", ancho: 470,
      marcas: ["usa D1.c", "tarja simulada"],
      html: () => tarjeta({
        estado: "red", icono: "users", tipo: "Tarja de mañana",
        titulo: "Pedro y Matías salen desde las 8 y la oficina 7 parte a las 14:00",
        donde: "Tabiquería, segunda cara · Oficina 7 · martes 22",
        evidencia: [
          { icono: "table", t: "Tarja del martes 22: Pedro Vidal y Matías Herrera presentes desde las 08:00" },
          { icono: "check", t: "Cambio aprobado por Camila Rojas a las 18:28: la tabiquería entra a las 14:00" },
        ],
        cuerpo: `<div class="dif-kv"><span>Si llegan a las 8</span><b>2 personas sin frente hasta las 14:00</b></div>`,
        propuesta: "Dejar la tarja del martes con Pedro Vidal y Matías Herrera desde las 14:00, como quedó con Tabiques Sur.",
        botones: `<button class="btn primary" type="button">${I("check", 14)}Corregir la tarja</button><button class="btn" type="button">Llegan a las 8</button>`,
      }),
    },
    {
      id: "c", titulo: "Cuadrilla de más, como error", donde: "Panel · cierre del día", ancho: 470,
      marcas: ["variante simulada"],
      html: () => tarjeta({
        estado: "red", icono: "users", tipo: "Diferencia en la cuadrilla",
        titulo: "El reporte de la escalera dice 3 carpinteros y la tarja 2",
        donde: "Revestimiento madera · Escalera · lunes 21",
        evidencia: [
          { icono: "doc", t: "Reporte de Luis Pérez, 17:30: \"3 carpinteros, escalera, todo el día\"" },
          { icono: "table", t: "Tarja del lunes 21: Luis Pérez y Hugo Castro presentes, Iván Torres falta sin justificar" },
        ],
        cuerpo: `<div class="dif-tab"><span>Reporte</span><span>3 × 9 h</span><b>27 HH</b><span>Tarja</span><span>2 × 9 h</span><b>18 HH</b></div><div class="dif-kv"><span>Diferencia</span><b>1 persona · 9 HH</b></div>
          <p class="dif-nota">Iván Torres es de la cuadrilla de Luis y hoy faltó: puede ser un error de copia.</p>`,
        propuesta: "Dejar 18 HH en la escalera, como dice la tarja, y anotar en el reporte que Iván Torres no vino.",
        botones: `<button class="btn primary" type="button">${I("check", 14)}Dejar 18 HH</button><button class="btn" type="button">Vino Iván</button>`,
      }),
    },
    {
      id: "d", titulo: "Pasa lista con un audio", donde: "Teléfono de Luis Pérez y la tarja del panel", ancho: 820,
      marcas: ["simulado"],
      html: () => `
        <div class="lista">
          ${telefono({
            hora: "08:06", contacto: "Torre de control", sub: "Obra Clorinda", alto: 430,
            mensajes: [
              { dia: "Lunes 21" },
              { h: "08:05", yo: true, html: `<div class="w-aud"><span class="w-aud-p">${I("play", 14)}</span><div class="aud-onda">${onda(24, 19)}</div><span class="w-aud-d">0:05</span></div><div class="w-aud-tx">"Estamos el Hugo y yo en la escalera, el Iván no llegó."</div>` },
              { h: "08:06", texto: "Anotado: Luis y Hugo presentes desde las 08:05, Iván sin llegar." },
            ],
          })}
          <div class="lista-arrow">${I("arrowRight", 20)}</div>
          <section class="lista-t">
            <div class="jg-lbl">Tarja del lunes 21 · Carpintería</div>
            <table class="cr-t">
              <tbody>
                <tr class="nuevo"><td><b>Luis Pérez</b></td><td>${codigo("P")}</td><td>desde 08:05</td></tr>
                <tr class="nuevo"><td><b>Hugo Castro</b></td><td>${codigo("P")}</td><td>desde 08:05</td></tr>
                <tr class="nuevo"><td><b>Iván Torres</b></td><td>${codigo("NJ")}</td><td>no llegó</td></tr>
              </tbody>
            </table>
            <p class="dif-nota">${I("mic", 12)} Fuente: audio de Luis Pérez, 08:05. El capataz confirma o corrige al cierre.</p>
          </section>
        </div>`,
    },
    {
      id: "e", titulo: "Cierre de tarja", donde: "Panel de la oficina técnica · 18:30", ancho: 620,
      marcas: ["datos de la escena"],
      html: () => `
        <section class="cierre">
          <header class="ci-head"><div><b>Cierre de tarja</b><span>Lunes 21 y martes 22 · 2 cambios propuestos</span></div><span class="ci-n">20 filas sin cambios</span></header>
          <ol class="ci-list">
            <li><span class="ci-op add">+</span>
              <div><b>Rodrigo Silva · Bodega · lunes 21</b><span class="ci-diff"><s>no estaba</s>${I("arrowRight", 11)}${codigo("P")}</span>
              <span class="ci-src">${I("camera", 12)}Foto de la madera, 08:05</span></div></li>
            <li><span class="ci-op mod">~</span>
              <div><b>Pedro Vidal y Matías Herrera · martes 22</b><span class="ci-diff"><s>${codigo("P")} desde 08:00</s>${I("arrowRight", 11)}${codigo("P")} desde 14:00</span>
              <span class="ci-src">${I("check", 12)}Cambio aprobado por Camila Rojas, 18:28</span></div></li>
          </ol>
          <footer class="ci-foot"><span>Al aprobar, la tarja queda lista para el estado de pago.</span><div class="actions"><button class="btn primary" type="button">${I("check", 14)}Aprobar 2 cambios</button><button class="btn ghost" type="button">Revisar uno por uno</button></div></footer>
        </section>`,
    },
    {
      id: "f", titulo: "Radar que cuenta", donde: "Escalera · sensor LD2450 del kit de Daniel", ancho: 820,
      marcas: ["kit de Daniel", "ilustración", "datos simulados"],
      html: () => `
        <section class="ld">
          <div class="ld-fan">
            <svg viewBox="0 0 240 230" width="240" height="230">
              <defs><radialGradient id="fanG" cx="120" cy="214" r="190" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#22d17a" stop-opacity="0.35"/><stop offset="1" stop-color="#22d17a" stop-opacity="0.02"/></radialGradient></defs>
              <rect x="40" y="18" width="160" height="196" rx="3" class="ld-esc"/>
              ${Array.from({ length: 9 }, (_, i) => `<line x1="40" x2="200" y1="${36 + i * 20}" y2="${36 + i * 20}" class="ld-step"/>`).join("")}
              <path d="M120 214 L14 30 A212 212 0 0 1 226 30 Z" fill="url(#fanG)"/>
              ${[70, 130, 190].map((r) => `<path d="M${120 - r * 0.5} ${214 - r * 0.866} A${r} ${r} 0 0 1 ${120 + r * 0.5} ${214 - r * 0.866}" class="ld-arc"/>`).join("")}
              <rect x="108" y="208" width="24" height="12" rx="3" class="ld-sensor"/>
            </svg>
            <div class="ld-now"><b>0</b><span>personas ahora · 16:10</span></div>
          </div>
          <div class="ld-side">
            <div class="ld-lbl"><span><i class="k-c"></i>Cuenta del radar</span><span><i class="k-t"></i>En la tarja</span></div>
            ${radarConteo()}
            <div class="ld-alert">${I("clock", 14)}<span><b>Escalera vacía de 15:00 a 16:40</b> con 2 carpinteros en la tarja</span></div>
            <p class="ld-priv">${I("eyeoff", 12)} Cuenta puntos en movimiento: no sabe quiénes son ni guarda imágenes.</p>
          </div>
        </section>`,
    },
  ],
};

/* ---------- D6. Los cambios y liberaciones no se avisan ---------- */

const ACUSE_PASOS = [
  { t: "Enviado", h: "18:28", ok: true },
  { t: "Entregado", h: "18:28", ok: true },
  { t: "Leído", h: "esperando", ok: false },
  { t: "Acusado", h: "esperando", ok: false },
];

const PROPAGA = [
  { n: "Jorge Muñoz", por: "Las cajas de derivación van en ese muro", est: "acuso", h: "11:24", txt: "Acusó: \"ok, corro las cajas 10 cm\"" },
  { n: "Pedro Vidal", por: "Cierra la segunda cara de ese tabique", est: "leido", h: "11:31", txt: "Leído, sin acuse" },
  { n: "Marcela Díaz", por: "Pinta la oficina 7 desde el lunes 28", est: "entregado", h: "11:21", txt: "Entregado, sin leer · la llamo a las 13:20" },
];

const D6 = {
  id: "D6",
  titulo: "Los cambios y liberaciones no se avisan",
  cita: "\"No se avisa que se liberaron\" el ART (OT 20:16); \"el estructural lo movió 2 cm y el de aguas no se enteró\" (MH).",
  items: [
    {
      id: "a", titulo: "Liberado, avisado al minuto", donde: "Panel y teléfono de Pedro Vidal · martes 22", ancho: 900,
      marcas: ["simulado"],
      html: () => pair("Panel · tarjeta de 448 px", `<div class="opts-card">${tarjeta({
          estado: "green", icono: "check", tipo: "Frente liberado",
          titulo: "La oficina 7 quedó liberada a las 11:05",
          donde: "Tabiquería, segunda cara · Oficina 7 · mar 22",
          evidencia: [{ icono: "doc", t: "Protocolo de recepción de la canalización, firmado por Paula Fuentes" }],
          acciones: [
            { h: "11:05", t: "Paula Fuentes firmó el protocolo. Cerré la restricción." },
            { h: "11:05", t: "Le avisé a Pedro Vidal que el frente está libre desde ya." },
            { h: "11:07", t: "Pedro respondió \"entramos a las 12\". Avisé a Andrés Soto." },
          ],
        })}</div>`)
        + pair("Teléfono de Pedro Vidal · 390 px", telefono({
          hora: "11:06", contacto: "Torre de control", sub: "Obra Clorinda", alto: 430,
          mensajes: [
            { dia: "Martes 22" },
            { h: "11:05", texto: "Pedro, la oficina 7 quedó liberada: Paula Fuentes firmó la recepción de la canalización a las 11:05. ¿Entran antes de las 14:00?", botones: ["Entramos a las 12", "Seguimos a las 14:00"] },
          ],
        })),
    },
    {
      id: "b", titulo: "ART que no estará", donde: "Panel · revisión del lookahead", ancho: 560,
      marcas: ["usa D1.h", "ART simulado"],
      html: () => tarjeta({
        estado: "red", icono: "alert", tipo: "Restricción que falta",
        titulo: "El retiro de protección de la pasarela es trabajo junto al vacío y no tiene ART",
        donde: "Retiro protección y limpieza pasarela · mié 23 · Sofía Navarro",
        evidencia: [
          { icono: "doc", t: "Plano 2º piso: pasarela con piso de vidrio sobre el vacío de 540 cm" },
          { icono: "table", t: "Restricciones de la partida: solo \"pintura sobre la pasarela terminada\"" },
        ],
        cuerpo: `<table class="lk-t art-t"><thead><tr><th>Restricción</th><th>Se necesita</th><th>Dueño</th></tr></thead><tbody>
          <tr><td><b>Pintura sobre la pasarela terminada</b></td><td>mié 23</td><td>Marcela Díaz <span class="tag green"><i></i>liberada</span></td></tr>
          <tr class="nueva"><td><b>ART de trabajo en altura</b> ${sup("nueva")}</td><td>mar 22, 17:00</td><td>Sofía Navarro <span class="tag amber"><i></i>sugerido</span></td></tr>
        </tbody></table>`,
        propuesta: "Agregar el ART como restricción de la partida, con Sofía Navarro de dueña y plazo el martes a las 17:00.",
        botones: `<button class="btn primary" type="button">${I("check", 14)}Agregar</button><button class="btn" type="button">Otro dueño</button>`,
      }),
    },
    {
      id: "c", titulo: "Acuse con reloj", donde: "Panel · aviso fuera de turno a un subcontrato", ancho: 760,
      marcas: ["simulado"],
      html: () => `
        <section class="acuse">
          <div class="ac-main">
            <div class="jg-lbl">Aviso a Pedro Vidal · Tabiques Sur · WhatsApp</div>
            <p class="ac-msg">"Pedro, mañana la tabiquería de la oficina 7 entra a las 14:00, no a las 8. La canalización queda lista a las 11."</p>
            <ol class="ac-pasos">${ACUSE_PASOS.map((p) => `<li class="${p.ok ? "ok" : ""}"><i>${p.ok ? I("check", 11) : ""}</i><b>${p.t}</b><span>${p.h}</span></li>`).join("")}</ol>
          </div>
          <div class="ac-side">
            <div class="ac-reloj"><svg viewBox="0 0 120 120" width="120" height="120"><circle cx="60" cy="60" r="52" class="r-bg"/><circle cx="60" cy="60" r="52" class="r-fg" stroke-dasharray="${2 * Math.PI * 52}" stroke-dashoffset="${2 * Math.PI * 52 * (1 - 91 / 92)}"/></svg>
              <div><b>1 h 31 min</b><span>para llamar</span></div></div>
            <ol class="ac-esc">
              <li class="now"><time>20:00</time>Si no acusa, llamo a Pedro</li>
              <li><time>07:00</time>Si sigue sin acuse, llamo a Andrés Soto antes de que salga la cuadrilla</li>
            </ol>
          </div>
        </section>`,
    },
    {
      id: "d", titulo: "El cambio llega a todos", donde: "Panel · avisos de la rev B del plano", ancho: 860,
      marcas: ["usa D2.h", "simulado"],
      html: () => `
        <section class="propaga">
          <header class="cr-head"><div><b>ARQ-02 rev B: el tabique norte de la oficina 7 se corre 10 cm</b><span>Llegó a las 11:20 · avisé a las 11:21 a los 3 que trabajan en ese muro</span></div>
            <div class="cr-stats"><span class="cr-stat"><b>1</b> acusó</span><span class="cr-stat amber"><b>2</b> sin acuse</span></div></header>
          <ul class="pr-list">${PROPAGA.map((p) => `
            <li class="${p.est}">
              <div class="pr-thumb">${planoSVG({ pisos: ["of"], colores: { F09: "yellow" }, escala: 6, nombres: false })}</div>
              <div class="pr-who"><b>${esc(p.n)}</b><span>${esc(p.por)}</span></div>
              <div class="pr-est"><span class="pr-dot"></span><span>${esc(p.txt)}</span><time>${esc(p.h)}</time></div>
            </li>`).join("")}
          </ul>
          <footer class="cr-foot">Cada uno recibe el recorte del plano con el cambio marcado, no el PDF entero.</footer>
        </section>`,
    },
    {
      id: "e", titulo: "Folio en borrador", donde: "Panel · tras aprobar el cambio de la oficina 7", ancho: 620,
      marcas: ["borrador", "folio simulado"],
      nota: "Según las bases simuladas de D2.d, la ITO aprueba los cambios por escrito en el libro de obra (Art. 15.3).",
      html: () => `
        <section class="folio">
          <header><span>Libro de obra · Obra Clorinda</span><b>Folio 47</b><span class="tag amber"><i></i>Borrador</span></header>
          <dl class="fo-kv">
            <dt>Fecha</dt><dd>Lunes 21 de diciembre de 2026, 18:30</dd>
            <dt>Asunto</dt><dd>Cambio de horario de la tabiquería de la oficina 7</dd>
          </dl>
          <p class="fo-txt">Por falta de cajas de derivación, la canalización eléctrica de la oficina 7 termina el martes 22 a las 11:00. La tabiquería de Tabiques Sur entra el mismo día a las 14:00, después de la recepción de la canalización por calidad.</p>
          <div class="fo-resp"><span class="chip">${I("chat", 11)}Mensaje de Jorge Muñoz, 16:45</span><span class="chip">${I("phone", 11)}Llamada de 1 min 10 s, 18:20</span><span class="chip">${I("check", 11)}Aprobó Camila Rojas, 18:28</span></div>
          <div class="fo-firmas"><div><span class="fo-linea"></span><b>Andrés Soto</b><span>Jefe de obra · pendiente</span></div><div><span class="fo-linea"></span><b>ITO</b><span>pendiente</span></div></div>
          <footer><button class="btn primary" type="button">${I("send", 13)}Mandar a Andrés para firmar</button><button class="btn ghost" type="button">Editar</button></footer>
        </section>`,
    },
    {
      id: "f", titulo: "Tarjeta ART en el tótem", donde: "Frente de la pasarela · tótem del kit de Daniel", ancho: 780,
      marcas: ["kit de Daniel", "ilustración"],
      html: () => `
        <section class="totem-sc">
          <div class="totem">
            <div class="tt-ring green"></div>
            <div class="tt-screen ok"><b>PASARELA</b><span>ART leído · liberado</span></div>
            <div class="tt-rfid"><div class="tt-card"><b>ART</b><span>Pasarela · mié 23</span></div><span class="tt-wave"></span></div>
            <div class="tt-grill">${"<i></i>".repeat(16)}</div>
          </div>
          <div class="tt-side">
            <div class="jg-lbl">Lo que pasa al apoyar la tarjeta</div>
            <ol class="tt-pasos">
              <li><time>07:52</time>El prevencionista apoya la tarjeta del ART firmado en el tótem.</li>
              <li><time>07:52</time>El anillo pasa de rojo a verde y la restricción se cierra en el panel.</li>
              <li><time>07:52</time>A Sofía Navarro le llega: "Pasarela liberada, el ART está firmado. Pueden entrar."</li>
            </ol>
            <p class="ld-priv tt-priv">${I("eyeoff", 12)} La tarjeta identifica el permiso, nunca a un trabajador: no es control de asistencia.</p>
          </div>
        </section>`,
    },
    {
      id: "g", titulo: "DIAT con reloj de 24 h", donde: "Panel · accidente avisado por audio", ancho: 560,
      marcas: ["simulado", "no validado con la OT"],
      nota: "Plazo de 24 h según el ISL. La DIAT la presenta el empleador del trabajador, aquí Tabiques Sur, a su mutual. La torre arma el borrador y no inventa datos médicos.",
      html: () => `
        <section class="diat">
          <header class="di-head"><div><span class="tipo">${I("alert", 13)}Accidente avisado</span><b>Borrador de DIAT para Tabiques Sur</b></div>
            <div class="di-reloj"><b>23 h 40 min</b><span>vence mié 23, 15:40</span></div></header>
          <div class="di-audio"><span class="aud-play sm">${I("play", 12)}</span><div><b>Audio de Pedro Vidal · mar 22, 16:00 · 0:09</b><q>se cortó la mano el Matías con una placa, hace como 20 minutos. Lo llevamos a la mutual</q></div></div>
          <dl class="aud-kv di-kv">
            <dt>Trabajador</dt><dd>Matías Herrera <span class="aud-src">de la tarja</span></dd>
            <dt>Empleador</dt><dd>Tabiques Sur <span class="aud-src">del directorio</span></dd>
            <dt>Lugar</dt><dd>Oficina 7, 2º piso</dd>
            <dt>Hora</dt><dd>15:40 <span class="aud-src">según el audio, "hace como 20 minutos"</span></dd>
            <dt>Lesión</dt><dd class="vacio">La escribe quien firma</dd>
          </dl>
          <footer class="ci-foot"><span>La envía una persona, nunca la torre.</span><div class="actions"><button class="btn primary sm" type="button">${I("send", 12)}Mandar a Pedro Vidal</button><button class="btn ghost sm" type="button">Descartar</button></div></footer>
        </section>`,
    },
  ],
};

/* ---------- D7. Adicionales que no se cobran ---------- */

// Five working days of the "sala de cambio" change (simulated). Tuesday 8 Dec is a holiday in Chile.
const SALA = [
  { d: "lun 7", p: 8, hh: 72, f: "tarja, 4 fotos" },
  { d: "mar 8", feriado: true },
  { d: "mié 9", p: 12, hh: 108, f: "tarja, 6 fotos, 1 audio" },
  { d: "jue 10", p: 13, hh: 117, f: "tarja, 2 fotos", sin: 9 },
  { d: "vie 11", p: 11, hh: 99, f: "tarja, 5 fotos, 2 audios" },
  { d: "lun 14", p: 10, hh: 90, f: "tarja, 3 fotos" },
];

const FRASES = [
  { h: "lun 21 · 17:40", de: "Marcela Díaz", q: "el dueño pidió otro color después de la primera mano", est: "green", t: "Adicional de 9 HH" },
  { h: "vie 18 · 12:05", de: "Sofía Navarro", q: "limpiamos de nuevo el acceso, pasó gente del mandante con barro", est: "amber", t: "Sin respaldo", sim: true, btn: "Pedir foto" },
  { h: "jue 17 · 16:20", de: "Luis Pérez", q: "hubo que rehacer dos peldaños, cambiaron la altura", est: "amber", t: "Sin abrir", sim: true, btn: "Abrir adicional" },
  { h: "mar 15 · 10:30", de: "Jorge Muñoz", q: "rehicimos la canaleta, la habíamos puesto mal", est: "gris", t: "No es adicional: error propio", sim: true },
];

const D7 = {
  id: "D7",
  titulo: "Adicionales que no se cobran",
  cita: "\"Estamos peleando\" por unas 500 HH sin saber cuánto pedir; \"pasa a cada rato\" (OT 24:39).",
  items: [
    {
      id: "a", titulo: "La carta lista con su reloj", donde: "Panel · al aprobar el posible adicional", ancho: 880,
      marcas: ["usa D2.d", "plazo de bases simuladas"],
      html: () => `
        <div class="carta-sc">
          <section class="folio carta">
            <header><span>Borrador · Carta al mandante</span><span class="tag amber"><i></i>Sin enviar</span></header>
            <p class="fo-txt"><b>Asunto: aviso de trabajo adicional en las puertas del hall</b></p>
            <p class="fo-txt">El lunes 21 de diciembre, después de la primera mano de pintura de las puertas del hall del 2º piso, el mandante pidió otro color. Hubo que lijar de nuevo las puertas: 2 personas de 13:30 a 18:00, <b>9 HH</b>.</p>
            <p class="fo-txt">Avisamos dentro del plazo del Art. 14.2 de las bases y adjuntamos el respaldo.</p>
            <div class="fo-resp"><span class="chip">${I("mic", 11)}Audio de Marcela Díaz, 17:40</span><span class="chip">${I("camera", 11)}Foto de las puertas, 14:20</span><span class="chip">${I("table", 11)}Tarja del lunes 21</span></div>
            <div class="fo-firmas"><div><span class="fo-linea"></span><b>Andrés Soto</b><span>Jefe de obra</span></div></div>
          </section>
          <aside class="plazo">
            <div class="jg-lbl">Plazo de aviso</div>
            <div class="pz-big">${I("clock", 22)}<b>1 día 23 h</b></div>
            <span class="pz-sub">vence el miércoles 23 a las 17:40</span>
            <div class="pz-bar"><span style="width:2%"></span></div>
            <div class="pz-row"><span>lun 17:40</span><span>mié 17:40</span></div>
            <p class="pz-src">${I("doc", 12)} 2 días hábiles desde el hecho · Art. 14.2, p. 37</p>
            <button class="btn primary" type="button">${I("send", 13)}Mandar a Andrés para firmar</button>
          </aside>
        </div>`,
    },
    {
      id: "b", titulo: "Las 500 HH reconstruidas", donde: "Panel · respaldo de un adicional en disputa", ancho: 860,
      marcas: ["datos simulados"],
      nota: "La cita habla de unas 500 HH en disputa. Aquí la torre arma una cifra de ese tamaño para un caso inventado: la sala de cambio en contenedores.",
      html: () => {
        const max = 117;
        return `
        <section class="sala">
          <header class="cr-head"><div><b>Sala de cambio en contenedores · 486 HH reconstruidas</b><span>5 días hábiles, del lunes 7 al lunes 14 de diciembre · cada día con su fuente</span></div>
            <div class="cr-stats"><span class="cr-stat"><b>477</b> HH con respaldo</span><span class="cr-stat amber"><b>9</b> HH sin respaldo</span></div></header>
          <ol class="sala-list">${SALA.map((r) => r.feriado ? `<li class="feriado"><time>${r.d}</time><span>Feriado</span></li>` : `
            <li class="${r.sin ? "sin" : ""}"><time>${r.d}</time>
              <div class="sala-bar"><span style="width:${(r.hh / max) * 100}%"></span>${r.sin ? `<span class="sala-sin" style="width:${(r.sin / max) * 100}%"></span>` : ""}</div>
              <b>${r.hh} HH</b><span class="sala-p">${r.p} × 9 h</span><span class="sala-f">${esc(r.f)}${r.sin ? ` · <em>1 persona sin foto ese día</em>` : ""}</span></li>`).join("")}
          </ol>
          <footer class="cr-foot">Las 9 HH sin respaldo quedan fuera de la carta hasta tener una foto o un audio de ese día.</footer>
        </section>`;
      },
    },
    {
      id: "c", titulo: "Lo que suena a adicional", donde: "Panel · resumen del chat de la semana", ancho: 820,
      marcas: ["3 frases simuladas"],
      html: () => `
        <section class="frases">
          <header class="cr-head"><div><b>En los últimos 7 días, 4 frases del grupo suenan a cobro</b><span>"el dueño pidió", "hubo que rehacer", "de nuevo": la torre las junta y decide cuál es adicional</span></div></header>
          <ul class="fr-list">${FRASES.map((f) => `
            <li class="${f.est}"><div class="fr-who"><b>${esc(f.de)}</b><span>${esc(f.h)}</span></div>
              <q>${esc(f.q)}</q>
              <div class="fr-est"><span class="tag ${f.est === "gris" ? "" : f.est}"><i></i>${esc(f.t)}</span>${f.btn ? `<button class="btn sm" type="button">${esc(f.btn)}</button>` : ""}</div></li>`).join("")}
          </ul>
        </section>`,
    },
    {
      id: "d", titulo: "Equipo parado con causa", donde: "Panel · registro de equipos arrendados", ancho: 470,
      marcas: ["simulado"],
      html: () => tarjeta({
        estado: "red", icono: "clock", tipo: "Equipo parado",
        titulo: "La plataforma del hall estuvo 4,5 h sin uso mientras se lijaban las puertas",
        donde: "Plataforma tijera arrendada · Hall 2º piso · lunes 21",
        evidencia: [
          { icono: "table", t: "Registro del equipo: sin movimiento de 13:30 a 18:00" },
          { icono: "mic", t: "Audio de Marcela Díaz, 17:40: lijado por el cambio de color" },
        ],
        cuerpo: `<div class="dif-kv"><span>Equipo sin uso por el cambio</span><b>4,5 h de plataforma</b></div>`,
        propuesta: "Sumar las 4,5 h de plataforma al adicional del cambio de color, en la misma carta.",
        botones: `<button class="btn primary" type="button">${I("check", 14)}Sumar al adicional</button><button class="btn" type="button">Era otra cosa</button>`,
      }),
    },
    {
      id: "e", titulo: "F30-1 antes del pago", donde: "Panel · subcontratos", ancho: 470,
      marcas: ["simulado", "no validado con la OT"],
      nota: "Ley 20.123: la empresa principal puede retener el pago al subcontrato que no acredita sus obligaciones laborales (DT). Hay que hablarlo antes con la persona: es más de administración de contrato que de oficina técnica.",
      html: () => tarjeta({
        estado: "amber", icono: "doc", tipo: "Documento que falta",
        titulo: "El estado de pago de Tabiques Sur es el lunes 28 y falta su F30‑1 de diciembre",
        donde: "Subcontratos · Tabiques Sur · estado de pago de diciembre",
        evidencia: [
          { icono: "doc", t: "Carpeta de Tabiques Sur: F30-1 de noviembre, el de diciembre no está" },
          { icono: "users", t: "Directorio: Tabiques Sur no tiene contacto de administración, solo Pedro Vidal" },
        ],
        acciones: [{ h: "18:30", t: "Le pedí a Pedro Vidal el contacto de administración de Tabiques Sur." }],
        espera: "Esperando a Pedro; vuelvo a preguntar el miércoles",
      }),
    },
    {
      id: "f", titulo: "El jurado es el jefe de obra", donde: "Celular de un jurado · cierre de la demo", ancho: 406,
      marcas: ["en vivo con el jurado"],
      html: () => `
        <div class="ph pwa" style="height:620px">
          <div class="ph-band">App de la demo · Torre de control</div>
          <div class="pwa-top"><span class="ph-ava sm">${I("tower", 18)}</span><div><b>Aprueba el adicional</b><span>Obra Clorinda · jefe de obra invitado</span></div></div>
          <div class="ju-body">
            <span class="tag amber"><i></i>Posible adicional</span>
            <b class="ju-hh">9 HH</b>
            <p class="ju-t">Lijar de nuevo las puertas del hall porque el mandante pidió otro color.</p>
            <div class="ju-ev"><span class="chip">${I("mic", 11)}Audio 0:18</span><span class="chip">${I("camera", 11)}Foto 14:20</span><span class="chip">${I("table", 11)}Tarja</span></div>
            <div class="ju-reloj">${I("clock", 14)}Quedan 1 día 23 h para avisar</div>
            <a class="ju-btn" href="#">${I("check", 22)}Aprobar y mandar la carta</a>
            <a class="ju-no" href="#">No es adicional</a>
          </div>
        </div>`,
    },
  ],
};

window.DOLORES = { D1, D2, D3, D4, D5, D6, D7 };

/* ---------- Page ---------- */

function render() {
  const d = new URLSearchParams(location.search).get("d") || "D1";
  const dolor = window.DOLORES[d] || D1;
  document.title = `${dolor.id} · Propuestas en la UI · Torre de control`;
  document.getElementById("dolor").innerHTML = `
    <span class="c-id">${esc(dolor.id)}</span><div><h1>${esc(dolor.titulo)}</h1><p>${esc(dolor.cita)}</p></div>`;
  document.getElementById("lista").innerHTML = dolor.items.map((it, i) => `
    ${it.bloque && it.bloque !== dolor.items[i - 1]?.bloque ? `<h2 class="bloque">${esc(it.bloque)}</h2>` : ""}
    <section class="frame" id="${dolor.id}-${it.id}" data-id="${dolor.id}-${it.id}" style="width:${Math.max(it.ancho + 46, 640)}px">
      <div class="f-label">
        <span class="f-id">${dolor.id}.${it.id}</span>
        <div class="f-t"><b>${esc(it.titulo)}</b><span>${esc(it.donde)}</span></div>
        <div class="f-marks">${(it.marcas || []).map((m) => sup(m)).join("")}<span class="f-prop">Propuesta</span></div>
      </div>
      ${it.nota ? `<p class="f-nota">${esc(it.nota)}</p>` : ""}
      <div class="f-stage"><div class="f-comp" style="width:${it.ancho}px">${it.html()}</div></div>
    </section>`).join("");
  document.querySelectorAll(".dom").forEach(flechas);
}

// Draws the dependency arrows of the dominó Gantt from bar ends to the next bar starts.
function flechas(dom) {
  const body = dom.querySelector(".g-body");
  const svg = dom.querySelector(".dom-arrows");
  const r0 = body.getBoundingClientRect();
  svg.setAttribute("viewBox", `0 0 ${r0.width} ${r0.height}`);
  const barras = [...dom.querySelectorAll(".dom-row:not(.nada) .g-bar.plan")];
  let html = `<defs><marker id="pt" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c4320a"/></marker></defs>`;
  for (let i = 0; i < barras.length - 1; i++) {
    const a = barras[i].getBoundingClientRect();
    const b = barras[i + 1].getBoundingClientRect();
    const x1 = a.right - r0.left, y1 = a.top + a.height / 2 - r0.top;
    const x2 = b.left - r0.left, y2 = b.top + b.height / 2 - r0.top;
    // Next bar starts further right: elbow into its left end. Starts at the same place: drop onto its top.
    const d = x2 > x1 + 20 ? `M${x1} ${y1} H${x1 + 10} V${y2} H${x2 - 3}` : `M${x1 - 10} ${a.bottom - r0.top} V${b.top - r0.top - 3}`;
    html += `<path d="${d}" fill="none" stroke="#c4320a" stroke-width="1.8" stroke-dasharray="4 3" marker-end="url(#pt)"/>`;
  }
  svg.innerHTML = html;
}

render();
