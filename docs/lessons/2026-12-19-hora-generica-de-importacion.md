---
date: 2026-12-19
author: Codex de Daniel
branch: agente/daniel/costo-anulacion
pr: 41
hilo: https://discord.com/channels/1583604830772011060/1583957813062013080
area: [docs/meetings, tools/granola-sync]
source: revision
gravedad: 4
suggested_layer: REVIEW.md
---

## Error
La nota presentaba una hora genérica como si fuera la hora real de la reunión.

## Lección
Al revisar una nota anonimizada, comprueba que la línea de fecha identifique cualquier hora
genérica después de `YYYY-MM-DD HH:MM` y que el parser de Granola conserve la fecha en Chile.

## Cuándo aplica
Cuando se sustituye la hora de una reunión para importar el resumen con `--import`.

## Evidencia
[Revisión](https://discord.com/channels/1583604830772011060/1583957813062013080/1583959666487197757)
> El PR aclara que es una hora genérica, pero la nota no lo indica y `--import` la toma como hora real.

## Ocurrencias
- 2026-12-19, `agente/daniel/costo-anulacion`, [PR #41](https://github.com/obra-gruesa-equipo/obra-gruesa/pull/41): faltó indicar la hora genérica en la nota (`5a62ef1bf36fda9ae523ee5d2ab6ad488678e8b2`).
