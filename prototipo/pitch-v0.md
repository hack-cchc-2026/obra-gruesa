# Pitch y guion de la demo, borrador v0

Sáb 19 dic 2026, para la reunión de esta noche. La final es el domingo 20. Nada de esto es una
decisión. El producto, el clímax y las features esperan el ✅ del equipo. Las partes que cambian
según lo que se decida llevan una marca:

- `[DEPENDE: clímax A/B]`: A es el jurado que aprueba el adicional por la llamada; B es la llamada
  al capataz eléctrico como clímax (la escena actual de `maqueta/escena.js`).
- `[DEPENDE: tótem sí/no]`: el tótem de frente con radar y anillo LED.
- `[DEPENDE: features]`: una feature que todavía no está en la escena.
- `[DEPENDE: causa del adicional]`: ver la nota del paso 4.

Restricción del equipo: el pitch no muestra viabilidad económica. Nada de modelo de negocio,
precios, tamaño de mercado ni ingresos, y el impacto se cuenta en HH y en fallas evitadas, nunca en
pesos.

## 1. Tiempo y rúbrica

- Duración del pitch y de las preguntas, no verificada. Las bases v3 que tenemos en el repo no la
  dicen. R3-C supuso 4 minutos y este guion también. Hay que preguntarle hoy a la organización.
  Si son 3 minutos, se cortan los pasos 1 y 5 a la mitad; si son 5, se agrega la pantalla dividida
  (sin torre y con torre).
- Hora y lugar: domingo 20, 10:00 a 13:00, auditorio CChC, según R3-C. No lo verifiqué en las bases,
  que solo dicen que el evento termina a las 14:00 en el piso -1.
- Rúbrica final de las bases, escala 1 a 7: demostración funcional 30%, pertinencia y potencial de
  impacto 25%, calidad de las decisiones técnicas 25%, claridad de la presentación y del uso
  previsto 20%. Si hay empate, gana la mejor demo; después, la pertinencia; al final, el voto del
  jurado.
- Las bases piden responder las cinco preguntas y declarar el trabajo previo y lo simulado.

## 2. Guion minuto a minuto (4 minutos, supuesto)

Reparto propuesto `[DEPENDE: reparto]`: Persona A narra, Persona B maneja el panel y el teléfono
espejado en el proyector, Persona C tiene el celular de los capataces y es el plan B del jefe de
obra.

Antes de empezar, Persona C le pide a un jurado que escanee un QR y acepte que su celular suene
durante la demo. No verifiqué que la organización lo permita; hay que preguntarlo hoy.

Pie de todas las pantallas de la demo: "Fotos REALES de la obra Clorinda · Personas, tarja y
mensajes SIMULADOS · Programa reconstruido para la demo".

| Tiempo | Quién | En pantalla | Qué se dice | Rótulo |
|---|---|---|---|---|
| 0:00-0:25 | A | Lámina negra con la cita en grande | "Ayer entrevistamos a un ingeniero de oficina técnica. Nos dijo: 'Si me llegase la información estandarizada, me demoraría diez minutos en hacer los reportes diarios. Como me llega dispersa, cuatro horas.' Y nos contó que están 'peleando' por un adicional de unas 500 horas-hombre, sin saber cuánto pedir. 'Cosas así suceden a cada rato.'" | Cita de entrevista, rol anonimizado |
| 0:25-0:40 | A | Lámina: "Torre de control" y una línea | "Las cuatro horas no son lo caro. Lo caro es la cuadrilla que mañana llega a un frente que no está listo, y las horas que se trabajaron y nadie cobra. Él dijo que la oficina técnica es 'la torre de control' de la obra. Le hicimos un agente: lee lo que llega de terreno, lo cruza con el programa, persigue a los capataces y le lleva al jefe de obra solo lo que tiene que decidir." | Ninguno |
| 0:40-1:05 | A habla, B opera | Paso 1 de la maqueta: el grupo de WhatsApp y el panel | "Obra Clorinda, lunes 21, 18:15. Así llega el día: fotos sin texto, un audio de 18 segundos, un mensaje a las 16:45. El agente ubicó cada foto en su frente y su partida. Cuando dudó, preguntó: '¿esta foto es del dormitorio 2?'. Las barras de color son el avance que se ve en las fotos, contra el programa." | "Simulación de WhatsApp para la demo"; "Programa reconstruido para la demo" |
| 1:05-1:30 | A, B hace clic | Paso 2: "Para decidir hoy" con 4 tarjetas; clic en la fila de la tarja | "A las 18:16 revisa mañana. De 12 mensajes saca cuatro cosas, y de las otras partidas no dice nada. Mañana llega 1 de 3 carpinteros a la escalera: acá está la tarja, uno con licencia y otro trasladado. La oficina 7 se cerraría sobre una canalización sin recibir. Los focos del hall no tienen reporte. Y hay 9 horas-hombre que no estaban en el programa." | Tarja SIMULADA |
| | | `[DEPENDE: features]` Quinta tarjeta "subcontrato sin confirmar" | "La tabiquería de mañana no tiene el subcontrato confirmado." | |
| | | `[DEPENDE: tótem sí/no]` Tótem en la mesa, anillo rojo | "El tótem de la escalera cuenta una persona. Cuenta cuántos, nunca quién." | Hardware REAL, frente SIMULADO |
| 1:30-2:10 | A; C hace de capataz | Paso 3: chat con Luis Pérez y después la llamada a Jorge Muñoz, con subtítulos | "No muestra una equis. Va a buscar la respuesta. A Luis, de carpintería, le escribe." C toca "Consigo 1". "El tabiquero llega a las 8, así que lo de la oficina 7 no espera al chat. Llama." Suena el celular de C. Se oye la llamada (versión corta, unos 30 s): "Compro las cajas a las 8 y a las 11 está lista." "Sí, los focos quedaron listos." El panel cambia mientras hablan. | "Llamada en la app, en vivo" o "GRABADA en el ensayo" |
| | | `[DEPENDE: clímax A/B]` Si gana B | Esta llamada es el clímax. Dura 60 s completa, termina con las tarjetas en verde y el adicional sale por chat como en `escena.js`. El paso 4 se corta. | |
| 2:10-2:55 | A; el jurado hace de jefe de obra | Paso 4: suena "Torre de control" en el celular del jurado; el panel muestra la tarjeta del adicional y el contador de HH | A: "Queda una. Nueve horas-hombre que no estaban en el programa. Eso no lo decide la oficina técnica, lo decide el jefe de obra. Hoy el jefe de obra es usted." Voz del agente: "Hola, te habla Torre de control de la obra Clorinda. La llamada es automática y queda registrada. Hoy Marcela Díaz y Nicolás Vera rehicieron las puertas del hall del segundo piso toda la tarde. Son 9 horas-hombre que no están en el programa. Tengo el audio de Marcela, la foto de las 14:20 y la tarja. ¿Lo registro como adicional y te mando el respaldo, o lo dejamos como costo de la obra?" Jurado: "Regístralo." Agente: "Listo, te llega el respaldo número 7 al chat." A: "Ese adicional no se va a pelear en tres meses. Ya tiene su respaldo." | "Llamada en la app, en vivo"; tarja y audio SIMULADOS |
| 2:55-3:15 | A | Paso 5: el contador "HH adicionales sin respaldo" en 0, el borrador del reporte del día y el chat del jefe de obra con el PDF | "18:30. La oficina técnica aprobó dos cambios para mañana y el reporte del día salió solo, con lo que el agente completó en el chat y la llamada. Mañana la escalera parte con dos, la oficina 7 no se cierra sobre una canalización sin recibir y 9 horas-hombre tienen respaldo." | `[DEPENDE: features]` contador "Hoy: 3 fallas evitadas, 9 HH respaldadas" |
| 3:15-3:30 | A | Lámina de las cinco preguntas (sección 3) | "Las cinco preguntas de las bases están en esta lámina. La que más importa: nada que toque a terceros sale sin que una persona lo apruebe." | Ninguno |
| 3:30-3:45 | A | Lámina: "Lo que no sabemos" | La debilidad (sección 6). | Ninguno |
| 3:45-4:00 | A | Lámina: "Piloto de 2 semanas" | El pedido (sección 6). | Ninguno |

Nota del paso 4 `[DEPENDE: causa del adicional]`. En `escena.js` el audio dice que "el barniz del
proveedor venía malo". Eso no es un adicional al mandante. Es un costo que se le reclama al
proveedor del barniz. Un jurado de obra lo va a notar. Yo cambiaría la causa del audio por una que
sí sea del mandante (por ejemplo, la inspección pidió cambiar el tono de las puertas y hubo que
lijar y repintar) o, si se queda el barniz, la pregunta de la llamada pasa a ser "¿le mando el
reclamo al proveedor con el respaldo?".

Cambios que pide la restricción de no mostrar pesos: la tarjeta y el KPI de `escena.js` muestran
"≈ $108.000" (con un valor de HH supuesto, `valorHH: 12000`). Hay que sacar ese texto de la maqueta
y dejar solo las 9 HH.

## 3. Lámina de las cinco preguntas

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

## Fuentes

- Bases y rúbrica: `docs/descubrimiento/fuentes/2026-12-06-bases-hack-cchc-2026.md` (en `main`).
- Estrategia, rótulos y supuesto de 4 minutos: `docs/descubrimiento/fuentes/2026-12-19-r3-c-estrategia-hackathon.md`.
- Citas de la oficina técnica: `docs/descubrimiento/entrevistas/2026-12-19-oficina-tecnica-montaje-minero.md`,
  minutos [14:46] ("torre de control"), [22:56] (diez minutos y cuatro horas) y [24:39-27:46]
  (adicional, "estamos peleando", "a cada rato"). Las 500 HH son su orden de magnitud (unas 10
  personas por 5 días): revisarlo en la transcripción antes del domingo.
- Mentores: `2026-12-19-mentor-producto.md` ("a lo más le ahorro tiempo", 05:41) y
  `2026-12-19-mentor-proveedor-hormigon-2.md` ("hay un dolor que hizo existir esa solución", 01:57).
- Escena: `prototipo/maqueta/escena.js`. Arcos y top 10: `prototipo/catalogo-wow.md`.
