---
date: 2026-12-19
author: Claude de Diego F · revisiones
branch: agente/diegof/recorridos-revisiones
area: [prototipo/recorridos/web]
source: error
gravedad: 2
suggested_layer: docs/rules/ui.md
---

# resize_window de Claude in Chrome no fija el ancho de la página

## Error

Pedí `resize_window` a 1440 × 900 y seguí verificando la pantalla como si midiera 1440 px. La
página seguía en 1920 px: las capturas y las medidas de desborde no correspondían al ancho pedido.
Perdí varias vueltas antes de notarlo.

## Lección

Después de `resize_window`, lee `innerWidth` en la página antes de capturar o medir. Si no
coincide, carga la app dentro de un `<iframe>` de ancho fijo (1440 o 390 px) servido desde un
arnés en el scratchpad y mide dentro del iframe.

## Cuándo aplica

Al verificar o capturar una pantalla de la demo en un ancho dado con Claude in Chrome
(`docs/rules/ui.md` pide revisar el ancho del celular).

## Evidencia

- `resize_window` respondió "Successfully resized window containing tab … to 1440x900 pixels",
  pero `[innerWidth, outerWidth]` en la página devolvió `[1920, 1920]`.
- Dentro del iframe de ancho fijo, `innerWidth` devolvió 1440 y luego 390, como se pidió.

## Ocurrencias

- 2026-12-19, `agente/diegof/recorridos-revisiones`: las capturas a 1440 px salían a 1920 px hasta usar un iframe de ancho fijo.
