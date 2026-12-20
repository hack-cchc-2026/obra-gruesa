// Routes of the agents and the orchestrator (AGENTES.md, section 4).
export const routes = [
  ["GET", /^\/api\/agentes$/, (req, res, url, params, { send, estado }) => send(res, 200, { agentes: estado.lista() })],
  ["GET", /^\/api\/agentes\/registro$/, (req, res, url, params, { send, estado }) => send(res, 200, { registro: estado.registro() })],
  ["GET", /^\/api\/revisiones$/, (req, res, url, params, { send, orquestador }) => send(res, 200, orquestador.vigentes())],
];
