# Fuentes de información

El recorrido en video no es la única fuente. Esta pestaña junta lo que llega de la obra durante el
día: el WhatsApp del equipo, fotos sueltas, órdenes de compra, planos, la carta Gantt y la
planificación del día. Los archivos de ejemplo se rotulan como simulados. El video subido y el
texto ingresado o importado desde WhatsApp son fuentes reales de la revisión. El chat de demo no
está conectado a Meta: no recibe ni envía mensajes de la aplicación WhatsApp.

Archivos:

- `lib/fuentes.mjs`: funciones puras sobre el payload `{ fuentes, evidencias, planificacion }`.
- `data/fixtures/fuentes/ejemplo.json`: el set de ejemplo. Las fotos de `media/` son dibujos SVG
  genéricos hechos para la demo, no fotos de la obra.
- `web/fuentes.js` y `web/fuentes.css`: la pestaña. `mountFuentes(rootEl, { onVideo, onVideoEjemplo, onCambio })`.

## API

| Ruta | Qué hace |
|---|---|
| `GET /api/fuentes` | Devuelve el payload completo. |
| `POST /api/fuentes` | Agrega una fuente. Acepta JSON `{ tipo, nombre, formato? }` o el archivo en el cuerpo con `?nombre=…&tipo=…`. Sin `tipo`, lo deduce del nombre. |
| `POST /api/fuentes/whatsapp` | Recibe `{ texto, actor_id?, item_id? }` y publica el mensaje en Fuentes y la revisión. |
| `POST /api/fuentes/ejemplo` | Carga el set de ejemplo completo (todos los tipos salvo el video). Cargarlo dos veces no duplica nada. |
| `DELETE /api/fuentes` | Vacía las fuentes. |
| `GET /api/fuentes/media/<archivo>.svg` | Sirve las fotos simuladas del set. |

- Evento SSE `fuentes` con el payload completo cada vez que cambia. `/api/eventos` lo manda también
  al conectarse.
- Cuando el servidor recibe un recorrido (`POST /api/recorridos` o `/api/recorridos/ejemplo`), lo
  agrega como fuente `video` (`id: video-<recorrido>`, `simulado: false`). El video no trae
  evidencias: sus cambios siguen viniendo del flujo del recorrido.
- `POST /api/reiniciar` también vacía las fuentes. Las fuentes viven en memoria: el servidor no
  restaura el estado entre reinicios. Los videos subidos se guardan en `data/subidas/`. Al aceptar
  el programa, se guardan también las fuentes, revisiones, decisiones y riesgos en `data/estado.json`.
- Un tipo desconocido, un video por esta ruta o un archivo vacío responden 400 con `mensaje`.

### Qué hace cada subida

| Tipo | Se detecta por | Resultado |
|---|---|---|
| `video` | `.mp4`, `.mov`, `.m4v`, `.webm` | No pasa por `/api/fuentes`: la pestaña llama `onVideo(file)`. |
| `whatsapp` | `.txt` UTF-8 | Lee el contenido de un chat exportado sin archivos o un texto simple. Las observaciones se asocian a partidas por ID o nombre exacto. |
| `planificacion` | nombre con "planific" | Carga la planificación de ejemplo y fija `planificacion`. |
| `gantt` | `.xlsx`, `.xls`, `.csv`, `.mpp` | Fuente con el resumen de ejemplo, sin evidencias. |
| `orden_compra` | `.pdf` | Fuente con el resumen de ejemplo, sin evidencias. |
| `plano` | `.pdf` con "plano", "lámina" o `A-NN`; `.dwg`, `.dxf` | Fuente sin evidencias. |
| `foto` | `.jpg`, `.jpeg`, `.png`, `.heic`, `.webp` | Fuente sin evidencias. |

### Forma del payload

Lo del contrato, más campos para mostrar cada fuente:

- Fuente: `id, tipo, formato, titulo, recibido_at, simulado`, y además `autor_id` (persona de
  `obra.json`), `archivo`, `resumen`, `chat`, `texto`, `media`, `transcripcion` y `duracion_s`
  (audio).
- Evidencia: `id, fuente_id, item_id, dice, avance_pct, texto, media, confianza`, como en el
  contrato.
- `recibido_at` va en UTC (`…Z`), como pide `CODING_STANDARDS.md`. La pantalla lo muestra en hora de
  Chile.
- La planificación es del **lun 21 dic**, el "hoy" de la demo en `obra.json`, no del 19.

## Casos del set de ejemplo

Lo que dice el video sale de la lectura real de r2 (`data/lectura/front_states.r*.json`, el mismo
resultado que da el servidor con `LLM_MODE=cache`). El recorrido se grabó a las 11:00.
`lib/fuentes.test.mjs` revisa que cada caso siga calzando con esa lectura.

| Caso | Partida | Video r2 | Fuentes del set | Recomendación esperada | Por qué |
|---|---|---|---|---|---|
| 1. WhatsApp confirma al video | P04 Focos empotrados hall 2º piso | terminado (avance) | Jorge, texto: "instalados y probados" (terminado, 0.75) | **Aceptar** | Dos fuentes independientes dicen lo mismo. |
| 1b. Confirma, con foto | P01 Retiro revestimiento escalera | terminado (avance) | Luis, foto (terminado, 0.8); foto de obra de Andrés (terminado, 0.6) | **Aceptar** | Video, chat y foto coinciden. |
| 2. WhatsApp contradice al video | P03 Pintura puertas hall 2º piso | terminado (avance) | Marcela, audio: "primera mano no más" (avance 50 %, 0.7) | **Por revisar** | El video ve las puertas pintadas, la capataz dice que falta la segunda mano. La etiqueta de Diego L. también decía "en curso". |
| 3. Problema que el video no muestra | P11 Retiro protección y limpieza pasarela | terminado (avance) | Sofía, foto a las 12:15: vidrio trizado, pasarela protegida de nuevo y cerrada (retroceso, 0.85) | **Rechazar** | El chat llegó después del recorrido y deja la partida peor que lo visto. |
| 4a. Solo WhatsApp, foto clara | P06 Canalización eléctrica oficina 7 | no visto | Jorge, foto (terminado, 0.75) | **Aceptar** con confianza media | Única fuente, pero con foto. El protocolo R07 sigue pendiente antes de cerrar el tabique. |
| 4b. Solo WhatsApp, texto vago | P05 Aseo final dormitorio 2 | sin lectura de la partida (el video sí ve la restricción R06) | Sofía, texto: "va casi listo" (avance, sin %, 0.35) | **Por revisar** | No dice cuánto ni trae foto. |
| 5. Sin información suficiente | P09 Guardapolvos dormitorio 1 | sin lectura | Luis, audio entrecortado (avance, sin %, 0.25) | **Por revisar** | Una sola fuente débil; la transcripción tiene partes que no se entienden. |

- Audios: P03 (Marcela) y P09 (Luis), con transcripción simulada.
- Fotos en el chat: P01, P11 y P06.
- Sin evidencias: el saludo de Andrés en el chat, la orden de compra OC-0412, el plano A-02 y la
  carta Gantt. La foto de obra suelta trae una evidencia liviana sobre P01.
- P14 no tiene mensajes: el video la ve igual que ayer (sin_cambio) y el programa la informaba al
  100 %.

## Planificación del día (lun 21 dic)

| Caso para "Comentarios" | Partida | Qué dicen las fuentes |
|---|---|---|
| Planificada y con evidencia de avance | P01, P04, P06 (y P03, que además tiene la contradicción del caso 2) | P01 y P04: video y chat. P06: solo la foto de Jorge. |
| Planificada y sin información | P07 Tabiquería oficina 7 | Ninguna fuente la menciona. |
| Planificada pero no avanzó | P14 Retiro de protección y limpieza acceso 1er piso | El video la ve sin cambio. |
| Avanzó sin estar planificada | P08 Piso flotante dormitorio 3 | El video la ve terminada. Ojo: la etiqueta de Diego L. dice que no cambió; puede ser error del modelo. |
| Sin planificación subida | — | `planificacion: null`: no hay comentarios de planificación. |

P11 también avanzó en el video sin estar planificada, pero el chat la hace retroceder (caso 3).
P05 y P09 tienen solo fuentes débiles; si aparecen como "fuera de la planificación", que sea como
por revisar, no como avance.
