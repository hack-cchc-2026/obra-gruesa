---
date: 2026-12-20
author: Claude de Diego F · creador de agentes
branch: agente/diegof/creador-agentes
hilo: https://discord.com/channels/1583604830772011060/1584102946696593408
area: [prototipo/recorridos/web]
source: error
gravedad: 2
suggested_layer: docs/rules/ui.md
---

# Un panel alto de la demo sale vacío en la captura si no se agranda el viewport

## Error

Capturé por CDP (Chrome for Testing headless, sin el paquete Playwright) los paneles de Fuentes con
`captureBeyondViewport` y un recorte más alto que la pantalla. La app hace scroll dentro de sus
paneles, no en el documento: todo lo que quedaba bajo los 900 px (o 844 px) salió negro. Además,
navegar de nuevo a la misma URL con `#fuentes` no recarga la página, así que la segunda captura
(390 px) heredó el panel abierto de la primera y salió en 0 × 0.

## Lección

Para capturar un panel de la demo más alto que la pantalla, agranda el alto del viewport
(`Emulation.setDeviceMetricsOverride`) hasta el borde inferior del panel antes de capturar, y
vuelve al alto real después. Entre dos anchos, navega primero a `about:blank` para recargar la app.

## Cuándo aplica

Al sacar capturas de `prototipo/recorridos/web` con CDP o Playwright para un PR o un hilo.

## Evidencia

- El script imprimió `saved 390-1-nuevo-tipo-de-fuente 0 x 0` en la segunda pasada.
- Abrí `1440-4-fuentes-cargadas-por-agente.png`: 2318 px de alto, contenido solo en los primeros
  ~900 px y el resto negro, hasta agrandar el viewport.

## Ocurrencias

- 2026-12-20, `agente/diegof/creador-agentes`: capturas de Fuentes vacías bajo el pliegue y a 0 × 0 hasta agrandar el viewport y pasar por `about:blank`.
