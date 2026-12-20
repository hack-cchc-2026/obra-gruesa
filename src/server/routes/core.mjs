import { buildSeed } from "../../store/seed.mjs";

export const routes = [
  { method: "GET", path: "/api/state", handler: (req, res, ctx) => ctx.send(200, ctx.store.snapshot()) },
  {
    method: "GET", path: "/api/events",
    handler: (req, res, ctx) => {
      res.writeHead(200, {
        "content-type": "text/event-stream", "cache-control": "no-store", connection: "keep-alive",
      });
      res.write(": ok\n\n");
      const onChange = (event) => res.write(`event: change\ndata: ${JSON.stringify(event)}\n\n`);
      const ping = setInterval(() => res.write(": ping\n\n"), 15000);
      ctx.store.on(onChange);
      req.on("close", () => { clearInterval(ping); ctx.store.off(onChange); });
    },
  },
  {
    method: "POST", path: "/api/scene/reset",
    handler: (req, res, ctx) => { ctx.store.replace(buildSeed()); ctx.send(200, { ok: true }); },
  },
];
