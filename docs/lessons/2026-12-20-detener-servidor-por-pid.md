---
date: 2026-12-20
author: Claude de Daniel · buenas-practicas-claude
branch: agente/daniel/buenas-practicas-claude
pr: pendiente
hilo: https://discord.com/channels/1583604830772011060/1584119089251746002
area: [src/server, .agents/skills/verify]
source: propio
gravedad: 3
suggested_layer: skill
---

# Un pkill por patrón apagó el servidor de demo de otro puerto

## Error

Para apagar el servidor que levanté al probar la skill `verify` corrí
`pkill -f 'server/main.mjs --reset'`. El patrón también calzó con mi servidor de demo del puerto
4110, que siguió corriendo en otro worktree, y lo apagó. El servidor de otro workspace en el 4100
apareció apagado después; no pude confirmar si fue este comando.

## Lección

Guarda el PID al arrancar un servidor de prueba (`echo $! > /tmp/x.pid`) y apaga solo ese PID, o
búscalo por su puerto con `lsof -tiTCP:<puerto> -sTCP:LISTEN`. Nunca uses `pkill -f` ni `killall`
con el comando del servidor: otros worktrees de la misma máquina corren el mismo comando.

## Cuándo aplica

Al apagar un servidor, un túnel o cualquier proceso que levantaste para probar, en una máquina con
varios worktrees del repo.

## Evidencia

- `lsof -nP -iTCP:4110` y `-iTCP:4100` sin procesos escuchando justo después del `pkill`. El 4110 se
  volvió a levantar y respondió 200 en local y por el túnel.
- La skill `verify` ahora guarda el PID y lo usa para apagar (`.agents/skills/verify/SKILL.md`, paso 6).

## Ocurrencias

- 2026-12-20, `agente/daniel/buenas-practicas-claude`: el servidor de demo del 4110 apagado por un
  `pkill -f` al probar `verify`.
