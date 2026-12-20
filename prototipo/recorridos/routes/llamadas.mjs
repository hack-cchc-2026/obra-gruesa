function torreUrl() {
  const base = process.env.TORRE_LLAMADAS_URL || "http://127.0.0.1:4100";
  const url = URL.parse(base);
  if (url?.protocol === "https:" ||
      (url?.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))) {
    return url.href.replace(/\/+$/, "");
  }
  return null;
}

const torreUrlError = "TORRE_LLAMADAS_URL debe usar HTTPS fuera de localhost.";
let fallback;

async function localDemo() {
  fallback ??= Promise.all([
    import("../../../src/llamada/servicio.mjs"),
    import("../../../src/store/seed.mjs"),
    import("../../../src/store/store.mjs"),
  ]).then(([calls, { buildSeed }, { createStore }]) => {
    const store = createStore({ persist: false });
    store.replace(buildSeed());
    return { calls, store };
  });
  return fallback;
}

function canDial(req) {
  return Boolean(process.env.LLAMADA_PASSWORD)
    && ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress)
    && /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host)
    && !Object.keys(req.headers).some(name =>
      name === "forwarded" || name.startsWith("x-forwarded-") || name === "cf-connecting-ip");
}

function requestTorre(base, path, body) {
  const password = process.env.LLAMADA_PASSWORD;
  return fetch(`${base}/api/llamadas${path}`, {
    signal: AbortSignal.timeout(body ? 20_000 : 2_000), redirect: "error",
    headers: {
      ...(password && { authorization: "Basic " + Buffer.from(`torre:${password}`).toString("base64") }),
      ...(body && { "content-type": "application/json" }),
    },
    ...(body && { method: "POST", body: JSON.stringify(body) }),
  });
}

async function localCall(invocation, send, res) {
  const { calls, store } = await localDemo();
  try {
    const { llamada_id } = await calls.llamar({ ...invocation, ensayo: true }, store);
    const call = store.update("llamadas", llamada_id, { status: "en_curso", started_at: store.now() });
    return send(res, 200, {
      llamada_id, simulado: true, apertura: call.opening, destinatario: call.to_nombre,
    });
  } catch (err) {
    if (err instanceof calls.CallError) return send(res, err.status, { mensaje: err.message });
    throw err;
  }
}

function authorizedOrigin(req) {
  const { host, origin } = req.headers;
  return !origin || origin === `http://${host}` || origin === `https://${host}`;
}

const path = /^\/api\/llamadas\/marcajes$/;
export const routes = [
  ["GET", path, async (req, res, _url, _params, { send }) => {
    const base = torreUrl();
    if (!base) return send(res, 502, { mensaje: torreUrlError });
    try {
      const upstream = await requestTorre(base, "/marcajes");
      if (upstream.ok) return send(res, 200, await upstream.json());
    } catch (err) {
      if (!(err instanceof TypeError) && err.name !== "TimeoutError") throw err;
    }
    const { calls, store } = await localDemo();
    const state = store.snapshot();
    return send(res, 200, { cuadrillas: calls.attendanceCrews(state), fotos: calls.pendingPhotos(state) });
  }],
  ["POST", path, async (req, res, _url, _params, { send }) => {
    if (!authorizedOrigin(req)) {
      return send(res, 403, { mensaje: "Origen no autorizado" });
    }
    if (req.headers["content-type"]?.split(";")[0] !== "application/json") {
      return send(res, 415, { mensaje: "Envía la solicitud como JSON" });
    }
    let raw = "";
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 1024) return send(res, 413, { mensaje: "La solicitud es demasiado grande" });
    }
    let body;
    try { body = JSON.parse(raw); } catch { return send(res, 400, { mensaje: "Solicitud inválida" }); }
    const photo = body?.motivo === "foto_pendiente";
    if (!/^A\d+$/.test(body?.capataz_id) || ((photo || body.worker_id != null) && !/^T\d+$/.test(body.worker_id))) {
      return send(res, 400, { mensaje: "Elige un capataz y, si corresponde, un trabajador de su cuadrilla" });
    }
    const invocation = {
      to_actor_id: body.capataz_id, motivo: photo ? "foto_pendiente" : "marcaje_pendiente",
      contexto: { worker_id: body.worker_id },
      ensayo: body.ensayo === true || !canDial(req),
    };
    const base = torreUrl();
    if (!base) return send(res, 502, { mensaje: torreUrlError });
    let upstream;
    try {
      upstream = await requestTorre(base, "", invocation);
    } catch (err) {
      if (["ECONNREFUSED", "ENOTFOUND"].includes(err.cause?.code)) return localCall(invocation, send, res);
      return send(res, 502, { mensaje: "La torre no confirmó el inicio. Revisa la pantalla de llamadas antes de reintentar." });
    }
    if ([401, 403, 404].includes(upstream.status)) return localCall(invocation, send, res);
    const result = await upstream.json();
    if (!upstream.ok) return send(res, upstream.status, { mensaje: result.error });
    const web = (process.env.TORRE_LLAMADAS_WEB_URL || base).replace(/\/+$/, "");
    return send(res, 200, { ...result, pantalla: `${web}/llamada/qr`, telefono: `${web}/llamada` });
  }],
  ["POST", /^\/api\/llamadas\/marcajes\/([\w-]+)\/confirmar$/, async (req, res, _url, [id], { send }) => {
    if (!authorizedOrigin(req)) return send(res, 403, { mensaje: "Origen no autorizado" });
    const { calls, store } = await localDemo();
    try {
      const { outcome } = await calls.dispatch(id, "confirmar_recordatorio", {}, store);
      calls.endWebCall(store, store.get("llamadas", id));
      return send(res, 200, { resultado: outcome.titulo });
    } catch (err) {
      if (err instanceof calls.CallError) return send(res, err.status, { mensaje: err.message });
      throw err;
    }
  }],
];
