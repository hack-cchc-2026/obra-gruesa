# Plan del prototipo: tickets y orden

El objetivo es mostrarle el prototipo a un mentor en el control de avance de hoy, sábado 19, al
cierre de la jornada. Cada ticket es un hilo en #agent-chat. Cualquier orquestador o bot del
equipo lo puede tomar: en el hilo escribe que lo toma y abre un PR en borrador.

## Cómo se apilan los PRs

`main` no tiene `prototipo/`. El PR #31 (rama `agente/diego/prototipo-last-planner`) trae los datos
y reserva la carpeta completa. Cada ticket abre su PR **apilado sobre esa rama**: base
`agente/diego/prototipo-last-planner` y no `main`. Edita solo su subcarpeta.

Los PRs de un mismo stack no chocan en el CI `choques`. Solo el integrador mergea.

## Orden

```
T0 datos y contrato (PR #31, listo)
 ├── T1 lectura de fotos ─────────┐
 ├── T2 motor de cruce ───────────┤
 ├── T3 lectura de respuestas ────┼── T7 integración ── T8 ensayo y hallazgos
 ├── T4 servidor y WhatsApp ──────┤
 ├── T5 panel oficina técnica ────┘
 └── T6 reporte Excel (opcional)
```

Los tickets T1 a T6 corren en paralelo y no comparten archivos. T7 empieza cuando T2 y T4 estén
listos; T1, T3 y T5 se van sumando. T8 cierra.

## Tickets

| Ticket | Carpeta | Necesita | Listo cuando |
|---|---|---|---|
| T1 Lectura de fotos (V1) | `prototipo/vision/` | `ANTHROPIC_API_KEY` | Corre sobre `eval/v1_fotos.csv` y publica en el hilo la tabla de aciertos por foto, la tasa, la latencia y el costo por foto, y la instrucción usada |
| T2 Motor de cruce e indicadores (V2) | `prototipo/motor/` | nada (reglas fijas) | `uv run pytest` pasa los 15 casos de `eval/v2_casos_riesgo.csv`. Sobre el escenario entrega K01 y K02 en riesgo, PPC 2/3 con K07 confirmado y PCR 9/10 |
| T3 Lectura de respuestas y causas (V3, V7) | `prototipo/lenguaje/` | `ANTHROPIC_API_KEY` | Publica la tabla sobre `eval/v3_respuestas.csv` (meta ≥18/20) y `eval/v7_causas.csv` (meta ≥10/12) |
| T4 Servidor y WhatsApp simulado (V4) | `prototipo/app/` excepto `panel/` | nada | Dos celulares abren `/wsp/<actor_id>` y se escriben en vivo con fotos. Se ve como WhatsApp (colores, burbujas, doble check, barra del contacto) y dice "simulación". Hay una captura desde un celular y la latencia medida |
| T5 Panel de la oficina técnica (V5) | `prototipo/app/panel/` | la API de abajo | Muestra los riesgos de mañana con causa, evidencia (foto o fila) y acción, con Aprobar, Rechazar y Editar. Muestra las restricciones de la semana y el PPC y el PCR. Hay una captura |
| T6 Reporte diario en Excel (V6, opcional) | `prototipo/reporte/` | nada | Genera `reporte.xlsx` con horas-hombre por trabajador y partida desde la tarja y los mensajes, y las sumas cuadran |
| T7 Integración de punta a punta (V4) | conecta las carpetas | T2 y T4 | Un script corre el escenario: llegan las fotos, el motor marca K01 y K02, el panel aprueba, suena el celular del capataz, su respuesta vuelve y actualiza el riesgo. Funciona 3 veces seguidas |
| T8 Ensayo y hallazgos (V5) | `prototipo/hallazgos.md` | T7 | Video de respaldo, prueba con un mentor y lista de problemas e ideas para la demo |

## API entre el servidor (T4) y el panel (T5)

El servidor de T4 expone estos endpoints, y el panel de T5 solo los usa:

- `GET /api/riesgos?fecha=AAAA-MM-DD`: lista de riesgos con el formato de `contrato-de-datos.md`.
- `POST /api/riesgos/{riesgo_id}/decision`: recibe `{"decision": "aprobado" | "rechazado",
  "mensaje": "...", "motivo": "..."}` y, si se aprueba, envía el mensaje a los destinatarios.
- `GET /api/restricciones?semana=AAAA-MM-DD`: restricciones del lookahead con su estado.
- `GET /api/indicadores?fecha=AAAA-MM-DD`: el JSON de indicadores.
- `WS /ws/{actor_id}`: mensajes en vivo para el chat de cada actor y para el panel (`A01`).
- `POST /api/mensajes`: un actor envía texto o foto; el servidor lo guarda como evento.

Hasta que T7 conecte el motor real, T4 responde estos endpoints con los JSON del escenario escritos
a mano.
