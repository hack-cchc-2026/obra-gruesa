# Reencuadre del dolor después de la entrevista 2 con el mentor de hormigón

Fecha: 19 dic 2026. Integra:
- la sesión del 19 dic (`../entrevistas/2026-12-19-mentor-proveedor-hormigon-2.md`);
- la entrevista del 18 dic, las entrevistas al ITO y a la prevencionista (E0) y la investigación de
  escritorio, integradas en `2026-12-19-integracion-problematica-track-2.md`;
- el marco Lean de este repo (`../marco-lean-startup.md`);
- las ideas del Discord.

**Define el dolor, no la solución.**

## 1. Qué cambió en esta sesión

**El equipo llegó con una solución sin dolor.** Propuso un "sistema integral": un agente por fuente
de información, un orquestador central, adaptable a cualquier empresa e integrado con BIM o sin él.
Atribuciones verificadas con separación de hablantes (pyannote). El mentor de hormigón lo desarmó en cuatro
movimientos, todos citas suyas:

1. "Estamos flotando… *toda* la información, de *todos* los sistemas, va a funcionar *todo*." /
   "Integrar todo sigue siendo nada." / "No somos el Google de las obras."
2. "**Tienes que accionar.**" / "Acuérdate que **el valor está en el dolor que resuelve**." / Si el
   sistema me dice lo que ya sé, "chao, no lo abro nunca más". El equipo lo sintetizó (S03): "el
   dolor no es la incapacidad de gestionar las fuentes, es la incapacidad de accionar".
3. Para alertar hay que **contrastar contra algo original**: el plan o el plano, aunque sea una
   servilleta.
4. "¿Cómo me entero **antes** de las desviaciones?" Y un criterio de entrada: "que exista la solución
   es una buena noticia: **hay un dolor que hizo existir esa solución**; ¿cómo nos diferenciamos?"

**Desde ahí la conversación convergió en un dolor concreto, con dos casos observados:**
- **El cambio que no se propaga:** "el estructural lo movió 2 cm y el de aguas no se enteró" (mentor de hormigón).
- **La reja y el robo:** se botó el cerco para que pasara un camión, nadie le avisó al guardia
  nocturno, entraron a robar y se perdieron "millones" (caso de la entrevista a la prevencionista,
  contado por el equipo).

Más un concepto del mentor de hormigón: "**¿qué novedades debías saber?**". La idea de que la bitácora de tres
hojas no la lee nadie, pero "esto es relevante para ti, en tres líneas" sí, es del equipo.

**La síntesis "esas personas no sabían algo que otra persona había hecho" es del equipo (S00).**
El mentor de hormigón la avaló de forma tentativa: "que la información nueva, las novedades, sean informadas o
alertadas, **puede ser**". También dudó de la frecuencia: el robo es caro, pero "¿cuántas veces pasa?".
**Es una hipótesis fuerte, no un diagnóstico del mentor.**

**Y un criterio que baja un riesgo** (mentor de hormigón, respondiendo a S03): para el MVP, **asumir que la gente
se equivoca, no que miente**. El "avance inflado" del 18 dic deja de ser el supuesto que mata la idea.

## 2. El dolor, reformulado

> **Un actor de la obra cambia algo (o se entera de algo) que afecta a otro, y el afectado no se
> entera a tiempo. El costo aparece después, como retrabajo, espera, robo o accidente, cuando ya no
> se puede evitar.**

Este enunciado no es nuevo. **Une casi todo lo que veníamos viendo bajo una sola causa:**

| Caso | Quién cambió o supo | Quién no se enteró | Costo | Fuente |
|---|---|---|---|---|
| Pilar o tubería corrida 2 cm | Especialidad estructural | Especialidad sanitaria ("aguas") | Choque y retrabajo ("te encuentras con una pared") | Mentor de hormigón, 18 y 19 dic [O] |
| Reja perimetral botada | Cuadrilla o jefe de obra | Guardia nocturno | Robo, "millones" | Prevencionista, vía equipo [O, segunda mano] |
| Frente que no está listo | Terreno | Oficina ("en la oficina piensan que está listo y no está") | Plan semanal que se cae, trabajo apurado | ITO y prevencionista (E0) [O] |
| Hormigón a un frente no listo | Obra (frente atrasado) | Proveedor (despacha igual) | Camión parado 1,5-2 h, hormigón rechazado, bola de nieve | Mentor de hormigón, 18 dic [O] |
| Subcontrato que llega a un frente no listo, o que no llega | Obra o subcontrato | La contraparte | 55% de los incumplimientos en altura con responsable subcontrato; "frente no listo", 1ª causa en terminaciones | Lagos y Alarcón 2021; Sabbatino 2011 [V] |
| Instrucciones en fotos o WhatsApp | Quien dio la orden | Quien la ejecuta | Error de ejecución | Lista de Min Soo (L4) [R] |

En el catálogo del 18 dic (`dolores.md`), esto junta **D3** (cambios que no llegan) con la parte
"frente no listo" de **D1** y **D4**. En la integración del 19 dic junta **P4** (lo más repetido en las
entrevistas) con la frontera de **P1 y P2**.

### Qué lo hace distinto de lo que ya existe (respuesta a la crítica del mentor de hormigón)

- **No es "ver la obra" (avance real).** Ese espacio está saturado: Buildots, Spybee, cámaras en
  grúa. El mentor de hormigón mismo lo dijo el 18 dic.
- **No es "juntar toda la información".** Eso es una infraestructura, no un dolor.
- **Es una pregunta acotada y accionable: "¿a quién le afecta este cambio y ya lo sabe?"**
  - La acción es **avisar al afectado correcto, en tres líneas, antes de que le cueste**, y que el
    dueño confirme.
  - Cumple "accionar, no informar".
  - Cumple "contrastar contra algo original", porque el cambio se detecta contra el plano, el plan o
    el estado anterior.

## 3. Cómo cambia el alcance del proyecto

| Antes (18 dic) | Ahora (19 dic) |
|---|---|
| Candidatos: hormigón a un frente no listo (D1), avance inflado (D2), prototipos A-D | **Un solo dolor transversal: la propagación de cambios y novedades al afectado.** El hormigón y el subcontrato quedan como casos de ese dolor, no como dolores separados |
| Riesgo principal: el incentivo a inflar el avance (¿quién gana con la verdad?) | Mentor de hormigón: asumir **error, no mentira**. El riesgo pasa a ser **frecuencia y costo**: "pasa un 1-2%, pero cuando pasa…" |
| El valor está en captar (cámaras, sensores) | El valor está en **el aviso dirigido y a tiempo**. Captar es una de las entradas, no el producto |
| "Sistema integral, todas las fuentes" | Lo que pidió el mentor de hormigón: **tres ejemplos por tipo de fuente** (alguien la ingresa, se escucha, se ve) y **un primer caso concreto** para la demo |
| El hardware como producto (principio P2) | El hardware puede ser **una fuente** (por ejemplo, una cámara que ve la reja abierta o el frente listo), no el producto. Resuelve en parte la tensión entre lo físico y la evidencia |

**Lo que se descarta o se pospone:**
- el orquestador de todo;
- la "cronología neutra" como producto;
- la cubicación con LiDAR;
- el gemelo digital completo;
- el avance real como producto central.

Pueden volver como capacidades internas, no como el dolor.

## 4. Qué se ha intentado para *este* dolor y qué le falta

| Familia | Ejemplos | Qué hace | Qué le falta frente a "avisar al afectado a tiempo" |
|---|---|---|---|
| Gestión de planos y versiones | PlanGrid (Autodesk Build), Fieldwire, Procore Drawings | Distribuye la última versión del plano a todos | **Distribuye a todos (pull), no avisa al afectado (push).** No dice "este cambio te afecta a ti, aquí". En terreno solo 18% usa apps de forma consistente (FMI 2018) |
| Coordinación BIM | Clash detection, Planbim | Detecta interferencias en el modelo | Solo antes de construir y solo si el modelo está al día. El as-built no se actualiza; adopción baja en Chile (Loyola y López 2018; CDT 2024) |
| RFI y libro de obra digital | Procore RFIs, libros de obra digitales, OnStageObra (observaciones por WhatsApp) | Formaliza preguntas y respuestas | Registra, pero no enruta la consecuencia a quien la sufre. Respuesta en 9,7 días según Navigant (no revisado por pares) |
| Diario y bitácora con IA | Vobi (WhatsApp → diario), Brody (Buildalytic) | Arma el reporte diario desde mensajes | Resume para la oficina, **no filtra por afectado**. La bitácora de tres hojas sigue sin leerse |
| Cámaras y avance real | Buildots, Spybee, cámaras en grúa | Ven el estado | Informan con dashboards; no saben a quién le importa cada cambio |
| Grupos de WhatsApp y reunión semanal | La alternativa real de hoy | Todos se enteran de todo, o de nada | Ruido: lo relevante se pierde entre cientos de mensajes; la reunión llega una semana tarde |

**Lectura Lean:**
- **Existe una alternativa actual** (WhatsApp, reunión semanal, bitácora), y eso es buena señal: el
  dolor se gestiona, mal.
- **El hueco** es el filtro "relevante para ti" más el aviso antes del impacto con un dueño que
  confirma. Ningún producto revisado lo publica.

## 5. Las cinco preguntas de las bases, como hipótesis (para validar, no para cerrar)

1. **Dueño:** el jefe de obra o la oficina técnica. Responde por los avisos y los corrige.
2. **Cuándo actúa:** cuando entra un cambio, que puede venir de:
   - una nueva versión del plano;
   - un mensaje o audio del grupo;
   - una foto o una cámara;
   - una orden de compra o una guía de despacho;
   - la propia planificación.

   El agente lo contrasta con el plano, el plan o el estado anterior.
3. **Hasta dónde llega solo:**
   - Detecta el cambio, identifica a los afectados y redacta el aviso de tres líneas.
   - Los avisos de bajo riesgo (al guardia, al proveedor) salen solos, con una regla.
   - Los de alto riesgo (detener una partida) esperan la confirmación del dueño.
4. **Cómo se corrige:** el afectado responde "no me afecta" o "ya lo sabía", y el dueño ajusta las
   reglas de quién debe saber qué.
5. **Qué necesita:** el plano o el plan (aunque sea una foto), la lista de actores y frentes, y un
   canal (WhatsApp).

## 6. Supuestos más riesgosos y cómo validarlos hoy

| # | Supuesto | Por qué mata la idea | Validación en horas | Señal |
|---|---|---|---|---|
| S1 | Los cambios no comunicados son **frecuentes o caros** | El mentor de hormigón dijo "1-2%, pero cuando pasa…" y dudó: "¿cuántas veces pasa?". Si es raro y barato, no hay comprador | Preguntar a 2-3 mentores o jefes de obra por **la última vez** que alguien no se enteró de un cambio, y qué costó | 2 de 3 cuentan un caso reciente con costo |
| S2 | Alguien paga por evitarlo | "Alguien lo tiene que comprar" | Preguntar quién absorbe el retrabajo o el robo: la constructora, el subcontrato o el seguro | Hay un monto o un responsable claro |
| S3 | Se puede saber **a quién** le afecta un cambio | Sin eso, el aviso vuelve a ser para todos (ruido) | Pedir un organigrama de obra o una lista de especialidades y frentes; probar a mano con 3 cambios reales | El jefe de obra asigna a los afectados en menos de 1 minuto por cambio |
| S4 | Un aviso de tres líneas por WhatsApp se lee y cambia la acción | Si no, es otro grupo silenciado | Mago de Oz: un humano manda los avisos durante la demo o una prueba con conocidos | El afectado responde o actúa |
| S5 | Hay un dato de origen contra el cual contrastar | Mentor de hormigón: sin el plan o el plano no hay desviación | Conseguir un plano con dos versiones (estructura y sanitario) o un programa real | Existe y se puede compartir |

**Cuantificar (tarea que se puso el equipo; el mentor de hormigón dudó de la frecuencia):** todavía no hay cifra del costo de un cambio no comunicado
en Chile. Proxies de la investigación:
- retrabajo de 0,4-12% del contrato según cómo se mida;
- 48-52% del retrabajo atribuido a malos datos y mala comunicación (FMI-PlanGrid 2018, encuesta de
  proveedor);
- en Chile, ingeniería y diseño causan el 10,3% de los incumplimientos semanales (Lagos y Alarcón
  2021);
- hasta 14% de sobrecosto por delincuencia (UTalca 2024, prensa).

Son proxies, no la cifra del dolor. La cifra hay que sacarla de las entrevistas de hoy.

## 7. Recomendación para el equipo

1. **Nombrar el dolor en una frase** y probarla con los mentores sin mostrar la solución: *"en tu
   obra, ¿cuándo fue la última vez que alguien no se enteró de un cambio que lo afectaba?"*
2. **Elegir el primer caso de la demo** entre los dos observados: el plano que cambia entre
   especialidades o la reja y el guardia. El primero es más Track 2 (ejecución y calidad); el segundo
   es más visual y tiene un costo concreto (robo).
3. **Tres ejemplos por tipo de fuente** (lo que pidió el mentor de hormigón):
   - **se ingresa:** guía de despacho, orden de compra, nueva versión del plano;
   - **se escucha:** audio de WhatsApp, reunión, walkie-talkie;
   - **se ve:** foto, cámara fija o casco, recorrido.
4. **La métrica accionable** debe medir el aviso, no el volumen: "% de cambios relevantes que llegaron
   al afectado **antes** de causar impacto" o "tiempo desde el cambio hasta que el afectado lo sabe".
   "Mensajes procesados" es vanidad.
