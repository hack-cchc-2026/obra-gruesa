# Integración: la problemática del Track 2 (investigación + entrevistas + Lean + Discord)

Fecha: 19 dic 2026 (sábado del Hack). Objetivo: entender **el problema**, no elegir la solución.

## Fuentes que se integran

- **R:** investigación de escritorio, 9 notas en `../fuentes/2026-12-18-*` y `../fuentes/2026-12-19-r2-*`.
  Síntesis en `2026-12-18-dolores-track-2.md`.
- **E0:** entrevistas a un ITO (dudoso en el audio) y a una prevencionista, más un maestro citado. Se
  conocen solo por lo que se contó en E1 y en la mentoría; sus notas no están en el repo.
- **E1:** entrevista del 18 de diciembre a un proveedor de hormigón premezclado desde la perspectiva del despacho.
  - En este repo: `../entrevistas/2026-12-18-mentor-proveedor-hormigon.md` y
    `docs/meetings/2026-12-18-mentoria-proveedor-hormigon.md`.
- **L:** los 13 problemas de Min Soo en `#general`, con fuentes de foros.
- **D:** ideas exploradas en Discord y en las reuniones:
  - video diario vs carta Gantt;
  - planificador de pedidos según la demora del proveedor;
  - prototipos de hardware A-D;
  - cubicación con LiDAR vs BIM;
  - casco con cámara;
  - gemelo digital que detecta desviaciones;
  - avance inferido desde WhatsApp o walkie-talkie.
- **Lean:** `../marco-lean-startup.md`, que define el criterio con que se ordena
  todo esto:
  - problema antes que solución;
  - early adopter con rol concreto;
  - alternativas existentes;
  - supuesto más riesgoso;
  - el encaje se demuestra, no se declara.

Nivel de evidencia: **[V]** fuente primaria verificada; **[O]** observado por alguien que lo vive,
con un caso; **[R]** reportado por un tercero o una encuesta; **[S]** supuesto nuestro.

---

## 1. Los problemas principales

### El patrón de fondo

Todas las fuentes, desde lugares distintos, describen lo mismo: **el estado real del frente no llega
a tiempo a quien tiene que decidir, y hay incentivos para que no llegue.**

- **La oficina:** "en la oficina piensan que está listo y no está" (E0).
- **El proveedor:** propone ajustar los despachos al avance real del frente (E1).
- **El plan semanal:** se compromete con restricciones sin liberar. Solo 50-71% se liberan a tiempo
  en Chile (Sabbatino 2011) [V], y una restricción tarda ~16 días en liberarse (69 obras de Chile y
  Colombia) [R].
- **El incentivo:** el costo de atrasarse puede llevar a inflar el avance declarado. Los pagos van
  atados a hitos (E1) [O, opinión fuerte].
- **El contexto:**
  - El sector no mejora. Las obras en altura se desvían 15,9% en plazo, igual que en 2020 (IPLC
    2025) [R].
  - Solo 48% del tiempo en obra in situ agrega valor (CDT 2025) [V].
  - Falta mano de obra: 65% de las empresas no llena sus vacantes (CNP 2020) [V].

Lo que E1 agrega y ningún informe dice: el desfase **no es solo un problema de canal, es de
incentivos**. Toda herramienta que dependa de que alguien *declare* el avance hereda el sesgo.

### Los problemas, ordenados por fuerza de evidencia y encaje con el Track 2

**P1. El plan semanal se cae porque el frente o el subcontrato no está listo.** Abarca
restricciones, prerrequisitos y subcontratos, y une los dolores L1, L2 y L13.
- **Quién lo sufre:** jefe de obra y oficina técnica (dueños); capataz y subcontrato (llegan a un
  frente no listo).
- **Evidencia [V]:**
  - 22.636 causas de no cumplimiento en 50 obras chilenas. En altura, el subcontrato es responsable
    del 55% (Lagos y Alarcón, IGLC 2021).
  - Dentro del subcontrato: falta de mano de obra 38%, materiales 18%, frente no listo 13%
    (Sabbatino 2011).
  - En terminaciones, el frente no listo es la **primera** causa (27-29%).
- **Evidencia [O] (E0 y E1):**
  - "Se pide para hoy lo que toma 3 días"; sale mal y termina tomando 4.
  - Todos piden el viernes.
  - La planificación se rompe con lluvia o un trabajador enfermo, y al final "se trabaja como chino"
    para llegar al hito.
- **Alternativa actual:** reunión semanal (Last Planner) con Excel o IMPERA/Ipsum, WhatsApp y
  llamadas. Que exista una alternativa es buena señal para Lean: el dolor se gestiona, mal, pero se
  gestiona.
- **Supuesto más riesgoso:** que la causa sea **información** (enterarse tarde) y no falta real de
  gente o plazo contractual. Si es falta de gente, avisar antes no la crea. Ojo: 38% del problema
  del subcontrato *es* falta de mano de obra.

**P2. El material perecible llega a un frente que no está listo: el hormigón.** Es el caso más
agudo de P1, en la frontera entre dos empresas. Une L7 y L8.
- **Quién lo sufre:** el proveedor (esperas, rechazos y retrasos en otras entregas)
  y la obra (cuadrilla esperando, junta fría).
- **Evidencia [O] (E1):**
  - El traslado consume gran parte del tiempo disponible para colocar el hormigón. La obra puede rechazar una carga que llega tarde.
  - Si el frente no está listo, la descarga tarda más de lo previsto y se atrasan las entregas siguientes.
  - Cuando la obra sobreestima su avance, puede anular una parte importante del volumen pedido. La proporción está por confirmar. [dudoso en el audio]
- **Evidencia [R]:** no hay cifra chilena independiente de juntas frías ni de espera de camiones.
- **Alternativa actual:** teléfono y WhatsApp entre la obra y la planta, más la app del proveedor.
  Quién pide varía: el trabajador, el administrador o el bodeguero. No hay un rol estándar.
- **Supuesto más riesgoso:** que la espera la cause **la obra** y no la planta o el tráfico. Hoy solo
  tenemos la versión del proveedor. Tampoco sabemos quién paga la espera ni si le importa.

**P3. El avance declarado no es el avance real.** Une L5 y L6.
- **Quién lo sufre:** la oficina central y la oficina técnica (deciden sobre datos inflados), el
  mandante (estado de pago) y el proveedor (programa a ciegas).
- **Evidencia:**
  - E1 advierte que los incentivos pueden sesgar el avance declarado [O, opinión].
  - CNP: los indicadores de obra no se miden y los datos están dispersos [V].
  - Los reportes diarios se escriben de memoria (L5, Fieldwire) [R, no verificado].
- **Alternativa actual:** recorrido del jefe de obra, reporte diario, fotos y WhatsApp. Las
  constructoras grandes pilotean cámaras en grúa, checklists y tablets (E1).
- **Supuesto más riesgoso:** que haya un **dueño que gane con la verdad**. El jefe de obra, que es el
  dueño natural, puede perder con un avance fiel. Quien gana es la oficina central, el mandante o el
  proveedor.

**P4. Los cambios y las órdenes no llegan entre especialidades ni entre oficina y terreno.** Une L3
y L4.
- **Evidencia:**
  - Es el dolor **más repetido en las entrevistas** (E0).
  - Si una especialidad mueve un pilar sin avisar, las demás pueden trabajar con medidas
    del BIM que ya no coinciden con el terreno (E1) [O].
  - El 48-52% del retrabajo se atribuye a malos datos y mala comunicación (FMI-PlanGrid 2018,
    encuesta de proveedor) [R].
  - BIM en Chile: uso ocasional y básico, con regiones rezagadas (Loyola y López 2018; CDT 2024) [R].
- **Alternativa actual:** papel, planos impresos, aviso de palabra; en obras con BIM, un modelo que
  no se actualiza.
- **Supuesto más riesgoso:** que exista **algún registro digital** de lo ejecutado contra el cual
  comparar. Gran parte de las obras trabaja en papel (E1).

**P5. Ejecución "al ojo" y apurada, que termina en retrabajo.** Calidad.
- **Evidencia:**
  - Moldajes con 10 cm de diferencia; muros hormigonados "a lo loco" (E0) [O].
  - El retrabajo cuesta entre 0,4% y 12% del contrato, según cómo se mida [R].
- **Relación:** es la consecuencia de P1 (apuro) y de P4 (información vieja). No es un dolor
  independiente.

**P6. Calor y clima.** Une L10 y la idea I-005 de la mentoría.
- **Evidencia:**
  - **Contradicción:** la prevencionista y el ITO dicen que se planifica para el calor; un maestro
    dice que a las 12 con 40 °C se trabaja igual (E0) [O].
  - La lluvia y el calor dañan el hormigón (E1).
  - Chile no fija una temperatura de parada; el DS 594 art. 98 bis (ene 2026) exige seguir las
    alertas y tener un plan [V].
- **Dueño:** el responsable legal es el empleador o el prevencionista, no el jefe de obra.
- **Supuesto más riesgoso:** que a alguien con poder de decisión le importe. E1 lo duda.
- **Encaje con el Track 2:** débil. Es prevención, el tema de 2025.

**Débiles, sin evidencia más allá de foros:**
- robos (L9): una sola cifra, que mezcla robo interno y externo;
- aseo (L11);
- mano de obra polivalente (L12; la escasez sí está probada, la polivalencia no);
- la junta fría como problema aislado (L8), que fuera del caso del hormigón no tiene datos.

### Causas de fondo que cruzan todo (no son problemas atacables en 48 h, pero explican la adopción)

1. **Incentivos:**
   - Los pagos por hito empujan a inflar el avance.
   - La obra puede anular pedidos y alterar la programación del proveedor.
   - Con BIM, el costo lo pone quien modela y el beneficio va al dueño (NIST 2004).
2. **Escasez de mano de obra y baja productividad:** 65% de las empresas no llena sus vacantes, y la
   productividad es 0,24 vs 0,37 m²/persona-día (CNP 2020).
3. **Baja madurez digital en terreno:** solo 18% de los contratistas usa apps móviles de forma
   consistente (FMI 2018), BIM es ocasional, y el 97% del sector son mipymes (CPP UC 2023).
4. **Ritmo de decisión desalineado:** el plan es semanal, pero la decisión que duele es de horas
   ("¿despacho el próximo camión?", "¿mando la cuadrilla a ese frente mañana?").

---

## 2. Qué se ha intentado, por qué no prende y qué espacio queda

### Lo que existe, por familia

| Familia | Ejemplos | Qué hace | Por qué la adopción no despega o qué le falta |
|---|---|---|---|
| **Registro de planificación** (Last Planner) | IMPERA (PUC), Ipsum/ProPlanner, Touchplan, Outbuild | Registra los compromisos semanales, el PPC y las causas | **Registra después**, con ingreso manual que depende de la disciplina del equipo. Ritmo semanal, más lento que la decisión. Nadie persigue la restricción hasta liberarla. Si cargar datos pesa, la obra vuelve a Excel |
| **Captura de avance real** | Buildots, OpenSpace, Doxel, Spybee, ObraLink, Construct IN, cámaras en grúa | Mide el avance con cámaras 360, drones o sensores | Necesita BIM y cámaras 360, y meses de implementación (Buildots: 3-4 meses, según el feedback de una persona externa que consultó Min Soo). Apunta a empresas grandes, con precio cerrado y métricas del propio proveedor. **Informa (dashboard), no acciona**: la crítica central del mentor. El espacio está saturado |
| **Compras y bodega (ERP)** | iConstruye, Prevision/Sienge, INQSOL | Órdenes de compra, stock y activos | Registra el faltante **después**, con un humano en el medio. No mira el estado real del frente |
| **Logística desde el proveedor** | Temis, Fraguando Lab, apps de despacho | Optimiza la producción y los camiones desde la planta | **Ciega al frente.** Sin datos de avance real, el proveedor no puede anticipar las anulaciones. Según E1, anular un pedido no tiene costo para la obra, pero el proveedor debe reprogramar los despachos. |
| **Asistentes y agentes de IA** | Procore Agents, Trunk Tools, Autodesk, el WhatsApp de Prevision, Vobi, Brody (Buildalytic) | Redactan, analizan y consultan | **Proponen y una persona aprueba.** El WhatsApp de Prevision solo consulta. Brody actúa solo dentro de reglas, pero para el reporte diario en EE. UU. **Ninguno define un dueño con rol de obra**, que es la pregunta 1 de las bases. Spybee promete autonomía sin documentarla |
| **BIM** | Planbim, Estándar BIM | Coordinación 3D y detección de interferencias | Adopción baja y lenta; el as-built no se actualiza. Solo sirve si todas las especialidades usan la última versión (E1). Incentivos desalineados |
| **Hackathons y concursos** | Hack CChC 2025, Reto Construye Academia (Obra Scan 360) | Digitalizan documentos de prevención; foto o dron para materiales | Ninguno es un agente con dueño. Los dolores P1, P4 y P6 no tienen proyecto publicado |
| **Calor** | Protocolo voluntario CChC, alertas de la DMC y Senapred | Recomendaciones y alertas | Nadie mide TGBH en obra, aunque el art. 96 del DS 594 lo exige. Sin producto en Chile |

### Por qué falla la adopción: las razones que se repiten

1. **Depende de que alguien cargue o declare datos.** Choca con la falta de tiempo y con el incentivo a
   inflar el avance (E1). Según FMI 2018, la tecnología falla por baja adopción (36%), mal encaje con
   los procesos (25%), capacitación insuficiente (22%) y dificultad de uso (22%) [R, encuesta de
   proveedor].
2. **Exige una infraestructura que la obra típica no tiene:** BIM al día, cámaras 360, meses de
   implementación. El 97% del sector son mipymes.
3. **Informa, pero no cierra el ciclo.** Un dashboard más le suma trabajo al jefe de obra saturado.
   El mentor de hormigón pide que "accione".
4. **No hay un dueño claro de la acción.** La herramienta la compra la central y la sufre el terreno.
   Quién pide el hormigón ni siquiera está estandarizado.
5. **La obra es hostil al hardware y a la voz:** ruido, frentes que cambian cada semana, mantenimiento
   (E1).
6. **Va a destiempo:** el ritmo es semanal y la decisión dolorosa es de horas.

### Espacios que quedan (problemas sin resolver, no soluciones)

1. **Cerrar el ciclo entre detectar y actuar, con dueño y reglas.**
   - Nadie toma una restricción o un pedido próximo, confirma con la contraparte antes de la fecha y
     escala por regla.
   - Es casi literal el ejemplo oficial del Track 2.
   - Es también el pedido del mentor ("que accione") y el hueco que confirmó la investigación de
     competidores.
2. **La pregunta de frontera: "¿el frente está listo para recibir X?", horas antes.**
   - Es **la misma pregunta** para el camión de hormigón (P2) y para la cuadrilla del subcontrato
     (P1).
   - Responde a la causa "frente no listo" (13% en el subcontrato y la primera en terminaciones) y a
     el tiempo de espera del camión.
   - Hoy se responde por teléfono, a última hora y con optimismo.
3. **Captar el estado sin que nadie lo declare, barato y sin BIM.**
   - Resiste el incentivo a inflar.
   - Encaja con el principio P2 del equipo: algo físico.
   - Para no competir con Buildots, la señal tiene que ser **acotada** (un hito de "frente listo",
     una llegada o una descarga), no el avance completo de la obra.
4. **El segmento que nadie atiende:** constructoras medianas y obras sin BIM. Spybee no está
   verificado en Chile y las soluciones de cámaras apuntan a las grandes.
5. **Definir el dueño.** Ningún producto lo responde, y las bases lo piden. Quien defina quién
   confirma, quién corrige y qué hace el agente solo tiene una ventaja de pitch real.

### Tensiones que hay que resolver como equipo

- **Lo físico frente a la evidencia.**
  - El dolor con más evidencia, P1, es sobre todo de información y proceso.
  - El principio P2 pide hardware.
  - Los puntos de encuentro posibles son captar la señal de "frente listo" o la de descarga del
    camión. Las ideas de LiDAR, casco y gemelo digital caen en la capa de captar, donde el espacio está
    saturado.
- **El dueño que gana con la verdad (P3).** Si el agente expone el avance real, ¿quién lo instala?
  Quizás la central o el proveedor, no el jefe de obra.
- **Todo lo que sabemos de P2 viene del proveedor.** Falta la versión del jefe de obra.

---

## 3. Qué validar hoy (Lean: lo que mata la idea, primero)

| # | Supuesto | Problema | Cómo validarlo en horas | Señal |
|---|---|---|---|---|
| S1 | La espera del camión la causa el frente, no la planta | P2 | Preguntar a 2-3 jefes de obra u oficinas técnicas del hack por la última vez que esperó un camión | 2 de 3 cuentan un caso reciente con costo |
| S2 | Alguien paga la espera y le importa | P2 | Preguntarle al mentor de hormigón en la sesión de hoy quién paga la sobrestadía y el hormigón rechazado | Hay un monto o una cláusula |
| S3 | Hay un dueño que gana con el estado real | P1, P3 | Preguntar al jefe de obra y a la oficina central qué harían con "frente listo" confirmado | Uno de ellos lo quiere y el otro no lo bloquea |
| S4 | Enterarse tarde es la causa (y no la falta de gente) | P1 | Guía corta (`../entrevistas/2026-12-19-guia-corta-restricciones.md`): cómo te enteraste de que el subcontrato no venía | Se enteró el mismo día y habría actuado distinto |
| S5 | Existe el dato mínimo (programa en Excel, lista de pedidos) | P1, P2 | Pedir un programa o un registro anonimizado | Alguien lo comparte, que es un compromiso real según The Mom Test |

**Hueco de evidencia más grande:** **ninguna entrevista es a un jefe de obra.** Las que tenemos son a
un proveedor, un ITO, una prevencionista y un maestro. La sesión con el mentor de hormigón de hoy y los mentores del
hack son la oportunidad.
