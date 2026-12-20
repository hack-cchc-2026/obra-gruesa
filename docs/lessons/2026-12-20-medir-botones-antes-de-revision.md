---
date: 2026-12-20
author: Codex · recorridos
branch: agente/minsoo/recorridos-4-pestanas
pr: 77
hilo: https://discord.com/channels/1583604830772011060/1583963616837898301
area: [prototipo/recorridos/web]
source: revision
gravedad: 4
suggested_layer: check
---

# Medir los botones al cargar el ejemplo

## Error

Las cuatro pestañas cabían en el teléfono, pero los botones numerados quedaban bajo el mínimo de 44 px de `docs/rules/ui.md`.

## Lección

Carga el ejemplo y espera a que aparezcan las cartas. En cada pestaña mide el ancho y el alto de los botones visibles a 390 y 1440 px. Guarda los recortes de los controles y los recuentos junto con el cambio.

## Cuándo aplica

Al cambiar la navegación o los controles de Recorridos.

## Evidencia

«En Chrome a 390 px medí los botones numerados de revisión en 36 × 36 px.» La regla móvil estaba en `prototipo/recorridos/web/app.css:712`.

## Ocurrencias

- 2026-12-20, `agente/minsoo/recorridos-4-pestanas`, [PR 77](https://github.com/obra-gruesa-equipo/obra-gruesa/pull/77). La revisión detectó el tamaño y la falta de capturas (`b4d688d42bbf225e47eae08917e9c7317659346c`).
