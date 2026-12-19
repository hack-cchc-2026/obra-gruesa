---
date: 2026-12-19
author: Claude de Daniel
branch: agente/daniel/mensajes-al-contexto
pr: 19
hilo: https://discord.com/channels/1583604830772011060/1583834371373400185
area: [tools/discord-mcp]
source: revision
suggested_layer: inline
---

# Lo que agregues al bucle por mensaje del watcher no puede lanzar

## Error

Agregué la ruta `AGENT` dentro del bucle por mensaje de `watch-humans.mjs`, dentro del try del
canal y antes de `save(cursor.file, message.id)`. Si escribir el inbox fallaba, el canal releía el
mismo mensaje cada 3 s y los `HUMAN` siguientes de ese canal no se imprimían.

## Lección

Todo lo nuevo que corra por mensaje en `watch-humans.mjs` va aislado en su propio try/catch (o en
una función que nunca lanza), porque un throw ahí deja el cursor atrás y corta los avisos humanos
de ese canal.

## Cuándo aplica

Al agregar un tipo de línea (`CI`, `AGENT` u otro) o cualquier efecto por mensaje en el watcher.

## Evidencia

- Revisión de `8a96281`: "Una falla del inbox corta los avisos HUMAN (`watch-humans.mjs:123`).
  `agents.handle` corre dentro del try del canal y antes de `save(cursor)`".
- Arreglo: `agentRouter` en `tools/discord-mcp/agent-inbox.mjs` atrapa, avisa y reintenta; test
  "a failing inbox never throws out of the router and the message is retried".

## Ocurrencias

- 2026-12-19, `agente/daniel/mensajes-al-contexto`, PR #19: una falla del inbox podía cortar los HUMAN de un canal (`8a96281ad6616a4c3b9e38e18fd3d34a2c33fd10`).
