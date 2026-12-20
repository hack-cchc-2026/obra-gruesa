import { once } from "node:events";
import { createServer } from "node:http";
import { readdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { basename, dirname, join, extname, normalize } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createStore } from "../store/store.mjs";
import { buildSeed, PHOTO_DIR } from "../store/seed.mjs";
import { bindStore } from "../llamada/servicio.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = join(HERE, "..");
const WEB = join(SRC, "web");
loadEnv(join(SRC, ".env"));

const PORT = Number(process.env.PORT || 4100);

const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".mp3": "audio/mpeg",
  ".webm": "audio/webm", ".ogg": "audio/ogg", ".woff2": "font/woff2",
};

// Pages: a path prefix and the folder in src/web/ that serves it.
const PAGES = [
  { prefix: "/manana", dir: "manana" },
  { prefix: "/panel", dir: "panel" },
  { prefix: "/wsp", dir: "wsp" },
  { prefix: "/llamada/qr", dir: "llamada-qr" },
  { prefix: "/llamada", dir: "llamada" },
  { prefix: "/reporte", dir: "reporte" },
  { prefix: "/avisos", dir: "avisos" },
];

export async function start({ port = PORT, host: hostOption, store = createStore(), reset = false } = {}) {
  if (!store.meta().now) store.replace(buildSeed());
  bindStore(store);
  const routes = await loadRoutes(store);

  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, `http://${req.headers.host}`);
      if (url.pathname === "/") return redirect(res, "/manana");
      if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/media/")) {
        const match = matchRoute(routes, req.method, url.pathname);
        if (!match) return sendJson(res, 404, { error: "not found" });
        const body = ["POST", "PATCH", "PUT"].includes(req.method) ? await readBody(req) : null;
        const ctx = {
          store, params: match.params, body, query: Object.fromEntries(url.searchParams), req, res,
          send: (status, json) => sendJson(res, status, json),
        };
        return await match.route.handler(req, res, ctx);
      }
      if (url.pathname.startsWith("/shared/")) return serveFile(res, join(WEB, normalize(url.pathname)));
      const page = PAGES.find((p) => url.pathname === p.prefix || url.pathname.startsWith(p.prefix + "/"));
      if (page) {
        const rest = url.pathname.slice(page.prefix.length).replace(/^\//, "");
        const dir = join(WEB, page.dir);
        const asset = rest && join(dir, normalize(rest));
        if (asset && existsSync(asset) && statSync(asset).isFile()) return serveFile(res, asset);
        return serveFile(res, join(dir, "index.html"));
      }
      sendJson(res, 404, { error: "not found" });
    } catch (err) {
      if (err.code === "ERR_INVALID_URL" || err instanceof URIError) {
        return sendJson(res, 400, { error: "invalid URL" });
      }
      console.error(err);
      if (!res.headersSent) sendJson(res, 500, { error: err.message });
    }
  });

  const host = hostOption || (reset ? "127.0.0.1" : process.env.HOST || "127.0.0.1");
  server.listen(port, host);
  await once(server, "listening");
  try {
    prepareScene(store, reset);
  } catch (error) {
    server.close();
    throw error;
  }
  console.log(`Torre de control en http://${host}:${server.address().port}/manana`);
  return { server, store };
}

function prepareScene(store, reset) {
  if (reset || !store.meta().now) store.replace(buildSeed());
  else if (store.meta().simulated) {
    const { meta, actors, workers } = buildSeed();
    if (store.meta().date === meta.date) {
      for (const worker of workers) {
        if (store.get("workers", worker.id) ||
            (worker.days[meta.date] !== "SM" && worker.photo_pending_date !== meta.date)) continue;
        if (!store.get("actors", worker.foreman_id)) {
          store.insert("actors", actors.find((actor) => actor.id === worker.foreman_id));
        }
        store.insert("workers", worker);
      }
    }
  }
  // Keep saved scenes intact when upgrading from the original photo seed.
  if (store.get("messages", "M13")?.photo === "foto-05.jpg") {
    const { text } = buildSeed().messages.find((m) => m.id === "M13");
    for (const update of store.all("site_updates")) {
      if (update.message_id === "M13" && update.raw?.photo === "foto-05.jpg") {
        store.update("site_updates", update.id, { source_kind: "entered", raw: { text } });
      }
    }
    store.update("messages", "M13", { text, photo: null });
  }
}

async function loadRoutes(store) {
  const dir = join(HERE, "routes");
  const files = readdirSync(dir).filter((f) => f.endsWith(".mjs") && !f.endsWith(".test.mjs")).sort();
  const all = [];
  for (const f of files) {
    const mod = await import(pathToFileURL(join(dir, f)).href);
    await mod.init?.(store);
    for (const r of mod.routes || []) all.push({ ...r, file: f, parts: r.path.split("/").filter(Boolean) });
  }
  all.push({ method: "GET", path: "/media/fotos/:file", parts: ["media", "fotos", ":file"],
    handler: (req, res, ctx) => {
      const { file } = ctx.params;
      if (file !== basename(file) || /[\\\0]/.test(file) || !/\.(jpe?g|png|webp)$/i.test(file)) {
        return ctx.send(404, { error: "not found" });
      }
      return serveFile(res, join(PHOTO_DIR, file));
    },
  });
  return all;
}

function matchRoute(routes, method, pathname) {
  const parts = pathname.split("/").filter(Boolean);
  for (const route of routes) {
    if (route.method !== method || route.parts.length !== parts.length) continue;
    const params = {};
    const ok = route.parts.every((p, i) => {
      if (p.startsWith(":")) { params[p.slice(1)] = decodeURIComponent(parts[i]); return true; }
      return p === parts[i];
    });
    if (ok) return { route, params };
  }
  return null;
}

async function readBody(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw) return {};
  return (req.headers["content-type"] || "").includes("application/json") ? JSON.parse(raw) : { raw };
}

export function sendJson(res, status, json) {
  res.writeHead(status, { "content-type": TYPES[".json"], "cache-control": "no-store" });
  res.end(JSON.stringify(json));
}

function serveFile(res, file) {
  if (!existsSync(file) || !statSync(file).isFile()) return sendJson(res, 404, { error: "not found" });
  res.writeHead(200, { "content-type": TYPES[extname(file).toLowerCase()] || "application/octet-stream", "cache-control": "no-store" });
  res.end(readFileSync(file));
}

function redirect(res, to) {
  res.writeHead(302, { location: to });
  res.end();
}

export function loadEnv(file) {
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const reset = process.argv.includes("--reset");
  if (reset) process.env.LLM_MODE = "cache";
  await start({ reset });
}
