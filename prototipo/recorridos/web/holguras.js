const day = iso => Date.parse(iso) / 86400000;
const isoDate = n => new Date(n * 86400000).toISOString().slice(0, 10);
const shortDate = iso => iso.slice(5).split("-").reverse().join("-");
const dateLabel = iso => new Date(iso).toLocaleDateString("es-CL", { day: "numeric", month: "short", timeZone: "UTC" });
const days = n => `${n} ${n === 1 ? "día" : "días"}`;

function groupOf(update, future) {
  if (update?.por_revisar || update?.mark === "sin_evidencia") return "por_revisar";
  if (update?.mark === "no_cumplido") return "no_cumplido";
  if (["cumplido", "en_plazo", "adelantado"].includes(update?.mark)) return "cumplido";
  return future ? null : "por_revisar";
}

// Inclusive calendar days. A successor can start the day after its last predecessor finishes.
export function forecast(obra, plan) {
  const today = day(obra.today);
  const updates = new Map(plan?.items.map(i => [i.id, i]));
  const rows = obra.items.map(item => {
    const update = updates.get(item.id);
    const start = day(item.start), end = day(item.end);
    const duration = end - start + 1;
    const planned = Math.round(100 * Math.max(0, Math.min(1, (today - start + 1) / duration)));
    const actual = update?.rejected || update?.por_revisar || update?.mark === "sin_evidencia"
      ? null : update?.seen_progress ?? null;
    return { item, update, start, end, duration, planned, actual, next: [],
      group: plan ? groupOf(update, start > today) : null };
  });
  const byId = new Map(rows.map(row => [row.item.id, row]));
  function project(row) {
    if (row.finish != null) return;
    if (row.visiting) throw new Error("Hay un ciclo en las dependencias del programa");
    row.visiting = true;
    // Crew sequencing affects dates. Mañana already reports double bookings separately.
    const dependencies = [...(row.item.depends_on ?? [])];
    if (row.item.crew_after) dependencies.push(row.item.crew_after);
    row.previous = dependencies.map(id => {
      const prev = byId.get(id);
      if (!prev) throw new Error(`Falta la partida ${id}`);
      project(prev);
      prev.next.push(row);
      return prev;
    });
    const ready = Math.max(...row.previous.map(p => p.finish + 1));
    row.margin = row.start - ready;
    row.shift = row.actual > 0 ? 0 : Math.max(0, -row.margin);
    // An observed start takes precedence over a forecast. Unknown progress alone implies no delay.
    const remaining = Math.ceil(row.duration * (100 - (row.actual ?? 0)) / 100);
    const behind = row.group === "no_cumplido" || (row.actual != null && row.actual < row.planned);
    row.finish = row.actual === 100 ? Math.min(today, row.end)
      : Math.max(row.end + row.shift, behind ? today + remaining : row.end);
    row.delay = Math.max(0, row.finish - row.end);
    row.projected = isoDate(row.start + row.shift);
  }
  rows.forEach(project);
  for (const row of rows) {
    row.slack = Math.min(...row.next.filter(n => !(n.actual > 0)).map(n => n.start - row.finish - 1));
    row.critical = row.delay > 0 && row.slack <= 0;
  }
  const milestone = rows.filter(r => r.item.milestone && r.start >= today).sort((a,b) => a.start - b.start)[0];
  const groups = { por_revisar: [], no_cumplido: [], fuera_de_programa: plan?.unplanned ?? [], cumplido: [] };
  for (const r of rows) if (r.group) groups[r.group].push(r);
  return { rows, groups, milestone };
}

const labels = { por_revisar: "Por revisar", no_cumplido: "No cumplido", fuera_de_programa: "Fuera de programa", cumplido: "Cumplido" };

function milestoneHtml(m, esc) {
  if (!m) return "";
  const result = m.shift ? `Se atrasa ${days(m.shift)} · nueva fecha ${shortDate(m.projected)}`
    : Number.isFinite(m.margin) ? `En fecha · ${days(m.margin)} de holgura al hito` : "Sin dependencias";
  return `<div class="schedule-goal ${m.shift ? "late" : ""}">
    <time datetime="${esc(m.item.start)}">${dateLabel(m.item.start)}</time>
    <div><span>Próximo hito</span><strong>${esc(m.item.name)}</strong></div>
    <b>${result}</b></div>`;
}

function impact(row, esc) {
  const effects = row.next.filter(n => n.shift && row.finish === n.start + n.shift - 1)
    .map(n => `${esc(n.item.name)} +${days(n.shift)}`);
  const status = row.critical ? "Crítica · sin holgura para la siguiente partida" : "Atraso estimado";
  return row.delay ? `<div class="schedule-impact"><b>+${days(row.delay)}</b> · ${status}${effects.length ? `<br>→ ${effects.join(", ")}` : ""}</div>` : "";
}

export function scheduleHtml(obra, plan, { esc, extraName, followup = () => "" }) {
  const { rows, groups, milestone } = forecast(obra, plan);
  const first = Math.min(day(obra.today), ...rows.map(r => r.start));
  const last = Math.max(day(obra.today), ...rows.map(r => r.finish), ...rows.map(r => r.end));
  const pct = n => 100 * n / (last - first + 1);
  const position = n => pct(n - first);
  const today = day(obra.today);
  const kpis = plan ? ["por_revisar", "no_cumplido", "fuera_de_programa"].map(key =>
    `<div class="schedule-count ${key}"><b>${groups[key].length}</b>${labels[key]}</div>`).join("") : "";
  const task = row => {
    const { item, update, actual, planned, start, duration, previous } = row;
    const dates = item.start === item.end ? dateLabel(item.start) : `${dateLabel(item.start)} al ${dateLabel(item.end)}`;
    const state = update?.rejected ? " · rechazado por la OT" : update?.report_id ? " · informado y aceptado" : "";
    const shifted = row.shift ? ` · inicio estimado ${shortDate(row.projected)}` : "";
    const real = actual == null ? "Sin dato" : `${actual}%`;
    const values = `<b>${real}</b><span>${planned}%</span>`;
    const progress = update?.mark
      ? `<button type="button" class="schedule-values" data-ref="item:${esc(item.id)}" data-mark="${esc(update.mark)}"
          aria-label="${esc(item.name)}. Real ${real}, plan ${planned}%. Ver evidencia">${values}</button>`
      : `<div class="schedule-values">${values}</div>`;
    return `<div class="schedule-row ${row.critical ? "critical" : ""}" data-task="${esc(item.id)}" data-after="${previous.map(p => esc(p.item.id)).join(" ")}">
      <div><strong>${esc(item.name)}</strong>
        <small>${dates}${state}${shifted}</small>
        ${impact(row, esc)}${followup(item.id)}</div>
      ${progress}
      <div class="schedule-track">
        <i style="left:${position(start)}%;width:${pct(duration)}%"><b style="width:${actual ?? 0}%"></b></i>
        ${row.delay ? `<em style="left:${position(start + row.shift)}%;width:${pct(duration + row.delay - row.shift)}%"></em>` : ""}
      </div></div>`;
  };
  const sections = Object.entries(groups).map(([key, list]) => {
    if (!list.length) return "";
    const content = key === "fuera_de_programa"
      ? list.map(u => `<button type="button" class="schedule-extra" data-mark="fuera_de_programa" data-ref="change:${esc(u.change_id)}">${esc(extraName(u))}</button>`).join("")
      : list.map(task).join("");
    return `<section><h3 class="${key}">${labels[key]}</h3>${content}</section>`;
  }).join("");
  const lines = rows.filter(r => r.next.length).map(row => {
    const link = n => {
      const gap = n.start - row.finish - 1;
      const effect = n.actual > 0 ? "ya comenzó" : gap < 0 ? `+${days(-gap)}` : `${days(gap)} de holgura`;
      return `<span class="schedule-link">${esc(n.item.name)} <small>${effect}</small></span>`;
    };
    return `<li class="${row.critical ? "critical" : ""}"><b>${esc(row.item.name)}</b>
      <span aria-hidden="true">→</span><div>${row.next.map(link).join("")}</div></li>`;
  });
  const chart = `<div class="schedule" style="--today:${position(today + 0.5)}%">
    ${milestoneHtml(milestone, esc)}
    <div class="schedule-tools"><div class="schedule-key"><span><i></i>Plan <i></i>Real <i></i>Proyección</span></div>
    ${lines.length ? `<details class="schedule-links"><summary>Dependencias y holguras</summary><ul>${lines.join("")}</ul></details>` : ""}
    </div>
    <div class="schedule-axis"><span>Partida</span><span class="schedule-values"><b>Real</b><span>Plan</span></span>
      <div>${[first, today, today + 7, today + 14, last].filter((n,i) => i === 1 || (n >= first && n <= last && Math.abs(n - today) > 2 && (i === 4 || last - n > 2)))
        .map(n => `<span class="${n === today ? "current" : ""}" style="left:${position(n + 0.5)}%">${n === today ? "Hoy " : ""}${dateLabel(isoDate(n))}</span>`).join("")}</div></div>
    ${sections}${rows.filter(r => !r.group).sort((a,b) => a.start - b.start).map(task).join("")}
    <p>Estimación en días corridos, con avance uniforme. El hito se calcula con la última partida que debe terminar antes de la recepción. Las partidas sin datos conservan su plan salvo que otra las atrase.</p></div>`;
  return { chart, kpis };
}

// Draw in pixels after layout so wrapped labels and reordered groups keep their endpoints.
export function drawLinks(chart) {
  const bounds = chart.getBoundingClientRect();
  if (bounds.width <= 680) return;
  const tasks = new Map([...chart.querySelectorAll("[data-task]")].map(el => [el.dataset.task, el]));
  const paths = [];
  for (const el of tasks.values()) {
    const to = el.querySelector(".schedule-track i").getBoundingClientRect();
    for (const id of el.dataset.after.split(" ").filter(Boolean)) {
      const prev = tasks.get(id);
      const from = prev.querySelector(".schedule-track i").getBoundingClientRect();
      const x = from.right - bounds.left, y = from.top + from.height / 2 - bounds.top;
      const end = to.left - bounds.left, bottom = to.top + to.height / 2 - bounds.top;
      const bend = Math.max(x + 5, (x + end) / 2);
      const route = end - x > 16 ? `H${bend} V${bottom}`
        : `h6 v12 H${end - 9} V${bottom}`;
      paths.push(`<path data-from="${id}" data-to="${el.dataset.task}" class="${prev.classList.contains("critical") ? "urgent" : ""}" d="M${x} ${y} ${route} H${end - 2} m-4 -4 l4 4 -4 4"/>`);
    }
  }
  chart.addEventListener("pointerover", event => {
    const row = event.target.closest("[data-task]");
    for (const path of chart.querySelectorAll(".schedule-arrows path")) {
      path.classList.toggle("highlight", Boolean(row && [path.dataset.from, path.dataset.to].includes(row.dataset.task)));
    }
  });
  chart.insertAdjacentHTML("beforeend", `<svg class="schedule-arrows" aria-hidden="true">${paths.join("")}</svg>`);
}
