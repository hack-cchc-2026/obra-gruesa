# Entrevista 2: mentor de un proveedor de hormigón, sesión de mentoría del 19 dic

- **Fecha:** 2026-12-19, segundo día del Hack CChC 2026. Es la sesión de seguimiento que el mentor
  anunció el 18 dic ("vuelvo mañana y espero verlos más enfocados").
- **Quién:** mentor sectorial, de un proveedor de hormigón. Ve la obra desde el
  despacho. Además participa el equipo.
- **Registro:** audio de 29:52. El audio y la transcripción no están en el repo.
  - Transcrito localmente con Whisper large-v3-turbo (mlx).
  - **Hablantes separados con pyannote speaker-diarization-3.1**, también local.
- **Hablantes:**
  - **S04 = el mentor**: 184 segmentos, ~10 min. Coinciden la servilleta, el "Google de las obras" y
    la perspectiva del proveedor.
  - **S00, S01 y S03 = integrantes del equipo.**
    - S00 hizo la presentación y las entrevistas previas.
    - S03 abre con "estuve investigando anoche" y nombra a Rocío en tercera persona; probablemente
      es Diego L. (por confirmar).
  - **S02:** casi no habla.
  - **Límite:** la separación no es perfecta. Algunas frases de la presentación del equipo quedaron
    asignadas a S04 (por ejemplo, 05:02). Las citas del mentor de abajo se revisaron una por una contra
    el contexto.
- **Tipo:** más que una entrevista, es una **sesión de mentoría donde el equipo presenta un
  enfoque y el mentor lo cuestiona**. Lo que dice el mentor sobre la obra vale como evidencia; lo que dice el
  equipo es hipótesis.

## Lo que pasó, en orden

| Min | Quién | Qué se dijo | Tipo |
|---|---|---|---|
| 00:38-01:13 | Equipo (S03) | Abre con la investigación: el dolor más fuerte en la literatura son las restricciones y los subcontratos ("el 55% de los atrasos"), con estudios de la PUC. El mentor pregunta: "¿subcontratos de quién? ¿mano de obra?". Se responde "servicios" | Contexto |
| 01:19-01:53 | Equipo (S00) | Propone un **"sistema integral"**: lo que no hace nadie es un sistema fácil de implementar que junte todo | Hipótesis de solución |
| 01:57-02:15 | **Mentor** | "Que exista la solución es una buena noticia: **hay un dolor que hizo existir esa solución**. Entonces, ¿cómo la tomamos y nos diferenciamos?" | **Criterio** |
| 02:23-07:04 | Equipo (S00, S01) | Detalla el sistema: un agente por fuente (cámara, audio, WhatsApp, cámara en grúa, recorrido diario), un orquestador que cruza todo y alerta contradicciones, adaptable a cada empresa e integrado con BIM o sin él. Problema declarado: "la desagregación de la información y la que no llega arriba" | Hipótesis de solución |
| 07:12-07:29 | **Mentor** | "Siento que todavía estamos en el aire, flotando". "¿Qué información?" "Toda, de todos los sistemas, y va a funcionar todo". Ironía | **Crítica** |
| 07:51-08:34 | **Mentor** | Para alertar **hay que contrastar contra algo original**: la planificación o el plano. "El plano puede ser Rhino, AutoCAD o una foto decente de una servilleta. Si no, ¿cómo sabes la desviación?" | **Criterio** |
| 08:37-09:22 | **Mentor** | Clasifica las fuentes en tres: alguien la ingresa, se escucha o se ve. **"Busquen tres de cada una"**, "bajar lo que está en la tierra" | **Instrucción** |
| 10:29-10:53 | **Mentor** | Tiene que ser **económicamente viable: "alguien lo tiene que comprar"**. "Está bien el concepto de integrar todo, pero sigue siendo nada" | **Crítica** |
| 11:28-12:24 | Equipo (S01) | Falta ver el valor de la información conjunta. El mentor interviene: **"O sea, cruzarlo con un dolor"**. S01 propone que el dolor sea el seguimiento de obra, con una "cronología neutra" | Hipótesis + criterio del mentor |
| 12:54-18:18 | Equipo, debate interno | S00 sostiene que "el valor está en juntar la información; después se puede hacer de todo". S03 propone diseñar al revés: ¿qué hace esta persona con toda la información? | Debate |
| 18:25-18:34 | Equipo (S03) + **Mentor** | S03: más valioso que la información es que el resultado sea una propuesta de planificación. **El mentor: "Tienes que accionar."** S03: "Eso, el accionar" | **Acuerdo** |
| 18:37-19:01 | **Mentor** | "Voy a recibir recomendaciones, probablemente recomendaciones que yo ya iba a hacer… Acuérdate que **el valor está en el dolor que resuelve**." **"Si me dice cosas que yo sé, chao, no lo voy a abrir nunca más"** | **Crítica clave** |
| 19:03-19:09 | Equipo (S03) | Síntesis del equipo: "el dolor no es la incapacidad de gestionar todas las fuentes de información, es la incapacidad de accionar" | Síntesis del equipo (no del mentor) |
| 19:15-20:37 | Equipo (S00, quien hizo las entrevistas) | En las entrevistas se repitió **"no sé lo que está pasando en la obra"**. Cada actor tiene una imagen parcial; se quiere reconstruir una imagen completa para planificar con ella | Evidencia (E0) + hipótesis |
| 20:58-21:44 | **Mentor** | "El norte es que tenemos que solucionar algo o entregar un valor." **"No somos el Google de las obras"**: no sé qué preguntarle, necesito algo que me alerte o accione sobre mi trabajo normal. El jefe de obra necesita avanzar rápido, y los atrasos vienen de imprevistos y desviaciones. **"¿Cómo me entero antes de las desviaciones?"** | **Reencuadre** |
| 21:46-22:22 | Equipo (S03) | Une lo de Rocío con la viga corrida de ayer: si cruzando fuentes **se prevé** el descuadre, el valor no es la información sino la previsión | Hipótesis convergente |
| 22:30-22:40 | Equipo (S01, S03) | Hay que contrastar con el plano; el plano cambia; quizás integrar los cambios del plano | Hipótesis |
| 22:46-23:17 | **Mentor** | Los cambios de plano a veces tienen una buena razón. **"El estructural lo movió 2 centímetros, pero el de aguas no se enteró."** "No hay que pensar que el cambio es malo, el cambio es natural o correcto" | **Hecho** (desde su experiencia) |
| 23:26-23:43 | Equipo (S01) | Conclusión: los actores no se enteran de los cambios, y un planificador podría informarlos | Hipótesis |
| 23:54-24:12 | **Mentor** | "No sé cuánto cambia… podría ser un 2% o 1%, pero cuando pasa…" Sugiere que el impacto es alto | Opinión, sin cifra |
| 24:12-25:08 | Equipo (S00, de la entrevista a la prevencionista) | **Caso de la reja.** Botaron el cerco perimetral para que pasara un camión, nadie le avisó al guardia nocturno y entraron a robar | **Observado [O]**, de segunda mano |
| 25:14-25:17 | **Mentor** | **"¿Cuáles son las novedades? ¿Qué novedades debías saber?"** | **Concepto** |
| 25:47-26:03 | Equipo (S00) | Una bitácora de tres hojas al día no la lee nadie, pero "esto es relevante para ti, en tres líneas" sí | Hipótesis del equipo |
| 26:23-26:44 | **Mentor** [parcial] | Habría evitado un robo de millones, pero ¿cuántas veces pasa eso? ¿Y lo del muro corrido? "Uno es mi objetivo, que es construir, y el otro era una reja" | Crítica (frecuencia) |
| 26:55 | Equipo (S00) | "El punto común es que esas personas no sabían algo que otra persona había hecho" | Síntesis del equipo |
| 27:04-27:17 | Equipo (S01, S00) | "¿Cuánto le cuesta a la obra?" Hay que cuantificarlo | Tarea que se puso el equipo |
| 27:22 | **Mentor** | "Si todos responden a un aspecto común, que **la información nueva, las novedades, sean informadas o alertadas, puede ser**" | **Aval tentativo** |
| 28:06-28:13 | Equipo (S00) | La información idealmente sale de una fuente, no de que alguien la digite | Hipótesis |
| 28:16-28:57 | **Mentor** + S03 | El mentor bromea sobre los "mentirosos u optimistas" de ayer; el equipo: no hay incentivos perfectos. S03 pregunta si para un MVP pueden asumir que la gente es honesta. El mentor: **"Yo asumiría que la gente se equivoca"**, no que miente | **Criterio** |
| 29:26-29:41 | **Mentor** [dudoso] | "¿Buenos ejemplos?" Hay que "tener un set de datos". Alguien (sin identificar) menciona "el 30% de esta evaluación" | Dudoso |

## Lo que esta sesión aporta como evidencia del mentor (no del equipo)

1. **Cambio de diseño que no se propaga:** "el estructural lo movió 2 cm, el de aguas no se enteró"
   (23:01). Es la segunda vez que lo cuenta (el 18 dic: "te encuentras con una pared"). Según él pasa
   poco ("1 o 2%"), pero con alto impacto (opinión, sin cifra).
2. **"¿Qué novedades debías saber?"** (25:14). Es la pregunta del mentor. La síntesis "esas personas no
   sabían algo que otra persona había hecho" es **del equipo**, y el mentor la avaló con un **"puede
   ser"** (27:22).
3. **Duda sobre la frecuencia:** el robo es un caso caro pero raro, "¿cuántas veces pasa?" (26:34).
4. **Criterios del comprador o mentor:**
   - que exista una solución es buena noticia, porque prueba que hay dolor;
   - accionar ("tienes que accionar");
   - el valor está en el dolor que resuelve;
   - si me dice lo que ya sé, no lo abro;
   - contrastar contra un plan, aunque sea una servilleta;
   - tres ejemplos por tipo de fuente;
   - alguien tiene que comprarlo;
   - "no somos el Google de las obras";
   - asumir error, no mentira.

**Correcciones a la primera versión** (sin hablantes), publicada en `#results`. Estas frases **no son
del mentor, son del equipo**:
- "el dolor no es la incapacidad de gestionar las fuentes, es la incapacidad de accionar" (S03);
- "esas personas no sabían algo que otra persona había hecho" (S00);
- "¿cuánto le cuesta a la obra?" (S01).

## Sesgos y límites

- Sigue siendo **una persona del lado del proveedor**. El caso de la reja viene de la prevencionista
  y llega de segunda mano.
- La separación de hablantes es automática, con errores puntuales; varias frases son ilegibles por el
  ruido.
- No hay cifras: la frecuencia ("1 o 2%") es una impresión del mentor, y el costo está sin cuantificar.
- **El dolor reformulado es una síntesis del equipo que el mentor aceptó de forma tentativa ("puede
  ser")**, no un diagnóstico suyo. Según The Mom Test, vale como hipótesis fuerte, no como validación.
