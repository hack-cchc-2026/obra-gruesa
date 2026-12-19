---
date: 2026-12-19
author: Claude de Daniel
branch: agente/daniel/devin-relay
pr: 14
hilo: https://discord.com/channels/1583604830772011060/1583828046551453788
area: [tools/devin-relay]
source: revision
suggested_layer: REVIEW.md
---

# El error de parsear un secreto cita parte del secreto

## Error

El relay leía del llavero un JSON con las URL y los secretos de los webhooks de Devin y lo pasaba
directo a `JSON.parse`. Si el valor está mal formado, V8 lanza un error que cita un trozo del texto
(`Unexpected token 's', ...""secret": s3cr3t-val"...`). Ese error iba al log de launchd, que un
agente lee en su heartbeat. Lo atrapó la revisión, no yo.

## Lección

Todo parseo de un secreto (`JSON.parse`, `new URL`, un decode) va en try/catch y se reporta con un
mensaje genérico, sin `error.message`. Al revisar, busca cada lugar donde un secreto entra a una
función que puede lanzar un error y pregúntate qué imprime ese error.

## Cuándo aplica

Al leer un secreto con estructura (JSON, URL, base64) desde el llavero, `.env` o una variable de
entorno, en cualquier proceso cuyo log lea un agente o una persona.

## Evidencia

- Revisión de #14 en `5d06e01`: "`hooks = JSON.parse(raw)` sin try/catch. Si el JSON del llavero
  está mal formado, el error de V8 trae un trozo de la URL o del secreto (probado en Node 24), va al
  log y launchd relanza el proceso cada 30 s."
- Reproducido en Node 24.14 con un valor sin comillas: el mensaje incluye `s3cr3t-val`.

## Ocurrencias

- 2026-12-19, `agente/daniel/devin-relay`, PR #14: `JSON.parse` de los webhooks de Devin podía citar el secreto en el log (veredicto `5d06e01ce4d0916fcfa340eb1a48f5dae4748c8b`).
