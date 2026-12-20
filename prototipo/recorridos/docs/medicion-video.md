# Agente de video en vivo: medición

Medí el agente de video (`lib/agentes/video.mjs`) con un clip corto del recorrido de hoy, leído en
vivo por el modelo, sin caché. La pregunta era si cabe dentro de un pitch de 5 minutos.

Corrida del 20 de diciembre de 2026, 04:05 (Chile), en el Mac de Diego L. (M3 Max), con
`node scripts/medir-en-vivo.mjs --desde 36 --segundos 28 --tope 1`.

## Resultado

| Medida | Valor |
|---|---|
| Clip | Segundos 36 a 64 de `video-2-recibido-2026-12-19-1135.mp4`: escalera, hall, pasarela y dormitorios del 2º piso |
| Cuadros | 14, uno cada 2 s; 3 marcados privados por el modelo (dormitorio amoblado) |
| Llamadas al modelo | 2 en vivo (CLI `claude`, claude-sonnet-5-5); la lectura de r1 salió de la caché |
| Primer lote leído | 22,9 s desde que llega el clip |
| Observaciones listas | 38,7 s desde que llega el clip |
| Costo medido | USD 0,168, informado por el CLI (USD 0,102 + USD 0,066). Estimado antes de llamar: USD 0,294 |
| Acierto de estado | 3 de 3 claves etiquetadas dentro del clip |
| Cambios r1 → r2 | 2 de 2 cambios etiquetados dentro del clip, con el mismo estado final |
| Observaciones entregadas | 8, todas válidas según `validarObservacion` |

| Clave | Etiqueta | Clip |
|---|---|---|
| partida · F03 · P01 | terminado | terminado ✓ |
| partida · F04 · P11 | terminado | terminado ✓ |
| frente · F06 | terminado | terminado ✓ |

## Cómo leer estos números

Las etiquetas son el análisis de Diego L. de los videos, sin confirmar con quien grabó (lo mismo que
en `data/lectura/resultados.md`). Solo cuentan las etiquetas cuyo cuadro cae dentro del clip, y son
apenas tres. Tres de tres no dice que el agente acierte siempre. Dice que en este tramo no se
equivocó.

Hay una diferencia que no mide el acierto. Leyendo el clip, el modelo vio la escalera con madera
nueva y borde de aluminio, y marcó P02 (revestimiento escalera) como terminado. Leyendo el video
completo, en cambio, la había visto «sin madera nueva». P02 no tiene etiqueta, así que no sé cuál de
las dos lecturas es la correcta. Alguien que conozca la obra debería revisar el cuadro de los
segundos 38 a 40.

Los tiempos son hasta que el agente entrega sus observaciones. La revisión que ve el jefe de obra
sale después, cuando el orquestador (encargo 1) razona sobre ellas. Ese tiempo no está medido aquí.

El costo lo informa el CLI `claude` como equivalente a la API. Si la cuenta es de suscripción, el
cobro real puede ser cero; lo que se mide es el uso.

## ¿Cabe en un pitch de 5 minutos?

Sí, con un clip de unos 30 segundos. El primer lote llega a los 23 s y todo a los 39 s, dos llamadas
seguidas. Sumando unos 15 a 25 s del orquestador (no medido), las revisiones estarían en pantalla
antes del minuto. Hay que llenar ese minuto hablando, porque la pantalla avanza con cada lote.

El video completo no cabe. Son 101 s y 7 lotes, y cada lote espera al anterior porque lleva la
continuidad del recorrido. La lectura original tomó 143 s y USD 0,59 (`data/lectura/resultados.md`).
Para el pitch, yo mostraría el recorrido completo desde la caché y, si queremos algo en vivo, este
clip de 28 s.

Riesgos en vivo: depende de la red y del CLI (cada llamada tiene 120 s de tope en `lib/llm.mjs`), y
una respuesta distinta del modelo puede cambiar lo que se ve. Si la red falla, el agente cae con
error y hay que volver a la caché.

## Repetirlo

```sh
node scripts/medir-en-vivo.mjs [video] --desde 36 --segundos 28 --tope 1
```

El script estima el gasto con la llamada más cara de las lecturas de r1 y r2 por 1,5. Si la
estimación pasa el tope, no llama al modelo. Antes de cada llamada vuelve a revisar lo gastado y
corta si otra llamada podría pasar el tope. El clip y sus cuadros quedan en una carpeta temporal
fuera del repo.

Las respuestas nuevas quedan en `data/cache/`. Las dos de esta corrida no van en el repo, porque
describen cuadros privados (dormitorio amoblado).
