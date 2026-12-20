---
date: 2026-12-19
author: Software factory OG
branch: agente/daniel/devin-sf-recorridos-splats
area: [prototipo/recorridos/reconstruccion]
source: razonamiento
gravedad: 2
suggested_layer: docs/rules/ui.md
---

# Medir tramos conectados antes de elegir las poses

## Error

Al comparar las poses para el paseo, el total de vistas registradas no distinguía un tramo caminable de varios grupos separados.

## Lección

Antes de elegir poses para un paseo, cuenta las vistas del mayor grupo unido por puntos compartidos. Evalúa por separado la calidad de las vistas reservadas e indica si son distintas entre métodos.

## Cuándo aplica

Al comparar reconstrucciones de un recorrido con cortes de video o poses estimadas por bloques.

## Evidencia

- "Triangulated/resection-supported poses: 118/158, points: 9592, reprojection: 0.886px". El conteo por puntos compartidos dio 46 en el grupo mayor. La comparación quedó documentada en `59cefac`.

## Ocurrencias

- 2026-12-19, `agente/daniel/devin-sf-recorridos-splats`: el total de VGGT ocultaba la separación entre tramos.
