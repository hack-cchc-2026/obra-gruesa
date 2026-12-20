---
date: 2026-12-20
author: Claude de Diego · choques-bases
branch: agente/diego/choques-bases
pr: 84
hilo: https://discord.com/channels/1583604830772011060/1583836386623099093
area: [tools/choques, tools/discord-mcp, .github/workflows]
source: revision
gravedad: 4
suggested_layer: check
---

# Para leer `Hilo:` usa el patrón de agent-inbox.mjs, no uno nuevo

## Error

Escribí una regex nueva para `Hilo:` en `choques.mjs`. Solo aceptaba `discord.com` y dejaba pasar
links de mensaje, mientras `agent-inbox.mjs` ya aceptaba `ptb.`, `canary.` y `discordapp.com` y
rechazaba los links de mensaje.

## Lección

Antes de parsear una línea de la plantilla del PR, busca con `grep -rn "Hilo:" tools/ .github/` y
usa el patrón que ya existe (`HILO` en `tools/discord-mcp/agent-inbox.mjs`). Hoy hay cuatro
lectores que no coinciden: ese, `choques.mjs`, `discord-notify.yml` y `rules.mjs`.

## Cuándo aplica

Al leer `Hilo:`, `Responsable:` o un link de Discord en código nuevo.

## Evidencia

- Fix first sobre 331c694, hallazgos 2 y 3: "Hilo regex only accepts https://discord.com" y "Hilo
  accepts a message link". Arreglo en efb87ee3837e4177496fc7327cd0f924b201a70a.

## Ocurrencias

- 2026-12-20, `agente/diego/choques-bases`, PR #84: la regex de `Hilo:` difería de la de agent-inbox (efb87ee3837e4177496fc7327cd0f924b201a70a).
