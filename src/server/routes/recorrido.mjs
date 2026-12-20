// Bridge to the recorrido prototype server (prototipo/recorridos). It serves
// its tomorrow risks as /manana findings so one demo can run both servers:
// the recorrido on its port, this server on its own.
import { findingsDesdeEstado } from "../../recorrido/puente.mjs";

const upstreamBase = () => (process.env.RECORRIDO_URL || "http://127.0.0.1:4320").replace(/\/$/, "");

export const routes = [
  {
    method: "GET",
    path: "/api/recorrido/manana",
    handler: async (req, res, ctx) => {
      let estado;
      try {
        const upstream = await fetch(`${upstreamBase()}/api/estado`, { signal: AbortSignal.timeout(4000) });
        if (!upstream.ok) throw new Error(`upstream ${upstream.status}`);
        estado = await upstream.json();
      } catch {
        return ctx.send(502, { error: "El prototipo de recorridos no responde. Inicia su servidor en el puerto 4320 o define RECORRIDO_URL." });
      }
      const findings = findingsDesdeEstado(estado, ctx.store.all("actors"));
      return ctx.send(200, { findings, total: findings.length, en_proceso: Boolean(estado.en_proceso) });
    },
  },
];
