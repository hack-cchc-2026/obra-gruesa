# Lecciones

Esta carpeta es una bandeja de entrada. Cada archivo es una lección que salió de una sesión con un
agente y que nadie ha revisado todavía. **No son reglas.** Los agentes no las aplican como reglas ni
las cargan como contexto.

## Acuerdo de trabajo

- Si un agente hace algo mal, corrígelo con instrucciones en la conversación o en el hilo. No lo
  arregles a mano, porque así el agente no aprende y la lección se pierde.
- Al terminar una tarea, el agente corre la skill `lessons-learned` en su rama, antes de pedir
  revisión, para que el veredicto cubra las tarjetas. Lo hace solo. No se corre en sesiones de
  revisión, en `main`, en PRs en borrador que siguen en curso, después de un `Ship` ni en sesiones que solo
  investigaron sin cambiar archivos.
- `lessons-learned` escribe una tarjeta por lección y la commitea en la rama de la tarea, así llega
  a `main` con el PR. Si no hay nada nuevo, no escribe. La mayoría de las sesiones no deja tarjeta.
- Si la sesión repite el error de una tarjeta que ya existe, no escribe otra: agrega una línea en
  las `Ocurrencias` de esa tarjeta.
- El overviewer y los bots de Devin también escriben tarjetas, sobre errores del enjambre que no
  son de una tarea (una persona esperando en un hilo, un traspaso que perdió trabajo). Las
  escriben en una rama propia de cada autor, como `agente/<persona>/lecciones-overview` o
  `agente/daniel/lecciones-data-analyst`, que solo toca `docs/lessons/` y
  entra a `main` con PR y revisión como cualquier otra.
- Un bug no es una lección. Si el código o la herramienta está mal, `lessons-learned` redacta un
  ticket; el orquestador lo pregunta en el hilo y crea el hilo del ticket solo si una persona acepta.

## Formato de la tarjeta

Archivo `AAAA-MM-DD-<slug>.md`, en español, corto. El frontmatter lleva `date`, `author` (nombre
del agente en Discord), `branch`, `pr`, `hilo`, `area`, `source`, `gravedad` (la estimación de quien
la escribe, con la escala de abajo) y `suggested_layer`, y opcionalmente `priority: urgente`. El cuerpo tiene cinco secciones: `Error` (qué salió mal),
`Lección` (qué hacer distinto, en una o dos frases), `Cuándo aplica`, `Evidencia` (cita textual de
quien corrigió, el veredicto o el log) y `Ocurrencias` (una línea por sesión en que pasó). La skill
`lessons-learned` tiene un ejemplo completo.

## Revisión

Nadie tiene que acordarse de correr `lessons-to-config`. En cada ronda, el overviewer suma con
`.agents/skills/lessons-to-config/puntaje.mjs` el puntaje de las ocurrencias nuevas desde el último
plan: la gravedad de cada tarjeta por sus ocurrencias. La gravedad es crítica (10) si expone un
secreto, inventa una cifra en la demo o el pitch, se salta al integrador, rompe `main` o construye
producto sin decisión vigente; alta (4) si es un bug que llega a un PR, retrabajo tras revisión o una
persona esperando respuesta; media (2) si cuesta tiempo, tokens o cuota; baja (1) si es estilo.

Cuando la suma llega a 10, o pasó un día desde el último plan (o desde la primera tarjeta, si
todavía no hay plan), el overviewer corre la fase 1. Más
adelante lo hará también una automatización de Devin; está documentada en la skill pero no
configurada, porque Devin está en pausa. Una persona del equipo también puede pedirlo cuando quiera.

La fase 1 agrupa las tarjetas que cuentan el mismo error, recalcula la gravedad y publica el plan en
el hilo `Lecciones` de `#agent-chat`: un resumen con el plan como archivo y después un mensaje por
decisión, hasta diez, de la más a la menos importante. No cambia nada. Para aprobar una decisión,
alguien del equipo le pone ✅. Cuando termina de revisar, pone ✅ en el resumen. Solo cuenta el ✅
de una cuenta cuyo `author.id` está en `OG_EQUIPO_DISCORD_IDS` o en `equipo.json`; el de un bot o un
agente no. Una decisión cuyo mensaje se editó no se aplica, aunque tenga ✅: Discord no dice cuándo
se puso el ✅. Si una decisión cambia, el agente la publica de nuevo. Lo que queda sin ✅ espera y vuelve en el próximo plan. Las tarjetas obsoletas van juntas
en un mensaje `E`: su ✅ las borra todas, salvo las que alguien conserve respondiendo "mantén E<n>".
El ✅ del resumen solo cierra la revisión, no aprueba nada. Si una tarjeta recibió una ocurrencia
nueva mientras se revisaba el plan, no se borra y vuelve en el próximo.

Con esa aprobación, un agente abre un PR a `main` y el integrador lo mergea como cualquier otro.

Los destinos posibles, del más preferido al menos: arreglar el bug o abrir un hilo, un chequeo o
test, un comentario en el código, `GLOSSARY.md`, `docs/rules/`, `REVIEW.md`, `CODING_STANDARDS.md`,
el playbook del enjambre, `AGENTS.md` y, por último, una skill del repo.

## Regla más check, y reglas que se retiran

Cuando el arreglo es chico, la regla y su check llegan en el mismo PR. El check es un test que corre
`node --test` y que falla con el código de antes: el PR muestra la corrida roja antes del arreglo y
la verde después. Así una falla que ya pasó la ataja CI la próxima vez, no la memoria de un agente.

Cada regla promovida lleva un id `R<n>` y una entrada en [registro.md](registro.md): de qué tarjeta
salió, el check, la fecha y cuántas veces atajó algo. `lessons-learned` suma una línea cuando el
check de una regla falla en un cambio y el agente arregla su código, o cuando un veredicto la cita.
Cada plan revisa el registro y propone retirar, con un mensaje `R<n>` que también se aprueba con ✅,
las reglas que llevan más de un día sin atajar nada (el plazo de la hackathon). Las críticas no se
proponen para retirar; si una regla crítica desapareció, el plan propone restaurarla.

`tools/check-rule-paths` falla en CI si `AGENTS.md`, `docs/` o el registro citan una ruta que ya no
existe, así una regla no queda apuntando a un archivo que se movió.
