// Printable hoja de respaldo of a registered adicional: one page, no money.
import { decimal, fechaLarga, fuentesDelAdicional, nPresentes } from "./hh.mjs";

const TZ = "America/Santiago";
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const hora = (iso) => new Intl.DateTimeFormat("es-CL", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso));
const fechaHora = (iso) => `${fechaLarga(new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(iso)))}, ${hora(iso)}`;
const diaCorto = (iso) => new Intl.DateTimeFormat("es-CL", { timeZone: "UTC", day: "numeric", month: "short" }).format(new Date(`${iso}T12:00:00Z`)).replace(".", "");
const KIND = { audio: "Audio", mensaje: "Mensaje", tarja: "Tarja", foto: "Foto" };

function evidenceRow(e, state, fecha) {
  const message = typeof e.ref === "string" ? state.messages.find((m) => m.id === e.ref) : null;
  const cuando = message ? hora(message.at) : e.kind === "tarja" ? diaCorto(fecha) : "";
  const photo = e.kind === "foto" && typeof e.ref === "string" && /\.(jpe?g|png|webp)$/i.test(e.ref) ? e.ref : message?.photo;
  return `<li>
      <span class="k">${esc(KIND[e.kind] || e.kind)}</span>
      <span class="t">${esc(cuando)}</span>
      <span class="d">${esc(e.text || e.label)}</span>
      ${photo ? `<img src="/media/fotos/${encodeURIComponent(photo)}" alt="Foto de la evidencia">` : ""}
    </li>`;
}

export function hojaRespaldo(adicional, state) {
  const { audio, fecha, partida, tarja, estimacion: est } = fuentesDelAdicional(adicional, state);
  const front = state.fronts.find((f) => f.id === partida?.front_id) || null;
  const capataz = state.actors.find((a) => a.id === audio?.from_id) || null;
  const obra = state.meta.obra?.name || "Obra sin nombre";
  const simulado = Boolean(state.meta.simulated);
  const segunCapataz = `${adicional.personas} personas, según el capataz.`;
  const quienes = est.cruce === "sin_tarja"
    ? `${segunCapataz} No hay tarja del día para nombrarlas.`
    : est.presentes === 0
      ? `${segunCapataz} La tarja de ese día no marca presentes en la cuadrilla.`
      : `${tarja.presentes.map((w) => w.name).join(", ")}. Presentes en la tarja de ese día.`;
  const rango = {
    sin_tarja: `Sin rango. No hay tarja del día para cruzar, así que las ${decimal(est.hh)} HH salen solo de lo que dijo el capataz.`,
    coincide: `Sin rango: el audio y la tarja dicen lo mismo, ${decimal(est.hh)} HH.`,
    difiere: `Entre ${decimal(est.rango.min)} y ${decimal(est.rango.max)} HH, porque el capataz dijo ${adicional.personas} personas y la tarja marca ${nPresentes(est.presentes)}.`,
  }[est.cruce];
  const contexto = [
    est.tope != null ? `Tope del día: ${decimal(est.tope)} HH (presentes × jornada de 8,4 h).` : "",
    est.programa_hh ? `La partida tiene ${decimal(est.programa_hh)} HH programadas; este adicional es el ${Math.round((est.hh / est.programa_hh) * 100)} % de eso.` : "",
  ].filter(Boolean).join(" ");

  return `<!doctype html>
<html lang="es-CL">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Respaldo N° ${esc(adicional.respaldo)} · ${esc(obra)}</title>
<style>
  :root { --ink: #1b1a18; --muted: #5f5a52; --line: #d9d4ca; --warn-bg: #fff6e0; --warn: #7a4b00; }
  * { box-sizing: border-box; }
  body { margin: 0; background: #f3f1ec; color: var(--ink); font: 15px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif; }
  .hoja { max-width: 820px; margin: 24px auto; background: #fff; padding: 32px 36px; border: 1px solid var(--line); }
  header { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; border-bottom: 2px solid var(--ink); padding-bottom: 12px; }
  h1 { margin: 0; font-size: 30px; line-height: 1.1; }
  .obra { margin: 4px 0 0; color: var(--muted); }
  .print { min-height: 44px; padding: 0 18px; border: 2px solid var(--ink); background: #fff; border-radius: 10px; font: inherit; font-weight: 700; cursor: pointer; }
  .sim { margin: 12px 0 0; padding: 6px 10px; background: var(--warn-bg); color: var(--warn); font-size: 13px; border-radius: 6px; }
  section { padding: 12px 0; border-bottom: 1px solid var(--line); }
  h2 { margin: 0 0 4px; font-size: 12px; letter-spacing: .06em; text-transform: uppercase; color: var(--muted); }
  p { margin: 0; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0 24px; }
  .hh { display: flex; align-items: baseline; gap: 12px; flex-wrap: wrap; }
  .big { font-size: 34px; font-weight: 800; }
  .small { color: var(--muted); }
  ul { margin: 6px 0 0; padding-left: 18px; }
  .notas li { font-size: 13px; color: var(--muted); }
  .ev { list-style: none; padding: 0; }
  .ev li { display: grid; grid-template-columns: 76px 64px 1fr; gap: 2px 10px; padding: 4px 0; align-items: start; }
  .ev .k { font-weight: 700; }
  .ev .t { color: var(--muted); font-variant-numeric: tabular-nums; }
  .ev img { grid-column: 3; max-height: 120px; max-width: 200px; border-radius: 4px; }
  .cobro { margin-top: 14px; padding: 10px 12px; border: 2px solid var(--ink); font-weight: 700; }
  footer { margin-top: 12px; font-size: 12px; color: var(--muted); }
  a { color: inherit; }
  @media (max-width: 600px) {
    .hoja { margin: 0; padding: 20px 18px; border: 0; }
    header { flex-direction: column; }
    .grid { grid-template-columns: 1fr; gap: 12px; }
    .ev li { grid-template-columns: 70px 1fr; }
    .ev .d, .ev img { grid-column: 1 / -1; }
  }
  @page { margin: 12mm; }
  @media print {
    body { background: #fff; font-size: 11.5px; }
    .hoja { max-width: none; margin: 0; padding: 0; border: 0; }
    .print { display: none; }
    h1 { font-size: 24px; }
    .big { font-size: 26px; }
    section { padding: 8px 0; break-inside: avoid; }
    .ev img { max-height: 80px; }
    .sim, .notas li, footer { font-size: 10px; }
    .sim { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
</style>
</head>
<body>
<main class="hoja">
  <header>
    <div>
      <h1>Respaldo N° ${esc(adicional.respaldo)}</h1>
      <p class="obra">${esc(obra)} · Adicional registrado</p>
    </div>
    <button class="print" type="button" onclick="window.print()">Imprimir</button>
  </header>
  ${simulado ? '<p class="sim">Escena de demo: personas, programa, tarja y mensajes son simulados. Frentes y fotos son reales.</p>' : ""}

  <section>
    <h2>Qué</h2>
    <p>Trabajo fuera de programa en la partida <strong>${esc(partida?.name || "partida sin nombre")}</strong>${partida?.specialty ? ` (${esc(partida.specialty)})` : ""}.</p>
    ${audio ? `<p class="small">"${esc(audio.audio?.transcript || audio.text)}"</p>` : ""}
  </section>

  <section class="grid">
    <div>
      <h2>Dónde</h2>
      <p>${esc(front?.name || "Frente sin nombre")}${front?.description ? `. ${esc(front.description)}` : ""}</p>
    </div>
    <div>
      <h2>Cuándo</h2>
      <p>${esc(fechaLarga(fecha))}${audio ? `. Audio recibido a las ${esc(hora(audio.at))}` : ""}</p>
    </div>
  </section>

  <section>
    <h2>Quiénes</h2>
    <p>${capataz ? `Cuadrilla de ${esc(capataz.name)} (capataz${capataz.specialty ? `, ${esc(capataz.specialty.toLowerCase())}` : ""}): ` : ""}${esc(quienes)}</p>
  </section>

  <section>
    <h2>Horas hombre</h2>
    <div class="hh">
      <span class="big">${esc(decimal(est.hh))} HH</span>
      <span class="small">${esc(adicional.personas)} personas × ${esc(decimal(adicional.horas))} h</span>
    </div>
    <p>${esc(rango)} ${esc(contexto)}</p>
    <p class="small">Método: ${esc(est.metodo)}</p>
    <ul class="notas">
      ${est.fuentes.map((f) => `<li>Fuente: ${esc(f.detalle)}${f.simulado ? " (simulado)" : ""}${f.url ? ` · <a href="${esc(f.url)}">${esc(new URL(f.url).hostname)}</a>` : ""}</li>`).join("\n      ")}
      ${est.supuestos.map((s) => `<li>Supuesto: ${esc(s)}</li>`).join("\n      ")}
    </ul>
  </section>

  <section>
    <h2>Evidencia</h2>
    <ul class="ev">
      ${(adicional.evidencia || []).map((e) => evidenceRow(e, state, fecha)).join("\n      ")}
    </ul>
  </section>

  <section>
    <h2>Aprobación</h2>
    <p>${esc(adicional.aprobado_por || "Sin aprobación registrada")}${adicional.aprobado_at ? `, el ${esc(fechaHora(adicional.aprobado_at))} (hora de Chile)` : ""}.</p>
  </section>

  <p class="cobro">Este respaldo no fija un cobro. El cobro se decide con el mandante.</p>
  <footer>Hoja generada por la torre de control de ${esc(obra)}.</footer>
</main>
</body>
</html>
`;
}
