// HH of an adicional: what the capataz said, checked against the tarja of the day and the programa.
// Sources and why no public yield is used: docs/descubrimiento/fuentes/2026-12-20-d7-rendimientos-hh.md

// Ley 21.561: 42 h per week since 2026-04-26 (Dirección del Trabajo). Spread over a 5x2 turno.
export const JORNADA = {
  horas_semana: 42,
  dias_semana: 5,
  horas_dia: 42 / 5,
  fuente: "Ley 21.561: jornada ordinaria de 42 h semanales desde el 26 de abril de 2026 (Dirección del Trabajo)",
  url: "https://dt.gob.cl/portal/1626/w3-article-129222.html",
};

const round = (n) => Math.round(n * 10) / 10;
export const decimal = (n) => String(round(n)).replace(".", ",");
export const nPresentes = (n) => `${n} ${n === 1 ? "presente" : "presentes"}`;
export const fechaLarga = (iso) =>
  new Intl.DateTimeFormat("es-CL", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" }).format(new Date(`${iso}T12:00:00Z`));

/** Workers of the partida's capataz marked present ("P") in the tarja on `fecha`. */
export function tarjaDelDia(state, partida_id, fecha) {
  const item = findPartida(state, partida_id);
  if (!item?.foreman_id) return null;
  const crew = state.workers.filter((w) => w.foreman_id === item.foreman_id && w.days && fecha in w.days);
  if (!crew.length) return null;
  return {
    fecha, simulado: Boolean(state.meta?.simulated),
    presentes: crew.filter((w) => w.days[fecha] === "P").map((w) => ({ id: w.id, name: w.name })),
  };
}

export function findPartida(state, partida_id) {
  return [...(state.program_items || []), ...(state.program_reference || [])].find((i) => i.id === partida_id) || null;
}

// Mon–Fri days between two ISO dates, both included (turno 5x2).
function workdays(start, end) {
  let n = 0;
  for (let d = new Date(`${start}T12:00:00Z`); d <= new Date(`${end}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 1)) {
    if (d.getUTCDay() % 6 !== 0) n++;
  }
  return n;
}

/**
 * Estimates the HH of an adicional.
 * - personas, horas: what the capataz declared (audio or mensaje); declarado_simulado labels it.
 * - tarja: { fecha, simulado, presentes: [{ id, name }] } of the partida's cuadrilla, or null.
 * - referencia: { partida: programa row, simulado: boolean }, or null.
 * The rango only widens when the tarja disagrees with the declared personas; without data it is
 * a single point and `supuestos` says why. `cruce` is "sin_tarja", "coincide" or "difiere", and
 * `presentes` is the tarja count (null without tarja).
 */
export function estimarHH({ partida_id, personas, horas, tarja = null, referencia = null, declarado_simulado = false }) {
  if (!(personas > 0) || !(horas > 0)) throw new Error("estimarHH necesita personas y horas mayores que cero");
  const hh = round(personas * horas);
  const fuentes = [{ tipo: "declarado", detalle: `${personas} personas × ${decimal(horas)} h, dicho por el capataz`, simulado: declarado_simulado }];
  const supuestos = [];
  let [pMin, pMax] = [personas, personas];
  let tope = null;
  let programa_hh = null;
  const presentes = tarja ? tarja.presentes.length : null;
  const cruce = !tarja ? "sin_tarja" : presentes === personas ? "coincide" : "difiere";

  if (tarja) {
    fuentes.push({ tipo: "tarja", detalle: `Tarja del ${fechaLarga(tarja.fecha)}: ${nPresentes(presentes)} de la cuadrilla`, simulado: Boolean(tarja.simulado) });
    [pMin, pMax] = [Math.min(personas, presentes), Math.max(personas, presentes)];
    if (presentes !== personas) {
      supuestos.push(`El capataz dijo ${personas} personas y la tarja marca ${nPresentes(presentes)}: el rango cubre las dos cifras.`);
    }
    tope = round(presentes * JORNADA.horas_dia);
    fuentes.push({ tipo: "ley", detalle: JORNADA.fuente, url: JORNADA.url, simulado: false });
    supuestos.push(`Jornada de ${decimal(JORNADA.horas_dia)} h por día: las 42 h semanales repartidas en 5 días (turno 5x2). Cada empresa acuerda su reparto.`);
    // With nobody present the tarja contradicts the audio; the mismatch supuesto already says so.
    if (presentes > 0 && hh > tope) supuestos.push(`Las ${decimal(hh)} HH superan la jornada ordinaria de los presentes (${decimal(tope)} HH): revisar si hubo horas extra.`);
  } else {
    supuestos.push("Sin tarja del día: las personas son las que dijo el capataz, sin cruce.");
  }

  const item = referencia?.partida;
  if (item?.crew_size > 0 && item.start && item.end) {
    const dias = workdays(item.start, item.end);
    programa_hh = round(item.crew_size * dias * JORNADA.horas_dia);
    fuentes.push({
      tipo: "programa",
      detalle: `Programa de "${item.name}": ${item.crew_size} personas × ${dias} días × ${decimal(JORNADA.horas_dia)} h = ${decimal(programa_hh)} HH programadas`,
      simulado: Boolean(referencia.simulado),
    });
  } else {
    supuestos.push("Sin programa de la partida para comparar.");
  }
  const simulados = [...new Set(fuentes.filter((f) => f.simulado).map((f) => f.tipo === "declarado" ? "audio" : f.tipo))];
  if (simulados.length) supuestos.push(`Datos simulados para la demo: ${simulados.join(", ")}.`);
  supuestos.push("Sin rendimiento público aplicable: el adicional no trae cantidades (m² ni puertas) y las tablas revisadas son pagadas o de otro país.");

  const metodo = tarja
    ? `Personas × horas dichas por el capataz, cruzadas con los presentes de la tarja${programa_hh != null ? " y comparadas con las HH programadas de la partida" : ""}.`
    : "Personas × horas dichas por el capataz, sin cruce con la tarja.";

  return {
    partida_id, hh, rango: { min: round(pMin * horas), max: round(pMax * horas) },
    cruce, presentes, metodo, fuentes, supuestos, tope, programa_hh,
  };
}

const TZ = "America/Santiago";
export const chileDate = (iso) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(iso));

/** The source audio of a registered adicional, its Chile date and the inputs of estimarHH. */
export function fuentesDelAdicional(adicional, state) {
  const audioRef = adicional.evidencia?.find((e) => e.kind === "audio")?.ref;
  const audio = state.messages.find((m) => m.id === audioRef) || null;
  const fecha = audio ? chileDate(audio.at) : state.meta.date;
  const partida = findPartida(state, adicional.partida_id);
  const simulado = Boolean(state.meta?.simulated);
  const tarja = tarjaDelDia(state, adicional.partida_id, fecha);
  return {
    audio, fecha, partida, tarja,
    estimacion: estimarHH({
      partida_id: adicional.partida_id, personas: adicional.personas, horas: adicional.horas, tarja,
      referencia: partida ? { partida, simulado } : null,
      declarado_simulado: simulado,
    }),
  };
}
