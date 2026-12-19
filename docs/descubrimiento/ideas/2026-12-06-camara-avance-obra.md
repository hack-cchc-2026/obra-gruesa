# Idea inicial, reemplazada: video diario de la obra contrastado con la planificación

> **Idea inicial, reemplazada.** Es la primera idea del equipo (6 dic 2026), antes de las
> entrevistas del hackathon. Las entrevistas y la investigación la dejaron atrás. El control de avance
> por video ya existe y es un dashboard, no un agente que acciona (ver
> [`../sintesis/2026-12-19-integracion-problematica-track-2.md`](../sintesis/2026-12-19-integracion-problematica-track-2.md)
> y [`../sintesis/2026-12-19-donde-queda-la-propuesta.md`](../sintesis/2026-12-19-donde-queda-la-propuesta.md)).
> Se guarda como historia del descubrimiento, no como propuesta vigente. Incluye al final la decisión
> del 6 dic que el repo personal de Diego L. tenía como ADR (estado "proposed"); no es un ADR de este
> repo.

> **Esto es la base de la idea, no una versión pulida. Todo puede cambiar**: el concepto, el usuario,
> la escala del ciclo, la captura, las acciones del agente e incluso el problema. Nada de lo que sigue
> es una decisión cerrada. Tómalo como punto de partida para cuestionarlo, no como spec.

Estado: **borrador de trabajo** del equipo Obra Gruesa, de la reunión del 6 dic 2026. Lo único
cerrado es el track (Track 2) y el nombre del equipo. La postulación quedó enviada ese día.

Fuente: transcripción Tactiq de la reunión (no está en el repo; queda en el Drive de Diego L.).
Asistieron Diego L., Diego F., Min Soo y Rocío. El quinto integrante no estuvo.

## Concepto (borrador de la reunión)

1. **Captura.** Al final del día, una sola persona confiable (propuesta: el supervisor de obra)
   recorre la obra y graba un video de unos 3 minutos, siempre de forma parecida. Diego descartó pedir
   fotos a los maestros porque la calidad dependería de muchas personas.
2. **Contraste.** El agente compara el video con el día anterior y con la carta Gantt y los planos,
   reconoce qué se hizo y convierte esos hitos en avance en la carta.
3. **Recomendación.** Con eso propone la planificación del día siguiente, por ejemplo "estas tres
   personas están libres, pónganlas en esta partida porque la carta va tres días atrasada". También
   avisa de partidas críticas, atrasos y faltantes.
4. **Interfaz.** Algo de "apretar dos botones", más simple que Excel pero conectado por detrás.
   Tiene que integrarse con lo que ya usan (Excel y BIM).

En la postulación el equipo lo enmarcó como **planificación y comunicación dentro de la obra**, sin
fijar una sola sub-área.

## Quién aportó qué

- **Rocío** propuso la base: estimar el avance al cierre del día contrastado con la carta Gantt,
  combinado con una predicción por datos históricos, y desde ahí recomendar la planificación del día
  siguiente.
- **Diego L.** propuso el video diario de un solo responsable como fuente, contrastado con
  el plano, y su obra como dataset.
- **Min Soo** planteó la logística de materiales: muchos atrasos son porque "no llegó el cemento".
  Diego lo llevó a un *agente planificador* que pide con anticipación según la distribución de
  demoras del proveedor (por ejemplo, cemento en 1-3 días hábiles, pedir al percentil 99). El
  contrapunto es el costo de bodega y que el cemento se puede echar a perder si llega antes.
- **Diego F.**: grabar un recorrido guiado a partir de los planos ("camina por acá y graba
  este recorrido") y revisar que la obra seguramente usa Excel.

## Feedback externo (una persona externa, vía Min Soo, en vivo durante la reunión)

- **Prior art.** Buildots hace algo muy parecido: cámara 360° en el casco e IA para mantener la obra
  dentro del programa, pero depende de un modelo BIM y a una constructora le tomó 3-4 meses
  implementarlo. Hay que llegar con la respuesta preparada. La del equipo: un solo recorrido con una
  cámara barata (no una cámara por maestro) y sin BIM obligatorio.
- **Usuario no validado.** El usuario sería el jefe de terreno y no han entrevistado a ninguno.
  Necesitan al menos una entrevista con un jefe de terreno de obra en altura, porque la obra de Diego
  no se parece al ejemplo de edificio.
- Mencionó Last Planner, que ya estaba en el texto que trajo Diego.

## Tensiones que quedaron abiertas

- **¿Baja costos?** Rocío lo cuestionó: la planificación da control, pero no evita que se hagan mal
  las cañerías; solo registra que se hicieron. Min Soo contó el caso de una obra que se apuró para
  cumplir el plazo, tuvo que rehacer trabajo, terminó demorando lo mismo (1 año y 3 meses) y
  probablemente costó más. Detectar problemas de calidad sería más directo al costo, pero nadie sabe
  cómo hacerlo. Conclusión provisoria: organizarse mejor sí acelera, porque muchos problemas son de
  logística (material que no llega, prerrequisitos no listos).
- **Dependencia humana.** Alguien tiene que grabar todos los días. Rocío: quien hoy hace el papeleo a
  mano lo va a hacer encantado; si nadie hace esa pega, nadie va a grabar. Hay que definir
  incentivos.
- **Bodega.** Pedir antes tiene costo de almacenamiento y de conservación.
- **"Si algo se hizo" vs "si se hizo bien".** Hoy el sistema solo detecta lo primero.

## Datos para la demo

- Suponer que **no habrá datos** del evento y, si los dan, incorporarlos.
- **Obra de Diego.** La casa de al lado está en obra y Diego tiene acceso
  diario. Puede grabar un video cada día desde ya como fuente de verdad. Ojo: es una obra
  residencial y menor, no un edificio en altura.
- Alternativa: simular con planos públicos de internet.
- Todo el trabajo previo (videos, código) **se declara el 15 dic** en la declaración del estado
  inicial.

## Mi lectura (Claude), para discutir

- La propuesta de la reunión coincide con el núcleo que recomendé antes: video → avance → Last
  Planner. La "planificación recomendada del día siguiente" y las "restricciones de la reunión
  semanal" son el mismo ciclo a distinta escala (diario vs semanal). Hay que elegir una escala para
  la demo.
- El planificador de materiales (idea de Min Soo) encaja como segunda acción del agente y es el
  segundo ejemplo oficial del Track 2 (anticipar faltantes).
- La pregunta de Rocío sobre el costo es la que hará el jurado ("pertinencia y potencial de
  impacto", 25% de la final). La respuesta más defendible: los atrasos por logística y por
  prerrequisitos son los que el agente previene. Faltan datos o fuentes que lo cuantifiquen.
- Las cinco preguntas de las bases:

| Pregunta | Respuesta tentativa |
|---|---|
| Dueño | jefe de terreno / oficina técnica |
| Cuándo actúa | al subir el video del día; antes de la planificación del día siguiente |
| Hasta dónde llega solo | propone el plan y los pedidos; no los ejecuta |
| Cómo se corrige | el jefe confirma o corrige el avance detectado y el plan propuesto |
| Qué necesita en una empresa real | carta Gantt (Excel), planos y un recorrido diario de ~3 min |

## Texto enviado en la postulación

El equipo usó la versión "humanizada" redactada aquí (en la reunión se borró la versión anterior):

**Motivación:** "Parte de nuestro equipo hace su tesis en IA y visión computacional aplicada a
ciudades, y nos dimos cuenta de que en las obras el avance todavía se mide a ojo y se anota en
planillas. Las reuniones de planificación terminan trabajando con información de hace días. Queremos
usar lo que sabemos para cambiar eso y llegar al domingo con un prototipo que funcione con video de
una obra real, no solo con una presentación."

**Problema a explorar:** "Nuestra idea es que alguien recorra la obra con una sola cámara y que un
agente revise ese video, vea en qué etapa va cada zona y lo compare con el programa. Si algo viene
atrasado o un frente no está listo para la siguiente cuadrilla, lo deja anotado con su responsable y
se lo lleva preparado a la oficina técnica para la reunión semanal. La decisión final sigue siendo del
jefe de obra, el agente le ahorra horas de planilla. Más adelante ese mismo avance podría servir para
armar los estados de pago."

(Se puede editar hasta el cierre; confirmar en el portal si quedó exactamente así.)

## Tareas acordadas

| Quién | Qué |
|---|---|
| Diego L. | formalizar la idea; preparar y hacer la entrevista de validación con el maestro o encargado que va a diario a su obra, usando un libro sobre cómo preguntar sin sesgar la respuesta (¿*The Mom Test*?); empezar a grabar el video diario de su obra |
| Min Soo | levantar preguntas para entrevistar a jefes de terreno (cómo se organizan, qué herramientas usan, permisos) |
| Rocío | texto de postulación (hecho) y nombres |
| Diego F. | coordinar por WhatsApp (ya envió allí un resumen de la idea) |
| Equipo | simular la funcionalidad si no hay datos; preparar la respuesta a "¿esto no lo hace ya Buildots?" |

Nombre del equipo: **Obra Gruesa** (decidido en la reunión). Nombre del producto: pendiente; salió
"roaming", por la cámara que se mueve.

## Próximos pasos

1. Trazar el mapa con `/wayfinder`. Destino: alcance + spec de la demo antes del 15 dic.
2. Tickets candidatos:
   - grilling: escala del ciclo (plan diario vs reunión semanal) y si entra el planificador de
     materiales;
   - research: prior art (Buildots, OpenSpace, otros), cómo funcionan y precios;
   - research: evidencia del costo de los atrasos por logística en obras chilenas;
   - research: modelos de visión-lenguaje para clasificar la etapa desde video;
   - task: guion de entrevista a jefe de terreno (Min Soo) y entrevista al encargado de la obra de
     Diego;
   - task: protocolo de grabación del video diario en la obra de Diego, desde ya;
   - task: conseguir una carta Gantt real o verosímil.

## Decisión del 6 dic (antes ADR 0001 del repo personal, estado "proposed")

En la reunión del 6 dic 2026, el equipo Obra Gruesa decidió competir en el Track 2 (*Agentes para la
obra*). La idea central: una sola persona graba al final del día un recorrido corto por la obra, y un
agente lo contrasta con la carta Gantt y los planos para estimar el avance real y recomendar la
planificación siguiente. Se optó por un solo responsable que graba, y no por fotos de cada maestro o
una cámara en cada casco, por consistencia de los datos y por costo. Esta es también la diferencia
con Buildots, que depende de BIM y de una implementación de meses. Se descartaron los intereses de la
postulación original (permisología, ciudad de 15 minutos, predicción de catástrofes) porque no son
ejecución en terreno y la pertinencia frente al track pesa en la selección y en la rúbrica.

Solo la elección del **track** está firme. La idea es una base de trabajo sin pulir y puede cambiar
por completo; si cambia, esta decisión se reemplaza.

### Opciones consideradas

- **Detectar problemas de calidad o estructurales** (Rocío y Min Soo). Impactaría directo en el costo,
  pero nadie sabe cómo hacerlo de forma confiable en 48 h. Queda como pregunta abierta, no como
  núcleo.
- **Fotos tomadas por los maestros.** Se descartó porque la calidad depende de demasiadas personas.
- **Estado de pago a partir del avance** (Track 3). Queda como extensión del pitch, porque exige una
  precisión que un prototipo no puede garantizar.
- **Planificador de pedidos de materiales** (Min Soo y Diego). No se descartó: es candidato a segunda
  acción del agente. Se decide al trazar el mapa.
