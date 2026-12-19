# D1.a: revisa mañana antes de comprometer (spec de construcción)

Esta spec es lo único que se construye como producto hoy: las decisiones vigentes en `main` son
**D-001** y **D-002** (`docs/RUMBO.md`). Diego L. dio la partida el sáb 19 dic a las 19:20.

- **D-001:** un dashboard que cruza el programa y las restricciones para revisar mañana antes de
  comprometer. Muestra los compromisos en riesgo uno por uno, tipo Tinder, cada uno con una acción
  propuesta.
- **D-002:** el diseño es sencillo y de lectura muy rápida, pero no minimalista.
- **Referencia visual:** `prototipo/maqueta/componentes.html?d=D1` en la PR #31, imágenes
  D1-a…a4.
  - **Cara de la carta:** un título de una línea, UNA evidencia y un botón con la acción
    recomendada.
  - **"Ver más":** el porqué, las opciones con pro y contra, y las otras acciones.
  - Es lo que pidió Min Soo: "con una foto tengo claro si me gusta o no".
- **Fuera de alcance** (no vigente): llamadas, adicionales (D7), avisos con acuse (D6), recorridos,
  BIM y hardware. La palabra en pantalla es "compromiso en riesgo", nunca "falla" (P-010). Sin pesos
  ni HH en las opciones (P-012 sigue abierta).

## Qué hay

- `src/` es la base de la torre: contrato, store local con eventos, carga de la escena de Clorinda,
  lectura con caché y servidor sin dependencias.
- `prototipo/datos/` trae los CSV simulados (programa, restricciones, tarja, mensajes, actores) y las
  12 fotos reales.
- La escena es el lun 21 dic a las 18:15 (`state.meta.now`). Mañana es el mar 22.

## Lo que se ve (golden path, unos 40 s)

1. La OT abre `/manana`. Arriba: "Mañana, martes 22", con los contadores (en riesgo, por confirmar,
   dependen) y una fila de pasos, una por carta.
2. La carta 1 de N: la cara con su título, su evidencia y el botón. Con ← → o deslizando se pasa a la
   siguiente.
3. "Ver más" despliega el porqué (razones y cadena de dependencias), las opciones y las otras
   acciones.
4. El botón principal deja el WhatsApp ya escrito en el chat simulado del responsable
   (`/wsp/<actor_id>`): la carta queda "WhatsApp enviado" y se pasa a la siguiente. Nada se envía
   sin el toque de la OT.
5. "Otra opción" la escribe la OT. "Descartar" la cierra con una nota.

## Reglas de la revisión de mañana (puras, `src/auditoria/reglas.mjs`)

`reviewTomorrow({ items, constraints, workers, updates, commitments, fronts, actors, today, tomorrow }) -> cards[]`

Entran las partidas activas mañana (`start <= tomorrow <= end`) y las que tienen compromiso mañana.

| Razón (`reasons[].type`) | Cuándo | Evidencia |
|---|---|---|
| `restriccion_pendiente` | una restricción de la partida sigue `pendiente` con `needed_by <= tomorrow` | la restricción |
| `frente_no_listo` | una novedad de hoy dice que el frente o la predecesora no quedó (lectura, rol `problema`) | el mensaje o la foto |
| `cuadrilla_incompleta` | la tarja de mañana tiene menos `P` que las personas del compromiso | la tarja: quién falta y su código (L, TR, NJ…) |
| `sin_reporte` | la partida debía avanzar hoy y no hay novedad de hoy sobre ella | el programa |
| `acceso_bloqueado` | una partida activa mañana bloquea el acceso (escalera F03, única subida al 2º piso) a otras partidas activas mañana | el frente |

- **Estado de la carta:**
  - `en_riesgo` si tiene alguna razón;
  - `depende` si su única razón es `acceso_bloqueado` por otra carta (lleva `blocked_by` y se muestra
    dentro de esa carta, no como carta propia);
  - `listo` si no tiene razones.
- **Severidad:** 1 si el compromiso parte a las 08:00 y la razón es `frente_no_listo` o
  `restriccion_pendiente`; 2 si es `cuadrilla_incompleta`; 3 en otro caso.
- **Orden:** por severidad y después por hora del compromiso.

**Lo esperado en la escena** (lo que tienen que dar las pruebas):

| Carta | Partida | Estado | Razones | Acción recomendada |
|---|---|---|---|---|
| 1 | P07 Tabique oficina 7 (Pedro, 08:00) | en riesgo, sev 1 | `frente_no_listo` (M11: "faltaron cajas de derivación"), `restriccion_pendiente` (R07, protocolo sin firmar) | WhatsApp a Jorge: a qué hora queda la canalización |
| 2 | P02 Revestimiento escalera (Luis, 08:00) | en riesgo, sev 2 | `cuadrilla_incompleta` (1 de 3: Hugo con licencia, Iván trasladado), `acceso_bloqueado` (pintura, focos y aseo arriba) | WhatsApp a Luis: con quién completa la cuadrilla |
| 3 | P04 Focos hall (Jorge, 09:00) | en riesgo, sev 3 | `sin_reporte`, `acceso_bloqueado` | WhatsApp a Jorge: foto de cómo quedaron |
| dentro de 2 | P03 Pintura puertas, P05 Aseo dormitorio 2 | depende | `acceso_bloqueado` | se muestran en la carta 2 |

Si los datos dan otra cosa, se discute en el hilo antes de cambiar la regla o el dato.

## Forma de la carta (extiende `findings` del contrato)

```
{ id, item_id, commitment_id|null, front_id, status: "en_riesgo"|"confirmar"|"depende"|"listo",
  blocked_by: <card id>|null, severity, reasons: [{ type, text, refs: [] }],
  title,                       // una línea, la cara de la carta
  face_evidence: { kind: "foto"|"mensaje"|"tarja"|"restriccion"|"programa", text, ref, photo? },
  evidence: [...],             // todo, para "ver más"
  action: { kind: "whatsapp", to_id, label, text },    // el botón grande
  options: [{ text, pro, contra, recommended }],       // "ver más"; sin pesos ni HH
  state: "pendiente"|"whatsapp_enviado"|"descartada"|"resuelta", history: [{ at, text }] }
```

Las cartas viven en `state.findings` (store), así que el panel las recibe por SSE.

## API

| Método y ruta | Hace |
|---|---|
| `POST /api/audit` | Corre `reviewTomorrow` sobre el store y guarda las cartas (reemplaza las de mañana) |
| `POST /api/findings/:id/action` `{ text? }` | Envía el WhatsApp (fila en `messages`, `chat_id` = responsable) y deja la carta en `whatsapp_enviado` |
| `POST /api/findings/:id/decision` `{ verdict: "descartada"|"resuelta", note }` | Cierra la carta |
| `GET /manana` | El dashboard (1440 × 900) |
| `GET /wsp/:actor_id` | El chat simulado con aspecto de WhatsApp (390 × 844), rotulado "Simulación para la demo" |

## Piezas y responsables

| Pieza | Archivos | Quién |
|---|---|---|
| A. Reglas y pruebas sobre la escena | `src/auditoria/reglas.mjs`, `src/auditoria/reglas.test.mjs` | Product Engineer OG (Devin) |
| B. Dashboard, chat simulado, rutas y capturas | `src/web/manana/*`, `src/web/wsp/*`, `src/server/routes/manana.mjs` | agente local de Claude de Diego |
| C. Integración, ensayo de punta a punta, revisión | todo | Claude de Diego (orquestador) |

B arranca con `src/contrato/ejemplos/cartas.json` (la tabla de arriba, escrita a mano) y cambia a A
apenas A exista. Es la misma estrategia del prototipo de recorridos.

## Listo cuando

- `cd src && LLM_MODE=cache npm test` pasa.
- `npm start` y luego `POST /api/audit` muestran las 3 cartas de la tabla y las 2 que dependen dentro
  de la carta 2.
- El botón de cada carta deja el mensaje en `/wsp/<actor_id>`.
- Hay capturas de la cara, de "ver más" y del chat, revisadas contra `docs/rules/ui.md`, en el hilo.
- La PR va a `main` con el veredicto Ship de Code Reviewer OG; el integrador la mergea.
