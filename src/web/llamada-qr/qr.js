// Big screen of the llamadas: the QR to the jurado's phone and whichever llamada is live, with its
// facts, the photo on screen, the subtitles and the decision. The operator can start an example.
// Phone calls show only the last 4 digits of the cell phone.
(async function () {
  const esc = Live.esc;
  const live = await Live.connect();
  const access = await fetch("/api/llamadas/estado");
  const info = await access.json();
  if (!access.ok) {
    document.getElementById("obra").textContent = info.error;
    return;
  }
  const params = new URLSearchParams(location.search);
  const { ringMode } = await import("/llamada/qr/modo.mjs");
  const ringing = ringMode(info, { ensayoParam: params.has("ensayo") });
  const phoneUrl = params.get("url") || `${location.origin}/llamada`;
  const local = /^(localhost|127\.|\[::1\])/.test(new URL(phoneUrl).hostname);
  const ui = {
    ensayo: ringing.ensayo, error: "",
    ejemplo: params.get("ejemplo") || info.ejemplos[0]?.id,
  };

  document.getElementById("logo").innerHTML = Icon("tower", 22);
  document.getElementById("obra").textContent = `Torre de control · ${live.state.meta?.obra?.name || "Obra sin nombre"}`;

  function qrSvg(text) {
    const qr = qrcode(0, "M");
    qr.addData(text);
    qr.make();
    const n = qr.getModuleCount();
    let d = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
    return `<svg viewBox="-2 -2 ${n + 4} ${n + 4}" shape-rendering="crispEdges" role="img" aria-label="Código QR a ${esc(text)}"><rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="#fff"/><path d="${d}" fill="#1c1b19"/></svg>`;
  }

  const current = () => (live.state.llamadas || []).findLast(call => call.status !== "en_espera");
  const who = (call) => `${call.to_nombre}${call.to_rol ? `, ${call.to_rol}` : ""}`;
  const evIcon = (k) => Icon(k === "audio" ? "mic" : k === "tarja" ? "table" : k === "restriccion" ? "lock" : k === "programa" ? "calendar" : "chat", 22);
  const cap = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t);
  const phone = (call) => call.transporte === "telefono";
  const cell = (call) => (call.celular ? `••••\u00a0${call.celular}` : "número oculto");
  const RESULT = { no_answer: "No contestó", voicemail: "Buzón de voz", busy: "Ocupado", failed: "La llamada falló" };
  const STATUS = { sonando: "sonando", en_curso: "en curso", terminada: "terminada" };
  const phoneStatus = (call) => `<p class="kicker">Teléfono · ${esc(RESULT[call.call_result]?.toLowerCase() || STATUS[call.status] || call.status)}</p>`;
  const qrHtml = qrSvg(phoneUrl);

  function side() {
    const call = current();
    const f = call?.hechos;
    return `
      <div class="qr-card">
        <h2>Escanea y espera la llamada</h2>
        <div class="qr">${qrHtml}</div>
        <p class="url">${esc(phoneUrl.replace(/^https?:\/\//, ""))}</p>
        ${local ? '<p class="warn">Un celular no llega a esta dirección. Abre esta pantalla con la URL del túnel o agrega ?url=…</p>' : ""}
      </div>
      ${f ? `
      <div class="facts">
        <span class="chip">${esc(f.chip)}</span>
        <h3>${esc(f.title)}</h3>
        ${f.big ? `<p class="hh"><b>${esc(f.big)}</b><span>${esc(f.small)}</span></p>` : ""}
        ${call.foto_visible ? `<img class="foto" src="/media/fotos/${encodeURIComponent(call.foto_visible)}" alt="Foto de la evidencia">` : ""}
        <ul>${f.evidence.map((e) => `<li>${evIcon(e.kind)}<span>${esc(e.label)}</span></li>`).join("")}</ul>
      </div>` : '<div class="facts"><h3>Cuando la torre llame, aquí van los hechos que dice</h3></div>'}`;
  }

  function subtitles(call, max) {
    const lines = call.transcript.slice(-max);
    if (!lines.length) return '<p class="line wait">Conectando…</p>';
    return lines.map((l, i) => `
      <p class="line ${l.who} ${i === lines.length - 1 ? "last" : ""}">
        <span class="who">${l.who === "agente" ? "Torre de control" : esc(who(call))}</span>
        ${esc(l.text)}
      </p>`).join("");
  }

  function controls(label) {
    return `
      <div class="pick" role="radiogroup" aria-label="Ejemplo de llamada">
        ${info.ejemplos.map((e) => `
          <button class="opt ${e.id === ui.ejemplo ? "on" : ""}" data-ej="${e.id}" role="radio" aria-checked="${e.id === ui.ejemplo}">
            <b>${esc(e.nombre)}</b><span>Ejemplo de la escena</span>
          </button>`).join("")}
      </div>
      <div class="controls">
        <button class="ring-btn" id="ring">${Icon("phone", 28)} ${label}</button>
        <label class="toggle"><input type="checkbox" id="ensayo" ${ui.ensayo ? "checked" : ""} ${ringing.canToggle ? "" : "disabled"}>
          Modo ensayo${ringing.canToggle ? "" : " (sin llave de ElevenLabs)"}</label>
        ${ui.error ? `<p class="err">${esc(ui.error)}</p>` : ""}
      </div>`;
  }

  function stage() {
    const call = current();
    if (!call) {
      return `
        <div class="hero">
          <p class="kicker">Sin llamadas en curso</p>
          <h1>La torre de control llama cuando algo necesita una decisión</h1>
          <p class="lead">Cuenta lo que quedó registrado en la obra, propone una acción y no hace nada sin un sí.</p>
          ${controls("Hacer sonar el teléfono")}
        </div>`;
    }
    if (call.status === "sonando" && phone(call)) {
      const incoming = call.direccion === "entrante";
      return `
        <div class="hero center">
          ${phoneStatus(call)}
          <div class="bell">${Icon("phone", 96)}</div>
          <h1>${incoming ? `${esc(call.to_nombre)} está llamando a la torre` : `Llamando al celular de ${esc(call.to_nombre)}`}</h1>
          <p class="lead">Celular ${esc(cell(call))} · ${incoming ? esc(cap(call.motivo)) : `${esc(cap(call.to_rol))}, por ${esc(call.motivo)}`}</p>
        </div>`;
    }
    if (call.status === "sonando") {
      return `
        <div class="hero center">
          <div class="bell">${Icon("phone", 96)}</div>
          <h1>Llamando a ${esc(call.to_nombre)}…</h1>
          <p class="lead">${esc(cap(call.to_rol))} · por ${esc(call.motivo)}</p>
        </div>`;
    }
    if (call.status === "en_curso") {
      return `
        ${phone(call) ? phoneStatus(call) : ""}
        <div class="live-head"><span class="rec"></span> En llamada con ${esc(who(call))}${phone(call) ? ` · celular ${esc(cell(call))}` : ""}</div>
        <div class="subs">${subtitles(call, 4)}</div>`;
    }
    const o = call.outcome;
    const ok = o?.estado === "confirmado";
    return `
      <div class="result ${ok ? "ok" : "no"}">
        <span class="seal">${Icon(ok ? "check" : "x", 56)}</span>
        <div>
          ${phone(call) ? `<p class="kicker">${esc(call.to_nombre)} · celular ${esc(cell(call))}</p>` : ""}
          <h1>${esc(o?.titulo || RESULT[call.call_result] || "La llamada terminó sin decisión")}</h1>
          ${o?.destacado ? `<p class="respaldo">${esc(o.destacado)}</p>` : ""}
          ${o?.detalle ? `<p>${esc(o.detalle)}</p>` : ""}
          ${o?.aviso ? `<p class="note">${esc(o.aviso)}</p>` : ""}
          ${!o && call.seguimiento_error ? `<p class="note">${esc(call.seguimiento_error)}</p>` : ""}
        </div>
      </div>
      ${call.transcript.length ? `<div class="subs past">${subtitles(call, 2)}</div>` : ""}
      ${controls("Llamar de nuevo")}`;
  }

  function simulated() {
    const call = current();
    return call ? call.simulado : ui.ensayo;
  }

  function modeLabel() {
    if (simulated()) return "Llamada simulada";
    return current() && phone(current()) ? "Llamada real al celular · voz de ElevenLabs" : "Llamada real · voz de ElevenLabs";
  }

  function render() {
    const mode = document.getElementById("mode");
    mode.className = `mode ${simulated() ? "sim" : "real"}`;
    mode.textContent = modeLabel();
    document.getElementById("side").innerHTML = side();
    document.getElementById("stage").innerHTML = stage();
    document.getElementById("ring")?.addEventListener("click", ring);
    document.getElementById("ensayo")?.addEventListener("change", (e) => { ui.ensayo = e.target.checked; render(); });
    document.querySelectorAll("[data-ej]").forEach((b) => b.addEventListener("click", () => { ui.ejemplo = b.dataset.ej; render(); }));
  }

  async function ring() {
    ui.error = "";
    const res = await fetch(`/api/llamadas/ejemplos/${ui.ejemplo}`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ensayo: ui.ensayo }),
    });
    if (!res.ok) { ui.error = (await res.json()).error || "No se pudo hacer sonar el teléfono"; render(); }
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "s" && !["sonando", "en_curso"].includes(current()?.status)) ring();
  });
  live.onChange((state, ev) => {
    if (ev && ev.type !== "reset" && !["llamadas"].includes(ev.table)) return;
    render();
  });
})();
