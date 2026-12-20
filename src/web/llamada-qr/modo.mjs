// How the big screen rings an example, from GET /api/llamadas/estado. Each channel has its own
// availability: ensayo applies to the web call only, so a real phone channel is never forced into
// the plan B because the web voice is not set up.
export function ringMode(info, { ensayoParam = false } = {}) {
  const real = Boolean(info.webrtc_real) || Boolean(info.telefono_por_defecto);
  return { ensayo: ensayoParam || !real, canToggle: real };
}
