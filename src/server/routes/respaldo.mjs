// Hoja de respaldo of a registered adicional (HTML, printable) and its HH estimate (JSON).
// `:id` is the adicional id or its respaldo number ("07" or "7").
import { fuentesDelAdicional } from "../../adicionales/hh.mjs";
import { hojaRespaldo } from "../../adicionales/hoja.mjs";

const NOT_FOUND = "No hay un adicional registrado con ese respaldo.";

function findAdicional(store, id) {
  return store.get("adicionales", id)
    || store.all("adicionales").find((a) => /^\d+$/.test(id) && Number(a.respaldo) === Number(id))
    || null;
}

function sendHtml(res, status, html) {
  res.writeHead(status, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
  res.end(html);
}

export const routes = [
  {
    method: "GET",
    path: "/api/adicionales/:id/respaldo",
    handler: (req, res, ctx) => {
      const adicional = findAdicional(ctx.store, ctx.params.id);
      if (!adicional) {
        return sendHtml(res, 404, `<!doctype html><html lang="es-CL"><meta charset="utf-8"><title>Respaldo no encontrado</title><p style="font:18px system-ui;margin:32px">${NOT_FOUND}</p></html>`);
      }
      sendHtml(res, 200, hojaRespaldo(adicional, ctx.store.snapshot()));
    },
  },
  {
    method: "GET",
    path: "/api/adicionales/:id/hh",
    handler: (req, res, ctx) => {
      const adicional = findAdicional(ctx.store, ctx.params.id);
      if (!adicional) return ctx.send(404, { error: NOT_FOUND });
      ctx.send(200, fuentesDelAdicional(adicional, ctx.store.snapshot()).estimacion);
    },
  },
];
