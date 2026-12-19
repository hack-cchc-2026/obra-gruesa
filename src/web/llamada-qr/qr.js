// Big screen of the llamada del adicional: the QR to the jurado's phone, the facts the torre
// will say, the live subtitles of the call and its result. The operator rings from here.
(async function () {
  const esc = Live.esc;
  const live = await Live.connect();
  const info = await (await fetch("/api/llamada/adicional")).json();
  const params = new URLSearchParams(location.search);
  const phoneUrl = params.get("url") || `${location.origin}/llamada`;
  const local = /^(localhost|127\.|\[::1\])/.test(new URL(phoneUrl).hostname);
  const ui = { ensayo: params.has("ensayo") || !info.real, error: "" };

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

  const current = () => (live.state.calls || []).at(-1) || null;
  const evIcon = (k) => Icon(k === "audio" ? "mic" : k === "tarja" ? "table" : "chat", 22);

  function side() {
    const a = info.adicional;
    return `
      <div class="qr-card">
        <h2>Escanea y espera la llamada</h2>
        <div class="qr">${qrSvg(phoneUrl)}</div>
        <p class="url">${esc(phoneUrl.replace(/^https?:\/\//, ""))}</p>
        ${local ? '<p class="warn">Un celular no llega a esta dirección. Abre esta pantalla con la URL del túnel o agrega ?url=…</p>' : ""}
      </div>
      ${a ? `
      <div class="facts">
        <span class="chip">Posible adicional · hoy</span>
        <h3>${esc(a.vars.partida)}</h3>
        <p class="hh"><b>${esc(a.vars.hh)} HH</b><span>${esc(a.vars.personas)} personas × ${esc(a.vars.horas)} h</span></p>
        <ul>${a.evidence.map((e) => `<li>${evIcon(e.kind)}<span>${esc(e.label)}</span></li>`).join("")}</ul>
      </div>` : '<div class="facts"><h3>Hoy no hay un posible adicional</h3></div>'}`;
  }

  function subtitles(call, max) {
    const lines = call.transcript.slice(-max);
    if (!lines.length) return '<p class="line wait">Conectando…</p>';
    return lines.map((l, i) => `
      <p class="line ${l.who} ${i === lines.length - 1 ? "last" : ""}">
        <span class="who">${l.who === "agente" ? "Torre de control" : "Administrador de contrato"}</span>
        ${esc(l.text)}
      </p>`).join("");
  }

  function controls(label) {
    return `
      <div class="controls">
        <button class="ring-btn" id="ring">${Icon("phone", 28)} ${label}</button>
        <label class="toggle"><input type="checkbox" id="ensayo" ${ui.ensayo ? "checked" : ""} ${info.real ? "" : "disabled"}>
          Modo ensayo${info.real ? "" : " (sin llave de ElevenLabs)"}</label>
        ${ui.error ? `<p class="err">${esc(ui.error)}</p>` : ""}
      </div>`;
  }

  function stage() {
    const call = current();
    if (!call) {
      return `
        <div class="hero">
          <p class="kicker">Siguiente</p>
          <h1>La torre de control va a llamar al administrador de contrato</h1>
          <p class="lead">Le cuenta el trabajo fuera de programa de hoy y le pregunta si lo registra como adicional.</p>
          ${controls("Hacer sonar el teléfono")}
        </div>`;
    }
    if (call.status === "sonando") {
      return `
        <div class="hero center">
          <div class="bell">${Icon("phone", 96)}</div>
          <h1>Sonando en el teléfono del jurado…</h1>
          <p class="lead">Torre de control · ${esc(live.state.meta?.obra?.name || "")}</p>
        </div>`;
    }
    if (call.status === "en_curso") {
      return `
        <div class="live-head"><span class="rec"></span> En llamada con el administrador de contrato</div>
        <div class="subs">${subtitles(call, 4)}</div>`;
    }
    const a = (live.state.adicionales || []).find((x) => x.id === call.outcome?.adicional_id);
    const ok = a?.estado === "registrado";
    return `
      <div class="result ${ok ? "ok" : "no"}">
        <span class="seal">${Icon(ok ? "check" : "x", 56)}</span>
        <div>
          <h1>${ok ? "Adicional registrado" : a ? "No se registró el adicional" : "La llamada terminó sin respuesta"}</h1>
          ${ok ? `<p class="respaldo">Respaldo N° ${esc(a.respaldo)}</p>` : ""}
          <p>${a ? (ok
            ? `${esc(a.hh)} HH · ${esc(a.partida)} · aprobó: ${esc(a.aprobado_por)}`
            : `Motivo: ${esc(a.motivo_descarte)}`) : ""}</p>
          ${ok ? '<p class="note">Todavía no se cobra nada: el cobro lo decide el administrador con el mandante.</p>' : ""}
        </div>
      </div>
      ${call.transcript.length ? `<div class="subs past">${subtitles(call, 2)}</div>` : ""}
      ${controls("Llamar de nuevo")}`;
  }

  function simulated() {
    const call = current();
    return call ? call.simulado : ui.ensayo;
  }

  function render() {
    const mode = document.getElementById("mode");
    mode.className = `mode ${simulated() ? "sim" : "real"}`;
    mode.textContent = simulated() ? "Llamada simulada" : "Llamada real · voz de ElevenLabs";
    document.getElementById("stage").innerHTML = stage();
    document.getElementById("ring")?.addEventListener("click", ring);
    document.getElementById("ensayo")?.addEventListener("change", (e) => { ui.ensayo = e.target.checked; render(); });
  }

  async function ring() {
    ui.error = "";
    const res = await fetch("/api/llamada/sonar", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ensayo: ui.ensayo }),
    });
    if (!res.ok) { ui.error = (await res.json()).error || "No se pudo hacer sonar el teléfono"; render(); }
  }

  document.getElementById("side").innerHTML = side();
  document.addEventListener("keydown", (e) => {
    if (e.key === "s" && !["sonando", "en_curso"].includes(current()?.status)) ring();
  });
  live.onChange((state, ev) => {
    if (ev && ev.type !== "reset" && !["calls", "adicionales"].includes(ev.table)) return;
    render();
  });
})();
