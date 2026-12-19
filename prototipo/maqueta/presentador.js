const E = window.ESCENA;
const I = window.ICONOS;
const params = new URLSearchParams(location.search);
let paso = Math.min(Math.max(parseInt(params.get("paso") || "1", 10), 1), E.pasos.length) - 1;

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function ajustar() {
  const s = Math.min(innerWidth / 1920, innerHeight / 1080);
  $("stage").style.transform = `translate(${(innerWidth - 1920 * s) / 2}px, ${(innerHeight - 1080 * s) / 2}px) scale(${s})`;
}

function telSrc(p) {
  const t = E.pasos[p].tel;
  return `telefono.html?vista=${t.vista}&paso=${p + 1}${t.con ? `&con=${t.con}` : ""}`;
}

function render(primera) {
  const p = E.pasos[paso];
  $("logo").innerHTML = I("tower", 18);
  $("num").textContent = `${paso + 1} de ${E.pasos.length}`;
  $("hora").textContent = p.hora;
  $("titulo").textContent = p.titulo;
  $("nota").textContent = p.nota;
  $("steps").innerHTML = `
    <button class="p-arrow" type="button" data-ir="${paso - 1}" ${paso === 0 ? "disabled" : ""} aria-label="Paso anterior">${I("back", 20)}</button>
    ${E.pasos.map((s, i) => `
      <button type="button" class="p-step ${i === paso ? "on" : ""} ${i < paso ? "done" : ""}" data-ir="${i}">
        <span class="n">${i < paso ? I("check", 14) : i + 1}</span>
        <span class="t"><time>${esc(s.hora)}</time>${esc(s.titulo)}</span>
      </button>`).join("")}
    <button class="p-arrow" type="button" data-ir="${paso + 1}" ${paso === E.pasos.length - 1 ? "disabled" : ""} aria-label="Paso siguiente">${I("arrowRight", 20)}</button>`;

  if (primera) {
    $("panel").src = `panel.html?embed=1&paso=${paso + 1}`;
    $("tel").src = telSrc(paso);
    return;
  }
  $("panel").contentWindow.postMessage({ tipo: "paso", paso }, "*");
  const t = p.tel;
  $("tel").contentWindow.postMessage({ tipo: "telefono", vista: t.vista, con: t.con, paso }, "*");
  history.replaceState(null, "", `?paso=${paso + 1}`);
}

function irA(n) {
  if (n < 0 || n >= E.pasos.length || n === paso) return;
  paso = n;
  render(false);
}

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-ir]");
  if (b) irA(Number(b.dataset.ir));
});
document.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight") irA(paso + 1);
  if (e.key === "ArrowLeft") irA(paso - 1);
});
window.addEventListener("message", (e) => {
  const d = e.data || {};
  if (d.tipo === "tecla") irA(paso + (d.key === "ArrowRight" ? 1 : d.key === "ArrowLeft" ? -1 : 0));
  if (d.tipo === "llamada" && e.source === $("tel").contentWindow) $("panel").contentWindow.postMessage(d, "*");
  if (d.tipo === "llamada-fin" && E.pasos[paso].tel.vista === "llamada") setTimeout(() => irA(paso + 1), 1800);
});
window.addEventListener("resize", ajustar);
ajustar();
render(true);
