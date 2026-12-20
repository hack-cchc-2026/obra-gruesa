// D6 HTTP routes: create avisos, record acuses, and schedule hour-based constraint watches.
import { getAvisosService } from "../../avisos/servicio.mjs";

function handle(fn) {
  return async (req, res, ctx) => {
    try {
      await fn(req, res, ctx);
    } catch (err) {
      if (err.status) return ctx.send(err.status, { error: err.message });
      throw err;
    }
  };
}

export async function init(store) {
  const svc = getAvisosService(store);
  await svc.ready;
}

export const routes = [
  {
    method: "GET",
    path: "/api/avisos",
    handler: (req, res, ctx) => {
      const svc = getAvisosService(ctx.store);
      ctx.send(200, { avisos: svc.listAvisos() });
    },
  },
  {
    method: "POST",
    path: "/api/avisos",
    handler: handle((req, res, ctx) => {
      const svc = getAvisosService(ctx.store);
      const result = svc.crearAviso(ctx.body || {});
      ctx.send(201, result);
    }),
  },
  {
    method: "POST",
    path: "/api/avisos/:id/acuse",
    handler: handle(async (req, res, ctx) => {
      const svc = getAvisosService(ctx.store);
      const result = await svc.acusarRecibo(ctx.params.id, ctx.body || {});
      ctx.send(200, result);
    }),
  },
  {
    method: "POST",
    path: "/api/avisos/:id/vigilar",
    handler: handle((req, res, ctx) => {
      const svc = getAvisosService(ctx.store);
      const result = svc.programarVigilancia(ctx.params.id, ctx.body || {});
      ctx.send(200, result);
    }),
  },
];
