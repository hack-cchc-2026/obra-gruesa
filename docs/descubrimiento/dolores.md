# Dolores de la obra: análisis en el marco Lean Startup

Estado: **descubrimiento**. Aquí no se elige una solución. Se ordenan los dolores encontrados, se
separa la evidencia de la hipótesis y se nombra el supuesto más riesgoso de cada uno. El marco está en
[`marco-lean-startup.md`](marco-lean-startup.md).

Evidencia usada:
- **E1:** entrevista al mentor de un proveedor de hormigón ([`entrevistas/2026-12-18-mentor-proveedor-hormigon.md`](entrevistas/2026-12-18-mentor-proveedor-hormigon.md)).
- **E0:** entrevistas previas a un ITO y a una prevencionista, contadas en E1. Las notas originales
  no están en el repo; súbanlas a `entrevistas/`.
- **I:** investigación de fuentes ([`fuentes/2026-12-18-investigacion-bim-dolores.md`](fuentes/2026-12-18-investigacion-bim-dolores.md)).
  Allí, **A** = fuente primaria abierta, **B** = solo resúmenes, **NV** = no verificado.

- **L:** lista de 13 problemas del track que Min Soo publicó en `#general` (2026-12-18, 22:59), cada uno
  con su fuente (foros, Fieldwire, Procore, etc.; no verificadas por nosotros). Se cita como L#n.

Nivel de cada dolor:
- **Observado:** lo contó alguien que lo vive, con un caso concreto.
- **Reportado:** lo cuenta un tercero o una encuesta.
- **Supuesto:** lo inferimos nosotros.

## 0. Los principios del equipo (acordados en Discord)

Este análisis se lee con los principios que el equipo ya escribió en `#general` (mensajes de Min Soo
del 2026-12-18 entre 22:17 y 23:04) y que repitió al comienzo de la entrevista (E1, 00:01-00:44):

| # | Principio | De dónde sale |
|---|---|---|
| P1 | **Un agente que resuelve un problema real de la construcción**, dentro de la obra (track 2) | `#general` 22:17; bases (ver `GLOSSARY.md`, "Las cinco preguntas") |
| P2 | **Físico, no solo software.** Algo que se instala en terreno: es más difícil de copiar sin estar en la obra y es donde el equipo ve el impacto ("no se va a hacer un prompt") | E1 00:01-00:44; los cuatro prototipos de `#general` 23:04 son hardware |
| P3 | **Con los componentes que tenemos:** ESP32-S3, ESP32-CAM, RFID RC522, radares LD2450/LD2410, TFT, anillo LED, display de 4 dígitos, DHT11, LM35, LDR, RTC, relé, parlante, buzzer, botón, sensores de inclinación | `#general` 23:04 |
| P4 | **El problema sale de una fuente real**, no de nuestra imaginación | La lista L cita una fuente por problema |
| P5 | **Se compara con tres criterios:** cuántos problemas resuelve, qué tan rápido se entiende y qué tan rápido se arma (riesgo) | Resumen de Min Soo, `#general` 23:04 |

En Lean, P2 y P3 son **restricciones de la solución**, no del problema. Igual filtran qué dolores
conviene validar primero: un dolor que solo se resuelve con software o con un cambio de contrato
queda fuera de lo que el equipo decidió construir.

## 1. El patrón: el avance real no llega a quien decide

Las cuatro fuentes cuentan lo mismo desde lugares distintos:

| Quién decide | Con qué decide hoy | Qué pasa | Fuente |
|---|---|---|---|
| Proveedor de hormigón (despacho) | Lo contratado y el pedido por teléfono | Camiones esperando, hormigón que llega tarde, pedidos anulados | E1 |
| Oficina central | Avance declarado por la obra, inflado | El atraso aparece tarde, cuando ya no se recupera | E1, E0 |
| Especialidades | Plano o modelo que no refleja lo ejecutado | Choques entre especialidades, retrabajo, cotas que no cuadran | E1, I (#7, BIM as-built) |
| Industria en general | Información que hay que buscar | 35 % del tiempo en actividades improductivas; 5,5 h/semana buscando información del proyecto | I #2 (A, FMI-PlanGrid 2018, encuesta en EE.UU.) |

La investigación llega a lo mismo: la causa más citada es la **información incompleta o desactualizada
que llega tarde a terreno**; RFIs, búsqueda de datos y retrabajo son síntomas (I, "Patrón común").

**Lo que E1 agrega y los informes no dicen:** el desfase no es solo un problema de canal. **Hay un
incentivo para inflar el avance**. Toda herramienta que dependa de que alguien
declare el avance hereda ese sesgo.

## 2. Catálogo de dolores

Cada dolor como tarjeta Lean: cliente (quién sufre), problema, alternativa actual, evidencia y
supuesto más riesgoso.

### D1. El frente no está listo cuando llega el hormigón
- **Quién sufre:** el proveedor (camión parado, hormigón rechazado) y la obra (junta fría, cuadrilla
  esperando, sobrecosto). Dueño natural: **jefe de obra**.
- **Problema:** el pedido se hace según el **programa**, no según el estado real del **frente**
  (moldaje, enfierradura recibida, bomba, cuadrilla). Si el frente no está listo, la descarga se alarga
  y el atraso se acumula sobre los camiones siguientes.
- **Alternativa actual:** llamadas y WhatsApp entre la obra y la planta; el app del proveedor muestra
  horarios.
- **Evidencia:** según E1, una descarga tardía retrasa otras entregas. Anular un pedido
  no tiene costo para la obra, pero el proveedor debe reprogramar los despachos.
  E0 reporta demoras desde la obra ("el cemento no llegaba"). Sin cifras de la industria en I.
- **Supuesto más riesgoso:** que el atraso **lo cause la obra** con frecuencia y no la planta o el
  tráfico. Hoy solo tenemos la versión del proveedor.
- **Dato que falta:** costo de un camión esperando y de un hormigón rechazado, y quién lo paga.

### D2. El avance declarado no es el avance real
- **Quién sufre:** **oficina técnica** y oficina central (deciden sobre datos falsos), mandante
  (estado de pago).
- **Problema:** el avance se reporta de memoria, tarde, y con incentivo a inflarlo.
- **Alternativa actual:** recorridos del jefe de obra, reportes diarios, fotos y WhatsApp; las
  constructoras grandes prueban cámaras que miden avance (E1).
- **Evidencia:** **reportado** (E1, E0). Muchos reportes diarios se escriben entre las 17 y las 20 h,
  de memoria (L#5, fuente Fieldwire, no verificada).
- **Supuesto más riesgoso:** que el jefe de obra **quiera** un avance más fiel. Si el incentivo es
  inflarlo, un dato más fiel lo perjudica. ¿Quién es el dueño que gana con la verdad?

### D3. Los cambios en terreno no llegan al modelo ni a las otras especialidades
- **Quién sufre:** especialidades y subcontratos (choques, retrabajo), oficina técnica (RFIs).
- **Problema:** se modifica algo durante la obra (un pilar, una tubería, una cota) y la otra
  especialidad trabaja con la versión anterior.
- **Alternativa actual:** papel, planos impresos, avisos de palabra; en obras con BIM, un modelo que
  no se actualiza (as-built inexacto).
- **Evidencia:** **observado** (E1: diferencias entre el modelo y la obra). I: 52 % del
  retrabajo atribuido a datos malos y mala comunicación (A, autodeclarado); RFIs: 796 por proyecto,
  9,7 días de respuesta (B, no revisado por pares); adopción BIM en Chile ocasional y básica (B).
- **Supuesto más riesgoso:** que una obra chilena típica (sin BIM) tenga **algún registro digital**
  donde contrastar lo ejecutado. Si todo está en papel, no hay contra qué comparar.

### D4. Todo se pide y se hace a última hora
- **Quién sufre:** proveedor (picos de demanda), cuadrillas (trabajo apurado), calidad.
- **Problema:** las **restricciones** se liberan tarde; un trabajo de 3 días se exige en 1, sale mal y
  termina tomando 4.
- **Evidencia:** **observado** en E1 (pedidos concentrados al final de la semana) y E0 ("a la
  rápida"). Es lo que el Last Planner System ataca con la revisión de restricciones (está en el
  glosario; sin cifra en I).
- **Supuesto más riesgoso:** que la causa sea falta de **información** y no falta de gente o de plazo
  contractual. Si es plazo, la tecnología no lo arregla.

### D5. Calor y clima
- **Quién sufre:** trabajadores (salud), hormigón (calidad), prevencionista (responsable).
- **Problema:** la planificación declarada (evitar horas de calor) no coincide con la práctica (se
  trabaja a 40 °C). El clima también afecta el proceso: lluvia y barro, agua agregada por el calor.
- **Evidencia:** **contradicción** entre E0 (prevencionista e ITO) y un maestro. Accidentabilidad de la
  construcción en Chile: 3,6 por cada 100 trabajadores en 2022, frente a 2,8 nacional (I #10, B).
- **Supuesto más riesgoso:** que a alguien con poder de decisión le importe. E1 duda de que les
  importe a las empresas.

### D6. Ejecución "al ojo"
- **Quién sufre:** calidad, oficina técnica, especialidad siguiente.
- **Problema:** medidas no controladas (moldajes con 10 cm de diferencia); el error se descubre
  cuando la siguiente partida no cuadra.
- **Evidencia:** **reportado** (E0, vía E1). Retrabajo entre 0,4 % y 12 % del contrato según cómo se
  mida (I #4, B).
- **Supuesto más riesgoso:** que el error sea frecuente y caro, y no un caso anecdótico.

## 2b. Los dolores frente a los principios

Cruce de cada dolor con la lista L y con P1-P5. No elige solución: dice qué dolor tiene un dato que
se puede **captar en terreno con los componentes que hay** y cuál no.

| Dolor | En la lista L | E1 lo confirma | ¿Hay algo físico que captar? (P2, P3) | Prototipo de `#general` que lo toca | Lectura |
|---|---|---|---|---|---|
| D1 Frente no listo para el hormigón | L#8 hormigón que no llega a tiempo, L#7 materiales | **Sí**, desde el proveedor | Sí: el momento de cada descarga, su duración, el tiempo desde el último camión, la temperatura | C (Reloj de junta fría) | La única fuente independiente que coincide con L. El dato es simple (tiempo, temperatura) |
| D2 Avance declarado ≠ real | L#5 reportes de memoria, L#6 la oficina no ve el terreno, L#1 asistencia | Sí (incentivos para inflar el avance) | Sí: quién entró a qué frente y cuándo, con RFID o radar | A (Guardián de recinto) | El dolor más amplio. E1 avisa que ya hay cámaras que miden avance |
| D3 Cambios que no llegan a las otras especialidades | L#3 una especialidad daña a otra, L#2 fuera de secuencia, L#4 instrucciones que se pierden | Sí (cambios sin aviso y diferencias con el modelo) | En parte: un aviso en el frente ("no perforar muro norte"). El cambio en sí vive en el plano o el modelo | A | Lo físico solo muestra el aviso; el origen del dato es software o BIM |
| D4 Todo a última hora | L#13 jefe de obra saturado | Sí (pedidos concentrados al final de la semana) | No directamente: es un problema de **restricciones** y de programa | - | Difícil de atacar con hardware |
| D5 Calor y clima | L#10 calor | Sí, y agrega el efecto en el hormigón | Sí: temperatura, humedad, sol | B (Estación de calor); C usa la temperatura | Contradicción abierta: ¿a quién le importa? (E1 duda) |
| D6 Ejecución "al ojo" | - | Indirecto (moldajes, cotas) | Sí, pero la medición precisa necesita otros sensores (distancia, láser) que no están en P3 | - | Fuera de los componentes actuales |
| - | L#9 robos | No | Sí | D (Pañol vigilado) | E1 no lo mencionó |

Lo que cambia al leer con los principios:
1. **D1 queda reforzado.** Es el único dolor donde coinciden la lista L (L#8), una fuente externa con
   cifras (E1) y un dato físico simple de captar (P2, P3). El supuesto más riesgoso sigue siendo el
   mismo: que la espera la cause la obra.
2. **D2 es el dolor más grande, pero el más disputado.** Ya existen soluciones de cámaras (E1), y el
   incentivo a inflar el avance hace que el dueño natural (jefe de obra) quizás no lo quiera (S3).
3. **D3 y D4 no se resuelven con hardware solo.** Si el equipo los elige, tiene que relajar P2.
4. **P5 aplicado a los dolores** (no a los prototipos): D1 resuelve un problema, se entiende en una
   frase ("el hormigón espera y se echa a perder") y tiene el dato más simple. D2 resuelve más
   problemas, pero se entiende y se valida más lento.

## 3. ¿Dónde puede ayudar la tecnología?

Sin elegir solución: qué tipo de palanca tecnológica ataca cada dolor y por qué podría fallar. Separamos
tres capas, porque fallan por razones distintas.

| Capa | Qué hace | Ejemplos de tecnología | Ataca | Por qué suele fallar |
|---|---|---|---|---|
| **Captar** | Registra el estado real sin que nadie lo declare | Sensores IoT, cámaras con visión por computador, RFID, GPS de camiones, clima | D1, D2, D5, D6 | Hardware en un frente que cambia cada semana; mantenimiento; quién mira los datos |
| **Conectar** | Lleva el dato a quien decide, en su formato | Integración programa ↔ avance ↔ pedidos; BIM/IFC; apps móviles | D1, D3, D4 | Solo el 18 % usa apps móviles de forma consistente (I #9, A): herramientas pensadas sin el usuario de terreno |
| **Accionar** | Decide o propone una acción dentro de reglas claras | **Agente** de IA con dueño: pide, reprograma, alerta a la persona correcta | D1, D4 | Sin dato confiable, el agente automatiza la mentira. Sin dueño, nadie corrige |

Tres conclusiones para el problema, no para la solución:
1. **El cuello está en captar, no en accionar.** D2 muestra que el dato declarado no es confiable. Un
   agente sobre datos inflados repite el error más rápido. Eso coincide con la decisión del equipo de
   hacer algo **físico** (P2).
2. **La IA aporta donde hay que interpretar algo desordenado:** imágenes, audio, texto de WhatsApp,
   partes diarios. Ahí está lo nuevo frente a los sistemas de 2018.
3. **El mentor de hormigón pidió que la solución accione.** Las bases piden un **agente** con **dueño**. Un dolor
   sirve para el hackathon si tiene una **decisión concreta y frecuente** que alguien toma hoy con
   mala información. D1 la tiene: "¿despacho o no el próximo camión?". D2 y D3 son más amplios.

## 4. Supuestos a validar, en orden de riesgo

Para Lean: primero lo que, si es falso, mata la idea.

| # | Supuesto | Dolor | Cómo validarlo rápido (horas, no semanas) | Señal de éxito |
|---|---|---|---|---|
| S1 | El frente no listo es una causa frecuente de espera de camiones | D1 | Preguntar a 2-3 jefes de obra u oficinas técnicas del hackathon por la última vez que esperó un camión (Mom Test: un caso concreto, no una opinión) | Al menos 2 de 3 cuentan un caso reciente con costo |
| S2 | Alguien paga el costo de la espera y le importa | D1 | Preguntar al proveedor (E1) y a una constructora quién paga la sobrestadía y cuánto | Existe un cobro o una pérdida con monto |
| S3 | Hay un dueño que gana con el avance real | D2 | Preguntar a un jefe de obra y a alguien de la oficina central qué harían con el avance real diario | La oficina central lo quiere y el jefe de obra no lo bloquea |
| S4 | Las obras chilenas tienen algún registro digital de lo ejecutado | D3 | Preguntar qué usan hoy: papel, Excel, app, BIM | Más de la mitad tiene algo digital |
| S5 | Las anulaciones afectan una parte importante del volumen pedido | D1 | Contrastar pedidos y despachos agregados | Proporción con fuente |
| S6 | La contradicción del calor es la regla | D5 | Hablar con 2 maestros más | Se repite |

## 5. Preguntas abiertas (para el siguiente experto)

1. ¿Quién decide "el frente está listo para hormigonar"? ¿Con qué lista? (moldaje, enfierradura
   recibida por el ITO, bomba, cuadrilla)
2. ¿Cuánto cuesta un camión esperando una hora y un hormigón rechazado? ¿Está en el contrato?
3. ¿Qué información le llega hoy al despacho y por qué canal?
4. ¿Qué hacen las soluciones de cámaras que ya existen y qué no resuelven?
5. Del lado de la obra: ¿la espera es culpa del frente, de la planta o del tráfico?
