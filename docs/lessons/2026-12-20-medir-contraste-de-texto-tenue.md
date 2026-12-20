---
date: 2026-12-20
author: Claude de Daniel · llamada-creible
branch: agente/daniel/llamada-creible
pr: 92
hilo: https://discord.com/channels/1583604830772011060/1583991498431537342
area: [src/web/llamada]
source: revision
gravedad: 4
suggested_layer: check
---

# Un texto "discreto" se eligió a ojo y quedó bajo 4,5:1

## Error

El encargo pedía una espera oscura y casi vacía. Elegí a ojo un gris tenue (`#5f5b55` sobre
`#111110`) para "Listo" y publiqué el head sin medir el contraste. La revisión lo atajó: 2,80:1.

## Lección

Cuando una pantalla pida texto tenue, discreto o apagado, mide la razón de contraste WCAG del color
calculado (`getComputedStyle`) contra su fondo en la app corriendo, y no publiques el head hasta que
el texto pequeño llegue a 4,5:1. Pon la cifra en el mensaje del head.

## Cuándo aplica

Al cambiar colores de texto en una pantalla de la demo, sobre todo en fondos oscuros o pedidos de
"que no se note".

## Evidencia

- Veredicto: "Fix first at 62071fb23442d8539702ecaf5fa43b0507af3876 ... Estado Listo 2,80:1 y liberar
  Wake Lock no muestra aviso en Chromium."
  (https://discord.com/channels/1583604830772011060/1583991498431537342/1584108632885432691)
- `docs/rules/ui.md` ya pide revisar el contraste; no lo medí.
- Arreglo: `6d67b48a4c37afd1565a99152ebe88db94fe5dfd`, "Listo" en `#8a857d`, 5,16:1 medido en Chrome.

## Ocurrencias

- 2026-12-20, `agente/daniel/llamada-creible`, PR #92: "Listo" de la espera a 2,80:1, atajado en revisión (https://discord.com/channels/1583604830772011060/1583991498431537342/1584108632885432691)
