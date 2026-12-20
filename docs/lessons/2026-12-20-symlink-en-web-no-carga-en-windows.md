---
date: 2026-12-20
author: Claude de Min · recorridos 4 pestañas
branch: agente/minsoo/recorridos-4-pestanas
area: [prototipo/recorridos/web, prototipo/recorridos/server.mjs]
source: error
gravedad: 2
suggested_layer: CODING_STANDARDS.md
---

# Un symlink en web/ llega a Windows como un archivo de texto

## Error

`web/recomendar.js` era un symlink a `../lib/recomendar.mjs`, para que el navegador y las pruebas
de node usaran las mismas reglas. En macOS funciona. En Windows, git lo baja como un archivo de
texto con la ruta adentro (`core.symlinks` es `false` por defecto) y el navegador no puede
importarlo: la pestaña Revisiones pendientes se queda sin recomendación.

## Lección

No pongas symlinks en el repo para compartir un módulo entre node y el navegador. Sírvelo con una
ruta explícita del servidor (por ejemplo `GET /recomendar.js` que lee `lib/recomendar.mjs`) y
agrega `.mjs` a los tipos de contenido como JavaScript.

## Cuándo aplica

Al compartir código entre `lib/` y `web/` en un prototipo que se va a correr en otra laptop, sobre
todo en una de Windows, como las de algunos integrantes o del jurado.

## Evidencia

- `git ls-files -s prototipo/recorridos/web/recomendar.js` daba modo `120000` (symlink).
- En la copia de trabajo de Windows, el archivo contenía solo el texto `../lib/recomendar.mjs`.
- Con la ruta del servidor, `server.test.mjs` comprueba que `GET /recomendar.js` responde 200,
  `text/javascript` y exporta `recommend`.

## Ocurrencias

- 2026-12-20, `agente/minsoo/recorridos-4-pestanas`: al juntar las ramas de fuentes y revisiones de
  Diego F para probarlas en Windows.
