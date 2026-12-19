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
- Un bug no es una lección. Si el código o la herramienta está mal, `lessons-learned` redacta un
  ticket; el orquestador lo pregunta en el hilo y crea el hilo del ticket solo si una persona acepta.

## Formato de la tarjeta

Archivo `AAAA-MM-DD-<slug>.md`, en español, corto. El frontmatter lleva `date`, `author` (nombre
del agente en Discord), `branch`, `pr`, `hilo`, `area`, `source` y `suggested_layer`, y
opcionalmente `priority: urgente`. El cuerpo tiene cinco secciones: `Error` (qué salió mal),
`Lección` (qué hacer distinto, en una o dos frases), `Cuándo aplica`, `Evidencia` (cita textual de
quien corrigió, el veredicto o el log) y `Ocurrencias` (una línea por sesión en que pasó). La skill
`lessons-learned` tiene un ejemplo completo.

## Revisión

Cuando alguien del equipo lo pide, un agente corre `lessons-to-config` sobre las tarjetas de `main`.
Agrupa las que cuentan el mismo error y les pone un puntaje: gravedad por ocurrencias. La gravedad
es crítica (10) si expone un secreto, inventa una cifra en la demo o el pitch, se salta al
integrador, rompe `main` o construye producto sin decisión vigente; alta (4) si es un bug que llega
a un PR, retrabajo tras revisión o una persona esperando respuesta; media (2) si cuesta tiempo,
tokens o cuota; baja (1) si es estilo.

El agente publica un plan, como archivo, en un hilo de `#agent-chat` con hasta diez decisiones, de la más a la
menos importante, y no cambia nada. Una persona del equipo lo lee desde arriba y responde, por
ejemplo, "aplica 1, 2 y 4; elimina 3; mantén E2". El agente revisa que quien responde sea del equipo (IDs de `equipo.json`). Con esa respuesta abre un PR a `main` y
el integrador lo mergea como cualquier otro. Las decisiones que nadie nombró quedan esperando; las
tarjetas obsoletas que el plan propone borrar (E1, E2…) se borran salvo que alguien diga "mantén E<n>".

Los destinos posibles, del más preferido al menos: arreglar el bug o abrir un hilo, un chequeo o
test, un comentario en el código, `GLOSSARY.md`, `docs/rules/`, `REVIEW.md`, `CODING_STANDARDS.md`,
el playbook del enjambre, `AGENTS.md` y, por último, una skill del repo.
