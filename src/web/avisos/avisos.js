// /avisos: dashboard of avisos with 3m-readable countdown clocks and simulated "Acusar recibo" buttons.
(async function () {
  const { esc, byId, hour, TZ } = Live;
  const app = document.getElementById("app");
  const live = await Live.connect();

  const ui = {
    showCompose: false,
    busyKey: null,
    baseSceneMs: null,
    baseWallMs: Date.now(),
    draftText: "",
    draftPlazo: 15,
    draftActors: new Set(["A05", "A07"]),
    draftWatchHora: "",
    draftWatchConstraint: "R07",
  };

  function syncClock(state) {
    const parsed = state.meta?.now ? Date.parse(state.meta.now) : NaN;
    if (!Number.isFinite(parsed)) return;
    const saved = state.meta?.avisos_clock;
    if (saved && saved.scene_ms === parsed && Number.isFinite(saved.wall_ms)) {
      ui.baseSceneMs = saved.scene_ms;
      ui.baseWallMs = saved.wall_ms;
    } else if (ui.baseSceneMs !== parsed) {
      ui.baseSceneMs = parsed;
      ui.baseWallMs = Date.now();
    }
  }

  function nowMs() {
    if (Number.isFinite(ui.baseSceneMs)) {
      return ui.baseSceneMs + (Date.now() - ui.baseWallMs);
    }
    return Date.now();
  }

  const I = (name, size, extra) => Icon(name, size, extra);
  const initials = (name) => String(name || "?").split(" ").map((w) => w[0]).slice(0, 2).join("");
  const actorOf = (s, id) => byId(s.actors, id);
  const constraintOf = (s, id) => byId(s.constraints, id);
  const roleOf = (a) => (a ? [a.role_label, a.specialty && a.role === "capataz" ? a.specialty.toLowerCase() : null].filter(Boolean).join(" de ") : "");

  function formatCountdown(msLeft) {
    const totalSec = Math.max(0, Math.ceil(msLeft / 1000));
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    const pad = (n) => String(n).padStart(2, "0");
    return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
  }

  function sceneClockLabel() {
    const d = new Date(nowMs());
    const fmt = new Intl.DateTimeFormat("es-CL", {
      timeZone: TZ, weekday: "short", day: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
    });
    return fmt.format(d);
  }

  function renderBar(s) {
    document.getElementById("logo").innerHTML = I("tower", 18);
    document.getElementById("obra").textContent = s.meta?.obra?.name || "Obra sin nombre";
    document.getElementById("obra-sub").textContent = "Avisos con acuse y escalamiento a llamada";
    document.getElementById("tags").innerHTML = `
      <span class="tag">Simulación para la demo</span>
      <span class="tag live-clock" id="scene-clock">${esc(sceneClockLabel())}</span>
      <a class="nav-link" href="/manana">Mañana</a>
    `;
  }

  function statusLabel(aviso) {
    if (aviso.estado === "acusado") return "Acusado";
    if (aviso.estado === "escalado") {
      return aviso.escalamiento_motivo === "restriccion_no_liberada"
        ? "Escalado por vigilancia"
        : "Escalado sin acuse";
    }
    return "Pendiente de acuse";
  }

  function clockBlock(s, aviso, currentMs) {
    const deadlineMs = Date.parse(aviso.deadline_at);
    const leftMs = deadlineMs - currentMs;
    const ackedCount = aviso.to_actor_ids.filter((id) => Boolean(aviso.acuses?.[id])).length;
    const totalCount = aviso.to_actor_ids.length;

    if (aviso.estado === "acusado") {
      return `<div class="clock-box">
        <div class="clock-main">
          ${I("checks", 38)}
          <span class="clock-digits" data-countdown-id="${esc(aviso.id)}">OK</span>
        </div>
        <div class="clock-label">
          <b>Acuse completo (${ackedCount}/${totalCount})</b>
          <span>Plazo era hasta las ${esc(hour(aviso.deadline_at))}</span>
        </div>
      </div>`;
    }

    if (aviso.estado === "escalado") {
      const byWatch = aviso.escalamiento_motivo === "restriccion_no_liberada";
      if (byWatch) {
        const escalatedWatch = (aviso.vigilancias || []).find((v) => v.estado === "escalada");
        const watchHora = aviso.escalamiento_hora || escalatedWatch?.hora || hour(aviso.escalado_at || aviso.deadline_at);
        const constraint = constraintOf(s, aviso.escalamiento_constraint_id || escalatedWatch?.condicion?.constraint_id);
        return `<div class="clock-box">
          <div class="clock-main">
            ${I("phone", 36)}
            <span class="clock-digits" data-countdown-id="${esc(aviso.id)}">${esc(watchHora)}</span>
          </div>
          <div class="clock-label">
            <b>Restricción pendiente · escalado al jefe de obra</b>
            <span>${aviso.simulado ? "Llamada simulada · " : ""}Vigilancia ${esc(watchHora)}${constraint?.description ? ` · ${esc(constraint.description)}` : ""}</span>
          </div>
        </div>`;
      }
      return `<div class="clock-box">
        <div class="clock-main">
          ${I("phone", 36)}
          <span class="clock-digits" data-countdown-id="${esc(aviso.id)}">00:00</span>
        </div>
        <div class="clock-label">
          <b>Sin acuse · escalado al jefe de obra</b>
          <span>${aviso.simulado ? "Llamada simulada · " : ""}Venció acuse ${esc(hour(aviso.deadline_at))}</span>
        </div>
      </div>`;
    }

    return `<div class="clock-box">
      <div class="clock-main">
        ${I("clock", 36)}
        <span class="clock-digits" data-countdown-id="${esc(aviso.id)}">${esc(formatCountdown(leftMs))}</span>
      </div>
      <div class="clock-label">
        <b>${leftMs > 0 ? "Para escalar a llamada" : "Plazo cumplido"}</b>
        <span>Vence ${esc(hour(aviso.deadline_at))} · acuses ${ackedCount}/${totalCount}</span>
      </div>
    </div>`;
  }

  function recipientsHtml(s, aviso) {
    const rows = aviso.to_actor_ids.map((actorId) => {
      const actor = actorOf(s, actorId);
      const ackTs = aviso.acuses?.[actorId] || null;
      const busy = ui.busyKey === `${aviso.id}:${actorId}`;
      return `<li class="rec ${ackTs ? "acked" : ""}">
        <span class="ava">${esc(initials(actor?.name))}</span>
        <div class="rec-info">
          <b>${esc(actor?.name || "Destinatario")}</b>
          <span>${esc(roleOf(actor) || "Terreno")}</span>
        </div>
        <div class="rec-actions">
          <a class="chat-link" href="/wsp/${encodeURIComponent(actorId)}" target="_blank" rel="noopener">Ver chat</a>
          ${ackTs
            ? `<span class="ack-done">${I("check", 16)} Acusó ${esc(hour(ackTs))}</span>`
            : `<button class="ack-btn" data-act="acuse" data-aviso="${esc(aviso.id)}" data-actor="${esc(actorId)}" ${busy ? "disabled" : ""}>
                ${I("check", 16)} Acusar recibo <span class="sim-pill">Simulado</span>
              </button>`}
        </div>
      </li>`;
    }).join("");
    return `<div>
      <div class="sec-h"><span>Destinatarios</span><span>Botones simulados para demo</span></div>
      <ul class="rec-list">${rows}</ul>
    </div>`;
  }

  function watchesHtml(s, aviso) {
    const list = aviso.vigilancias || [];
    if (!list.length) return "";
    const items = list.map((v) => {
      const c = constraintOf(s, v.condicion?.constraint_id);
      const desc = c?.description || "Restricción programada";
      const statusText = v.estado === "cumplida"
        ? "Liberada antes de la hora · sin llamada"
        : v.estado === "escalada"
          ? `Seguía pendiente · escalada${v.simulado ? " (llamada simulada)" : ""}`
          : `Vigilando si se libera (${c?.status === "liberada" ? "ya liberada" : "aún pendiente"})`;
      return `<li class="watch ${esc(v.estado)}">
        <span class="watch-hora">${esc(v.hora)}</span>
        <div>
          <b>${esc(desc)}</b>
          <span>${esc(statusText)}</span>
        </div>
      </li>`;
    }).join("");
    return `<div>
      <div class="sec-h"><span>Vigilancia por hora</span></div>
      <ul class="watch-list">${items}</ul>
    </div>`;
  }

  function historyHtml(aviso) {
    const list = aviso.historial || [];
    if (!list.length) return "";
    return `<div>
      <div class="sec-h"><span>Historial</span></div>
      <ul class="hist">${list.map((h) => `<li><time>${esc(hour(h.at))}</time><span>${esc(h.texto)}</span></li>`).join("")}</ul>
    </div>`;
  }

  function avisoCard(s, aviso, currentMs) {
    const leftMs = Date.parse(aviso.deadline_at) - currentMs;
    const urgent = aviso.estado === "pendiente" && leftMs <= 5 * 60_000;
    return `<article class="aviso ${esc(aviso.estado)} ${urgent ? "urgent" : ""}" data-aviso-id="${esc(aviso.id)}">
      <div class="aviso-top">
        <div class="badges">
          <span class="pill ${esc(aviso.estado)}">${esc(statusLabel(aviso))}</span>
          ${aviso.simulado ? `<span class="sim-badge">${I("phone", 14)} Llamada simulada</span>` : ""}
        </div>
        <span class="meta-time">Enviado ${esc(hour(aviso.creado_at))} · plazo ${esc(aviso.plazo_min)} min</span>
      </div>
      ${clockBlock(s, aviso, currentMs)}
      <p class="aviso-text">${esc(aviso.texto)}</p>
      ${recipientsHtml(s, aviso)}
      ${watchesHtml(s, aviso)}
      ${historyHtml(aviso)}
    </article>`;
  }

  function composeHtml(s) {
    if (!ui.showCompose) return "";
    const actors = (s.actors || []).filter((a) => a.id !== s.meta?.owner_id);
    const constraints = s.constraints || [];
    return `<form class="compose" id="compose-form">
      <h2>Nuevo aviso con acuse</h2>
      <div class="compose-grid">
        <div class="field">
          <label for="aviso-texto">Mensaje que llega al chat simulado</label>
          <textarea id="aviso-texto" rows="3" placeholder="Ej.: Jorge, confirma por favor a qué hora queda lista la canalización de oficina 7.">${esc(ui.draftText)}</textarea>
        </div>
        <div class="field">
          <label for="aviso-plazo">Plazo de acuse (minutos)</label>
          <input id="aviso-plazo" type="number" min="1" max="240" value="${esc(ui.draftPlazo)}">
          <label for="aviso-hora" style="margin-top:8px">Vigilar restricción a una hora (opcional)</label>
          <div style="display:flex;gap:8px">
            <input id="aviso-hora" type="text" placeholder="13:00" value="${esc(ui.draftWatchHora)}" style="width:96px">
            <select id="aviso-constraint" style="flex:1">
              ${constraints.map((c) => `<option value="${esc(c.id)}" ${c.id === ui.draftWatchConstraint ? "selected" : ""}>${esc(c.description)} (${esc(c.status)})</option>`).join("")}
            </select>
          </div>
        </div>
      </div>
      <div class="field">
        <label>Destinatarios</label>
        <div class="actor-checks">
          ${actors.map((a) => `<label class="actor-chip">
            <input type="checkbox" data-pick-actor="${esc(a.id)}" ${ui.draftActors.has(a.id) ? "checked" : ""}>
            <span>${esc(a.name)}</span>
          </label>`).join("")}
        </div>
      </div>
      <div class="compose-foot">
        <button type="button" class="btn" data-act="toggle-compose">Cancelar</button>
        <button type="submit" class="btn dark">${I("send", 16)} Enviar aviso</button>
      </div>
    </form>`;
  }

  app.innerHTML = `<section class="panel">
    <div class="head"></div>
    <div id="composer"></div>
    <div id="board"></div>
  </section>`;

  function render(refreshForm = false) {
    const s = live.state;
    syncClock(s);
    renderBar(s);
    const currentMs = nowMs();
    const avisos = [...(s.avisos || [])].sort((a, b) => {
      const rank = { escalado: 0, pendiente: 1, acusado: 2 };
      const diff = (rank[a.estado] ?? 9) - (rank[b.estado] ?? 9);
      return diff !== 0 ? diff : Date.parse(a.deadline_at) - Date.parse(b.deadline_at);
    });

    const pending = avisos.filter((a) => a.estado === "pendiente").length;
    const escalated = avisos.filter((a) => a.estado === "escalado").length;
    const acked = avisos.filter((a) => a.estado === "acusado").length;

    const body = avisos.length
      ? `<div class="grid">${avisos.map((a) => avisoCard(s, a, currentMs)).join("")}</div>`
      : `<div class="empty">
          <h2>Sin avisos activos todavía</h2>
          <p>Envía un aviso con plazo de acuse para que el equipo confirme por WhatsApp o escale automáticamente al jefe de obra.</p>
          <button class="btn dark" data-act="toggle-compose">${I("send", 16)} Crear primer aviso</button>
        </div>`;

    app.querySelector(".head").innerHTML = `
        <div>
          <h1>Avisos en curso</h1>
          <p>Plazo visible desde 3 m · si no hay acuse completo a tiempo, escala a llamada al jefe de obra.</p>
        </div>
        <div class="head-right">
          <div class="stats">
            <span class="stat amber ${pending ? "" : "zero"}"><b>${pending}</b> pendientes</span>
            <span class="stat red ${escalated ? "" : "zero"}"><b>${escalated}</b> escalados</span>
            <span class="stat green ${acked ? "" : "zero"}"><b>${acked}</b> acusados</span>
          </div>
          <button class="btn dark" data-act="toggle-compose">${I("send", 16)} Nuevo aviso</button>
        </div>`;
    const form = document.getElementById("compose-form");
    if (refreshForm && form) {
      ui.draftText = form.querySelector("#aviso-texto").value;
      ui.draftPlazo = form.querySelector("#aviso-plazo").value;
      ui.draftWatchHora = form.querySelector("#aviso-hora").value;
      ui.draftWatchConstraint = form.querySelector("#aviso-constraint").value;
    }
    if (refreshForm || ui.showCompose !== Boolean(form)) {
      document.getElementById("composer").innerHTML = composeHtml(s);
    }
    document.getElementById("board").innerHTML = body;
  }

  function tickClocks() {
    const currentMs = nowMs();
    const clockEl = document.getElementById("scene-clock");
    if (clockEl) clockEl.textContent = sceneClockLabel();
    for (const aviso of live.state.avisos || []) {
      if (aviso.estado !== "pendiente") continue;
      const el = document.querySelector(`[data-countdown-id="${CSS.escape(aviso.id)}"]`);
      if (el) el.textContent = formatCountdown(Date.parse(aviso.deadline_at) - currentMs);
    }
  }

  function showToast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => { t.hidden = true; }, 3000);
  }

  app.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-act]");
    if (!btn) return;
    const act = btn.dataset.act;
    if (act === "toggle-compose") {
      ui.showCompose = !ui.showCompose;
      render();
      return;
    }
    if (act === "acuse") {
      const avisoId = btn.dataset.aviso;
      const actorId = btn.dataset.actor;
      ui.busyKey = `${avisoId}:${actorId}`;
      render();
      try {
        const res = await live.post(`/api/avisos/${encodeURIComponent(avisoId)}/acuse`, { actor_id: actorId });
        if (res.error) showToast(res.error);
        else showToast(`Acuse registrado para ${actorOf(live.state, actorId)?.name || "destinatario"}`);
      } finally {
        ui.busyKey = null;
        render();
      }
    }
  });

  app.addEventListener("change", (e) => {
    const pick = e.target.closest("[data-pick-actor]");
    if (pick) {
      if (pick.checked) ui.draftActors.add(pick.dataset.pickActor);
      else ui.draftActors.delete(pick.dataset.pickActor);
    }
  });

  app.addEventListener("submit", async (e) => {
    if (e.target.id !== "compose-form") return;
    e.preventDefault();
    const texto = document.getElementById("aviso-texto").value.trim();
    const plazoMin = Number(document.getElementById("aviso-plazo").value);
    const watchHora = document.getElementById("aviso-hora").value.trim();
    const watchConstraint = document.getElementById("aviso-constraint").value;
    const toActorIds = [...ui.draftActors];
    if (!texto || !toActorIds.length || !plazoMin) {
      showToast("Completa destinatarios, mensaje y plazo");
      return;
    }
    if (watchHora && !/^([01]?\d|2[0-3]):[0-5]\d$/.test(watchHora)) {
      showToast("La hora de vigilancia debe tener formato HH:MM (ej. 13:00)");
      return;
    }
    const res = await live.post("/api/avisos", { to_actor_ids: toActorIds, texto, plazo_min: plazoMin });
    if (res.error) {
      showToast(res.error);
      return;
    }
    if (watchHora && res.aviso?.id) {
      const vigRes = await live.post(`/api/avisos/${encodeURIComponent(res.aviso.id)}/vigilar`, {
        hora: watchHora,
        condicion: { tipo: "restriccion_liberada", constraint_id: watchConstraint },
      });
      if (vigRes.error) {
        ui.draftText = texto;
        ui.draftPlazo = plazoMin;
        ui.draftWatchHora = watchHora;
        ui.draftWatchConstraint = watchConstraint;
        showToast(`Aviso enviado, pero falló la vigilancia: ${vigRes.error}`);
        render();
        return;
      }
    }
    ui.draftText = "";
    ui.draftWatchHora = "";
    ui.showCompose = false;
    showToast("Aviso enviado a los chats simulados");
    render();
  });

  live.onChange((state, ev) => {
    if (ev && ev.type !== "reset" && !["avisos", "actors", "constraints", "meta"].includes(ev.table)) return;
    render(ev?.type === "reset" || ev?.table === "actors" || ev?.table === "constraints");
  });

  setInterval(tickClocks, 1000);
})();
