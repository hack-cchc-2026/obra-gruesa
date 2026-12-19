// /manana: tomorrow's compromisos en riesgo, one card at a time.
(async function () {
  const { esc, byId, hour, TZ } = Live;
  const app = document.getElementById("app");
  const live = await Live.connect();

  const SEV = {
    1: { cls: "s1", label: "Urgente" },
    2: { cls: "s2", label: "Importante" },
    3: { cls: "s3", label: "Revisar" },
  };
  const STATUS = { en_riesgo: "Compromiso en riesgo", confirmar: "Por confirmar", depende: "Depende de otra" };
  const REASON = {
    restriccion_pendiente: { label: "Restricción pendiente", icon: "flag" },
    frente_no_listo: { label: "Frente no listo", icon: "alert" },
    cuadrilla_incompleta: { label: "Cuadrilla incompleta", icon: "users" },
    sin_reporte: { label: "Sin reporte hoy", icon: "clock" },
    acceso_bloqueado: { label: "Acceso bloqueado", icon: "stairs" },
  };
  const KIND = { foto: "camera", mensaje: "chat", tarja: "table", restriccion: "flag", programa: "calendar" };
  const TARJA = {
    P: "Presente", L: "Licencia", NJ: "No justificado", TR: "Trasladado", CAP: "Capacitación",
    ST: "Sin turno", D: "Descanso", "-": "No programado",
  };
  const CLOSED = { whatsapp_enviado: "WhatsApp enviado", descartada: "Descartada", resuelta: "Resuelta" };

  const ui = { i: Math.max(0, Number(location.hash.slice(1)) - 1 || 0), open: false, mode: null, drafts: {}, busy: null, stamp: null, dir: 0, animate: true };

  // ---------- data ----------
  const S = () => live.state;
  const tomorrow = (s) => s.meta.audit?.tomorrow || s.meta.tomorrow;
  const cardsOf = (s) => s.findings.filter((f) => f.date === tomorrow(s));
  const deckOf = (s) => cardsOf(s).filter((c) => c.status === "en_riesgo" || c.status === "confirmar");
  const itemOf = (s, id) => byId(s.program_items, id) || byId(s.program_reference, id);
  const actorOf = (s, id) => byId(s.actors, id);
  const commitmentOf = (s, card) => byId(s.commitments, card.commitment_id);
  const first = (name) => String(name || "").split(" ")[0];
  const short = (name) => String(name || "").replace(/\s*\(.*\)\s*/, "").trim();
  const initials = (name) => String(name || "?").split(" ").map((w) => w[0]).slice(0, 2).join("");
  const roleOf = (a) => (a ? [a.role_label, a.specialty && a.role === "capataz" ? a.specialty.toLowerCase() : null].filter(Boolean).join(" de ") : "");
  const question = (text) => {
    const q = (String(text || "").match(/¿[^?]*\?/) || [""])[0];
    return q && q[0] + q[1].toUpperCase() + q.slice(2);
  };

  function dependentsOf(s, card) {
    const below = cardsOf(s).filter((c) => c.blocked_by === card.id).map((c) => ({ card: c, badge: "depende" }));
    const refs = new Set(card.reasons.filter((r) => r.type === "acceso_bloqueado").flatMap((r) => r.refs || []));
    const deck = deckOf(s);
    const alsoAtRisk = deck.filter((c) => c.id !== card.id && refs.has(c.item_id))
      .map((c) => ({ card: c, badge: `carta ${deck.indexOf(c) + 1}`, goto: deck.indexOf(c) }));
    return [...below, ...alsoAtRisk];
  }

  function when(s, card) {
    const k = commitmentOf(s, card);
    const item = itemOf(s, card.item_id);
    const foreman = actorOf(s, item?.foreman_id);
    const crew = k?.people ?? k?.crew_size ?? item?.crew_size;
    return [k?.start_time && `mañana ${k.start_time}`, foreman?.name, crew ? `${crew} ${crew === 1 ? "persona" : "personas"}` : null]
      .filter(Boolean).join(" · ");
  }

  function refLabel(s, ref) {
    if (ref === "tarja") return "Tarja de mañana";
    const msg = byId(s.messages, ref);
    if (msg) return `Mensaje de ${first(actorOf(s, msg.from_id)?.name) || "terreno"}, ${hour(msg.at)}`;
    const item = itemOf(s, ref);
    if (item) return short(item.name);
    const c = byId(s.constraints, ref);
    if (c) return c.description;
    const w = byId(s.workers, ref);
    if (w) return `${w.name}: ${(TARJA[w.days?.[tomorrow(s)]] || "sin tarja").toLowerCase()}`;
    const k = byId(s.commitments, ref);
    if (k) return `Compromiso de las ${k.start_time}`;
    return null;
  }

  function crewOf(s, card) {
    const item = itemOf(s, card.item_id);
    if (!item) return [];
    return s.workers.filter((w) => w.foreman_id === item.foreman_id && w.specialty === item.specialty)
      .map((w) => ({ name: w.name, code: w.days?.[tomorrow(s)] || "-" }));
  }

  function headDate(s) {
    const d = new Date(`${tomorrow(s)}T15:00:00Z`);
    const f = new Intl.DateTimeFormat("es-CL", { timeZone: TZ, weekday: "long", day: "numeric" }).formatToParts(d);
    const part = (t) => f.find((p) => p.type === t)?.value;
    return `Mañana, ${part("weekday")} ${part("day")}`;
  }

  // ---------- pieces ----------
  const I = (name, size, extra) => Icon(name, size, extra);

  function dotParts(text) {
    const [head, ...rest] = String(text || "").split(" · ");
    return { head, rest: rest.join(" · ") };
  }

  function faceEvidence(s, card) {
    const ev = card.face_evidence;
    if (!ev) return "";
    if (ev.photo) {
      return `<figure class="ev-photo"><img src="/media/fotos/${encodeURIComponent(ev.photo)}" alt="${esc(ev.text)}">
        <figcaption>${esc(ev.text)}</figcaption></figure>`;
    }
    if (ev.kind === "mensaje") {
      const msg = byId(s.messages, ev.ref);
      const author = actorOf(s, msg?.from_id);
      const quote = (ev.text.match(/"(.+)"/) || [])[1] || msg?.text || ev.text;
      return `<div class="ev-msg">
        <span class="ev-ava">${esc(initials(author?.name))}</span>
        <div class="ev-bubble">
          <div class="ev-who"><b>${esc(author?.name || "Mensaje de terreno")}</b>${msg ? `<span>hoy ${esc(hour(msg.at))}</span>` : ""}</div>
          <p>“${esc(quote)}”</p>
          ${msg?.photo ? `<img src="/media/fotos/${encodeURIComponent(msg.photo)}" alt="">` : ""}
          <span class="ev-src">${I("chat", 14)} Grupo de WhatsApp de la obra</span>
        </div>
      </div>`;
    }
    if (ev.kind === "tarja") {
      const crew = crewOf(s, card);
      if (crew.length) {
        const here = crew.filter((w) => w.code === "P").length;
        return `<div class="ev-tarja">
          <div class="ev-tarja-n"><b>${here} de ${crew.length}</b><span>llega mañana</span></div>
          <ul>${crew.map((w) => `<li class="${w.code === "P" ? "ok" : "no"}">
            <span class="ev-ava sm">${esc(initials(w.name))}</span>
            <b>${esc(w.name)}</b><em>${esc(TARJA[w.code] || w.code)}</em></li>`).join("")}</ul>
          <span class="ev-src">${I("table", 14)} Tarja de mañana</span>
        </div>`;
      }
    }
    if (ev.kind === "restriccion") {
      const c = byId(s.constraints, ev.ref);
      if (c) {
        const owner = actorOf(s, c.owner_id);
        return `<div class="ev-block red">
          <span class="ev-icon">${I("flag", 26)}</span>
          <div><b>${esc(c.description)}</b><span>${esc(c.status === "pendiente" ? "pendiente" : "liberada")}${owner ? ` · ${esc(owner.name)}` : ""}</span></div>
        </div>`;
      }
    }
    const { head, rest } = dotParts(ev.text);
    return `<div class="ev-block ${ev.kind === "programa" ? "amber" : "red"}">
      <span class="ev-icon">${I(KIND[ev.kind] || "doc", 26)}</span>
      <div><b>${esc(head)}</b>${rest ? `<span>${esc(rest)}</span>` : ""}</div>
    </div>`;
  }

  function actionButton(s, card) {
    const a = card.action;
    if (!a) return "";
    const to = actorOf(s, a.to_id);
    if (card.state === "whatsapp_enviado") {
      return `<div class="done ok">${I("checks", 22)}<span><b>WhatsApp enviado a ${esc(first(to?.name))}</b>
        <em>Queda en su chat. Nada más sale sin tu toque.</em></span>
        <a class="done-link" href="/wsp/${encodeURIComponent(a.to_id)}" target="_blank" rel="noopener">Ver el chat</a></div>`;
    }
    if (card.state === "descartada" || card.state === "resuelta") {
      const note = card.decision?.note;
      return `<div class="done ${card.state === "resuelta" ? "ok" : "off"}">${I(card.state === "resuelta" ? "check" : "x", 22)}
        <span><b>${CLOSED[card.state]}</b>${note ? `<em>${esc(note)}</em>` : ""}</span></div>`;
    }
    const q = question(a.text);
    return `<button class="go" data-act="send" ${ui.busy === card.id ? "disabled" : ""}>
      <span class="go-ico">${I("chat", 24)}</span>
      <span class="go-t"><b>${esc(a.label)}</b>${q ? `<em>${esc(q)}</em>` : ""}</span>
      <span class="go-send">${I("send", 20)}</span>
    </button>`;
  }

  function chain(s, card) {
    const deps = dependentsOf(s, card);
    if (!deps.length) return "";
    const item = itemOf(s, card.item_id);
    const front = byId(s.fronts, card.front_id);
    return `<section class="sec">
      <h3>Si no parte, se frenan</h3>
      <div class="chain">
        <div class="node ${SEV[card.severity]?.cls || "s3"}">
          ${I("alert", 20)}
          <div><b>${esc(short(item?.name) || card.title)}</b><span>${esc(when(s, card))}</span></div>
        </div>
        <div class="link"><span>${esc(front ? `${front.name.toLowerCase()}, única subida` : "bloquea el paso")}</span>${I("arrowRight", 20, "h")}${I("arrowDown", 20, "v")}</div>
        <ul class="deps">${deps.map(({ card: d, badge, goto }) => {
          const di = itemOf(s, d.item_id);
          const df = byId(s.fronts, d.front_id);
          return `<li ${goto != null ? `data-goto="${goto}" class="link-card"` : ""}>
            <div><b>${esc(short(di?.name) || d.title)}</b><span>${esc([when(s, d), df?.name].filter(Boolean).join(" · "))}</span></div>
            <em class="${badge === "depende" ? "" : "risk"}">${esc(badge)}</em></li>`;
        }).join("")}</ul>
      </div>
    </section>`;
  }

  function reasons(s, card) {
    return `<section class="sec"><h3>Por qué</h3><ul class="why">${card.reasons.map((r) => {
      const meta = REASON[r.type] || { label: r.type, icon: "alert" };
      const refs = (r.refs || []).map((ref) => refLabel(s, ref)).filter(Boolean);
      return `<li><span class="why-ico">${I(meta.icon, 18)}</span><div>
        <span class="why-type">${esc(meta.label)}</span><b>${esc(r.text)}</b>
        ${refs.length ? `<div class="refs">${refs.map((t) => `<span>${esc(t)}</span>`).join("")}</div>` : ""}
      </div></li>`;
    }).join("")}</ul></section>`;
  }

  function options(s, card) {
    const pending = card.state === "pendiente" && card.action;
    const to = actorOf(s, card.action?.to_id);
    const opts = card.options.map((o, n) => `<div class="opt ${o.recommended ? "rec" : ""}">
      <div class="opt-h"><span class="opt-n">${n + 1}</span>${o.recommended ? `<span class="opt-rec">Recomendada</span>` : ""}</div>
      <b>${esc(o.text)}</b>
      <span class="pro">${I("check", 16)}${esc(o.pro)}</span>
      <span class="con">${I("x", 16)}${esc(o.contra)}</span>
    </div>`).join("");
    const other = pending ? `<div class="opt other">
      <div class="opt-h"><span class="opt-n">${card.options.length + 1}</span></div>
      <b>Otra opción</b>
      <label class="sr" for="draft-${esc(card.id)}">Escribe tu mensaje a ${esc(to?.name)}</label>
      <textarea id="draft-${esc(card.id)}" data-field="draft" rows="3" placeholder="Escribe el mensaje para ${esc(first(to?.name))}">${esc(ui.drafts[card.id] || "")}</textarea>
      <button class="btn dark" data-act="other" ${ui.busy === card.id ? "disabled" : ""}>${I("send", 16)}<b>Enviar a ${esc(first(to?.name))}</b></button>
    </div>` : "";
    if (!opts && !other) return "";
    return `<section class="sec"><h3>Opciones</h3><div class="opts">${opts}${other}</div></section>`;
  }

  function message(s, card) {
    if (!card.action || card.state !== "pendiente") return "";
    const to = actorOf(s, card.action.to_id);
    return `<section class="sec"><h3>El mensaje que se envía</h3>
      <div class="wa"><div class="wa-to">${I("chat", 14)} A ${esc(to?.name)}${roleOf(to) ? `, ${esc(roleOf(to).toLowerCase())}` : ""}</div>
      <p class="wa-b">${esc(card.action.text)}</p></div></section>`;
  }

  function evidence(s, card) {
    if (!card.evidence.length) return "";
    return `<section class="sec"><h3>Evidencia</h3><ul class="evl">${card.evidence.map((e) => `<li>
      ${e.photo ? `<img src="/media/fotos/${encodeURIComponent(e.photo)}" alt="">` : `<span class="evl-ico">${I(KIND[e.kind] || "doc", 18)}</span>`}
      <span>${esc(e.text)}</span></li>`).join("")}</ul></section>`;
  }

  function historyList(card) {
    if (!card.history.length) return "";
    return `<section class="sec"><h3>Lo que pasó</h3><ul class="hist">${card.history.map((h) =>
      `<li><time>${esc(hour(h.at))}</time><span>${esc(h.text)}</span></li>`).join("")}</ul></section>`;
  }

  function closeBox(card) {
    if (card.state !== "pendiente") return "";
    if (ui.mode === "descartar" || ui.mode === "resuelta") {
      const disc = ui.mode === "descartar";
      return `<div class="closebox">
        <label for="note-${esc(card.id)}"><b>${disc ? "¿Por qué la descartas?" : "¿Cómo se resolvió?"}</b> ${disc ? "" : "<span>(opcional)</span>"}</label>
        <textarea id="note-${esc(card.id)}" data-field="note" rows="2" placeholder="${disc ? "Ej.: Jorge ya mandó la foto por el grupo" : "Ej.: Paula firma a las 07:30"}">${esc(ui.drafts[`note-${card.id}`] || "")}</textarea>
        <div class="row"><button class="btn" data-act="cancel">Volver</button>
        <button class="btn dark" data-act="confirm-close">${disc ? "Descartar" : "Marcar resuelta"}</button></div>
      </div>`;
    }
    return "";
  }

  function more(s, card) {
    if (!ui.open) return `<button class="more" data-act="open" aria-expanded="false">Ver más ${I("arrowDown", 16)}</button>`;
    return `<div class="vm">
      ${message(s, card)}${reasons(s, card)}${chain(s, card)}${options(s, card)}${evidence(s, card)}${historyList(card)}
      ${closeBox(card)}
      <div class="vm-foot">
        ${card.state === "pendiente" && !ui.mode ? `<button class="btn" data-act="mode" data-mode="descartar">${I("x", 16)}<b>Descartar</b></button>
        <button class="btn" data-act="mode" data-mode="resuelta">${I("check", 16)}<b>Ya está resuelta</b></button>` : ""}
        <button class="more" data-act="close" aria-expanded="true">Ver menos</button>
      </div>
    </div>`;
  }

  function cardHtml(s, card, n, total) {
    const sev = SEV[card.severity] || SEV[3];
    const item = itemOf(s, card.item_id);
    const stamp = ui.stamp === card.id ? `<div class="stamp">${I("chat", 18)} WhatsApp enviado</div>` : "";
    const closed = card.state !== "pendiente";
    return `<article class="card ${sev.cls} ${ui.open ? "open" : ""} ${closed ? "closed" : ""} ${ui.animate ? (ui.dir < 0 ? "in-l" : "in-r") : ""}" data-id="${esc(card.id)}">
      ${stamp}
      <div class="card-top">
        <span class="pill">${esc(STATUS[card.status] || card.status)}</span>
        <span class="sev">${esc(sev.label)}</span>
        <span class="count">${n + 1} de ${total}</span>
      </div>
      <h2 class="title">${esc(card.title)}</h2>
      <p class="when">${esc([short(item?.name), when(s, card)].filter(Boolean).join(" · "))}</p>
      ${faceEvidence(s, card)}
      ${actionButton(s, card)}
      ${more(s, card)}
    </article>`;
  }

  function summaryHtml(s, deck) {
    const sent = deck.filter((c) => c.state === "whatsapp_enviado").length;
    const open = deck.filter((c) => c.state === "pendiente").length;
    return `<article class="card summary ${ui.animate ? "in-r" : ""}">
      <h2 class="title">${open ? `Te ${open === 1 ? "queda 1 compromiso" : `quedan ${open} compromisos`} por revisar` : "Revisaste los compromisos de mañana"}</h2>
      <p class="when">${sent} ${sent === 1 ? "WhatsApp enviado" : "WhatsApp enviados"}. Las respuestas llegan a esta pantalla.</p>
      <ul class="sum">${deck.map((c, n) => `<li data-goto="${n}" class="${c.state === "pendiente" ? "" : c.state === "descartada" ? "off" : "ok"}">
        <span class="step-n">${c.state === "pendiente" ? n + 1 : I(c.state === "descartada" ? "x" : "check", 14)}</span>
        <b>${esc(c.title)}</b><em>${esc(c.state === "pendiente" ? "por revisar" : CLOSED[c.state].toLowerCase())}</em></li>`).join("")}</ul>
      <button class="btn" data-act="audit">${I("clock", 16)}<b>Revisar mañana de nuevo</b></button>
    </article>`;
  }

  function header(s) {
    const all = cardsOf(s);
    const count = (st) => all.filter((c) => c.status === st).length;
    const ran = s.meta.audit?.ran_at;
    return `<div class="head">
      <div class="head-t">
        <h1>${esc(headDate(s))}</h1>
        <p>Programa, restricciones y tarja${ran ? `, revisados a las ${esc(hour(ran))}` : ""}</p>
        ${s.meta.audit?.simulado ? `<span class="tag warn">Cartas de ejemplo hechas a mano</span>` : ""}
      </div>
      <div class="stats">
        <span class="stat red"><b>${count("en_riesgo")}</b> en riesgo</span>
        <span class="stat amber ${count("confirmar") ? "" : "zero"}"><b>${count("confirmar")}</b> por confirmar</span>
        <span class="stat gray"><b>${count("depende")}</b> dependen</span>
      </div>
    </div>`;
  }

  function steps(s, deck) {
    return `<ol class="steps" aria-label="Compromisos de mañana">${deck.map((c, n) => {
      const st = c.state === "pendiente" ? "" : c.state === "descartada" ? "off" : "ok";
      const item = itemOf(s, c.item_id);
      return `<li class="${SEV[c.severity]?.cls || "s3"} ${st} ${n === ui.i ? "now" : ""}">
        <button data-goto="${n}" aria-label="Carta ${n + 1}: ${esc(short(item?.name) || c.title)}">
          <span class="step-n">${st ? I(st === "off" ? "x" : "check", 14) : n + 1}</span>
          <span class="step-t">${esc(short(item?.name) || c.title)}</span>
        </button></li>`;
    }).join("")}</ol>`;
  }

  // ---------- render ----------
  function render() {
    const s = S();
    renderBar(s);
    const deck = deckOf(s);
    if (!deck.length) {
      app.innerHTML = `<section class="panel empty">${header(s)}<div class="start">
        <h2>¿Qué compromisos de mañana están en riesgo?</h2>
        <p>Cruza el programa con las restricciones, la tarja y lo que llegó hoy del terreno.</p>
        <button class="go start-btn" data-act="audit"><span class="go-ico">${I("clock", 24)}</span><span class="go-t"><b>Revisar mañana</b></span></button>
      </div></section>`;
      return;
    }
    ui.i = Math.min(ui.i, deck.length);
    const focus = rememberFocus();
    const body = ui.i < deck.length ? cardHtml(s, deck[ui.i], ui.i, deck.length) : summaryHtml(s, deck);
    app.innerHTML = `<section class="panel">
      ${header(s)}
      ${steps(s, deck)}
      <div class="stage ${ui.open ? "wide" : ""}">
        <button class="nav prev" data-act="prev" aria-label="Carta anterior" ${ui.i === 0 ? "disabled" : ""}>${I("arrowLeft", 22)}</button>
        <div class="slot">${body}</div>
        <button class="nav next" data-act="next" aria-label="Carta siguiente" ${ui.i >= deck.length ? "disabled" : ""}>${I("arrowRight", 22)}</button>
      </div>
      <p class="hint">Usa ← → o desliza la carta para pasar a la siguiente</p>
    </section>`;
    ui.animate = false;
    restoreFocus(focus);
  }

  function renderBar(s) {
    document.getElementById("logo").innerHTML = I("tower", 18);
    document.getElementById("obra").textContent = s.meta.obra?.name || "Obra sin nombre";
    document.getElementById("obra-sub").textContent = "Revisa mañana antes de comprometer";
    const now = s.meta.now ? `Escena simulada · ${new Intl.DateTimeFormat("es-CL", { timeZone: TZ, weekday: "short", day: "numeric" }).format(new Date(s.meta.now))}, ${hour(s.meta.now)}` : "";
    document.getElementById("tags").innerHTML = now ? `<span class="tag">${esc(now)}</span>` : "";
  }

  function rememberFocus() {
    const el = document.activeElement;
    if (!el || !el.dataset?.field) return null;
    return { id: el.id, start: el.selectionStart, end: el.selectionEnd };
  }
  function restoreFocus(f) {
    if (!f) return;
    const el = document.getElementById(f.id);
    if (el) { el.focus(); el.setSelectionRange(f.start, f.end); }
  }

  // ---------- actions ----------
  function go(i) {
    const deck = deckOf(S());
    const next = Math.max(0, Math.min(i, deck.length));
    if (next === ui.i) return;
    ui.dir = next > ui.i ? 1 : -1;
    ui.i = next;
    ui.open = false;
    ui.mode = null;
    ui.animate = true;
    history.replaceState(null, "", `#${ui.i + 1}`);
    render();
  }

  function nextPending(from) {
    const deck = deckOf(S());
    for (let k = from + 1; k < deck.length; k++) if (deck[k].state === "pendiente") return k;
    return deck.length;
  }

  const toast = (text) => {
    const t = document.getElementById("toast");
    t.textContent = text;
    t.hidden = false;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => { t.hidden = true; }, 4000);
  };

  async function call(path, body) {
    const res = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body || {}) });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "No se pudo guardar");
    return json;
  }

  async function send(card, text) {
    ui.busy = card.id;
    render();
    try {
      await call(`/api/findings/${encodeURIComponent(card.id)}/action`, text ? { text } : {});
      delete ui.drafts[card.id];
      ui.busy = null;
      ui.stamp = card.id;
      ui.open = false;
      render();
      const at = ui.i;
      setTimeout(() => { ui.stamp = null; if (ui.i === at) go(nextPending(at)); else render(); }, 1300);
    } catch (err) {
      ui.busy = null;
      render();
      toast(err.message);
    }
  }

  async function closeCard(card) {
    const note = (ui.drafts[`note-${card.id}`] || "").trim();
    try {
      await call(`/api/findings/${encodeURIComponent(card.id)}/decision`, { verdict: ui.mode === "descartar" ? "descartada" : "resuelta", note });
      delete ui.drafts[`note-${card.id}`];
      ui.mode = null;
      const at = ui.i;
      go(nextPending(at));
    } catch (err) {
      toast(err.message);
    }
  }

  app.addEventListener("input", (e) => {
    const card = e.target.closest(".card");
    if (!card) return;
    if (e.target.dataset.field === "draft") ui.drafts[card.dataset.id] = e.target.value;
    if (e.target.dataset.field === "note") ui.drafts[`note-${card.dataset.id}`] = e.target.value;
  });

  app.addEventListener("click", async (e) => {
    const target = e.target.closest("[data-act], [data-goto]");
    if (!target || target.disabled) return;
    if (target.dataset.goto != null && !target.dataset.act) return go(Number(target.dataset.goto));
    const deck = deckOf(S());
    const card = deck[ui.i];
    switch (target.dataset.act) {
      case "prev": return go(ui.i - 1);
      case "next": return go(ui.i + 1);
      case "open": ui.open = true; return render();
      case "close": ui.open = false; ui.mode = null; return render();
      case "send": return send(card);
      case "other": {
        const text = (ui.drafts[card.id] || "").trim();
        if (!text) { toast("Escribe el mensaje antes de enviarlo"); return document.getElementById(`draft-${card.id}`)?.focus(); }
        return send(card, text);
      }
      case "mode": ui.mode = target.dataset.mode; render(); return document.getElementById(`note-${card.id}`)?.focus();
      case "cancel": ui.mode = null; return render();
      case "confirm-close": return closeCard(card);
      case "audit":
        try { await call("/api/audit"); ui.i = 0; ui.open = false; ui.animate = true; history.replaceState(null, "", "#1"); } catch (err) { toast(err.message); }
        return render();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.target.closest("textarea, input") || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "ArrowRight") go(ui.i + 1);
    if (e.key === "ArrowLeft") go(ui.i - 1);
  });

  // Swipe: drag the card sideways past the threshold to change card.
  let drag = null;
  app.addEventListener("pointerdown", (e) => {
    const card = e.target.closest(".card");
    if (!card || e.target.closest("button, a, textarea, input, label") || e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, el: card, dx: 0, active: false };
  });
  window.addEventListener("pointermove", (e) => {
    if (!drag) return;
    drag.dx = e.clientX - drag.x;
    if (!drag.active && Math.abs(drag.dx) > 12 && Math.abs(drag.dx) > Math.abs(e.clientY - drag.y)) drag.active = true;
    if (drag.active) drag.el.style.transform = `translateX(${drag.dx}px) rotate(${drag.dx / 40}deg)`;
  });
  window.addEventListener("pointerup", () => {
    if (!drag) return;
    const { dx, active, el } = drag;
    drag = null;
    if (active && Math.abs(dx) > 90) return go(ui.i + (dx < 0 ? 1 : -1));
    el.style.transform = "";
  });

  live.onChange((state, ev) => {
    if (ev?.table === "adicionales" && ev.row.estado === "registrado") toast(`Adicional registrado · respaldo N° ${ev.row.respaldo}`);
    if (ev && ev.type !== "reset" && !["findings", "meta", "commitments"].includes(ev.table)) return;
    render();
  });
})();
