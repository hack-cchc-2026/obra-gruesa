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

Hoy es lunes 21 de diciembre, 18:15 (los mensajes del día llegan hasta las 18:05). Fotos reales de Clorinda, el resto simulado y rotulado.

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

## Piezas, paralelización y horario

El plan de ejecución está en [`plan.md`](plan.md): tareas humanas primero (decisión, cuentas,
señal, datos reales), una ola 0 de contratos y JSON de ejemplo, y una ola 1 con 11 piezas en
paralelo repartidas entre los 5 computadores y los bots de Devin. No se estima en horas de persona:
cada ola empieza cuando se destraba la anterior, y la escena corre con JSON de ejemplo mientras una
pieza no esté lista.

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

## Lo que agregó la investigación (19 dic, 16:10)

Detalle y 42 fuentes en [`investigacion-v2.md`](investigacion-v2.md). Lo que cambia el spec:

- Pedir lo que falta ya existe. Cascade (EE. UU.) pregunta por SMS lo que falta en el reporte, y
  Procore, Fieldwire, HCSS y Banamind arman el reporte diario desde fotos, voz y texto. Ninguno opera
  en Chile, en español nativo ni por WhatsApp. Así que el diferencial no puede ser solo "ir a buscar
  lo que falta".
- El hueco es convertir lo que llega de terreno (un audio, una foto sin texto) en algo que cuesta
  plata o que alguien firma: el respaldo de un adicional, la cuadratura de la tarja, una decisión del
  jefe de obra con su evidencia. Nadie llama hacia arriba con evidencia y deja la decisión
  registrada.
- ProPlanner hoy es Outbuild, de origen chileno. Tiene restricciones de Last Planner, pero sin IA
  para ellas, sin avisos al responsable y sin WhatsApp. ObraLink es el actor chileno de "ver la
  obra".
- La llamada se puede hacer en unas 3 horas, pero Twilio en prueba no sirve: hay que pagar la
  cuenta, comprar un número de EE. UU. y habilitar Chile. Con ElevenLabs Starter (US$1 el primer
  mes) sale unos US$0,16 por minuto; todos los ensayos, menos de US$5. El contexto entra con
  `dynamic_variables` y la respuesta vuelve por un webhook al terminar la llamada. Hay que avisar al
  inicio que la llamada es automática y queda registrada. Planes B: la misma conversación por el
  navegador del notebook, o una llamada grabada en el ensayo y rotulada "grabada".
- Riesgo nuevo: la sede es el piso -1. Hay que probar hoy la señal de celular desde el escenario.

Opción de clímax que propone la investigación, a decidir por el equipo: "ninguna HH adicional sin
respaldo". Llega un audio del capataz ("tuvimos que rehacer X, seis personas toda la tarde"). El
agente lo marca como posible adicional, calcula las HH con la tarja, arma la carpeta de respaldo y
llama al jefe de obra: "¿lo notifico al mandante?". Él dice que sí y el contador "HH adicionales sin
respaldo" queda en 0. Se apoya en las ~500 HH que el entrevistado no pudo cobrar, y es la llamada al
jefe de obra que pidió Daniel. Cabe en la escena como cuarta falla (la fila "Trabajo no programado"
de la tabla deja de ser opcional) y suma unas 6 horas a la pieza C.

## Lo que agregó la investigación de vanguardia (19 dic, 17:00)

Detalle y 42 fuentes en [`investigacion-v3.md`](investigacion-v3.md). Cambios al MVP:

- La vanguardia (ALICE Agent, Trunk Tools, Datagrid, Shackleton) converge en "el agente redacta, la
  persona aprueba y cada dato trae su cita". Cada tarjeta del panel muestra la evidencia citada y
  clicable (la foto, la fila de la tarja, el audio) y se lee como acción, objetivo y razón.
- El adicional se trata como un evento de cambio: HH, pesos y un reloj del plazo de aviso. Nadie lo
  hace partiendo del audio del capataz.
- Nadie mide el avance real desde fotos de WhatsApp contra el programa que la obra ya tiene, ni llama
  hacia arriba con evidencia: ahí seguimos solos.
- La llamada: ElevenLabs no vende números y sus "simulaciones" no hacen sonar un teléfono. El camino
  sin costo es una llamada dentro del chat del celular, por WebRTC con el SDK de ElevenLabs: suena en
  la app, funciona por Wi-Fi en el piso -1 y muestra subtítulos. Hay que decir en pantalla que es
  por la app. La llamada telefónica real (Twilio pagado) queda como mejora.
- Hardware: el "tótem de frente". Es un ESP32-S3 con el radar LD2450, que cuenta personas sin
  identificar a nadie (hasta 3, justo para "1 de 3"), un anillo LED y el botón arcade. El anillo de
  la oficina 7 pasa de rojo a ámbar cuando el capataz responde en la llamada. El RFID por trabajador
  se descarta: sería un registro de asistencia, que pide certificación de la Dirección del Trabajo.

## Preguntas abiertas para el equipo

1. ¿La llamada va al capataz o al jefe de obra? Propongo al capataz para completar información y al
   jefe de obra solo para aprobar algo urgente. Daniel pidió llamar al jefe de obra: se pueden
   mostrar las dos.
2. ¿Podemos citar o mostrar, anonimizado, el panel que se construyó el entrevistado? Sería la prueba
   del dolor en el pitch: "la oficina técnica ya lo intenta sola".
3. Resuelta por Diego F (16:02, aclarada a las 17:46): en una obra real el programa ya existe (Excel
   o exportado de Primavera) y el agente lo importa; lo que aporta es el avance visto en las fotos,
   contra ese programa. En la demo de Clorinda no hay programa real, así que se reconstruye desde las
   fotos y la pantalla lo dice ("programa reconstruido para la demo").
4. ¿El clímax es la llamada al capataz eléctrico (completar información) o la del adicional al jefe
   de obra (plata)? Yo iría por el adicional: es lo que nadie hace y el jurado lo traduce a pesos.
5. ¿Quién paga Twilio (tarjeta y un saldo mínimo, monto no verificado) y ElevenLabs Starter (US$1 el primer mes)? Sin eso no hay llamada real.
6. Para la entrevista de seguimiento: ¿cuánto vale una HH y cuál es el plazo de aviso de un adicional
   en su contrato? Con eso la demo muestra un número real en pesos.
