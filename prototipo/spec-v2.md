# Spec v2: el agente de la torre de control

Versión 2, armada el 19 de diciembre a las 16:00 con lo que dijo el equipo en el hilo de la
propuesta. Reemplaza el titular de la v1 (`README.md`): Last Planner deja de ser el centro y pasa a
ser una vista opcional. Los datos de Clorinda, el contrato y los casos de evaluación de la v1 se
reusan. Nada de esto es una decisión hasta que el equipo lo confirme con ✅ en #reuniones.

## Qué cambió y por qué

- Min Soo: Last Planner no se usa en todas las obras. El agente tiene que entregar información para
  decidir y adaptarse a cualquier obra, con las fuentes que existan.
- Diego F: un MVP con fuentes, programa en Gantt, chat y video. El sistema audita, encuentra fallas
  y avisa a un encargado (jefe de obra u oficina técnica). El programa y el Gantt se arman sobre las
  fotos de ejemplo.
- Daniel: el agente hace las tareas que hacía nuestro entrevistado de oficina técnica, es proactivo
  y llama por voz (ElevenLabs) cuando algo no puede esperar. Tiene que generar un "wow".
- Las capturas de la entrevista (#general, 15:08) muestran que el entrevistado ya se construyó un
  "Centro de Control" para su reporte diario. Revisa la tarja, los reportes de capataces, las fotos,
  las HH y un panel de WhatsApp, y arma el Excel y el PDF. Sabe qué capataces no entregaron (2 de 5
  con ✗), pero nadie los va a buscar.

Lo último define dónde nos paramos. Hacer el reporte diario ya no nos diferencia: un profesional lo
resolvió solo, para su obra. Lo que falta es lo que su panel no hace.

1. Ir a buscar lo que falta: escribirle o llamar al capataz que no reportó, en vez de mostrar una ✗.
2. Mirar hacia mañana: avisar lo que va a fallar, no solo cerrar el día.
3. Servir en cualquier obra sin que alguien la programe a mano: las fuentes entran por recolectores
   genéricos y el programa se carga desde un Excel.

## El agente en una frase

La torre de control de la obra: escucha todo lo que llega de terreno (WhatsApp, fotos, video,
tarja), lo cruza con el programa, encuentra lo que va a fallar o lo que falta, y lo persigue por chat
y, si es urgente, por teléfono, hasta tener una respuesta para la oficina técnica.

"Torre de control" es como el entrevistado describió a la oficina técnica.

## Las cinco preguntas

- Dueño: la oficina técnica. El jefe de obra aprueba lo que toca a terceros (subcontratos, mandante).
- Cuándo actúa: al llegar cada novedad, a las 17:00 para revisar mañana, y al cierre del día para
  completar lo que falta.
- Hasta dónde llega sola: lee, cruza, pregunta y llama a gente de la propia obra para completar
  información. Reprogramar, avisar a un subcontrato o al mandante necesita aprobación en el panel.
- Cómo se corrige: cada falla se aprueba, se rechaza o se edita en el panel. También se corrige el
  frente o la partida de una foto. Todo queda registrado.
- Qué necesita en una empresa real: el programa en Excel (o exportado de Primavera o MS Project), la
  tarja del día, el directorio de capataces con su teléfono y el grupo de WhatsApp de terreno.

## La escena de la demo (3 minutos, obra Clorinda)

Hoy es lunes 21 de diciembre, 17:00. Fotos reales de Clorinda, el resto simulado y rotulado.

1. Llegan las fuentes. En el chat con aspecto de WhatsApp caen fotos sin texto y un video corto del
   recorrido. En el panel, cada una aparece como novedad con su frente y su partida. El Gantt se
   pinta: barra planificada contra avance visto en las fotos.
2. La auditoría encuentra tres cosas, y solo esas:
   - la escalera mañana: el programa pide 3 carpinteros y la tarja dice 1 (licencia y traslado);
   - la tabiquería de la oficina 7 se cerraría mañana sobre una canalización que no se recibió (el
     capataz eléctrico escribió que faltaron cajas, pero no dijo cuándo termina);
   - los focos del hall del 2º piso no tienen ningún reporte hoy, y el programa los da por
     terminados mañana.
3. El agente persigue. Al capataz de carpintería le escribe por el chat: "¿consigues 2 carpinteros
   para mañana?". El tabiquero llega a las 8, así que lo de la oficina 7 no puede esperar al chat:
   el agente llama al capataz eléctrico. Suena un celular en la sala, la voz del agente explica el
   problema y pregunta por la canalización y por los focos. La respuesta ("compro las cajas a las 8 y
   a las 11 está; los focos quedaron listos") vuelve al panel: los focos quedan cumplidos y la
   oficina 7 pasa a "lista a las 11".
4. La oficina técnica cierra el día. Aprueba mover la tabiquería a la tarde y avisar al jefe de
   obra y al subcontrato. El borrador del reporte del día queda listo con lo que llegó y lo que el
   agente completó.

El momento "wow" es el 3: el agente no muestra una ✗, consigue la respuesta.

## Arquitectura

Cuatro capas que se hablan por tablas de Supabase, así cada pieza avanza sola y la integración es
leer y escribir filas.

| Capa | Qué hace | Lee | Escribe | Base que ya existe |
|---|---|---|---|---|
| Recolectores | Traducen cada fuente a novedades | WhatsApp simulado, fotos, video, planos | `site_updates` | `src/collectors/` de Min Soo (rama `agente/minsoo/recolectores-base`) |
| Programa | Carga el programa y calcula el avance visto | Excel del programa, `site_updates` | `program_items` | `datos/programa_lookahead_simulado.csv` |
| Auditoría | Reglas fijas que encuentran fallas | `site_updates`, `program_items`, tarja, restricciones | `findings` | casos de `eval/v2_casos_riesgo.csv` |
| Aviso | Pregunta por chat, llama si es urgente, recibe la respuesta | `findings` | `messages`, actualiza `findings` | por construir |

Encima, dos pantallas: el chat con aspecto de WhatsApp (un enlace por actor, en los celulares del
equipo) y el panel de la oficina técnica (Gantt, fallas con Aprobar, Rechazar y Editar, y el
borrador del reporte del día).

Las fallas que busca la auditoría, con regla fija:

| Falla | Regla | Ejemplo en Clorinda |
|---|---|---|
| Cuadrilla incompleta | personas presentes en la tarja de mañana < personas que pide la partida | escalera: 1 de 3 |
| Frente no listo | restricción pendiente o novedad que la contradice | oficina 7: canalización sin recibir |
| Sin reporte | partida en curso sin novedades útiles hoy | focos del hall del 2º piso |
| Atraso | avance visto < avance que el programa esperaba a la fecha, por más de un umbral | por definir con los datos |
| Trabajo no programado | novedad útil que no calza con ninguna partida (posible adicional) | opcional |

Si la obra usa Last Planner, las mismas reglas alimentan el PPC y las causas de no cumplimiento. Es
una vista más del panel, no otro producto.

El modelo de lenguaje lee fotos, video y texto libre, y redacta los mensajes y el guion de la
llamada. Las fallas las deciden reglas fijas, para que la demo dé siempre lo mismo y se pueda
evaluar.

## Stack

Propuesta: todo en Node 22, porque los recolectores de Min Soo y las herramientas del repo ya están
en Node. Supabase como base y como canal en vivo (realtime) para el chat y el panel, así no hace
falta un servidor de websockets propio. Pantallas en HTML y JS. El SDK de Anthropic para el modelo.
ElevenLabs para la voz, con su telefonía o Twilio, según lo que salga de la prueba de la llamada.
Las claves van en `.env` y en los secretos de Devin, nunca en el repo.

## Piezas y responsables (propuesta, a confirmar)

| Pieza | Qué entrega | Responsable propuesto | Lista cuando |
|---|---|---|---|
| A. Recolectores | Fotos y mensajes del chat a `site_updates`, con `partida_id`; video de fin de día | Min Soo | V1: frente correcto en ≥8 de 12 fotos de Clorinda |
| B. Programa y Gantt | Programa de Clorinda cargado; Gantt plan contra visto en el panel | Diego F | El Gantt muestra las 13 partidas con su avance visto |
| C. Auditoría | Las reglas de la tabla de fallas sobre las tablas | Diego L | V2: los 15 casos, sin más de 1 falsa alarma; en Clorinda encuentra las 3 fallas de la escena |
| D. Llamada por voz | El agente llama, explica la falla, entiende la respuesta y la escribe de vuelta | Daniel | V8: 3 de 3 llamadas con la respuesta en el panel en menos de 60 s |
| E. Chat y panel | Chat con aspecto de WhatsApp y panel de la oficina técnica | Rocío | V5: un mentor entiende qué hacer con cada falla en menos de 30 s |
| F. Integración | La escena completa de punta a punta, con video de respaldo | el integrador, con todos | V4: 3 veces seguidas desde cero |

Los bots de Devin pueden tomar subpartes de cualquier pieza si su responsable las pide en el hilo
del ticket.

## Hitos

| Hito | Hora | Qué | Control |
|---|---|---|---|
| H0 | sábado 17:00 | Cada uno dice "de acuerdo" o qué cambia en el hilo | Respondieron los 5 |
| H1 | sábado 17:30 | Llamada de 10 minutos grabada en Granola y ✅ en #reuniones | La decisión aparece vigente en `docs/RUMBO.md` |
| H2 | sábado 21:00 | Cada pieza pasa su prueba por separado | Resultado publicado en el hilo de su ticket |
| H3 | antes del control de avance | La escena corre de punta a punta una vez; video de respaldo | Lo que mostramos en el control |
| H4 | domingo 12:30 | Ensayo con los celulares, pitch y entrega al repo oficial | Un humano empuja a `hackathon main` |

## Qué validamos

V1 a V5 y V7 siguen como en la v1 (`README.md`), con un cambio: V4 incluye la llamada. Se agrega:

| # | Pregunta | Se acepta si |
|---|---|---|
| V8 | ¿La llamada consigue la respuesta? | 3 de 3 llamadas a un celular del equipo: explica la falla en menos de 30 s, entiende la respuesta y la escribe en el panel en menos de 60 s |
| V9 | ¿Sirve en otra obra? | Con el `project.json` y el programa de una segunda obra simulada, la auditoría corre sin tocar el código |

V6 (reporte en Excel) baja de prioridad: el entrevistado ya lo resolvió.

## Qué queda fuera

El gemelo digital, BIM, la integración con Primavera o Aconex, el traspaso de turno y el horómetro.
Last Planner como titular: queda como vista opcional.

## Preguntas abiertas para el equipo

1. ¿La llamada va al capataz o al jefe de obra? Propongo al capataz para completar información y al
   jefe de obra solo para aprobar algo urgente. Daniel pidió llamar al jefe de obra: se pueden
   mostrar las dos.
2. ¿Podemos citar o mostrar, anonimizado, el panel que se construyó el entrevistado? Sería la prueba
   del dolor en el pitch: "la oficina técnica ya lo intenta sola".
3. ¿El Gantt se arma desde el Excel del programa o lo infiere el agente desde las fotos? Propongo el
   Excel como fuente y las fotos como avance visto: inferir el programa entero de fotos es más
   frágil.
