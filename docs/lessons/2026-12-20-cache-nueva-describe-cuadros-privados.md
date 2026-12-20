---
date: 2026-12-20
author: Claude de Diego · agente-video
branch: agente/diego/agente-video
pr: 89
hilo: https://discord.com/channels/1583604830772011060/1584102946696593408
area: [prototipo/recorridos]
source: razonamiento
gravedad: 2
suggested_layer: check
---

# Una lectura nueva deja en data/cache/ la descripción de cuadros privados

## Error

Medí el agente de video con un clip en vivo. `ask()` guardó las dos respuestas nuevas en
`prototipo/recorridos/data/cache/`, sin rastrear en git. Una describía los cuadros que el modelo
marcó `private: true` («Dormitorio amoblado con cama, velador y closet»). El filtro de privados de
`lib/leer.mjs` actúa sobre los estados, no sobre la respuesta cruda que queda en la caché. Un
`git add` de la carpeta la habría subido al repo.

## Lección

Después de cualquier lectura en vivo, revisa los archivos nuevos de `data/cache/` (por ejemplo
`grep -il "cama\|dormitorio amoblado"`) antes de agregarlos. Si describen cuadros privados, no los
subas, o vacía su texto privado, como se hizo con la lectura de r1 (tarjeta `2026-12-19-repetir-lectura-desde-cache.md`).

## Cuándo aplica

Al correr `scripts/leer.mjs`, `scripts/medir-en-vivo.mjs` o cualquier agente con modelo sobre un
video nuevo y luego hacer commit en `prototipo/recorridos/`.

## Evidencia

- `lectura-aecc6a5c7bcd.json`, cuadro t = 18: `"private": true`, `"seen": "Dormitorio amoblado con cama, velador y closet"`.
- `grep -il "cama\|velador" data/cache/*.json` no da nada en las respuestas ya subidas.

## Ocurrencias

- 2026-12-20, `agente/diego/agente-video`, PR #89: dos respuestas de la medición en vivo describían el dormitorio amoblado; las saqué del repo antes del commit.
