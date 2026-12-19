# Entrevista: mentor con mirada de producto y tecnología, 19 dic

- **Fecha:** 2026-12-19, durante el Hack CChC 2026.
- **Quién:** mentor del Hack CChC 2026. No encontré su perfil público por búsqueda web, así que no
  hay contexto de su rol; habla más desde producto y tecnología que desde la obra. Por su "voy a
  pedir que venga alguien", parece tener acceso a gente del rubro.
- **Registro:** audio de 6:30. El audio y la transcripción no están en el repo. Se transcribió
  con Whisper large-v3-turbo y se separaron los hablantes con pyannote, todo local.
- **Hablantes:**
  - **S02 = el mentor** (4,6 min);
  - **S00 y S01 = integrantes del equipo** (~1 min cada uno).

  Algunas frases de cierre del equipo quedaron asignadas a S02 ("sí, eso nos falta"); se corrigieron
  por contexto.
- **"Rocío"** aparece como **ejemplo de persona que planifica** (es integrante del equipo y se usó
  como personaje), no como fuente.

## Lo que pasó, en orden

| Min | Quién | Qué se dijo | Tipo |
|---|---|---|---|
| 00:00-00:13 | Equipo (S00) | "No quiero que la planificación sea unifactorial; quiero que todos los factores conversen en la planificación" | Hipótesis |
| 00:16-00:32 | **Mentor** | Reformula: quien planifica necesita la información de toda la obra, así que se comunica con los distintos subencargados para saber el estado. **"Esa información siempre es parcial y está desactualizada respecto a lo que realmente está la obra"** | **Diagnóstico del problema** |
| 00:38 | Equipo (S00) | "Mi expectativa versus la realidad, cómo se contrasta" | Hipótesis |
| 00:44-00:58 | **Mentor** | "Me falta cuál es su visión de cómo muestras que tienes un agente que recolecta toda la información y te la entrega de manera consistente" | **Pregunta de demo** |
| 01:03-01:28 | Equipo (S01) | Visión de demo: un grupo donde se centraliza todo; llega el video, se integra el plano, se depura, se toma una decisión ("encontramos X incongruencias") | Hipótesis de solución |
| 01:48-02:07 | **Mentor** | BIM es otra cosa (un modelo 3D con parámetros, "como el plano"). **"Tú aquí lo que quieres saber es cómo va la obra realmente: tienes los planos, tu planificación…"** | Encuadre |
| 02:23-02:43 | **Mentor** | Con toda la data de la obra (contratos, materiales, videos, planos) sería muy útil, "**como preguntarle a tu obra**" | Idea |
| 02:43-03:25 | **Mentor** | **Ejemplo:** la oficina B todavía no se construye y **no hay contratista para el fierro de la oficina B**. El sistema revisa los contratos y dice: "no hay contrato para el fierro de la oficina B; tenemos contrato con este proveedor en A, ¿quieres que lo contactemos?" | **Caso accionable** (restricción: subcontrato sin contratar) |
| 03:28 | Equipo (S01) | "¿O qué proveedor está atrasado?" | Extensión |
| 03:35-03:49 | **Mentor** | Otro cruce: lo que dice el plano contra el último video, que muestra una estructura temporal | Caso (contraste plano-video) |
| 03:49-03:53 | **Mentor** | **"Puedes tener toda la información de la obra, pero ¿cómo interactúas con esta información?"** | **Crítica clave** |
| 03:58-04:36 | Equipo (S01) + **Mentor** | El equipo admite que no conoce bien a los actores de la obra. El mentor: "**piensen en su usuario**", pregúntenle a alguien que tenga una empresa; **"voy a pedir que venga alguien"** | **Oferta de contacto** |
| 04:41-05:08 | **Mentor** | "Una vez que resuelven la recolección de la data… un monorepo de la obra, los videos pasan por un parser… **técnicamente interesante, pero finalmente: ¿cómo interactúo con esta información?**" | **Crítica** |
| 05:08-05:38 | **Mentor** | "**¿Dónde está la dolencia?** ¿Qué se hace hoy?" Quien planifica tiene que recolectar data, relacionarse con los subencargados y rellenar planillas: "le dedica un montón de tiempo" | Pregunta |
| 05:41-05:51 | **Mentor** | "**Si le dedica toda su jornada y se justifica esa pega y estoy dispuesto a pagarla, esto no me soluciona nada.** A lo más le ahorro tiempo, pero no me solucionaron ningún problema de mayor envergadura" | **Crítica clave: el ahorro de tiempo no vende** |
| 05:55-06:12 | **Mentor** | "**Lo que importa es cuando se equivoca.** Esas decisiones sí valen mucho tiempo o lo que sea. Ahí hay que cuantificar por qué querría un sistema de agentes recolectando la información de la obra y entregando **información más fidedigna para la planificación**" | **Dónde está el valor** |

## Lo que aporta

1. **El valor no es ahorrar tiempo, es evitar decisiones de planificación equivocadas.** Si la pega de
   recolectar información ya se paga, automatizarla no resuelve un problema grande. Lo caro es
   comprometer algo que no se podía cumplir. Hay que cuantificar **el costo del error**, no las horas
   de planilla.
2. **Un caso accionable concreto:** una partida próxima **sin subcontrato contratado**, que el agente
   detecta cruzando el plan con los contratos y para la que ofrece contactar al proveedor que ya
   trabaja en otro frente. Es una **restricción** en el sentido de Last Planner, exactamente el
   accionable de "perseguir restricciones".
3. **La pregunta de interacción:** "¿cómo interactúo con esta información?". Integrar no es la demo;
   la demo es **el momento en que el usuario decide mejor**.
4. **Usuario sin validar:** el equipo no conoce bien a los actores. El mentor ofrece **traer a alguien
   del rubro.** Hay que aprovecharlo.

## Sesgos y límites

- Es una conversación de 6 minutos. El mentor no parece del rubro: lo dice ("hay más actores, pero yo
  no…") y deriva a otra persona.
- El ejemplo de la oficina B es hipotético, no un caso vivido.
- La separación de hablantes es automática.
