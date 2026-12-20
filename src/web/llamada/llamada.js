// The jurado's phone: waits for the torre de control to call, rings, and runs the call. What
// the torre says and the actions it may take come in the llamada row (src/llamada/servicio.mjs).
// Real voice: ElevenLabs over WebRTC with a token minted by the server. Without it: the same
// screens with the browser's voice and two buttons, labeled "Llamada simulada".
(async function () {
  const SDK_URL = "https://cdn.jsdelivr.net/npm/@elevenlabs/client@1.44.0/+esm";
  const app = document.getElementById("app");
  const access = await fetch("/api/llamadas/estado");
  if (!access.ok) {
    app.textContent = (await access.json()).error;
    return;
  }
  const Tono = await import("/llamada/tono.mjs");
  const live = await Live.connect();
  const esc = Live.esc;
  const ui = {
    armed: false, mine: sessionStorage.getItem("llamada-mine"), mode: null, busy: false,
    answeredAt: null, conv: null, rejected: null, note: "", screenOn: false,
  };

  // --- sound and screen ----------------------------------------------------------------------
  let audio = null;
  let sounds = null;
  let ring = null;

  // navigator.audioSession: Safari 16.4+, absent in Chrome (MDN browser-compat-data). By default an
  // AudioContext is "ambient" and a microphone track is "play-and-record".
  // https://developer.mozilla.org/en-US/docs/Web/API/Audio_Session_API
  // https://developer.mozilla.org/en-US/docs/Web/API/AudioSession/type
  // On iOS the ambient category is silenced by the Ring/Silent switch; playback and playAndRecord
  // keep playing. https://developer.apple.com/documentation/avfaudio/avaudiosession/category-swift.struct/playback
  function audioSession(type) {
    if (navigator.audioSession) navigator.audioSession.type = type;
  }

  // iOS suspends the context in the background and Safari adds an "interrupted" state.
  function wakeAudio() {
    if (audio && audio.state !== "running") audio.resume().catch((err) => console.warn("Audio:", err.message));
  }
  function play(samples, loop = false) {
    wakeAudio();
    const buffer = audio.createBuffer(1, samples.length, audio.sampleRate);
    buffer.copyToChannel(samples, 0);
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.loop = loop;
    source.connect(audio.destination);
    source.start();
    return source;
  }
  function startRing() {
    if (ring || !audio) return;
    const buzz = () => navigator.vibrate?.(Tono.RING_VIBRATION);
    buzz();
    ring = { source: play(sounds.ring, true), buzz: setInterval(buzz, Tono.RING_PERIOD * 1000) };
  }
  function stopRing() {
    if (!ring) return;
    ring.source.stop();
    clearInterval(ring.buzz);
    ring = null;
    navigator.vibrate?.(0);
  }

  // Safari on iOS keeps the lock in Home Screen web apps only from 18.4 (MDN browser-compat-data).
  async function keepScreenOn() {
    if (!("wakeLock" in navigator) || document.visibilityState !== "visible") return;
    try {
      const lock = await navigator.wakeLock.request("screen");
      ui.screenOn = true;
      lock.addEventListener("release", () => { ui.screenOn = false; });
    } catch (err) {
      ui.screenOn = false;
      console.warn("Wake Lock:", err.message);
    }
    render();
  }
  document.addEventListener("visibilitychange", () => {
    if (!ui.armed || document.visibilityState !== "visible") return;
    wakeAudio();
    keepScreenOn();
  });

  function spanishVoice() {
    const voices = speechSynthesis.getVoices();
    return ["es-CL", "es-419", "es-US", "es-MX", "es-ES"].map((l) => voices.find((v) => v.lang.replace("_", "-") === l)).find(Boolean)
      || voices.find((v) => v.lang.startsWith("es")) || null;
  }
  function speak(text) {
    return new Promise((resolve) => {
      const fallback = setTimeout(resolve, 1500 + text.length * 70);
      if (!("speechSynthesis" in window)) return;
      const u = new SpeechSynthesisUtterance(text);
      const v = spanishVoice();
      if (v) u.voice = v;
      u.lang = v?.lang || "es-CL";
      u.rate = 1.05;
      u.onend = () => { clearTimeout(fallback); resolve(); };
      u.onerror = () => { clearTimeout(fallback); resolve(); };
      speechSynthesis.speak(u);
    });
  }

  // --- server --------------------------------------------------------------------------------
  async function api(method, path, body) {
    const headers = { "content-type": "application/json" };
    const session = sessionStorage.getItem("llamada-session");
    if (session) headers["x-call-session"] = session;
    const res = await fetch(path, {
      method, headers, body: body ? JSON.stringify(body) : undefined,
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "No se pudo guardar");
    return json;
  }
  const post = (path, body) => api("POST", path, body);
  const line = (who, text) => post(`/api/llamadas/${ui.mine}/linea`, { who, text }).catch(() => {});
  const tool = (id, name, args) => post(`/api/llamadas/${id}/herramientas/${name}`, args || {});

  // --- call flow -----------------------------------------------------------------------------
  const current = () => (live.state.llamadas || []).findLast(call =>
    call.transporte === "webrtc" && call.status !== "en_espera");

  async function answer() {
    const call = current();
    stopRing();
    play(sounds.click);
    ui.mine = call.id;
    try {
      const { session } = await post(`/api/llamadas/${call.id}/contestar`);
      sessionStorage.setItem("llamada-session", session);
    } catch (err) {
      ui.mine = null;
      ui.note = err.message;
      return render();
    }
    ui.answeredAt = Date.now();
    sessionStorage.setItem("llamada-mine", call.id);
    render();
    if (call.simulado) return rehearse(call);
    try {
      await realCall(call);
    } catch {
      await post(`/api/llamadas/${call.id}/ensayo`, { motivo: "No se pudo conectar la voz real" }).catch(() => {});
      rehearse({ ...call, simulado: true });
    }
  }

  async function realCall(call) {
    audioSession("play-and-record");
    const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
    mic.getTracks().forEach((t) => t.stop());
    const token = await api("GET", `/api/llamadas/${call.id}/token`);
    if (token.simulado) return rehearse({ ...call, simulado: true });
    const { Conversation } = await import(SDK_URL);
    ui.conv = await Conversation.startSession({
      conversationToken: token.conversationToken,
      connectionType: "webrtc",
      dynamicVariables: token.variables,
      // One client tool per allowed action; the server dispatcher validates and runs it. A
      // refused tool returns its reason so the agent can say it.
      clientTools: Object.fromEntries(call.acciones.map((name) => [name, async (args = {}) => {
        try {
          return (await tool(call.id, name, args)).result;
        } catch (err) {
          return `No se pudo: ${err.message}`;
        }
      }])),
      onMessage: ({ message, role, source }) => {
        if (message) line(role === "agent" || source === "ai" ? "agente" : "persona", message);
      },
      onModeChange: ({ mode }) => { ui.mode = mode; render(); },
      onDisconnect: () => { ui.conv = null; post(`/api/llamadas/${call.id}/colgar`).catch(() => {}); },
      onError: (message) => console.error("ElevenLabs:", message),
    });
  }

  async function rehearse(call) {
    audioSession("playback");
    await new Promise((resolve) => setTimeout(resolve, 700));
    ui.mode = "speaking";
    render();
    await line("agente", call.opening);
    await speak(call.opening);
    ui.mode = "listening";
    render();
  }

  async function choose(yes) {
    const call = current();
    const button = call?.botones?.[yes ? "si" : "no"];
    if (ui.busy || !button) return;
    ui.busy = true;
    render();
    try {
      await line("persona", button.dice);
      const { result } = await tool(call.id, button.tool, { ...button.args, ...(button.nota ? { nota: button.nota } : {}) });
      const reply = yes ? `Listo. ${result}. Gracias, que estés bien.` : `Entendido. ${result}. Gracias, que estés bien.`;
      ui.mode = "speaking";
      render();
      await line("agente", reply);
      await speak(reply);
      await post(`/api/llamadas/${call.id}/colgar`);
    } catch (err) {
      ui.note = err.message;
    }
    ui.busy = false;
    render();
  }

  async function hangUp() {
    const call = current();
    speechSynthesis?.cancel();
    if (ui.conv) await ui.conv.endSession().catch(() => {});
    if (call) await post(`/api/llamadas/${call.id}/colgar`).catch(() => {});
  }

  async function reject() {
    const call = current();
    stopRing();
    ui.rejected = call.id;
    await post(`/api/llamadas/${call.id}/colgar`).catch(() => {});
  }

  function arm() {
    audioSession("playback");
    audio = new (window.AudioContext || window.webkitAudioContext)();
    play(new Float32Array(Math.round(audio.sampleRate * 0.05)));
    sounds = { ring: Tono.ringtone(audio.sampleRate), click: Tono.connectClick(audio.sampleRate) };
    if ("speechSynthesis" in window) speechSynthesis.speak(new SpeechSynthesisUtterance(""));
    ui.armed = true;
    render();
    keepScreenOn();
  }

  // --- screens -------------------------------------------------------------------------------
  const obra = () => live.state.meta?.obra?.name || "Obra sin nombre";
  const simTag = (call) => (call?.simulado
    ? '<div class="sim">Llamada simulada</div>' : "");
  const caller = (sub) => `
    <div class="caller">
      <div class="ava">${Icon("tower", 44)}</div>
      <h1>Torre de control</h1>
      <p>${esc(obra())}${sub ? ` · ${sub}` : ""}</p>
    </div>`;
  const evIcon = (k) => (k === "audio" ? "mic" : k === "tarja" ? "table" : k === "restriccion" ? "lock" : k === "programa" ? "calendar" : "chat");

  function screenArm() {
    return `
      <section class="screen calm">
        ${caller("")}
        <div class="card">
          <h2>Este es tu teléfono en la obra</h2>
          <p>La torre de control te va a llamar en unos minutos para contarte algo que pasó y pedirte una decisión.</p>
        </div>
        <button class="big go" id="arm">${Icon("phone", 26)} Activar este teléfono</button>
        <p class="consent">Al contestar, el micrófono se usa solo durante la llamada. Si la llamada es real, la voz la procesa ElevenLabs.</p>
      </section>`;
  }

  function screenWait(note = ui.note) {
    return `
      <section class="screen standby">
        <span class="ava xs">${Icon("tower", 16)}</span>
        <p class="ready"><span class="dot"></span>Listo</p>
        ${ui.screenOn ? "" : '<p class="hint">Deja la pantalla encendida y el volumen arriba.</p>'}
        ${note ? `<p class="note">${esc(note)}</p>` : ""}
      </section>`;
  }

  function screenRinging(call) {
    return `
      <section class="screen ring">
        ${simTag(call)}
        <p class="incoming">Llamada entrante</p>
        ${caller("")}
        <p class="consent dark">${call.simulado
          ? "Llamada simulada: no se usa el micrófono."
          : "Al contestar, el micrófono se usa solo durante esta llamada y la voz la procesa ElevenLabs."}</p>
        <div class="answer-row">
          <button class="round no" id="reject" aria-label="Rechazar">${Icon("x", 34)}</button>
          <button class="round yes" id="answer" aria-label="Contestar">${Icon("phone", 34)}</button>
        </div>
        <div class="answer-labels"><span>Rechazar</span><span>Contestar</span></div>
      </section>`;
  }

  function screenInCall(call) {
    const agentLines = call.transcript.filter((l) => l.who === "agente");
    const last = call.transcript.at(-1);
    const sub = last?.who === "persona" ? agentLines.at(-1) : last;
    const status = ui.mode === "speaking" ? "Habla la torre" : ui.mode === "listening" ? (call.simulado ? "Responde con un toque" : "Te escucho") : "Conectando…";
    return `
      <section class="screen call">
        ${simTag(call)}
        <header class="call-top">
          <span class="ava sm">${Icon("tower", 22)}</span>
          <span><b>Torre de control</b><small>${esc(obra())} · <span id="timer">${timer()}</span></small></span>
        </header>
        <div class="status ${ui.mode || ""}"><span class="dot"></span>${status}</div>
        <div class="subs">
          ${sub ? `<p class="sub">${esc(sub.text)}</p>` : '<p class="sub muted">…</p>'}
          ${last?.who === "persona" ? `<p class="sub you">Tú: ${esc(last.text)}</p>` : ""}
        </div>
        ${call.simulado ? `
          <div class="choices">
            ${call.botones.si ? `<button class="big go" id="yes" ${ui.busy ? "disabled" : ""}>${Icon("check", 26)} ${esc(call.botones.si.label)}</button>` : ""}
            ${call.botones.no ? `<button class="big ghost" id="no" ${ui.busy ? "disabled" : ""}>${esc(call.botones.no.label)}</button>` : ""}
          </div>` : ""}
        ${ui.note ? `<p class="note">${esc(ui.note)}</p>` : ""}
        <button class="round no hang" id="hang" aria-label="Colgar">${Icon("phone", 30)}</button>
      </section>`;
  }

  function screenDone(call) {
    const o = call.outcome;
    if (!o) {
      return `
        <section class="screen done no">
          ${simTag(call)}
          <div class="seal gray">${Icon("x", 56)}</div>
          <h1>La llamada terminó</h1>
          <p class="hint">No quedó ninguna decisión registrada.</p>
        </section>`;
    }
    const ok = o.estado === "confirmado";
    return `
      <section class="screen done ${ok ? "" : "no"}">
        ${simTag(call)}
        <div class="seal ${ok ? "" : "gray"}">${Icon(ok ? "check" : "x", ok ? 64 : 56)}</div>
        <h1>${esc(o.titulo)}</h1>
        ${o.destacado ? `<p class="respaldo">${esc(o.destacado)}</p>` : ""}
        ${o.detalle ? `<p class="facts">${esc(o.detalle)}</p>` : ""}
        ${ok && o.evidencia?.length ? `<ul class="ev">${o.evidencia.map((e) => `<li>${Icon(evIcon(e.kind), 20)}<span>${esc(e.text)}</span></li>`).join("")}</ul>` : ""}
        ${o.aviso ? `<p class="warn">${esc(o.aviso)}</p>` : ""}
        ${ok && o.adicional_id ? `<a class="big ghost" href="/api/adicionales/${encodeURIComponent(o.adicional_id)}/respaldo" target="_blank" rel="noopener">Ver hoja de respaldo</a>` : ""}
        ${ok ? "" : '<p class="hint">La evidencia queda guardada en la torre de control.</p>'}
      </section>`;
  }

  function timer() {
    if (!ui.answeredAt) return "0:00";
    const s = Math.floor((Date.now() - ui.answeredAt) / 1000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  }

  function render() {
    const call = current();
    let html;
    if (!ui.armed) html = screenArm();
    else if (call?.status === "sonando" && call.id !== ui.rejected) html = screenRinging(call);
    else if (call?.status === "en_curso" && call.id === ui.mine) html = screenInCall(call);
    else if (call?.status === "en_curso") html = screenWait("Otra persona contestó la llamada.");
    else if (call?.status === "terminada" && call.id === ui.mine) html = screenDone(call);
    else html = screenWait();
    if (call?.status === "sonando" && ui.armed && call.id !== ui.rejected) startRing(); else stopRing();
    app.innerHTML = html;
    const on = (id, fn) => document.getElementById(id)?.addEventListener("click", fn);
    on("arm", arm);
    on("answer", answer);
    on("reject", reject);
    on("yes", () => choose(true));
    on("no", () => choose(false));
    on("hang", hangUp);
  }

  setInterval(() => {
    const t = document.getElementById("timer");
    if (t) t.textContent = timer();
  }, 1000);
  live.onChange((state, ev) => {
    if (ev && ev.type !== "reset" && !["llamadas", "meta"].includes(ev.table)) return;
    if (ev?.type === "reset" && !state.llamadas.some(call => call.id === ui.mine)) {
      ui.mine = null;
      sessionStorage.removeItem("llamada-mine");
      sessionStorage.removeItem("llamada-session");
    }
    render();
  });
})();
