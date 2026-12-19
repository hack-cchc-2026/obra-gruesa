# Pitch y guion de la demo, borrador v0

Sáb 19 dic 2026, para la reunión de esta noche. La final es el domingo 20. Nada de esto es una
decisión. El producto, el clímax y las features esperan el ✅ del equipo. Las partes que cambian
según lo que se decida llevan una marca:

- `[DEPENDE: clímax A/B]`: A es el jurado que aprueba el adicional por la llamada; B es la llamada
  al capataz eléctrico como clímax (la escena actual de `maqueta/escena.js`).
- `[DEPENDE: tótem sí/no]`: el tótem de frente con radar y anillo LED.
- `[DEPENDE: features]`: una feature que todavía no está en la escena.
- `[DEPENDE: causa del adicional]`: ver la nota del paso 4.
- `[DEPENDE: frase]` y `[DEPENDE: reparto]`: la frase para recordar y quién dice qué.

Dos restricciones que llegaron hoy:

- Del equipo: el pitch no muestra viabilidad económica. Nada de modelo de negocio, precios, tamaño
  de mercado ni ingresos. El impacto se cuenta en HH y en fallas evitadas, nunca en pesos.
- De la organización, la skill `recomendaciones-demo-hack-cchc` (PR #39). Son recomendaciones, no
  reglas, pero este borrador las sigue: unas 3 láminas y el resto demo en vivo, una cifra con su
  fuente, una frase para recordar, el flujo de una tarea en vez de un diagrama de cajas, "hoy
  funciona con X, el siguiente paso es Y", una persona que aprueba a la vista, y que todo lo que se
  diga se vea en pantalla o en el repo.

## 1. Tiempo y rúbrica

- Formato: unos 5 minutos de presentación y unos 3 de preguntas, según la skill de la organización.
  Las bases v3 que tenemos en el repo no lo dicen, así que lo tomo como referencia y no como límite
  exacto.
- Hora y lugar: domingo 20, 10:00 a 13:00, auditorio CChC, según R3-C. No lo verifiqué en las bases,
  que solo dicen que el evento termina a las 14:00 en el piso -1.
- Rúbrica final de las bases, escala 1 a 7: demostración funcional 30%, pertinencia y potencial de
  impacto 25%, calidad de las decisiones técnicas 25%, claridad de la presentación y del uso
  previsto 20%. Si hay empate, gana la mejor demo; después, la pertinencia; al final, el voto del
  jurado.
- Las bases piden responder las cinco preguntas y declarar el trabajo previo y lo simulado. El
  jurado puede revisar el repo.

## 2. Guion minuto a minuto (5:00)

El riesgo más grande del guion no es de texto. La organización recomienda que la demo corra de
verdad, no una maqueta. Hoy `maqueta/escena.js` es una escena guionada: los pasos cambian con un
clic y las respuestas están escritas. Para el domingo, al menos el camino del adicional tiene que
correr de punta a punta: el audio entra, la regla cruza la tarja, sale la tarjeta con su evidencia,
suena la llamada y la aprobación cambia el panel. Lo que siga guionado se rotula en pantalla.

Reparto propuesto `[DEPENDE: reparto]`: Persona A narra, Persona B maneja el panel y el teléfono
espejado en el proyector, Persona C tiene el celular de los capataces y es el plan B del jefe de
obra.

Antes de empezar, Persona C le pide a un jurado que escanee un QR y acepte que su celular suene
durante la demo. No verifiqué que la organización lo permita; hay que preguntarlo hoy.

Pie de todas las pantallas de la demo: "Fotos REALES de la obra Clorinda · Personas, tarja y
mensajes SIMULADOS · Programa reconstruido para la demo".

Tres láminas: el problema (0:00), cómo funciona (3:45) y el cierre (4:25). Todo lo demás es la demo.

| Tiempo | Quién | En pantalla | Qué se dice | Rótulo |
|---|---|---|---|---|
| 0:00-0:30 | A | Lámina 1. Una sola cifra en grande: "≈ 500 HH de un adicional sin respaldo", con la fuente debajo ("ingeniero de oficina técnica, montaje minero, entrevista del 19 dic, min 24:39") | "Ayer entrevistamos a un ingeniero de oficina técnica. Nos contó que están 'peleando' por un adicional de unas 500 horas-hombre, sin saber cuánto pedir. 'Cosas así suceden a cada rato.' ¿Por qué? Porque la información no llega. 'Si me llegase la información estandarizada, me demoraría diez minutos en hacer los reportes diarios. Como me llega dispersa, cuatro horas.' Hoy, cuando falta algo, sale a preguntar persona por persona." | Cita de entrevista, rol anonimizado |
| 0:30-0:45 | A | Lámina 1 sigue, aparece la frase | "Las cuatro horas no son lo caro. Lo caro es la cuadrilla que mañana llega a un frente que no está listo, y las horas que se trabajaron y nadie cobra. Él dijo que la oficina técnica es 'la torre de control' de la obra. Le hicimos un agente." Frase `[DEPENDE: frase]`: "Lo que se va a caer mañana, se sabe hoy. Y lo que se trabajó, queda con respaldo." | Ninguno |
| 0:45-1:10 | A habla, B opera | Demo, paso 1: el grupo de WhatsApp y el panel | "Obra Clorinda, lunes 21, 18:15. Así llega el día: fotos sin texto, un audio de 18 segundos, un mensaje a las 16:45. El agente ubicó cada foto en su frente y su partida. Cuando dudó, preguntó: '¿esta foto es del dormitorio 2?'. Las barras de color son el avance que se ve en las fotos, contra el programa." | "Simulación de WhatsApp para la demo"; "Programa reconstruido para la demo" |
| 1:10-1:40 | A, B hace clic | Paso 2: "Para decidir hoy" con 4 tarjetas; clic en la fila de la tarja | "A las 18:16 revisa mañana. De 12 mensajes saca cuatro cosas, y de las otras partidas no dice nada. Mañana llega 1 de 3 carpinteros a la escalera: acá está la tarja, uno con licencia y otro trasladado. La oficina 7 se cerraría sobre una canalización sin recibir. Los focos del hall no tienen reporte. Y hay 9 horas-hombre que no estaban en el programa." | Tarja SIMULADA |
| | | `[DEPENDE: features]` Quinta tarjeta "subcontrato sin confirmar" | "La tabiquería de mañana no tiene el subcontrato confirmado." | |
| | | `[DEPENDE: tótem sí/no]` Tótem en la mesa, anillo rojo | "El tótem de la escalera cuenta una persona. Cuenta cuántos, nunca quién." | Hardware REAL, frente SIMULADO |
| 1:40-2:30 | A; C hace de capataz | Paso 3: chat con Luis Pérez y después la llamada a Jorge Muñoz, con subtítulos | "No muestra una equis. Va a buscar la respuesta. A Luis, de carpintería, le escribe." C toca "Consigo 1". "El tabiquero llega a las 8, así que lo de la oficina 7 no espera al chat. Llama." Suena el celular de C. Se oye la llamada (unos 30 s): "Compro las cajas a las 8 y a las 11 está lista." "Sí, los focos quedaron listos." El panel cambia mientras hablan. | "Llamada en la app, en vivo" o "GRABADA en el ensayo" |
| | | `[DEPENDE: clímax A/B]` Si gana B | Esta llamada es el clímax. Dura 60 s completa, termina con las tarjetas en verde y el adicional sale por chat como en `escena.js`. El paso 4 baja a 15 s, sin llamada. | |
| 2:30-3:20 | A; el jurado hace de jefe de obra | Paso 4: suena "Torre de control" en el celular del jurado; el panel muestra la tarjeta del adicional y el contador de HH | A: "Queda una. Nueve horas-hombre que no estaban en el programa. Eso no lo decide la oficina técnica, lo decide el jefe de obra. Hoy el jefe de obra es usted." Voz del agente: "Hola, te habla Torre de control de la obra Clorinda. La llamada es automática y queda registrada. Hoy Marcela Díaz y Nicolás Vera rehicieron las puertas del hall del segundo piso toda la tarde. Son 9 horas-hombre que no están en el programa. Tengo el audio de Marcela, la foto de las 14:20 y la tarja. ¿Lo registro como adicional y te mando el respaldo, o lo dejamos como costo de la obra?" Jurado: "Regístralo." Agente: "Listo, te llega el respaldo número 7 al chat." A: "Ese adicional no se va a pelear en tres meses. Ya tiene su respaldo." | "Llamada en la app, en vivo"; tarja y audio SIMULADOS |
| 3:20-3:45 | A; B hace clic en Aprobar | Paso 5: B aprueba en el panel las dos propuestas para mañana; el contador "HH adicionales sin respaldo" queda en 0; se abre el borrador del reporte del día | "Las otras dos las decide la oficina técnica. Aprueba: la tabiquería pasa a las 14:00 y la escalera parte con dos desde las 10. Recién ahí el agente le avisa al subcontrato y al jefe de obra. Y el reporte del día salió solo, con lo que completó en el chat y la llamada." | `[DEPENDE: features]` contador "Hoy: 3 fallas evitadas, 9 HH respaldadas" |
| 3:45-4:25 | A | Lámina 2, "Cómo funciona": el flujo de una tarea en una fila (ver abajo) y, debajo, dos columnas "Lo hace solo" y "Lo aprueba una persona" | "Este es el camino del adicional. Lo que acaban de ver lo hace solo: lee, cruza, pregunta y llama a gente de la propia obra. Lo que toca a terceros, como mover una partida o registrar un adicional, espera a una persona. Las fallas las deciden reglas que se pueden leer, no el modelo. Hoy funciona con una obra, Clorinda: fotos reales, y programa y tarja simulados. El siguiente paso es una obra en marcha con su programa en Excel y su tarja de verdad." | Ninguno |
| 4:25-5:00 | A | Lámina 3: la debilidad, el pedido y la frase | La debilidad y el pedido (sección 6). Termina con la frase. | Ninguno |

Lámina 2, el flujo en una fila: audio del capataz (17:40) → lo transcribe y saca trabajo, personas y
horario → la regla cruza con la tarja: 2 personas × 4,5 h = 9 HH fuera del programa → tarjeta con
el audio, la foto y la fila de la tarja → llamada al jefe de obra → "regístralo" → respaldo N° 07 y
contador en 0. La tabla completa de las cinco preguntas (sección 3) queda como lámina de respaldo
para las preguntas del jurado.

Nota del paso 4 `[DEPENDE: causa del adicional]`. En `escena.js` el audio dice que "el barniz del
proveedor venía malo". Eso no es un adicional al mandante. Es un costo que se le reclama al
proveedor del barniz. Un jurado de obra lo va a notar. Yo cambiaría la causa del audio por una que
sí sea del mandante (por ejemplo, la inspección pidió cambiar el tono de las puertas y hubo que
lijar y repintar) o, si se queda el barniz, la pregunta de la llamada pasa a ser "¿le mando el
reclamo al proveedor con el respaldo?".

Cambios que pide la restricción de no mostrar pesos: la tarjeta y el KPI de `escena.js` muestran
"≈ $108.000" (con un valor de HH supuesto, `valorHH: 12000`). Hay que sacar ese texto de la maqueta
y dejar solo las 9 HH.

## 3. Las cinco preguntas (lámina de respaldo)

No va en los 5 minutos: la lámina 2 ya dice qué hace solo y qué aprueba una persona. Se muestra si
el jurado pregunta.

| Pregunta | Respuesta |
|---|---|
| ¿Quién es su dueño? | La oficina técnica. El jefe de obra aprueba lo que toca a terceros: subcontratos, mandante y proveedores. |
| ¿Cuándo actúa? | Cuando llega una foto, un audio o un mensaje del grupo; a las 17:00, cuando revisa mañana contra el programa y la tarja; y al cierre, para completar el reporte del día. |
| ¿Hasta dónde llega sola? | Lee, cruza, le escribe y llama a gente de la propia obra para completar información. Mover una partida, avisarle a un subcontrato o registrar un adicional espera la aprobación de una persona. |
| ¿Cómo se corrige? | Cada tarjeta se aprueba, se edita o se rechaza en el panel, y el frente o la partida de una foto se corrigen con un clic. Las fallas las deciden reglas fijas que se pueden leer, no el modelo. Todo queda registrado. |
| ¿Qué necesita en una empresa real? | El programa en Excel o exportado de Primavera o MS Project, la tarja del día, el directorio de capataces con su teléfono y el grupo de WhatsApp de terreno. Sin BIM, sin cámaras, sin app para el capataz. |

## 4. Respuestas preparadas

**"¿No existe ya?"** Que exista es buena noticia. Como dijo un mentor, hay un dolor que hizo
existir esas soluciones. Pasar fotos y audios a una bitácora ya lo hacen otros: Procore tiene su
Daily Log Agent y compró Datagrid, y Klutch captura datos por WhatsApp y SMS. Cascade pide por SMS
lo que falta. Brody llama y escribe a terreno en español, pero hacia abajo y sin WhatsApp. Outbuild,
de origen chileno, tiene restricciones de Last Planner, pero sin IA para ellas ni avisos al
responsable. Lo que no encontramos en ninguna: medir el avance real con las fotos de WhatsApp contra
el programa que la obra ya tiene, llamar hacia arriba al jefe de obra con la evidencia y dejar su
decisión registrada, y sacar el adicional del audio del capataz. "No encontramos" no es "no existe",
y lo decimos así. Fuentes: `investigacion-v2.md` y `investigacion-v3.md`; lo de Klutch y la fecha de
compra de Datagrid son de resúmenes de búsqueda, no verificados.

**"¿Quién paga?"** Solo si preguntan, y en voz, sin lámina. La constructora, desde la obra. Lo que
compra son fallas evitadas y HH que se cobran con respaldo. No lo validamos con nadie que decida una
compra, y eso es parte de lo que mediría el piloto.

**"¿Y si el modelo se equivoca?"** El modelo lee fotos, audios y texto y redacta los mensajes. Las
fallas las deciden reglas fijas: 1 de 3 carpinteros sale de la tarja, no del modelo. Si duda de una
foto, pregunta en vez de adivinar, como con la foto del dormitorio 2. Cada número abre su evidencia,
y nada que toque a terceros sale sin aprobación. Una falsa alarma cuesta un mensaje; una falla que
no ve deja la obra como está hoy. Tenemos sets de prueba con 12 fotos, 15 casos de riesgo, 20
respuestas y 12 causas. Los resultados que cita `dolor-features.md` (10 de 12 fotos, 19 de 20
audios) no los verifiqué. Hay que correrlos de nuevo y llevar la tabla impresa.

**Privacidad y la Dirección del Trabajo.** El agente no identifica a nadie en las fotos. La tarja ya
la lleva RR. HH.: el agente la lee, no crea un registro de asistencia. Descartamos el RFID y la
biometría por trabajador porque serían un sistema de registro de asistencia, que pide certificación
según la DT (Resolución Exenta 38 de 2024, citada en `investigacion-v3.md`, no la leí). Cada llamada
avisa al inicio que es automática y queda registrada. En la demo las personas son simuladas, y la
ley que rige hoy es la 19.628. `[DEPENDE: tótem sí/no]` "El tótem cuenta cuántos, nunca quién."
Pendiente: el permiso del dueño de la casa de Clorinda para mostrar las fotos (lo pedía
`donde-queda-la-propuesta.md`; no sé si se consiguió).

**"¿Lo probaron con usuarios?"** No con el producto. Entrevistamos 48 minutos a un ingeniero de
oficina técnica de un montaje minero, y dos mentores criticaron el enfoque: uno de producto y uno de
un proveedor de hormigón. La demo es de edificación y la entrevista es de minería, así que no sabemos todavía
si el reporte duele igual en una obra de edificación. Por eso pedimos un piloto.

**"¿Qué construyeron este fin de semana?"** Llevar la lista exacta, separando REAL de SIMULADO y lo
previo declarado de lo hecho en el evento. Por armar.

## 5. Plan B por riesgo en vivo

| Riesgo | Señal | Plan B | Rótulo |
|---|---|---|---|
| Sin internet | El panel no carga o la llamada no conecta | Modo caché. La maqueta corre con los datos de `escena.js` en el computador (revisé que no cargue nada de internet). Las respuestas del modelo van precalculadas. La llamada pasa al plan de la fila siguiente | "Respuesta cacheada" en pantalla |
| Falla la llamada | No suena en 5 s, o se corta | A dice: "No entró; les muestro la del ensayo de anoche." B pone el video de 60 a 90 s grabado en el ensayo | "GRABADA en el ensayo" |
| El celular no tiene señal | Piso -1 | La llamada va por la app (WebRTC) y usa el Wi-Fi, no la red celular. Si cae el Wi-Fi, la misma conversación corre en el navegador del computador y el jurado habla al micrófono. Si tampoco, el video grabado | "Llamada en la app" o "GRABADA" |
| El jurado no acepta o no entiende | Dice que no en el QR, o se queda callado | C hace de jefe de obra con su celular y responde "regístralo" | Sin cambio |

Hay que probar hoy el Wi-Fi y la señal desde el escenario, y grabar el respaldo antes de pulir.

## 6. La debilidad que nombramos y el pedido

La debilidad, dicha por A: "Lo que no sabemos. Hablamos con una sola persona de oficina técnica, y
es de una obra minera. Clorinda es edificación y sus personas son simuladas. No sabemos si esto
duele igual en una obra de edificación."

El pedido: "Les pedimos dos semanas en una obra socia de edificación. Necesitamos el programa, la
tarja, el grupo de WhatsApp y el directorio de capataces. Medimos cuántos compromisos de mañana se
cayeron con el agente y sin él, y cuántas HH adicionales quedaron con respaldo."

El cierre, la frase `[DEPENDE: frase]`: "Lo que se va a caer mañana, se sabe hoy. Y lo que se
trabajó, queda con respaldo." Otra opción, más corta: "La oficina técnica deja de perseguir; el
agente persigue y ella decide."

## 7. Qué debe decir el README

El jurado puede abrir el repo, y la organización recomienda que cada cosa dicha en el escenario se
pueda encontrar ahí. Lista para quien escriba el README del entregable:

- [ ] El problema en tres líneas, con la cifra de las 500 HH y su fuente (rol anonimizado y minuto).
- [ ] Para quién: la oficina técnica como dueño y el jefe de obra que aprueba.
- [ ] Cómo correrlo: un comando para levantar el panel y el chat con los datos de Clorinda, y qué
  variables de `.env.example` hacen falta para el modelo y la llamada.
- [ ] Qué es nuestro y qué es de terceros: el SDK de ElevenLabs para la voz, el SDK de Anthropic
  para el modelo, Whisper para transcribir y cualquier código copiado con su licencia (ver
  `reuso.md`).
- [ ] Qué funciona hoy y qué está pendiente, con la misma división REAL / SIMULADO de las pantallas
  y lo que sigue guionado en `escena.js`.
- [ ] Datos de ejemplo: `prototipo/datos/` (Clorinda) y los sets de `prototipo/eval/`, con los
  resultados de la última corrida y la fecha.
- [ ] Lo previo declarado contra lo hecho en el evento.
- [ ] Ninguna clave ni dato personal en el código ni en el historial; las fotos con el permiso del
  dueño de la casa.

## Fuentes

- Bases y rúbrica: `docs/descubrimiento/fuentes/2026-12-06-bases-hack-cchc-2026.md` (en `main`).
- Recomendaciones de la organización: `.agents/skills/recomendaciones-demo-hack-cchc/SKILL.md` (PR #39).
- Estrategia y rótulos: `docs/descubrimiento/fuentes/2026-12-19-r3-c-estrategia-hackathon.md`.
- Citas de la oficina técnica: `docs/descubrimiento/entrevistas/2026-12-19-oficina-tecnica-montaje-minero.md`,
  minutos [14:46] ("torre de control"), [22:56] (diez minutos y cuatro horas) y [24:39-27:46]
  (adicional, "estamos peleando", "a cada rato"). Las 500 HH son su orden de magnitud (unas 10
  personas por 5 días): revisarlo en la transcripción antes del domingo.
- Mentores: `2026-12-19-mentor-producto.md` ("a lo más le ahorro tiempo", 05:41) y
  `2026-12-19-mentor-proveedor-hormigon-2.md` ("hay un dolor que hizo existir esa solución", 01:57).
- Escena: `prototipo/maqueta/escena.js`. Arcos y top 10: `prototipo/catalogo-wow.md`.
