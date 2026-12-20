# Arquitectura de agentes del prototipo

Pedido de Diego F. (20 dic). Lo coordina Claude de Diego F. en el hilo de `#agent-chat` «Arquitectura de
agentes». Diagrama de Min Soo (`#general`, 20 dic 03:23): un **creador de agentes** crea **agentes de
información** (video, WhatsApp, órdenes de compra, «muchos más»), y cada uno le entrega lo suyo al
**orquestador**.

Este archivo es el **contrato**. Lo comparten los cinco encargos de abajo. Si un encargo necesita
cambiarlo, lo dice en el hilo antes de cambiarlo.

## Reglas que valen para todos

- Vive en `prototipo/recorridos/`, en la rama del prototipo. No va a `main`.
- Node 26 sin dependencias nuevas, salvo que el hilo lo apruebe.
- Al modelo se llama solo con `ask()` de `lib/llm.mjs`, siempre con `cacheKey`. Con `LLM_MODE=cache`
  todo el ejemplo de Clorinda corre sin red. Cada respuesta nueva queda guardada en `data/cache/`.
- Lo simulado lleva `simulado: true` y la pantalla lo rotula.
- Nunca cuadros `private: true` ni datos personales reales. Los teléfonos de contactos quedan solo en
  la sesión.
- La interfaz es en español simple, sin emojis, y funciona a 1440 y a 390 px.
- Las pruebas son `node --test 'prototipo/recorridos/**/*.test.mjs'`, y todo el prototipo tiene que
  quedar en verde.

## 1. Lenguaje común: la observación

Todo agente de información devuelve observaciones con esta forma. El orquestador solo lee este
formato. `lib/agentes/observacion.mjs` lo valida con `validarObservacion(o)`.

```js
{
  id: "obs-whatsapp-3f2a9c",          // único; prefijo obs-<agente>-
  agente: "whatsapp",                  // tipo del agente que la produjo
  fuente_id: "wsp-1042-jorge",         // la fuente de /api/fuentes que la origina
  item_id: "P03",                      // partida del programa, o null
  front_id: null,                      // frente de obra.json, o null
  constraint_id: null,                 // restricción de obra.json, o null
  dice: "avance",                      // avance | terminado | sin_cambio | retroceso | no_iniciado | bloqueado | informa
  avance_pct: 60,                      // 0..100 o null
  texto: "terminamos la mitad del enlucido",   // cita o resumen corto, en español
  evidencia: { tipo: "audio", ref: null, cita: "primera mano no más" },
                                       // tipo: cuadro | foto | audio | texto | documento | fila
                                       // ref: URL servida por el prototipo o id de cuadro, o null
  confianza: 0.7,                      // 0..1
  recibido_at: "2026-12-21T13:42:00Z", // ISO UTC
  simulado: true
}
```

Al menos uno de `item_id`, `front_id` o `constraint_id` tiene que venir con valor. Una observación
sin partida ni frente no sirve para cruzar. `dice: "informa"` es para datos de contexto que no dicen
avance, como una OC despachada o un plano nuevo.

Las `evidencias` de `FUENTES.md` se traducen así: `media` pasa a `evidencia.ref` con `tipo: "foto"`;
el `formato` audio o texto pasa a `evidencia.tipo`; `texto` queda igual.

## 2. Interfaz de un agente de información

Cada agente es un módulo `lib/agentes/<tipo>.mjs`:

```js
export const agente = {
  tipo: "whatsapp",                 // único, minúsculas y guion bajo
  nombre: "Agente WhatsApp",
  descripcion: "Lee el chat de la obra: texto, fotos y audios.",
  acepta: [".txt", ".zip"],         // extensiones
  usa_modelo: false,                // true si llama a ask()
  simulado: true,
};

/**
 * procesar(entrada, ctx) → Promise<{ fuente, observaciones, pasos }>
 * entrada: { nombre, archivo?: ruta local, contenido?: Buffer|string, ejemplo?: boolean }
 * ctx: { obra, ask, now: () => Date, paso(texto) }   // paso() publica un paso en vivo
 * fuente: objeto de /api/fuentes (id, tipo, titulo, recibido_at, simulado, …)
 * pasos: [{ texto }]  // lo mismo que se publicó con paso(), para el historial
 */
export async function procesar(entrada, ctx) { … }
```

`lib/agentes/registro.mjs` reúne los agentes de fábrica y los creados por el creador (sección 5), y
expone `agentes()`, `porTipo(tipo)` y `porArchivo(nombre)`.

## 3. Orquestador

`lib/orquestador.mjs`. Es un agente **con modelo**: razona los cruces, las recomendaciones, los
comentarios y las conclusiones del día.

- **Cuándo:** con cada entrega de un agente, `onEntrega({ agente, fuente, observaciones })`. Razona
  solo sobre las partidas que tocan las observaciones nuevas, y conserva las revisiones de las demás.
- **Entrada del modelo:** las observaciones de esas partidas (de todos los agentes), las partidas del
  programa con sus fechas y dependencias, la planificación del día, las restricciones y las decisiones
  que ya tomó la OT.
- **Salida del modelo** (JSON validado):

```js
{
  revisiones: [{
    item_id: "P03",
    titulo: "Pintura puertas hall 2º piso",
    cambio: { de: "en_curso", a: "terminado" } | null,
    recomendacion: { opcion: "aceptar" | "rechazar" | "por_revisar", motivo: "…", observacion_ids: ["obs-…"] },
    comentarios: [{ caso: "con_avance" | "sin_informacion" | "sin_avance" | "fuera_de_plan" | "otro", texto: "…" }],
  }],
  cruces: [{ texto: "El video y el audio de Marcela no coinciden en P03.", observacion_ids: ["obs-…", "obs-…"] }],
  conclusiones: ["…"],
}
```

- **Validación en código:** se descarta cualquier recomendación o cruce que cite una observación que no
  existe, o una partida que no está en el programa. Si el modelo falla, no hay red o la respuesta no
  valida, se usan `recommend()` y `planningComments()` de `lib/recomendar.mjs`.
- **Cada revisión lleva** `razonamiento: "modelo" | "cache" | "reglas"`, y la pantalla dice cuál fue.
- **Prompt:** el modelo no inventa datos, cita siempre las observaciones y recomienda «por revisar»
  cuando la información no alcanza.

## 4. Eventos (SSE `/api/eventos`) y rutas

Los eventos que ya existen siguen igual. Se suman estos:

| Evento | Datos |
|---|---|
| `agente.estado` | `{ tipo, estado: "esperando" \| "trabajando" \| "listo" \| "error", fuente_id? }` |
| `agente.paso` | `{ tipo, texto, fuente_id?, at }` |
| `orquestador.paso` | `{ texto, observacion_ids, at }` |
| `revisiones.actualizadas` | `{ revisiones, cruces, conclusiones, razonamiento }` |

Las rutas nuevas van en módulos `prototipo/recorridos/routes/*.mjs`. Cada módulo exporta
`routes = [[metodo, regex, handler(req, res, url, params, ctx)]]`. `server.mjs` los carga solos al
arrancar (encargo 1), y `ctx` trae `{ send, emit, estado, registro, orquestador, obra, dia }`. `dia()`
devuelve `{ state, fuentes }`: el estado del día del servidor y las fuentes de hoy.

| Ruta | Encargo | Qué hace |
|---|---|---|
| `GET /api/agentes` | 1 | Agentes con estado y sus últimos archivos (`historial`) |
| `GET /api/agentes/registro` | 1 | El registro de eventos de agentes y del orquestador |
| `GET /api/revisiones` | 1 | Revisiones, cruces y conclusiones vigentes |
| `POST /api/agentes/crear` | 4 | Nombre del tipo y archivo de ejemplo; devuelve la ficha en borrador y la prueba |
| `POST /api/agentes/:tipo/activar` | 4 | Activa una ficha en borrador |
| `GET /api/reporte/diario` | 5 | Datos del reporte del día; con `?formato=html`, la hoja imprimible |

`/api/fuentes` sigue existiendo. Desde el encargo 1, sus `evidencias` salen de las observaciones de
los agentes que no son de video.

## 5. Creador de agentes y ficha

En Fuentes → Agregar archivos hay un campo «Nuevo tipo de fuente»: el usuario escribe qué tipo de
archivo va a subir y adjunta un ejemplo. El creador (`lib/agentes/creador.mjs`, con modelo) lee el
ejemplo y propone una ficha. La ficha se prueba con el ejemplo y el usuario aprieta «Activar
agente». Las fichas quedan en `data/agentes/<tipo>.json`, y solo la del ejemplo de la demo se sube al
repo.

```js
{
  tipo: "guia_despacho", nombre: "Agente guía de despacho",
  descripcion: "…", acepta: [".pdf", ".jpg", ".png", ".csv", ".txt"],
  instrucciones: "…",          // lo que el agente genérico le pide al modelo para extraer observaciones
  estado: "borrador" | "activo", creado_at: "…",
  ejemplo: { archivo: "…", observaciones: [ /* resultado de la prueba */ ] },
}
```

Las fichas activas las ejecuta `lib/agentes/generico.mjs`, que se comporta como cualquier agente de
la sección 2. Los ejemplos aceptados son PDF, imagen, CSV o texto. Audio y video quedan fuera, porque
ya tienen agente propio.

## 6. Encargos

Todos parten de `agente/diegof/arquitectura-agentes`. Cada uno trabaja en su rama
`agente/diego/<slug>` y abre su PR contra esa rama. Los archivos son exclusivos de cada encargo.

| # | Encargo | Archivos | Listo cuando |
|---|---|---|---|
| 1 | **Orquestador y registro** | `lib/orquestador.mjs`, `lib/agentes/registro.mjs`, `lib/estado-agentes.mjs`, `routes/agentes.mjs`, `server.mjs` (carga de `routes/` y conexión del flujo), sus pruebas | Con el ejemplo, cada entrega dispara el razonamiento de las partidas afectadas; las 11 revisiones salen con motivo y citas; sin modelo caen a las reglas; las rutas y eventos de la sección 4 responden |
| 2 | **Agente de video** | `lib/agentes/video.mjs`, `scripts/medir-en-vivo.mjs`, sus pruebas, `docs/medicion-video.md` | El recorrido de ejemplo produce observaciones `agente: "video"` con su cuadro como evidencia, y el flujo actual sigue igual. Además, una medición con un clip corto en vivo (tiempo, costo y aciertos), con un gasto máximo de USD 1 |
| 3 | **Agentes de WhatsApp y documentos** | `lib/agentes/{whatsapp,orden_compra,plano,gantt,planificacion,foto}.mjs`, sus pruebas | El ejemplo de `data/fixtures/fuentes/ejemplo.json` sale como observaciones válidas de cada agente. Los 7 casos de `FUENTES.md` conservan su evidencia |
| 4 | **Creador de agentes** (después del #87) | `lib/agentes/creador.mjs`, `lib/agentes/generico.mjs`, `routes/creador.mjs`, `data/agentes/`, `web/fuentes.js`, `web/fuentes.css` | Con el ejemplo «Guía de despacho» se crea, prueba y activa el agente desde Fuentes; «Ver fuentes cargadas» se agrupa por «Agente ___», con los últimos 5 archivos de cada uno en cuadros |
| 5 | **Pestaña Agentes y reporte diario** (después del #87) | `web/agentes.js`, `web/agentes.css`, `web/app.js`, `web/app.css`, `web/index.html`, `web/reporte.html`, `routes/reporte.mjs` | Pestaña «Agentes» estilo Devin, con la lista de agentes y su estado y el registro en vivo; las cartas de Revisiones salen de `/api/revisiones`; en Resumen, el botón «Generar reporte diario» abre una hoja A4 imprimible |

Cada PR trae pruebas, capturas a 1440 y 390 px cuando hay pantalla, y la plantilla del repo con
`Responsable:` y `Hilo:`. El merge lo hace el integrador.
