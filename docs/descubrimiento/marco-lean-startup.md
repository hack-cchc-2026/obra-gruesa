# Marco Lean Startup para el descubrimiento

Resumen de trabajo del método Lean Startup y herramientas vecinas, para definir qué agente construir
en el Hack CChC 2026. **No es un resumen del libro**: *The Lean Startup* (Ries, 2011) tiene copyright y
no se descargó. Las ideas vienen del sitio oficial de Ries, de textos de los autores de cada
herramienta y de artículos revisados por pares. La sección 5 dice qué fuente se abrió y cuál no.

Escrito el 2026-12-18 (hora de Chile).

## 1. Ideas principales

1. **Una startup es una institución bajo incertidumbre extrema.** Ries la define como "a human
   institution designed to create a new product or service under conditions of extreme uncertainty"
   (theleanstartup.com). Blank la define como una organización que *busca* un modelo de negocio
   repetible y escalable. Lo que implica: buscar el modelo es un trabajo distinto de ejecutar uno
   que ya se conoce, y el método vale también dentro de empresas grandes (una constructora, por ejemplo).

2. **La pregunta es "¿debería construirse?", no "¿se puede construir?".** El sitio oficial plantea
   que cada startup es un experimento que responde "Should this product be built?" y "Can we build a
   sustainable business around this set of products and services?". En un hackathon, construir un
   agente casi siempre es posible. Lo difícil es saber si alguien de la obra lo usaría.

3. **Aprendizaje validado como unidad de avance.** "The unit of progress for Lean Startups is
   validated learning" (theleanstartup.com). El avance no se mide en funciones terminadas sino en
   supuestos confirmados o descartados con evidencia de clientes reales.

4. **Ciclo Construir-Medir-Aprender.** Convertir ideas en producto, medir cómo responden los
   clientes y aprender si hay que pivotar o perseverar. Todo el proceso debe acelerar ese ciclo
   (theleanstartup.com). En la práctica se planifica al revés: primero qué se quiere aprender,
   luego qué medir y al final qué construir.

5. **Hipótesis de salto de fe: valor y crecimiento.** Son los supuestos más riesgosos del plan, los
   que sostienen todo lo demás. La *hipótesis de valor* pregunta si el producto le entrega valor a
   quien lo usa, y la *hipótesis de crecimiento* pregunta cómo llega a nuevos usuarios. Se prueban
   primero. (Términos del libro; aquí tomados de resúmenes secundarios, no del texto original.)

6. **MVP: la versión más barata que permite aprender.** Según el sitio oficial, el primer paso es
   entender qué problema hay que resolver y luego armar un *minimum viable product* "to begin the
   process of learning as quickly as possible". Un MVP puede ser una maqueta, un video o un
   "mago de Oz" (un humano detrás). No necesita ser software completo.

7. **Contabilidad de la innovación.** Para hacer responsables a los emprendedores hay que medir el
   avance, fijar hitos y priorizar el trabajo con "a new kind of accounting, specific to startups"
   (theleanstartup.com). Se fija una línea base, se ajusta el motor y se decide.

8. **Métricas accionables, no de vanidad.** Las métricas de vanidad "might make you feel good, but
   they don't offer clear guidance for what to do" (Ries, guest post en tim.blog, 2009). Una métrica
   es accionable si muestra causa y efecto. Ries recomienda pruebas A/B, métricas por cliente o
   segmento y análisis por cohortes. Ejemplo para la obra: "120 mensajes procesados" es vanidad;
   "% de restricciones detectadas antes de la reunión semanal que el jefe de obra aceptó" es accionable.

9. **Pivotar o perseverar.** Si la medición muestra que no se mueven los motores del modelo, toca
   pivotar: "a structural course correction to test a new fundamental hypothesis about the product,
   strategy and engine of growth" (theleanstartup.com). Pivotar cambia una hipótesis y conserva lo
   aprendido; no es empezar de cero.

10. **Cinco porqués.** Ante un problema se pregunta "por qué" en cadena hasta llegar a la causa raíz
    (theleanstartup.com). Sirve tanto para depurar el propio proceso como para entender un dolor de la
    obra: "el capataz no tenía el material" → ¿por qué? → nadie detectó el faltante → ¿por qué? → ...

11. **Desarrollo de clientes: salir del edificio.** Blank propone partir de hipótesis centrales,
    asumir que estarán equivocadas y probarlas con clientes reales, "getting out of the building and
    talking to customers" (steveblank.com, 2014). Sus cuatro pasos se conocen como descubrimiento,
    validación, creación de clientes y construcción de la empresa (nombres no verificados en una
    fuente abierta en esta sesión). En el hackathon solo caben los dos primeros.

12. **Problema antes que solución.** Maurya agregó un recuadro explícito de *Problema* al Lean Canvas
    porque cree que la mayoría de los emprendimientos fracasa por no entender el problema. Dentro de
    ese recuadro van las *alternativas existentes*: cómo resuelven hoy el problema, porque "la
    competencia real" es la que el cliente percibe (ashmaurya.com). Lo que implica: un dolor sin
    alternativa actual, ni siquiera una planilla, probablemente no duele tanto.

13. **Entrevistas sin sesgo (The Mom Test).** La gente miente por cortesía cuando se le muestra una
    idea. Las reglas de Fitzpatrick: "Talk about their life instead of your idea" y "Ask about
    specifics in the past instead of generics or opinions about the future", y además hablar menos y
    escuchar más. Se pregunta "¿cuándo fue la última vez que se atrasó una partida por un plano?",
    no "¿usaría un agente que le avise?". Un elogio no es evidencia; un compromiso (tiempo, datos,
    una segunda reunión) sí lo es.

14. **El encaje se demuestra, no se declara.** En el Value Proposition Canvas, el perfil del cliente
    (trabajos, dolores, alegrías) se contrasta con el mapa de valor (productos, aliviadores de
    dolor, creadores de alegrías). Strategyzer lo dice así: "Fit is a claim until customers confirm
    it".

15. **Pensar como científico funciona, con matices.** En un ensayo aleatorizado con alrededor de
    cien startups italianas, las que recibieron capacitación para formular teorías e hipótesis y
    testearlas tuvieron más ingresos y pivotaron más (Camuffo et al., 2020, según la nota de
    Bocconi; no se abrió el paper, así que no hay cifras de efecto).

## 2. Estructura básica para definir un proyecto

Se escribe en este orden. Cada paso depende del anterior, así que no se salta al MVP sin tener el
dolor con evidencia.

1. **Segmento de cliente y dueño.** ¿Quién exactamente? Un rol, no "la construcción": jefe de obra,
   oficina técnica, capataz o subcontrato de una especialidad. Hay que nombrar a los *early
   adopters*: quienes hoy sufren más el dolor y ya improvisan una solución.
2. **Problema o dolor, con evidencia.** Los 1 a 3 problemas principales, cada uno con un caso
   concreto y fechado (entrevista, cita, documento). Sin evidencia se marca como supuesto.
3. **Alternativas actuales.** Cómo se resuelve hoy: planilla, WhatsApp, reunión semanal (Last
   Planner), llamar al capataz, no resolverlo.
4. **Hipótesis de valor.** "Creemos que [segmento] [hará X / ahorrará Y] si [solución], porque
   [dolor]". Y la de crecimiento: cómo llega a la siguiente obra o empresa.
5. **Propuesta de valor.** Una frase concreta, enfocada en el early adopter, que conecte el dolor
   con la solución.
6. **MVP o experimento.** La prueba más barata del **supuesto más riesgoso**, no de toda la idea.
7. **Métrica y criterio de éxito, fijados antes de medir.** Una métrica accionable y un umbral
   ("si 3 de 5 jefes de obra entregan su programa real para probar, seguimos").
8. **Decisión.** Perseverar, pivotar (¿qué hipótesis cambia?) o descartar. Se anota qué se aprendió.

### Plantilla: Lean Canvas (Maurya)

```markdown
# Lean Canvas: <nombre del agente>   (fecha, autor)

| Recuadro | Contenido | ¿Evidencia o supuesto? |
|---|---|---|
| 1. Segmento de cliente (y early adopters) | | |
| 2. Problema (top 1-3) | | |
|    Alternativas existentes | | |
| 3. Propuesta de valor única | | |
| 4. Solución (mínima) | | |
| 5. Canales (cómo llega a la obra) | | |
| 6. Ingresos (quién paga, cuánto) | | |
| 7. Estructura de costos | | |
| 8. Métricas clave (1-3, accionables) | | |
| 9. Ventaja injusta (puede quedar vacía) | | |
```

El orden 1→9 sigue la práctica habitual: primero cliente y problema. Maurya recomienda una primera
pasada de 20 minutos con un temporizador. Los recuadros y su razón de ser se tomaron de su blog.

### Plantilla: tarjeta de hipótesis y experimento

```markdown
## H-<nn>: <título corto>

- **Hipótesis:** Creemos que <segmento/dueño> <comportamiento esperado> porque <dolor con evidencia>.
- **Supuesto más riesgoso:** <lo que, si es falso, mata la idea>.
- **Experimento:** <qué hacemos, con quién, cuánto dura, qué construimos (lo mínimo)>.
- **Métrica:** <accionable; unidad y cómo se mide>.
- **Criterio de éxito (fijado antes):** <umbral; p. ej. ≥ 3 de 5>.
- **Resultado:** <dato observado, con fuente: entrevista, archivo, log>.
- **Decisión:** perseverar | pivotar (<qué cambia>) | descartar.
- **Aprendizaje:** <una línea>.
```

## 3. Adaptación a un hackathon de 3 días con un agente para la obra

- **Ciclos de horas, no de meses.** Cada ciclo Construir-Medir-Aprender dura medio día o menos. La
  "medición" es una entrevista corta, un mensaje a un jefe de obra u oficina técnica, o la prueba
  de la demo sobre un programa o un registro de avance real.
- **Validar lo que se puede validar en horas:** (a) que el dolor existe y se repite, con casos
  fechados (Mom Test); (b) que existe el dato que el agente necesita (programa, partidas, avance,
  restricciones) y en qué formato; (c) que el dueño aceptaría la salida del agente: ¿actuaría sobre
  ella? El crecimiento y el precio quedan como hipótesis declaradas, no validadas.
- **El MVP es la demo, y la demo es el experimento.** Se usan datos reales cuando existen. Si no,
  se dice y se usa la opción real más cercana. Un "mago de Oz" sirve para probar la reacción del
  dueño antes de automatizar.
- **Las cinco preguntas de las bases son hipótesis que hay que testear.** Para cada una se escribe
  una tarjeta:
  1. *¿Quién es su dueño?* Un rol (jefe de obra, oficina técnica, capataz) que responde por el
     agente y lo corrige.
  2. *¿Cuándo actúa?* El disparador: un evento (un nuevo avance, una restricción sin liberar antes
     de la reunión semanal) o un horario.
  3. *¿Hasta dónde llega solo?* Qué hace sin pedir permiso (detectar, avisar, redactar) y qué
     queda en manos del dueño (comprometer una partida, pedir material a un subcontrato).
  4. *¿Cómo se corrige?* Cómo el dueño rechaza o enmienda una salida y cómo esa corrección vuelve
     al agente.
  5. *¿Qué necesita en una empresa real?* Datos, permisos, integración y quién lo mantiene.
- **Pivotar barato y temprano.** Si al final del día 1 el dolor no tiene evidencia, se cambia de
  dolor, no de tecnología.

## 4. Límites y críticas

- **Base académica débil en su origen.** Shepherd y Gruber (2021) sitúan el marco como popular en la
  práctica y proponen conectar sus cinco bloques (modelo de negocio, aprendizaje validado y
  desarrollo de clientes, MVP, perseverar o pivotar, navegación de oportunidades de mercado) con la
  investigación existente, que hasta entonces estaba desconectada. Solo se leyó el resumen.
- **No sirve igual para todos.** Leatherbee y Katila (2020, PUC/Stanford), con 152 equipos de NSF
  I-Corps, confirman que formular hipótesis, sondear y converger se encadenan como el método
  predice. Pero critican que se lo presente como "one-size-fits-all" con supuestos poco testeados, y
  encuentran que la composición del equipo importa: los miembros con MBA resisten el método.
- **La evidencia causal es todavía escasa y mixta.** El ensayo de Camuffo et al. (2020) es
  pequeño. Según un resumen de búsqueda (no abierto), una réplica a gran escala (Strategic
  Management Journal, 2024) encuentra más abandono de ideas y un efecto con matices sobre los
  cambios de estrategia.
- **Riesgos propios de nuestro caso.** Con 3 a 5 entrevistas el riesgo de falsos positivos es alto,
  y un usuario B2B (constructora) no compra por una demo. Un MVP no puede tomar decisiones de
  seguridad ni de pago (estado de pago) sin el dueño.

## 5. Fuentes

Leyenda: **[abierta]** = la abrí y leí en esta sesión; **[parcial]** = solo resumen, extracto o
página del autor; **[no verificado]** = solo vista en resultados de búsqueda o resúmenes de terceros.

- Ries, E. (s. f.). *The Lean Startup Methodology* (principios). Sitio oficial.
  https://theleanstartup.com/principles, **[abierta]** (certificado del sitio vencido, se leyó el HTML).
- Ries, E. (2011). *The Lean Startup*. Crown Business. Libro con copyright, **[no verificado]**,
  no descargado. Los términos "hipótesis de valor/crecimiento" y "salto de fe" vienen de resúmenes
  secundarios (p. ej. https://www.shortform.com/blog/value-hypothesis-growth-hypothesis-lean-startup/).
- Ries, E. (2009). *Vanity Metrics vs. Actionable Metrics*, guest post en el blog de Tim Ferriss.
  https://tim.blog/2009/05/19/vanity-metrics-vs-actionable-metrics/, **[abierta]**.
- Blank, S. (2013). Why the Lean Start-Up Changes Everything. *Harvard Business Review*, mayo 2013.
  https://hbr.org/2013/05/why-the-lean-start-up-changes-everything, **[parcial]**: muro de pago,
  solo se leyó la introducción.
- Blank, S. (2010). What's a Startup? First Principles. Blog del autor.
  https://steveblank.com/2010/01/25/whats-a-startup-first-principles/, **[abierta]**.
- Blank, S. (2014). Driving Corporate Innovation: Design Thinking vs. Customer Development. Blog del autor.
  https://steveblank.com/2014/07/30/driving-corporate-innovation-design-thinking-customer-development/
  **[abierta]**.
- Blank, S. (2005). *The Four Steps to the Epiphany*. (Cuatro pasos del desarrollo de clientes),
  **[no verificado]**.
- Eisenmann, T., Ries, E. & Dillard, S. (2012). Hypothesis-Driven Entrepreneurship: The Lean Startup.
  Harvard Business School Background Note 812-095. https://papers.ssrn.com/abstract=2037237,
  **[no verificado]**: SSRN respondió 403. No se usaron las copias en sitios de terceros.
- Shepherd, D. A. & Gruber, M. (2021). The Lean Startup Framework: Closing the Academic-Practitioner
  Divide. *Entrepreneurship Theory and Practice*, 45(5), 967-998. Revisado por pares.
  https://doi.org/10.1177/1042258719899415, **[parcial]**: resumen en https://infoscience.epfl.ch/record/284247.
- Leatherbee, M. & Katila, R. (2020). The lean startup method: Early-stage teams and hypothesis-based
  probing of business ideas. *Strategic Entrepreneurship Journal*, 14, 570-593. Revisado por pares.
  https://doi.org/10.1002/sej.1373, **[abierta]**: resumen e introducción, PDF en
  https://web.stanford.edu/~rkatila/new/pdf/KatilaLeanStartup2020.pdf.
- Camuffo, A., Cordova, A., Gambardella, A. & Spina, C. (2020). A Scientific Approach to Entrepreneurial
  Decision Making: Evidence from a Randomized Control Trial. *Management Science*, 66(2). Revisado por pares.
  https://doi.org/10.1287/mnsc.2018.3249, **[parcial]**: solo la nota de prensa de Bocconi,
  https://www.unibocconi.it/en/news/entrepreneurs-who-think-scientists-get-better-results.
- Camuffo, A. et al. (2024). A scientific approach to entrepreneurial decision-making: Large-scale
  replication and extension. *Strategic Management Journal*, 45(6), 1209-1237, **[no verificado]**.
- Maurya, A. (s. f.). Why Lean Canvas vs Business Model Canvas? Blog del autor.
  https://ashmaurya.com/blog/why-lean-canvas-versus-business-model-canvas, **[abierta]**.
  La lista de los nueve recuadros es la estándar; la página solo nombra siete.
- Osterwalder, A. et al. / Strategyzer (s. f.). The Value Proposition Canvas.
  https://www.strategyzer.com/library/the-value-proposition-canvas, **[abierta]**.
- Fitzpatrick, R. (2013, año no verificado). *The Mom Test*. Autoeditado. https://www.momtestbook.com/, **[parcial]**:
  el sitio del autor no lista las reglas. Las reglas 1 y 2 salen de la cita textual en
  https://www.goodreads.com/quotes/10333501 **[abierta]**; la regla 3 ("hablar menos") viene de
  resúmenes de terceros **[no verificado]**.
