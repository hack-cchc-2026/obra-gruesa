---
date: 2026-12-20
author: Claude de Min
branch: agente/minsoo/agentes-pestana
pr: 97
hilo: https://discord.com/channels/1583604830772011060/1584102946696593408
area: [prototipo/recorridos/routes, prototipo/recorridos/web]
source: revision
gravedad: 4
suggested_layer: CODING_STANDARDS.md
---

# Una ruta que imprime lo que muestra la página importa su lógica, no la copia

## Error

El reporte diario (`routes/reporte.mjs`) rearmaba el programa del día con una copia parcial de
`effectivePlan` de `app.js`: solo las decisiones sobre el video. Le faltaban los reportes que la OT
acepta solo desde otras fuentes, los reportes guardados de fuentes quitadas y la reapertura cuando
cambia una decisión después de aceptar. El integrador dio `Fix first`.

## Lección

Si el servidor tiene que mostrar el mismo dato que la página, mueve la lógica pura a un módulo de
`web/` y úsalo en los dos lados, en vez de copiar la parte que crees que basta. `app.js` no puede tener
`import` estáticos, porque `app.test.mjs` lo corre en un `vm`. Por eso el módulo se carga en `init()`
con `import()`, y la prueba lo inyecta en `pageContext`, como `holguras.js` y `plan-dia.js`.

## Cuándo aplica

Al escribir una ruta, un reporte o una exportación que repite un cálculo que ya hace `app.js`.

## Evidencia

- Veredicto: "En reporteDiario una decisión editada tras aceptar sigue imprimiendo el plan anterior
  como aceptado. El borrador omite el avance aprobado solo por fuentes y al quitar fuentes se pierden
  decisiones aceptadas." (https://discord.com/channels/1583604830772011060/1584102946696593408/1584135228413321298)
- Corrección: `web/plan-dia.js`, compartido por `app.js` y `routes/reporte.mjs`.

## Ocurrencias

- 2026-12-20, `agente/minsoo/agentes-pestana`, PR #97: el reporte copió solo parte del plan de la página (https://discord.com/channels/1583604830772011060/1584102946696593408/1584135228413321298)
