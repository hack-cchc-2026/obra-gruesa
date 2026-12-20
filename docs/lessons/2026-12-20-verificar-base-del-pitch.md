---
date: 2026-12-20
author: Software factory OG
branch: agente/daniel/devin-sf-llamada-marcaje
pr: 98
area: [prototipo/recorridos]
source: humano
gravedad: 4
suggested_layer: check
---

# Verificar la base del pitch antes de reservar archivos

## Error

Preparé la rama de llamadas desde main. Al incorporar la rama del pitch, la
comparación contra la base del PR enumeró 72 archivos, incluidos cambios ajenos a llamadas.

## Lección

Antes de reservar un PR del pitch, comprueba que la rama base contiene la
pantalla que se va a cambiar y que `git diff --name-only origin/<base>...HEAD`
enumera solo archivos del encargo. Así se comprueba que la reserva del
playbook de Discord corresponde al diff real.

## Cuándo aplica

Al abrir o cambiar la base de un PR que depende de otro PR del demo.

## Evidencia

- «el flujo del pitch (Fuentes, Revisión, Resumen, Mañana, Gantt) vive en la rama `agente/diego/recorridos`».

## Ocurrencias

- 2026-12-20, `agente/daniel/devin-sf-llamada-marcaje`, PR #98: la comparación contra la base del pitch incluyó 72 archivos antes de recrear la rama.
