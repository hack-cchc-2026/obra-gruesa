# Lectura de los recorridos: resultados

Las etiquetas son el análisis de Diego L. de los dos videos, **sin confirmar con quien grabó**. Un
desacuerdo puede ser error del modelo o de la etiqueta. Salida de `node scripts/eval.mjs`.

## Resumen

| Medida | Valor |
|---|---|
| Acierto de estado r1 (claves etiquetadas) | 8 de 10 (80 %) |
| Acierto de estado r2 (claves etiquetadas) | 8 de 10 (80 %) |
| Cambios r1 → r2: recall | 6 de 7 (86 %) |
| Cambios r1 → r2: precisión | 6 de 8 (75 %) |
| Cambios acertados con el mismo estado final | 5 de 7 |
| Costo y tiempo del modelo r1 | 5 llamadas (claude-sonnet-5-5), USD 0.44, 104 s |
| Costo y tiempo del modelo r2 | 7 llamadas (claude-sonnet-5-5), USD 0.59, 143 s |

Un cambio es una clave `(kind, frente, partida, restricción)` vista en los dos recorridos con un
estado distinto; `no_visto` no cuenta como cambio. El costo y el tiempo son los de la llamada original
aunque hoy la respuesta salga de la caché. Las cajas no se miden aquí: las etiquetadas son aproximadas.

## Estado por clave, r1

| Clave | Etiqueta | Modelo | Cuadro | Lo que vio el modelo |
|---|---|---|---|---|
| partida · F03 · P01 | sin_empezar | sin_empezar ✓ | t015.jpg | Peldaños con revestimiento oscuro antiguo, gastado y descascarado en el borde, aún puesto |
| restriccion · F02 · P02 | pendiente | pendiente ✓ | t009.jpg | Solo cartones y restos de madera, sin pila clara de madera nueva para peldaños |
| fuera_de_programa · F05 | sin_empezar | sin_empezar ✓ | t022.jpg | Piso cubierto con diarios junto a la baranda |
| partida · F05 · P04 | sin_empezar | sin_empezar ✓ | t030.jpg | Cajas oscuras en el cielo sin lámpara |
| partida · F05 · P03 | sin_empezar | sin_empezar ✓ | t031.jpg | Puerta del hall blanca, sin pintar verde-gris |
| partida · F04 · P11 | sin_empezar | sin_empezar ✓ | t029.jpg | Piso de la pasarela cubierto con diarios y protección |
| restriccion · F07 · P05 | pendiente | falta ✗ | — | — |
| partida · F01 · P14 | en_curso | sin_empezar ✗ | t002.jpg | Piso del acceso cubierto con diarios y bulto envuelto en plástico |
| frente · F06 | terminado | terminado ✓ | t025.jpg | Dormitorio amoblado y terminado |
| partida · F09 · P06 | no_visto | no_visto ✓ | — | El recorrido no muestra oficina 7 |

Filas del modelo sin etiqueta:

- partida · F03 · P02: sin_empezar (t015.jpg). No se ve madera nueva en los peldaños, solo el revestimiento existente
- restriccion · F03 · P02: pendiente (t015.jpg). Revestimiento antiguo sigue puesto en la escalera
- frente · F07: terminado (t027.jpg). Dormitorio amoblado con ventanal
- partida · F08 · P08: sin_empezar (t033.jpg). Piso cubierto con cartón, sin piso flotante instalado
- restriccion · F08 · P08: cumplida (t035.jpg). Cajas apiladas envueltas en plástico en el balcón, posible piso flotante

## Estado por clave, r2

| Clave | Etiqueta | Modelo | Cuadro | Lo que vio el modelo |
|---|---|---|---|---|
| partida · F03 · P01 | terminado | terminado ✓ | t019.jpg | Peldaños sin revestimiento antiguo, superficie gris |
| restriccion · F02 · P02 | cumplida | cumplida ✓ | t011.jpg | Pila de tablas de madera clara de largo parejo junto al portón |
| fuera_de_programa · F05 | terminado | terminado ✓ | t022.jpg | Piso de madera clara nuevo y limpio en el hall |
| partida · F05 · P04 | terminado | terminado ✓ | t037.jpg | Tres focos empotrados con lámpara en el cielo del hall |
| partida · F05 · P03 | en_curso | terminado ✗ | t038.jpg | Puerta del hall pintada verde-gris |
| partida · F04 · P11 | terminado | terminado ✓ | t026.jpg | Piso de vidrio de la pasarela limpio, sin protección |
| restriccion · F07 · P05 | cumplida | cumplida ✓ | t043.jpg | Muros pintados, guardapolvo verde y piso claro terminado en el dormitorio 2 |
| partida · F01 · P14 | en_curso | sin_empezar ✗ | t002.jpg | Piso del acceso cubierto con cartón y bulto envuelto en plástico |
| frente · F06 | terminado | terminado ✓ | t028.jpg | Dormitorio amoblado y terminado |
| partida · F09 · P06 | no_visto | no_visto ✓ | — | El recorrido no muestra oficina 7 |

Filas del modelo sin etiqueta:

- partida · F03 · P02: sin_empezar (t019.jpg). Peldaños grises sin madera nueva
- restriccion · F03 · P02: cumplida (t019.jpg). Revestimiento antiguo retirado de los peldaños
- frente · F07: terminado (t030.jpg). Dormitorio amoblado con ventanal
- frente · F08: terminado (t033.jpg). Dormitorio amoblado
- partida · F08 · P08: terminado (t049.jpg). Piso flotante claro instalado, con guardapolvo verde, sin cartón

## Cambios r1 → r2

| Clave | Etiqueta | Modelo |
|---|---|---|
| fuera_de_programa · F05 | sin_empezar → terminado | sin_empezar → terminado |
| partida · F03 · P01 | sin_empezar → terminado | sin_empezar → terminado |
| partida · F04 · P11 | sin_empezar → terminado | sin_empezar → terminado |
| partida · F05 · P03 | sin_empezar → en_curso | sin_empezar → terminado |
| partida · F05 · P04 | sin_empezar → terminado | sin_empezar → terminado |
| partida · F08 · P08 | sin cambio | sin_empezar → terminado |
| restriccion · F02 · P02 · R01 | pendiente → cumplida | pendiente → cumplida |
| restriccion · F03 · P02 · R02 | sin cambio | pendiente → cumplida |
| restriccion · F07 · P05 · R06 | pendiente → cumplida | sin cambio |
