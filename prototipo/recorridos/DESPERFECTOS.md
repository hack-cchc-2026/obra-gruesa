# Desperfectos en el recorrido

`lib/desperfectos.mjs` mira cada cuadro del recorrido y marca lo que un profesional de obra anotaría:
cajas eléctricas sin tapa, guardapolvo faltante, herramientas en la escalera, escombros. También
lista lo que parece un desperfecto y no lo es (la sombra curva que parece fisura, los diarios que
protegen el piso) con `descartado: true` y su razón. Ese par es el momento del pitch: marca la caja
abierta y descarta la sombra.

```js
detectarDesperfectos({ frames: [{ path, frame_t, private? }], contexto }) // → [{ frame, frame_t, box, tipo,
//   descripcion, confianza, descartado, razon, norma }]
```

- Una llamada al modelo por cuadro público, por `lib/llm.mjs`. La clave de caché combina los bytes del cuadro
  con el prompt completo (sistema, esquema y texto). `LLM_MODE=cache` repite sin red.
- Los cuadros con `private: true` no llegan al modelo ni a la salida: se saltan antes de leerlos.
- `confianza: "alta"` solo cuando se ve a simple vista. Nunca inventa fisuras.
- `norma` sale solo de una lista cerrada: hoy es únicamente el DS 594, art. 11 (orden y limpieza,
  [texto en BCN](https://bcn.cl/2f6pf)). Cualquier otra norma que devuelva el modelo queda en `null`.
- En dormitorios describe solo la obra, nunca objetos personales.

## Set de la demo

Cinco imágenes ya versionadas, sin agregar cuadros nuevos al repo:

| Imagen | Qué encontró el modelo (corrida real del 19 dic) |
|---|---|
| `prototipo/datos/fotos/foto-12.jpg` | Caja eléctrica con cable que cruza el piso (media), restos y herramientas en el piso (media), descarta una marca en el muro como fisura |
| `prototipo/datos/fotos/foto-03.jpg` | Herramientas y material en los peldaños de la escalera (seguridad, alta) |
| `prototipo/datos/fotos/foto-01.jpg` | Descarta la línea curva como fisura, el cartón como basura y los enchufes como cajas sin tapa |
| `data/recorridos/r1/frames/t002.jpg` | Cajas sin tapa detrás del vidrio (media y baja), descarta diarios, tarros y una marca en el vidrio |
| `data/recorridos/r1/frames/t003.jpg` | Cajas sin tapa (alta), falta guardapolvo (alta), cable en el piso (media) |

El cuadro del video 1 a los 3 s que mostró las cajas sin tapa en la primera prueba no está en el
repo. `r1/t003.jpg` es la misma pared a los 4 s y ya estaba versionado, así que lo uso en su lugar.
Las fotos de terreno no vienen de un video con segundo conocido, así que llevan `frame_t: 0`.

En foto-12 el modelo dejó la caja eléctrica en `media`, no en `alta`: dice que no alcanza a ver si
tiene tapa. No ajusté el prompt para forzarlo. El caso `alta` de la demo es `r1/t003.jpg`.

## Correr

```sh
node prototipo/recorridos/scripts/desperfectos.mjs                 # set de la demo, en vivo o desde la caché
LLM_MODE=cache node prototipo/recorridos/scripts/desperfectos.mjs  # sin red
node prototipo/recorridos/scripts/desperfectos.mjs foto.jpg        # otras imágenes
```

La corrida real de las cinco imágenes tomó 48 s y costó US$ 0,10 por el CLI `claude` (Sonnet).
