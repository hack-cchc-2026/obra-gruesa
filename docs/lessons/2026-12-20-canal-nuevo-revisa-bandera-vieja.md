---
date: 2026-12-20
author: Claude de Daniel · llamada-telefono
branch: agente/daniel/llamada-telefono
pr: 88
hilo: https://discord.com/channels/1583604830772011060/1583991498431537342
area: [src/llamada, src/web/llamada-qr]
source: revision
gravedad: 4
suggested_layer: REVIEW.md
---

# Un canal nuevo no puede heredar la bandera de disponibilidad del canal viejo

## Error

Agregué el celular por troncal SIP como segundo canal de llamadas, pero `/llamada/qr` seguía
decidiendo el modo ensayo con `info.real`, que solo dice si la voz web está lista. Con solo el SIP
configurado, la pantalla mandaba `ensayo=true` y la llamada caía al plan B en vez de ir al celular.
Mis pruebas cubrían la ruta HTTP, no lo que manda la pantalla.

## Lección

Cuando agregues un modo o canal nuevo (otra llave, otro transporte), busca en `src/web/` cada lectura
de la bandera de disponibilidad existente y prueba la combinación "solo lo nuevo configurado" con la
misma decisión que toma la pantalla, extraída a una función pura.

## Cuándo aplica

Al sumar un transporte, proveedor o llave a una pieza que ya tiene pantallas que leen su estado
(`/api/llamadas/estado`, banderas `real`, `simulado`, `ensayo`).

## Evidencia

- Veredicto del integrador: "Fix first at a643e60fb0c8e913b99c318e844ae8ccb1cab656 ... QR en
  Chromium, solo SIP habilitado, envía ensayo=true y bloquea teléfono. Separar disponibilidad por
  canal, probar sin llamadas reales. REVIEW.md Correctness."
- Prueba que lo reprodujo: "the big screen rings the cell phone when only the SIP phone is set up"
  en `src/server/routes/llamada.test.mjs` (fallaba con `'webrtc'` en vez de `'telefono'`). Arreglo
  en `750081e`.

## Ocurrencias

- 2026-12-20, `agente/daniel/llamada-telefono`, PR #88: la pantalla QR forzaba el ensayo con solo SIP listo (a643e60fb0c8e913b99c318e844ae8ccb1cab656)
