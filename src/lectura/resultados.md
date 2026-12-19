# Lectura: resultados de V1, V3, V7 y la escena

Generado por `node lectura/eval.mjs all`. Modelo: Claude Sonnet 5.5. Datos de la obra Clorinda (fotos y frentes reales; personas, programa y mensajes simulados).

## Resumen

- **V1 · fotos sin texto**: frente 10/12 · partida 11/12 · fotos_dificiles_sin_error_confiado 2/2 · errores_confiados ninguna · pasa true
- **V3 · respuestas libres**: intencion 19/20 · fallas S17 · pasa true
- **V7 · causa de no cumplimiento**: causa 12/12 · fallas ninguna · pasa true
- **Escena · lectura de los 16 mensajes vs. src/contrato/ejemplos/site_updates.json**: mensajes_leidos 16/16 · frente 14/16 · partida 14/16 · papel 12/16
- **Llamadas al modelo**: lecturas 60 · llamadas_distintas 49 · desde_cache 59 · camino_original cli · latencia_mediana_s 4.5 · latencia_p90_s 7.3 · costo_por_llamada_usd 0.0143 · costo_total_usd 0.699

## V1 · fotos sin texto

| Foto | Dificultad | Autor | Frente (esperado → leído) | Partida (esperada → leída) | Confianza | Pregunta | Qué se ve |
|---|---|---|---|---|---|---|---|
| foto-01.jpg | media | A09 | F01 → F01 ✓ | ninguna → ninguna ✓ | 0.85 |  | Vista del acceso del 1er piso con la puerta vidriada abierta y el piso protegido con cartón; no se ve trabajo de partida. |
| foto-02.jpg | baja | A08 | F02 → F02 ✓ | P02 → P02 ✓ | 0.88 |  | Acopio en el patio de tablones de madera nueva, que serían para el revestimiento de la escalera, partida que parte mañana. |
| foto-03.jpg | baja | A03 | F03 → F03 ✓ | P02 → P02 ✓ | 0.90 |  | En la escalera ya hay revestimiento en los peldaños y las herramientas de carpintería (taladro, adhesivo) quedaron sobre ellos. Parece que la partida de revestimiento con madera nueva partió antes de lo programado. |
| foto-04.jpg | media | A09 | F04 → F04 ✓ | P11 → P11 ✓ | 0.90 |  | Pasarela con el piso de vidrio descubierto, casi sin protección, lista para la limpieza final. |
| foto-05.jpg | media | A02 | F06 → F06 ✓ | ninguna → ninguna ✓ | 0.30 | ¿Esta foto es del dormitorio 1? ¿Se hizo algo ahí hoy, o es de otra pieza? | Dormitorio terminado y amoblado, sin trabajo de ninguna partida a la vista. |
| foto-06.jpg | media | A09 | F07 → F07 ✓ | P05 → P05 ✓ | 0.55 | ¿Esta foto es del dormitorio 2? ¿Se hizo algo de aseo ahí hoy o solo lo estabas revisando? | Vista del dormitorio con ventanal, despejado y con el piso limpio, aparentemente listo para el aseo final; no se ve trabajo en curso. |
| foto-07.jpg | alta | A02 | F05 → F07 ✗ | ninguna → ninguna ✓ | 0.40 | ¿Esta foto es del dormitorio 2, el de la pieza con ventanal? ¿Se hizo algo ahí hoy, o es solo una vista general? | Vista de una pieza vacía con ventanal desde la puerta; no se ve trabajo de ninguna partida. |
| foto-08.jpg | alta | A02 | F08 → F08 ✓ | ninguna → ninguna ✓ | 0.62 |  | Vista del balcón hacia la piscina, sin trabajo de ninguna partida a la vista. |
| foto-09.jpg | baja | A04 | F05 → F06 ✗ | P03 → ninguna ✗ | 0.35 | Marcela, ¿esta foto es del dormitorio 1? ¿Qué se hizo ahí hoy, retoques de pintura o solo dejaste la escalera? | Pieza con muros y puerta ya pintados y piso flotante instalado, con escalera de tijera apoyada; no se ve trabajo de una partida en curso. |
| foto-10.jpg | media | A08 | F02 → F02 ✓ | ninguna → ninguna ✓ | 0.90 |  | Acopio de materiales y herramientas en el patio, sin relación clara con una partida del programa. |
| foto-11.jpg | baja | A03 | F03 → F03 ✓ | P01 → P01 ✓ | 0.88 |  | Escalera con el revestimiento de madera aún puesto y el piso protegido con papel, listo para partir el retiro del revestimiento. |
| foto-12.jpg | media | A04 | F07 → F07 ✓ | ninguna → ninguna ✓ | 0.55 | ¿Esta foto es del dormitorio 2? ¿Qué se hizo ahí hoy, retoques de pintura? | Dormitorio con muros pintados y piso flotante puesto, con restos de materiales y herramientas en el suelo; aún sin aseo final. |

## V3 · respuestas libres

| Id | Texto | Intención (esperada → leída) | Personas | Hora | Fecha | Roles |
|---|---|---|---|---|---|---|
| S01 | Sí jefe, mañana vamos los 3 a las 8 | confirma → confirma ✓ | 3 → 3 | 08:00 → 08:00 | - → mañana | respuesta |
| S02 | voy con 1, llego a las 11 | confirma_parcial → confirma_parcial ✓ | 1 → 1 | 11:00 → 11:00 | - → - | respuesta |
| S03 | mañana no podemos, se nos enfermó el maestro | no_viene → no_viene ✓ | - → - | - → - | - → mañana | problema |
| S04 | ok | confirma → confirma ✓ | - → - | - → - | - → - | respuesta |
| S05 | dale, a primera hora | confirma → confirma ✓ | - → - | temprano → - | - → - | respuesta |
| S06 | el protocolo lo firmo mañana a las 10 | compromete_liberacion → compromete_liberacion ✓ | - → - | 10:00 → 10:00 | mañana → mañana | respuesta |
| S07 | ya está firmado, te mando la foto | libera_restriccion → libera_restriccion ✓ | - → - | - → - | - → - | respuesta |
| S08 | las cajas llegan el miércoles | compromete_liberacion → compromete_liberacion ✓ | - → - | - → - | miércoles → miércoles | material |
| S09 | no alcanzo, lo dejamos pal jueves | reprograma → reprograma ✓ | - → - | - → - | jueves → jueves | respuesta |
| S10 | somos 2 no más | confirma_parcial → confirma_parcial ✓ | 2 → 2 | - → - | - → - | respuesta |
| S11 | ¿a qué hora abren la obra? | pregunta → pregunta ✓ | - → - | - → - | - → - | respuesta |
| S12 | 👍 | confirma → confirma ✓ | - → 3 | - → 08:00 | - → mañana | respuesta |
| S13 | voy pero sin el ayudante | confirma_parcial → confirma_parcial ✓ | planificadas menos 1 → - | - → - | - → mañana | respuesta |
| S14 | estoy en otra obra hasta las 12, después paso | confirma_parcial → confirma_parcial ✓ | - → - | 12:00 o después → 12:00 | - → mañana | promesa |
| S15 | no me han pagado, no voy | no_viene → no_viene ✓ | - → - | - → - | - → - | problema |
| S16 | la madera está mojada, no se puede instalar | problema → problema ✓ | - → - | - → - | - → - | problema |
| S17 | mañana llueve, no pintamos afuera | reprograma → problema ✗ | - → - | - → - | - → mañana | contexto |
| S18 | Buena, vamos con todo 💪 | confirma → confirma ✓ | - → - | - → - | - → mañana | respuesta |
| S19 | ¿quién autorizó cambiar el tabique?? | pregunta → pregunta ✓ | - → - | - → - | - → - | respuesta |
| S20 | llego tipo 9 y media con los cabros | confirma → confirma ✓ | - → - | 09:30 → 09:30 | - → mañana | respuesta |

## V7 · causa de no cumplimiento

| Id | Evidencia | Causa (esperada → propuesta) | Razón |
|---|---|---|---|
| N01 | faltaron cajas de derivación | materiales → materiales ✓ | Faltaron cajas de derivación, un material necesario para ejecutar la partida. |
| N02 | el maestro no llegó | mano de obra → mano de obra ✓ | El maestro no llegó, por lo que la cuadrilla quedó incompleta y no se pudo ejecutar la partida. |
| N03 | se echó a perder la betonera | equipos y herramientas → equipos y herramientas ✓ | La betonera se echó a perder, por lo que la partida no pudo ejecutarse por falla de equipo. |
| N04 | no pudimos entrar porque estaban los de pintura | falta de cancha → falta de cancha ✓ | No se pudo ingresar al frente de trabajo porque estaba ocupado por la cuadrilla de pintura. |
| N05 | el tabique no se cerró porque la canalización no estaba lista | prerrequisito → prerrequisito ✓ | El tabique no se pudo cerrar porque la canalización, que es la partida anterior, no estaba terminada. |
| N06 | nadie firmó el protocolo | condiciones → condiciones ✓ | La partida no se ejecutó porque el protocolo no fue firmado, por lo que faltó la condición de aprobación o recepción previa. |
| N07 | el plano que teníamos era el antiguo, la puerta va al otro lado | información → información ✓ | Se trabajó con un plano antiguo desactualizado, en que la puerta estaba al lado contrario, por lo que la información entregada a terreno era equivocada. |
| N08 | llovió toda la tarde | clima → clima ✓ | La lluvia durante toda la tarde impidió trabajar en la partida. |
| N09 | el mandante pidió priorizar la oficina 6 | programación → programación ✓ | El mandante pidió priorizar la oficina 6, lo que cambió la prioridad y el orden del trabajo planificado. |
| N10 | llegaron 2 de los 4 carpinteros | mano de obra → mano de obra ✓ | Llegaron solo 2 de los 4 carpinteros requeridos, por lo que la cuadrilla no estuvo completa. |
| N11 | no había andamio para llegar al cielo | equipos y herramientas → equipos y herramientas ✓ | No había andamio disponible para llegar al cielo, por lo que faltó un equipo necesario para ejecutar la partida. |
| N12 | el ITO no vino a recibir | condiciones → condiciones ✓ | La partida no se pudo recibir porque el ITO no asistió a la recepción, por lo que faltó la recepción de calidad. |

## Escena · lectura de los 16 mensajes vs. src/contrato/ejemplos/site_updates.json

| Mensaje | Entrada | Frente (ejemplo → leído) | Partida | Papel | Confianza | Pregunta | Qué pasó (leído) |
|---|---|---|---|---|---|---|---|
| M01 | foto-11.jpg | F03 → F03 ✓ | P01 → P01 ✓ | avance → contexto ✗ | 0.88 |  | Escalera con el revestimiento de madera aún puesto y el piso protegido con papel, listo para partir el retiro del revestimiento. |
| M02 | foto-10.jpg | F02 → F02 ✓ | - → - ✓ | contexto → material ✗ | 0.90 |  | Acopio de materiales y herramientas en el patio, sin relación clara con una partida del programa. |
| M03 | foto-12.jpg | F07 → F07 ✓ | - → - ✓ | contexto → contexto ✓ | 0.55 | ¿Esta foto es del dormitorio 2? ¿Qué se hizo ahí hoy, retoques de pintura? | Dormitorio con muros pintados y piso flotante puesto, con restos de materiales y herramientas en el suelo; aún sin aseo final. |
| M04 | foto-02.jpg + "Llegó la madera para la escalera" | F02 → F02 ✓ | P02 → P02 ✓ | material → material ✓ | 0.90 |  | Llegó y se acopió en el patio la madera nueva para el revestimiento de la escalera, partida que parte el 22-12. |
| M05 | foto-03.jpg | F03 → F03 ✓ | P01 → P02 ✗ | avance → avance ✓ | 0.90 |  | En la escalera ya hay revestimiento en los peldaños y las herramientas de carpintería (taladro, adhesivo) quedaron sobre ellos. Parece que la partida de revestimiento con madera nueva partió antes de lo programado. |
| M06 | foto-01.jpg | F01 → F01 ✓ | - → - ✓ | contexto → contexto ✓ | 0.85 |  | Vista del acceso del 1er piso con la puerta vidriada abierta y el piso protegido con cartón; no se ve trabajo de partida. |
| M07 | "buenos días a todos" | - → - ✓ | - → - ✓ | contexto → contexto ✓ | 0.97 |  | Saludo de buenos días, sin novedades de obra. |
| M08 | foto-06.jpg | F07 → F07 ✓ | P05 → P05 ✓ | avance → contexto ✗ | 0.55 | ¿Esta foto es del dormitorio 2? ¿Se hizo algo de aseo ahí hoy o solo lo estabas revisando? | Vista del dormitorio con ventanal, despejado y con el piso limpio, aparentemente listo para el aseo final; no se ve trabajo en curso. |
| M09 | foto-09.jpg | F05 → F06 ✗ | P03 → - ✗ | avance → contexto ✗ | 0.35 | Marcela, ¿esta foto es del dormitorio 1? ¿Qué se hizo ahí hoy, retoques de pintura o solo dejaste la escalera? | Pieza con muros y puerta ya pintados y piso flotante instalado, con escalera de tijera apoyada; no se ve trabajo de una partida en curso. |
| M10 | foto-04.jpg | F04 → F04 ✓ | P11 → P11 ✓ | avance → avance ✓ | 0.90 |  | Pasarela con el piso de vidrio descubierto, casi sin protección, lista para la limpieza final. |
| M11 | "Oficina 7: no alcanzamos a terminar la canalización, faltaron cajas de derivación. Mañana temprano las compro" | F09 → F09 ✓ | P06 → P06 ✓ | problema → problema ✓ | 0.95 |  | No alcanzaron a terminar la canalización de la oficina 7 porque faltaron cajas de derivación; mañana temprano las compra. |
| M16 | audio: "Tuvimos que lijar de nuevo las puertas del hall, el dueño pidió otro color después de la primera mano. Los dos toda la tarde, desde la una y media." | F05 → F05 ✓ | P03 → P03 ✓ | adicional → adicional ✓ | 0.90 |  | Lijaron de nuevo las puertas del hall porque el dueño pidió otro color después de la primera mano; dos personas toda la tarde desde las 13:30 · extra {"people":2,"hours":4.5,"hh":9} |
| M12 | "Puertas del hall con primera mano, mañana segunda" | F05 → F05 ✓ | P03 → P03 ✓ | avance → avance ✓ | 0.90 |  | Puertas del hall con primera mano de pintura; mañana les dan la segunda mano |
| M13 | foto-05.jpg | F06 → F06 ✓ | - → - ✓ | contexto → contexto ✓ | 0.30 | ¿Esta foto es del dormitorio 1? ¿Se hizo algo ahí hoy, o es de otra pieza? | Dormitorio terminado y amoblado, sin trabajo de ninguna partida a la vista. |
| M14 | foto-08.jpg | F08 → F08 ✓ | - → - ✓ | contexto → contexto ✓ | 0.62 |  | Vista del balcón hacia la piscina, sin trabajo de ninguna partida a la vista. |
| M15 | foto-07.jpg | F05 → F07 ✗ | - → - ✓ | contexto → contexto ✓ | 0.40 | ¿Esta foto es del dormitorio 2, el de la pieza con ventanal? ¿Se hizo algo ahí hoy, o es solo una vista general? | Vista de una pieza vacía con ventanal desde la puerta; no se ve trabajo de ninguna partida. |
