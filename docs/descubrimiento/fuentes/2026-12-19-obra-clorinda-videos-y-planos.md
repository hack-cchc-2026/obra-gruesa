# Obra Clorinda: dos recorridos en video contrastados con los planos

Fecha: 19 dic 2026. Material entregado por Diego. Los videos, planos y análisis no están en el repo; quedan en el computador de Diego:

| Archivo | Qué es |
|---|---|
| `videos/video-1-recibido-2026-12-19-1106.mp4` | Recorrido 1, 77,6 s, 1024×576 |
| `videos/video-2-recibido-2026-12-19-1135.mp4` | Recorrido 2, 101,5 s, 1024×576 |
| `planos/clorinda-piso-16-plano-1.pdf` (+ PNG) | Planta 1er piso, AutoCAD 2020, A4 |
| `planos/clorinda-piso-16-plano-2.pdf` (+ PNG) | Planta 2º piso ("PLANTA 2 PISO"), AutoCAD 2020, A4 |
| `analisis/*.jpg` | Hojas de contacto (un cuadro cada 3 s) y comparaciones lado a lado |

## 1. Fechas: no se pueden sacar de los metadatos

- **WhatsApp borra los metadatos de los videos.** No hay `creation_time` ni GPS, y el contenedor
  solo dice `mp42`. Los nombres traen la hora en que **llegaron** por WhatsApp (19 dic, 11:06 y
  11:35), no la hora de grabación.
- **Los PDF tampoco sirven:** su fecha de creación es la de la exportación (19 dic, 14:12 UTC). Los
  nombres dicen "piso 16 dic"; puede ser la fecha del plano, sin confirmar.
- **El audio no ayuda:** los dos videos no tienen narración. Whisper solo devuelve el ruido típico
  que inventa sobre silencio.
- **Para tener fechas reales:** pedirle a quien grabó los **archivos originales** del celular (no
  reenviados por WhatsApp) o que los comparta como *documento*, que conserva los metadatos.
- **Orden:** el análisis supone que **el video 1 es anterior al 2**. Lo respalda el orden de llegada
  y, sobre todo, que todos los cambios observados van en la dirección de una obra que avanza: se
  retira la protección, se instalan terminaciones, vuelve el mobiliario. Ver la sección 3.

## 2. El recorrido y su ubicación en los planos

Es una **remodelación de una casa en etapa de terminaciones**, no una obra gruesa. Los dos videos
siguen casi la misma ruta:

| Tramo | Video 1 | Video 2 | Dónde en el plano (aproximado) |
|---|---|---|---|
| 1. Puerta vidriada con celosías metálicas, interior de una sala con enchufes | 0-6 s | 0-3 s | Acceso al 1er piso desde el patio (plano 1, sector inferior central, junto a la cocina y el baño de visitas) [inferido] |
| 2. Puerta principal de madera con ojos de buey | 9-12 s | 6-18 s | Puerta de entrada de la casa (plano 1) |
| 3. Patio exterior, portón negro, jardín y materiales | 15-21 s | 18-30 s | Antejardín hacia la línea oficial de cierro (plano 1, abajo e izquierda) [inferido] |
| 4. Vuelta al interior y subida por la escalera recta | 24-36 s | 33-42 s | Escalera de 16 peldaños junto al hall (plano 2, centro; plano 1, entre la bodega y el living) |
| 5. Pasarela con piso de vidrio sobre la doble altura, lámpara colgante y ventanal | 42 s | 48-51 s | **"VACÍO, altura 540 cm"** junto a la escalera (plano 2): la doble altura donde cuelga la lámpara |
| 6. Dormitorio amoblado (cama, sillón rosado) | 45-51 s | 54-57 s | Un dormitorio del 2º piso, probablemente el que el plano rotula con un nombre de persona junto al hall [inferido; nombre omitido] |
| 7. Hall del 2º piso con baranda, puertas y piezas con ventanales | 57-75 s | 60-99 s | Hall y piezas del 2º piso. En el video 2 (1:27) se ve **la piscina** desde un balcón: es una pieza del lado posterior, donde el plano dibuja la piscina (arriba). Sería otro dormitorio rotulado con un nombre de persona [inferido; nombre omitido] |

**Límites:**
- Las cámaras se mueven rápido, el plano no tiene escala legible a esta resolución y hay dos lotes
  (casa a la izquierda, oficinas a la derecha).
- Los videos parecen recorrer **solo la casa** (lado izquierdo).
- Los nombres de los recintos en la tabla son mi mejor lectura y conviene confirmarlos con quien
  grabó.
- Las líneas **rojas** (plano 1, baño y walking closet) y **amarillas** (plano 2: dormitorio de
  arriba, oficina 7, baño de oficinas) parecen marcar las modificaciones del proyecto. No pude
  confirmar en los videos qué es cada una.

## 3. Qué cambió entre el video 1 y el video 2

Comparaciones lado a lado en `analisis/comparacion-*.jpg`.

| Recinto | Video 1 (antes) | Video 2 (después) | Avance que se infiere | Confianza |
|---|---|---|---|---|
| **Escalera** | Peldaños revestidos en **madera oscura** | Peldaños **grises o claros**, sin revestimiento, con tarros y herramientas encima | Se **retiró el revestimiento** de la escalera: partida en curso | Alta (cambio evidente) |
| **Patio exterior** | Betonera, tarros de pintura, escalera roja | **Pila de tablas de madera clara nuevas** junto al portón | **Llegó material**, posiblemente el nuevo revestimiento de la escalera o del piso [inferido] | Alta (material); media (para qué es) |
| **Piso del pasillo del 2º piso** | Madera oscura, **cubierta con diarios** y con escombros | **Piso de madera clara**, limpio, sin protección | **Piso nuevo instalado** en el pasillo (o retiro de protección y cambio de piso) | Alta |
| **Pasarela de vidrio** | Cubierta con diarios | Vidrio despejado | Se retiró la protección | Media (ángulos distintos) |
| **Iluminación del pasillo** | Perforaciones en el cielo | **Focos empotrados instalados** | Iluminación instalada | Media |
| **Puertas del 2º piso** | Puertas **blancas** | Puertas **pintadas verde-gris** | Pintura de puertas | Media-alta |
| **Pieza con ventanal** | Piso gris con escombros y cajas | Muros verde claro, **piso claro**, mobiliario de vuelta (bicicleta estática, mueble) | Pintura y piso terminados; **recinto en uso** | Media-alta |
| **Sala de acceso del 1er piso** | Piso con diarios, enchufes, materiales envueltos | Piso protegido con cartón y más ordenado | Avance de limpieza y protección | Media |
| **Dormitorio** | Amoblado | Amoblado | Sin cambio visible (recinto terminado) | Alta |

**Lectura de avance:**
- **Terminado o casi terminado:** dormitorio, pieza con ventanal, piso y pintura del hall del 2º
  piso.
- **En curso:** la escalera. Se sacó el revestimiento y hay madera nueva en el patio.
- **Pendiente** (lo que mostraría un tercer video): revestir la escalera y limpiar la final.

## 4. Qué significa para el MVP

Este material es exactamente la fuente **"se ve"** del inventario. Sugiere acotar el MVP a cuatro
tipos de información:

1. **Recorrido en video** (estos dos, más los que vengan): el agente reconoce el recinto y su estado
   (sin empezar / en curso / terminado) por partida: escalera, piso, pintura, iluminación.
2. **El plano**, convertido en una **lista de recintos y frentes**: hall, escalera, pasarela,
   dormitorios. No hace falta leer el plano CAD; basta con una tabla hecha a mano desde estas dos
   plantas.
3. **Un lookahead mínimo de terminaciones**, por recinto y partida, con su responsable. Por ejemplo,
   "revestimiento escalera, carpintero, 20-23 dic". Hay que fabricarlo o pedírselo a quien dirige
   la obra.
4. **WhatsApp** como canal para confirmar y avisar.

**El caso de la demo sale solo del material:**
- Entre el video 1 y el 2, **la escalera quedó sin revestimiento y la madera llegó**. El
  "frente listo" para el carpintero es real y observado.
- Pregunta del agente al responsable: *"¿mañana viene el carpintero a la escalera? El frente está
  despejado y la madera está en obra"*.
- Riesgo que el agente avisa: la escalera sin revestimiento bloquea el paso. Si alguien va a subir
  muebles al 2º piso, tiene que saberlo.

Es el dolor elegido (frente no listo, cambio que no llega al afectado) con datos propios.

**Cuidados:**
- **Privacidad:** los planos tienen nombres de personas en los recintos y los videos muestran el
  interior de una casa habitada. Para la demo y el repo del equipo, anonimizar los nombres de los
  recintos y no mostrar caras ni objetos personales.
- **Fechas:** sin los originales, el antes y el después se presenta como "recorrido 1 y recorrido
  2", no con fechas inventadas.
