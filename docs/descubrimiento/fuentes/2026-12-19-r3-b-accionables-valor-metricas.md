# R3-b: catálogo de accionables del agente, valor real en obra y cómo medirlo

Fecha: 19 dic 2026. Pregunta: si el agente tuviera **toda** la información de la obra (programa, plan semanal y restricciones,
órdenes de compra y guías de despacho, planos y versiones, WhatsApp y audios, fotos y cámaras, asistencia, protocolos de calidad,
clima, despacho del proveedor de hormigón), ¿qué **acciones** (ejecutadas o propuestas) crean valor real, cómo se mide y cuánta
evidencia hay de que mover esa métrica paga?

Contexto que se asume leído: `../sintesis/2026-12-19-integracion-problematica-track-2.md`, `../sintesis/2026-12-19-reencuadre-dolor-entrevista-2.md`,
`2026-12-19-r2-desglose-cnc.md`, `2026-12-19-r2-agentes-competidores.md` (y `r2-desviacion-plazo-costo.md` para GG).

## 0. Cómo leer este documento

**Marcas de evidencia**
- **[V]** cifra que ya estaba verificada leyendo el documento en las notas R2 previas del repo.
- **[S]** cifra vista solo en el resumen o snippet de una búsqueda hoy; el paper no se abrió completo.
- **[V-ind]** dato de industria o de proveedor de software (no revisado por pares); sirve como orden de magnitud.
- **[O]** dicho en entrevista (E1 = mentor de un proveedor de hormigón; E0 = ITO, prevencionista, maestro).
- **[NV]** no verificado. **[Est]** estimación mía.

**Tres advertencias que no conviene esconder al jurado**
1. **"0,8% de desviación de plazo por punto de PPC" sigue sin verificarse.** Está en `2026-12-18-*`, pero `r2-desviacion-plazo-costo.md`
   no lo encontró al abrir el paper (Lagos y Alarcón, IGLC 2020). Lo que **sí** confirma la búsqueda de hoy [S]: en 25 obras chilenas,
   las obras exitosas tienen PPC significativamente mayor, menos variabilidad y menos causas de no cumplimiento por semana desde temprano.
   Usar "PPC alto va con menos desvío de plazo" y no el 0,8% hasta abrir el PDF (doi 10.24928/2020/0052).
2. **Casi toda la evidencia de "mejorar X paga" es correlacional o de caso único.** Ningún estudio aísla el efecto de un agente.
   El argumento honesto es: el agente mueve una métrica intermedia (restricciones liberadas, confirmaciones, minutos de espera) y la
   literatura asocia esa métrica con plazo y costo.
3. **Valor en pesos: solo con un supuesto explícito.** No hay promedio chileno de costo diario de atraso. En `r2-desviacion-plazo-costo.md`
   se estimó ~$2,2 millones CLP/día de gastos generales para una obra de $10.000 MM de costo directo, 12% de GG y 540 días [Est]. Es un orden de magnitud para el demo, no un dato.

**Convención de autonomía** (responde a las preguntas de las bases: dueño, disparador, límites, corrección, qué necesita)
- **Solo:** acciones reversibles, de bajo costo y que informan o piden (mensaje, recordatorio, borrador, cruce de datos, bandera).
- **Con aprobación del dueño:** todo lo que mueve plata, fecha comprometida con terceros, hormigón, personal o seguridad.
- **Corrección:** cada acción queda en un registro con "deshacer" y motivo; el dueño marca "falsa alarma" y eso ajusta la regla. Aplica a todos los ítems; no se repite abajo.

---

## 1. Catálogo de accionables (18)

Formato: **Disparador** · **Cruza** · **Acción sola / con aprobación** · **Dueño** · **Valor** · **Métrica y baseline** · **Evidencia de que paga** · **Demo 48 h**.

### A1. Persecución de restricciones antes de la reunión semanal *(obligatorio)*
- **Disparador:** cada día, para toda restricción del lookahead (6 semanas) con fecha de necesidad a menos de N días y sin liberar; y 48 h antes de la reunión semanal.
- **Cruza:** programa y lookahead, lista de restricciones, OC y guías, mensajes de WhatsApp, planos/RFIs abiertos.
- **Sola:** identifica el responsable de liberar, le escribe (WhatsApp/correo) con la pregunta concreta, registra la respuesta, actualiza estado, arma el "tablero de restricciones por liberar" para la reunión.
- **Con aprobación:** escalar a la gerencia o al mandante, proponer mover la partida fuera del plan semanal si no se libera.
- **Dueño:** planificador / jefe de oficina técnica.
- **Valor:** plazo, calidad del plan (menos CNC).
- **Métrica:** (a) **PCR** (% de restricciones liberadas a tiempo) o "% liberadas antes de la reunión semanal"; (b) **días entre identificación y liberación**; (c) PPC.
- **Baseline:** restricciones se identifican ~10 días antes y tardan **~16 días** en liberarse (69 obras Chile-Colombia, 24.000 restricciones; Lagos y Alarcón 2021a citado en Lagos et al. 2024) [V segundo nivel]; >70% se identifican con <2 semanas (Pérez et al. 2022) [R]; **PCR mediana 50% en períodos deficientes y 71% en eficientes** (Sabbatino 2011, 15 obras IMPERA) [V]; Brasil, 162 obras: **56-65% de restricciones no se liberan a tiempo**, 20 días de atraso, 55% de materiales (Bellaver et al. 2022, IGLC) [V]; PPC 66-70% en 23 obras industriales chilenas (IGLC 2020) [V].
- **Evidencia de que paga:** Hamzeh (tesis Berkeley 2009; Hamzeh, Ballard y Tommelein 2012, *Lean Construction Journal*) encuentra que mejorar tareas anticipadas y tareas liberadas (make-ready) mejora el PPC [S]; Jang y Kim 2007 (IGLC-15) proponen el PCR como indicador adelantado del desempeño de producción [S]; PPC alto temprano distingue obras exitosas (Lagos y Alarcón 2020, IGLC-28) [S]. Hallazgo del propio Hamzeh 2012: identificación y remoción de restricciones "lenta" es un fallo recurrente del lookahead [S].
- **Demo:** muy factible. Datos simulados (30 restricciones con fechas), canal WhatsApp real o simulado, contador de "días de restricción abierta" en vivo.

### A2. Confirmación el día anterior con subcontratos *(obligatorio)*
- **Disparador:** 16:00 del día hábil previo, para cada partida del plan semanal de mañana (y T-48 h para partidas con grúa, bomba o cuadrilla grande).
- **Cruza:** plan semanal, contrato/subcontrato, asistencia histórica, restricciones, clima, estado del frente (A3).
- **Sola:** pregunta al capataz del subcontrato: ¿cuántos vienen, con qué materiales/equipo, qué necesitan? Compara con lo planificado. Si responde distinto o no responde, marca "riesgo".
- **Con aprobación:** reasignar al frente alternativo (A18), cambiar el plan del día, avisar a la oficina central.
- **Dueño:** jefe de terreno (con el capataz como contraparte).
- **Valor:** plazo, horas ociosas.
- **Métrica:** % de partidas del día con confirmación recibida ≥12 h antes; **CNC de mano de obra y de cancha**; **horas-hombre ociosas por falta de frente/personal**; PPC del subcontrato.
- **Baseline:** en edificación en altura el subcontrato es responsable del **55%** de las CNC (22.636 CNC, 50 obras; Lagos y Alarcón, IGLC-29 2021) [V]. Mano de obra: 33% de las CNC HR [V]. Dentro del subcontrato: falta de mano de obra 38%, materiales 18%, cancha 13% (Sabbatino 2011) [V]. En terminaciones la cancha es la primera CNC (27-29%) [V]. PAC del subcontrato de porcelanato 41% en las 3 primeras semanas, por falta de prerrequisitos (UCSC 2017) [V, una obra]. Ausentismo por obra: no hay cifra chilena publicada separando "no llega / no hay / mala ejecución" [V, hueco].
- **Evidencia de que paga:** Andrade y Arrieta 2011 (*Revista de la Construcción* 10(1)): las CNC internas de un subcontrato bajaron de 46% a 24% tras aplicar Last Planner con capacitación [V, un caso]. Gap: nada demuestra que una confirmación diaria reduzca la inasistencia; es el **supuesto más riesgoso** (S4 de la integración: si la causa es falta real de gente, avisar no la crea).
- **Demo:** factible con mensajes simulados; la métrica en vivo es "partidas confirmadas vs sin confirmar" y "horas ociosas evitadas" (simulado).

### A3. Chequeo "frente listo" antes del hormigonado + coordinación con el proveedor *(obligatorio)*
- **Disparador:** T-48 h, T-24 h y T-3 h de un pedido de hormigón (o antes de confirmar el pedido).
- **Cruza:** plan de hormigonado, protocolos de calidad (enfierradura, moldaje, instalaciones embebidas, recepción de ITO), fotos del frente, asistencia (cuadrilla, bombero), clima, despacho del proveedor (camiones, horario de planta), OC.
- **Sola:** lista de prerrequisitos del frente, pide fotos/confirmación, cruza con protocolos firmados; si falta algo, avisa al responsable y al jefe de obra; informa al proveedor el estado ("confirmado", "en riesgo", "se anula").
- **Con aprobación:** confirmar, **reprogramar o anular** el pedido; escalonar camiones; cambiar de bomba. Nunca anula solo.
- **Dueño:** jefe de terreno o jefe de calidad, con una persona nombrada como "quien pide" (hoy no está estandarizado [O]).
- **Valor:** costo (camión parado, hormigón rechazado, junta fría), calidad, relación con proveedor.
- **Métrica:** **minutos de espera del camión en obra**, **m³ rechazados**, **% de volumen anulado** (y anulado con <24 h), **horas de cuadrilla esperando**, nº de juntas frías.
- **Baseline:** ciclo completo de entrega ~**120 min por carga** (estudio NRMCA/MIT CSHub, 2024) [S]; hormigón vive ~2 h, ~1,5 h de viaje; planificado 6 min/m³ pero en obra toma 1,5-2 h por camión; se anula ~40% del volumen [O, E1, **dudoso en audio**]. Intervalo óptimo entre camiones en un caso de Singapur: 11 min [S]. Hong Kong, 118 hormigonados de 69 m³: espera significativa de cuadrilla y camión, % no recuperado [S]. **No hay cifra chilena independiente** [V, hueco].
- **Evidencia de que paga:** recolección automática de datos de entrega redujo la espera de camiones en 57% (simulación; Corea) [S, simulación]. Zayed et al. 2005 (*Construction Management and Economics* 23(8)) sobre demoras planta-camión [NV contenido]. Cases 2015 (UPV): el hormigón premezclado fuera de horario obliga a reprogramar y la bomba compartida amplifica el atraso [V, una obra].
- **Demo:** muy visual. Un camión que "sale" de la planta con el frente en rojo vs en verde. Requiere supuestos: el proveedor no participa en 48 h, se simula la API.
- **Riesgo:** el supuesto "la espera la causa la obra y no la planta" sigue sin validar (S1).

### A4. Propagación de cambios a las especialidades afectadas *(obligatorio)*
- **Disparador:** nueva versión de plano, RFI respondido, orden de cambio, o un mensaje/audio que contiene una modificación ("moví el pilar 2 cm").
- **Cruza:** plano anterior vs nuevo (o BIM si existe), lista de especialidades por sector, programa (qué partida toca ese elemento), WhatsApp, OC ya emitidas.
- **Sola:** detecta el cambio, identifica quién está afectado (instalaciones, estructura, terminaciones, bodega), les envía un resumen de 3 líneas con el plano marcado, pide acuse de recibo y lo registra.
- **Con aprobación:** parar la partida afectada, corregir OC emitidas, informar al mandante.
- **Dueño:** oficina técnica / jefe de oficina técnica.
- **Valor:** retrabajo, plazo, calidad.
- **Métrica:** **horas entre emisión del cambio y acuse del último afectado** (change-propagation time); % de cambios con acuse <24 h; nº de partidas ejecutadas con plano obsoleto; retrabajo asociado (horas o $).
- **Baseline:** no existe cifra publicada de tiempo de propagación (se mide hoy a mano, si se mide) [hueco]. Contexto: cambios de proyecto = **54% de las CNC con origen mandante** (Sabbatino 2011) [V]; ingeniería y diseño 10% de las CNC totales (3% en HR, 17% industrial) [V]. Retrabajo 48-52% atribuido a malos datos y comunicación (FMI-PlanGrid 2018, encuesta de proveedor) [R/V-ind]; Fayek et al. 2004: ingeniería y revisiones ≈ **61,65%** del costo de retrabajo en 108 incidentes en Canadá [S]; Love y Li: retrabajo de 2,40-3,15% del contrato en dos casos, causado principalmente por cambios del cliente y errores/omisiones de documentos [S].
- **Evidencia de que paga:** retrabajo medido: **0,38% del contrato antes del cierre, 0,76% con post-cierre** (Love, contratista único; resumen ASCE 2026) [S]; **0,39%** de media en 98 proyectos ("Make or Break", Love et al.) [S]; hasta 12,4% si se suman cambios y calidad [S]. Rango amplio por definiciones (Curtin: "tomar con prudencia") [S]. Cálculo de ejemplo: obra de $10.000 MM, 0,4-3% = $40-300 MM [Est].
- **Demo:** factible con un par de PDFs de plano (v1/v2) y un mensaje de WhatsApp. Es el dolor que **el mentor de hormigón y E0 más repiten**.
- **Riesgo:** necesita un registro digital contra el cual comparar (supuesto de P4).

### A5. Anticipación de quiebres de material desde el lookahead *(obligatorio)*
- **Disparador:** cada noche y al cambiar el programa: para cada partida a ≤ lead time del material, ¿hay OC? ¿llega a tiempo?
- **Cruza:** lookahead (partidas y cantidades), OC y guías, stock/bodega, plazos históricos del proveedor, partidas del presupuesto.
- **Sola:** detecta "partida sin OC" o "OC con fecha posterior a la necesidad" y avisa a quién compra; sugiere fecha límite de pedido según demora histórica; avisa cuando la guía no llega.
- **Con aprobación:** emitir OC, cambiar proveedor, adelantar pedido, cambiar la secuencia de partidas.
- **Dueño:** jefe de compras / administrador de obra (bodeguero como contraparte).
- **Valor:** plazo, costo (compras urgentes), caja.
- **Métrica:** nº de **partidas del lookahead con material sin cobertura** a T-lead time; CNC de abastecimiento; **% de pedidos urgentes/fuera de lead time**; días de atraso por material.
- **Baseline:** abastecimiento 14% de las CNC en HR (21% industrial) [V]; materiales = 55% de las restricciones (Brasil, Bellaver 2022) [V]; falta de materiales 18% de las CNC del subcontrato y 11% de la constructora (Sabbatino) [V]; en un subcontrato de cerámicas el material llegó a 52% de sus CNC (Andrade y Arrieta) [V]. Desglose chileno por subtipo (no llegó/defectuoso/no se pidió a tiempo): **no publicado** [V, hueco].
- **Evidencia de que paga:** Thomas, Riley y Sanvido 1999 (*JCEM*): entregas indiscriminadas ≈ **-16%** y doble manejo ≈ **-9%** de productividad; con el mismo estudio, clima: nieve -41%, frío -32% [S]. Thomas, Sanvido y Sanders 1989 (*JCEM* 115): mismo tipo de edificio, con y sin gestión de materiales, horas perdidas [S, sin cifra]. Es evidencia de EE. UU. de los 80-90.
- **Demo:** factible con un Excel de programa y OC falsas. El "momento mágico" es cruzar fechas.

### A6. Autoclasificación semanal de CNC *(obligatorio)*
- **Disparador:** cierre del plan semanal (viernes), o al registrar una partida no cumplida.
- **Cruza:** partidas no cumplidas, mensajes de WhatsApp del período, asistencia, OC, restricciones, clima, fotos.
- **Sola:** propone **tipo, responsable, origen y subcausa** con la evidencia citada ("no llegaron 4 de 6 según WhatsApp del jueves 17:40"); arma el Pareto semanal y la lista de acciones correctivas.
- **Con aprobación:** el planificador acepta o corrige cada clasificación; las correcciones alimentan el ajuste.
- **Dueño:** planificador / jefe de oficina técnica (Last Planner).
- **Valor:** calidad del dato (la base de toda la mejora), tiempo del planificador.
- **Métrica:** % de CNC clasificadas con subcausa (hoy casi nunca [V, "55% subcontrato" no distingue inasistencia, atraso o rendimiento]); **concordancia agente-humano** (kappa o % de aceptación sin cambios); minutos de clasificación por semana; **% de CNC "otros"**.
- **Baseline:** 9,8 CNC/semana por obra (rango 1,2-44,1) [V]; taxonomía de 8 tipos de Lagos y Alarcón; "mano de obra" separable en no llega / no hay / mala ejecución sin frecuencias publicadas [V, hueco]; en la literatura IMPERA la clasificación depende del usuario y mezcla categorías (Sabbatino tuvo que fusionar tipos) [V].
- **Evidencia de que paga:** la clasificación sustenta el aprendizaje; con solo "subcontrato" no se sabe qué atacar. Andrade y Arrieta mostraron que un desglose permitió capacitar al subcontrato y bajar CNC internas [V, un caso]. Efecto cuantitativo de clasificar mejor: **no probado**.
- **Demo:** muy factible y medible: **mismo set de 30 CNC clasificado a mano por un experto vs por el agente**, con tasa de acuerdo. Es el ítem donde se puede **demostrar la precisión** en vivo.

### A7. Reporte diario desde WhatsApp *(obligatorio)*
- **Disparador:** 17:30 o cuando el jefe de terreno dice "cierre del día"; también recolección continua de fotos y audios.
- **Cruza:** WhatsApp (texto y audio transcrito), fotos, asistencia, plan del día, clima.
- **Sola:** arma el borrador del reporte (personal, equipos, avances, incidentes, visitas, clima), con foto asociada a la partida; marca vacíos ("no consta quién vació el piso 3").
- **Con aprobación:** el jefe de terreno firma/edita; nada se envía al mandante sin él.
- **Dueño:** jefe de terreno / administrador de obra.
- **Valor:** tiempo, calidad del registro (respaldo de reclamos).
- **Métrica:** minutos de redacción por día; % de campos completos; % de reportes entregados el mismo día; **lag entre un evento y su registro**.
- **Baseline:** 30-60 min/día por superintendente (blogs/proveedores: Raken, consultora de IA) [V-ind, no estudio]; 14 h/semana en actividades no productivas (conflictos, retrabajo, buscar información; Autodesk/FMI) [V-ind]; TrackVia: 45% de gerentes puede respaldar reclamos solo 51-80% de las veces [V-ind]. **Sin baseline chileno**.
- **Evidencia de que paga:** débil, el ahorro es de tiempo individual y el valor es indirecto. **Competencia saturada** (Brody, Vobi, Procore Agents; ver r2-agentes-competidores). Sirve como **fuente de datos** para A1, A2, A6, A17, no como diferenciador.
- **Demo:** muy factible; es lo más fácil de mostrar pero lo menos persuasivo ante un jurado que busca valor medible.

### A8. Reprogramación por alerta de calor *(obligatorio)*
- **Disparador:** pronóstico (DMC/Senapred) o medición TGBH con riesgo sobre el umbral a ≤48 h; también al llegar una alerta oficial.
- **Cruza:** clima, plan semanal (partidas al sol y con esfuerzo físico), cuadrillas, hormigonados (el calor acelera fraguado), normativa interna del plan.
- **Sola:** identifica partidas expuestas, propone **mover partidas intensivas a la mañana** y las de sombra al mediodía, avisa al prevencionista y a los capataces; revisa los pedidos de hormigón del día caluroso.
- **Con aprobación:** cambiar el plan, detener faenas, ajustar horarios, mover el hormigonado.
- **Dueño:** **prevencionista** (responsabilidad legal con el empleador) con el jefe de terreno. Ver nota de dueños en `r2-calor-normativa.md`.
- **Valor:** seguridad, productividad, cumplimiento (DS 594 art. 98 bis, ene 2026 [V previa]).
- **Métrica:** **horas-persona de partidas pesadas sobre el umbral**; % de alertas con plan ajustado registrado; casos de golpe de calor; horas directas perdidas.
- **Baseline:** en Hong Kong (rebar) el trabajo directo baja **0,33%** por °C TGBH (Yi y Chan 2017, *Int. J. Environ. Res. Public Health*) [S]; Beijing (rebar): **-0,57%** de trabajo directo y +0,74% de tiempo ocioso por °C [S, autores no verificados]; un estudio de Taipei reporta pérdidas de 29-41% en sitios con calor extremo [S]. Meta-análisis 2024: 60% de trabajadores con pérdida de productividad, más marcada a TGBH >28 °C [S]. **Chile: sin medición de TGBH en obra** [V previa].
- **Evidencia de que paga:** las tres series indican pérdida de productividad con el calor, pero las muestras son chicas (p. ej. 16 trabajadores). Contradicción de campo: el maestro dice que a las 12 con 40 °C se trabaja igual [O].
- **Demo:** factible (clima real de Santiago + plan simulado). **Encaje débil con Track 2** (es prevención, tema 2025); mejor como módulo secundario.

### A9. Conciliación de avance físico con el estado de pago *(cruce con Track 3)*
- **Disparador:** cierre de mes o cada solicitud de estado de pago de subcontrato.
- **Cruza:** avance declarado por el subcontrato, avance observado (fotos, reportes diarios A7, cubicación, recepciones de calidad), contrato y precios unitarios, OC.
- **Sola:** señala diferencias partida a partida y arma el respaldo (fotos con fecha).
- **Con aprobación:** aprobar, retener o ajustar el pago. **Nunca decide solo.**
- **Dueño:** administrador de obra / control de gestión (aprobador del EP).
- **Valor:** costo (no pagar de más), caja (pagar a tiempo lo correcto, evitar disputas).
- **Métrica:** **% de diferencia entre avance declarado y observado**; días del ciclo del EP (recepción → aprobación → pago); nº de disputas y retenciones; horas de revisión.
- **Baseline:** plazo promedio de pago en Chile **44 días** (14 sobre el límite legal) [S, prensa DF, sin verificar fuente]; 47% de las empresas con problemas de pago en >10% de las facturas [S, prensa]; demoras del Minvu hasta 60 días reconocidas por la CChC [S, prensa]. Tesis USM sobre GG como % del costo directo [Buscador, `r2-desviacion-plazo-costo.md`]. **No hay baseline de sobrepago por avance inflado** [hueco]. E1: "el problema es la mentira" [O, opinión]; luego el mentor de hormigón aceptó asumir que la gente se equivoca, no que miente [O].
- **Evidencia de que paga:** indirecta. Hay evidencia de que la morosidad mata empresas (quiebras de contratistas atribuidas a atraso de EP, 2022 y 2026 [S, prensa]), no de que conciliar reduzca el sobrepago.
- **Demo:** factible con datos simulados; **el riesgo político** (quién lo instala si expone al jefe de obra, P3) es alto. Marcar como **cruce con Track 3**: no entra al alcance del Track 2.

### A10. Aviso de cambios de acceso y seguridad al personal afectado (el caso "reja y robo")
- **Disparador:** mensaje/foto/orden que modifica cercos, accesos, turnos o rutas (p. ej. "se botó el cerco para el camión").
- **Cruza:** WhatsApp, plan de accesos, turnos del guardia y prevención, calendario de la partida.
- **Sola:** notifica al guardia nocturno y al prevencionista con foto y hora; pide acuse; recuerda a las 18:00 "¿se repuso el cerco?".
- **Con aprobación:** reforzar vigilancia, contratar guardia extra, bloquear la partida.
- **Dueño:** prevencionista / jefe de obra.
- **Valor:** seguridad y pérdidas (robo).
- **Métrica:** % de cambios de acceso con acuse del guardia antes del cierre del día; nº de incidentes y $ perdidos; **tiempo entre el cambio y el aviso**.
- **Baseline:** un caso con "millones" perdidos (E0 vía equipo) [O]; frecuencia desconocida ("¿cuántas veces pasa?", el mentor de hormigón) [O]. **Sin cifra nacional verificada.**
- **Evidencia de que paga:** solo un caso; es la forma más clara de explicar el dolor "alguien hizo algo y otro no se enteró", pero **no tiene baseline** para el jurado.
- **Demo:** factible como "escena", no como métrica.

### A11. Detección de plano obsoleto en el frente
- **Disparador:** foto de plano en terreno, mensaje con medida/cota, plano citado en WhatsApp, o partida iniciada tras un cambio sin acuse.
- **Cruza:** versión vigente de cada plano, fotos del frente (rótulo del plano), mensajes.
- **Sola:** compara el rótulo/versión de la foto con la vigente; alerta "v7 en terreno, vigente v9".
- **Con aprobación:** detener la partida, ordenar demolición/corrección.
- **Dueño:** oficina técnica.
- **Valor:** retrabajo, calidad.
- **Métrica:** % de fotos de plano con versión vigente; nº de partidas ejecutadas con versión obsoleta; **horas/m³ de retrabajo por plano**.
- **Baseline:** hasta **70%** del retrabajo es inducido por el diseño (Autodesk citando quality.org) [V-ind]; casi 80% del costo de desvíos relacionado con diseño (metaestudio citado por Autodesk) [V-ind]; **hasta 20%** del costo del proyecto por planos obsoletos (Trimble, proveedor) [V-ind, probable exageración]; el mentor de hormigón: BIM dice 7,5, era 7,8 [O]. **Sin cifra chilena**.
- **Evidencia de que paga:** retrabajo como en A4; la parte "plano obsoleto" no se aísla.
- **Demo:** factible con OCR del rótulo; es un caso complementario de A4.

### A12. Seguimiento y escalamiento de RFIs
- **Disparador:** RFI abierto > N días o con fecha de necesidad próxima en el programa.
- **Cruza:** RFIs, programa (partida que depende del RFI), restricciones (A1), planos.
- **Sola:** recuerda al proyectista/ITO, muestra qué partida se retrasa y cuánto cuesta cada día, reordena el lookahead sugiriendo partidas alternativas.
- **Con aprobación:** escalar al mandante o a la gerencia, firmar un supuesto de trabajo provisorio.
- **Dueño:** oficina técnica.
- **Valor:** plazo.
- **Métrica:** **días de respuesta de RFI** (mediana, p90); % de RFIs respondidos antes de la fecha de necesidad; nº de RFIs abiertos en el lookahead; días de atraso atribuidos a RFIs.
- **Baseline:** primera respuesta promedio **6,4 días** (Navigant, 1.362 proyectos, 2013) y **9,7 días** de mediana (Autodesk, definición distinta) [V-ind]; Procore: 7,3 días a primera respuesta y 10 días a retorno final [V-ind]. Chin 2009 (citado en un paper IGLC-32): tasa de respuesta a tiempo ≈50% y atrasos que correlacionan con el nº de RFIs abiertos [S]. Aibinu et al. 2020 (*Built Environment Project and Asset Management*) analizan frecuencia y tiempos de respuesta [S]. **Sin baseline chileno.**
- **Evidencia de que paga:** correlación de RFIs abiertos con atraso (Chin) [S]. Procore: cuanto más tarde el RFI, más probable el impacto [V-ind].
- **Demo:** factible, con cuidado: en muchas obras chilenas el RFI es un correo o una llamada.

### A13. Cruce de asistencia contra plan (ausentismo y cuadrillas incompletas)
- **Disparador:** a las 8:30 cada día (tras el ingreso) y al detectar tarde/ausencia.
- **Cruza:** asistencia/control de acceso, cuadrillas del plan, CNC históricas.
- **Sola:** avisa "frente X: 3 de 8 presentes", propone cuadrillas alternativas.
- **Con aprobación:** reasignar personas entre frentes, pedir refuerzo al subcontratista.
- **Dueño:** jefe de terreno / capataz general.
- **Valor:** plazo, horas ociosas.
- **Métrica:** **horas-hombre ociosas** por falta de personal o de frente; % asistencia vs plan; productividad (m²/persona-día).
- **Baseline:** el 65% de las empresas no llena sus vacantes; productividad 0,24 vs 0,37 m²/persona-día (CNP 2020) [V]; IPLC 0,29 m²/persona-día en proyectos sin atraso vs 0,23 con atraso [Buscador, no visto en página abierta]. Direct work (wrench time) rara vez supera 50% del día del oficio (CII) [S]; Porwal, O'Brien y Borcherding 2025 (*Frontiers in Built Environment*): proyectos con AWP/WorkFace tienen direct work significativamente mayor, 61 y 23 proyectos [S]; Gouett et al. 2011: el muestreo de trabajo sube el direct work [S]. Variabilidad de asistencia "el doble" en subcontratos (Cases 2015) [V, interpretación del autor].
- **Evidencia de que paga:** relación direct work-productividad (Neve et al. 2020, *JCEM*) [S].
- **Demo:** factible con CSV de asistencia simulado.

### A14. Cruce de recepción: OC, guía de despacho y foto
- **Disparador:** llegada de un camión o entrega (foto de la guía por WhatsApp).
- **Cruza:** OC, guía, foto del material, stock, especificación.
- **Sola:** compara cantidades, producto y especificación; detecta diferencias y registra el reclamo.
- **Con aprobación:** rechazar la entrega, retener el pago, pedir reposición.
- **Dueño:** bodeguero / administrador de obra.
- **Valor:** costo (pagar lo que no llegó), plazo.
- **Métrica:** % de entregas con diferencias detectadas; $ de diferencias recuperadas; minutos de descarga; horas hasta reclamo.
- **Baseline:** **sin cifra publicada chilena**; un caso de cerámicas: "no llegó, llegó defectuoso, no corresponde al especificado" como subtipos de CNC (Andrade y Arrieta 2011) [V, sin frecuencias].
- **Evidencia de que paga:** indirecta, vía A5.
- **Demo:** factible con fotos de guías; valor medible solo con datos propios.

### A15. Verificación de protocolos de calidad como prerrequisito de la siguiente partida
- **Disparador:** partida con prerrequisito de calidad (recepción de armadura, moldaje, instalaciones) a ≤24 h de iniciarse.
- **Cruza:** protocolos de calidad (firmados o no), programa, fotos.
- **Sola:** detecta "iniciará mañana sin protocolo de la etapa previa" y avisa a calidad y a la cuadrilla; en hormigonado se integra a A3.
- **Con aprobación:** detener o autorizar con condición.
- **Dueño:** jefe de calidad / ITO.
- **Valor:** retrabajo, calidad.
- **Métrica:** % de partidas iniciadas sin protocolo previo; hallazgos de calidad por semana; retrabajo.
- **Baseline:** calidad = 4,4% de las CNC totales y 7% en HR (Lagos y Alarcón) [V]; falta de prerrequisito 9% de las CNC del subcontrato (Sabbatino) [V]; "tareas precedentes" 30% de las CNC en un edificio de Santiago (Cases 2015) [V, una obra]; ejecución "al ojo" con 10 cm de diferencia en moldajes [O, E0].
- **Evidencia de que paga:** vía retrabajo (A4) y vía la categoría "prerrequisito" de las CNC.
- **Demo:** factible con checklist simulado.

### A16. Alerta de lluvia y reprogramación de hormigonado y faenas sensibles
- **Disparador:** pronóstico de lluvia/viento a ≤72 h con partidas sensibles (hormigonado, pintura, techumbre).
- **Cruza:** clima, plan semanal, pedidos de hormigón (A3), cuadrillas, restricciones.
- **Sola:** lista partidas expuestas, propone alternativas bajo techo, avisa al proveedor de la posible anulación temprana (en vez de a la hora).
- **Con aprobación:** reprogramar, anular, comprar protección.
- **Dueño:** jefe de terreno.
- **Valor:** plazo, costo (hormigón rechazado), calidad.
- **Métrica:** m³ anulados con <24 h por clima; días perdidos por lluvia vs plan; % de partidas movidas a tiempo.
- **Baseline:** pérdidas de productividad por clima de EE. UU. (nieve -41%, frío -32%; Thomas, Riley y Sanvido 1999, *JCEM*) [S]; **sin baseline chileno de días de lluvia perdidos** [hueco]. La lluvia y el calor dañan el hormigón (E1) [O].
- **Evidencia de que paga:** moderada; predicciones a 72 h son fiables, la práctica ya existe de modo informal.
- **Demo:** factible con pronóstico real.

### A17. Alerta temprana de deriva del plazo con costo por día
- **Disparador:** cierre semanal, o si PPC cae bajo el umbral o cae 2 semanas seguidas, o si crece el nº de restricciones sin liberar.
- **Cruza:** PPC y tendencia, CNC, restricciones (A1), programa maestro, gastos generales.
- **Sola:** emite "alerta amarilla/roja" con la causa dominante y el costo de cada día de atraso (con supuesto explícito de GG).
- **Con aprobación:** propone plan de recuperación (turnos, refuerzo, reordenar), lo comunica a la gerencia.
- **Dueño:** jefe de obra / gerente de proyecto.
- **Valor:** plazo, costo (GG por día), caja.
- **Métrica:** días de aviso antes de que la desviación aparezca en el programa; **desviación final de plazo**; GG por día de atraso.
- **Baseline:** desviación de plazo en altura **15,9%** (IPLC 2025) vs 16% (2020) [V]; GG ≈ $2,2 MM CLP/día en el ejemplo [Est]. Obras exitosas tienen PPC mayor y más estable ya en las primeras semanas (Lagos y Alarcón 2020) [S].
- **Evidencia de que paga:** la relación PPC-plazo es la mejor de la lista (alta correlación PPC con desempeño de plazo y costo, serie temporal; 70+ proyectos con LPS mejor en plazo que tradicional, tesis Texas A&M) [S]. Pero **es un dashboard**: el mentor de hormigón dijo "si me dice lo que ya sé, chao" [O]. Solo vale si dispara una acción (propuesta de recuperación).
- **Demo:** factible; es el "cierre" de la narrativa (de la causa a los pesos).

### A18. Plan B de frente cuando la cuadrilla llega y el frente no está
- **Disparador:** A2 o A13 detectan "cuadrilla presente, frente no listo" (o lo contrario).
- **Cruza:** lookahead (partidas listas sin restricciones), estado de frentes, cuadrillas disponibles, herramientas.
- **Sola:** propone 2-3 partidas alternativas "ya liberadas" para esa cuadrilla.
- **Con aprobación:** el jefe de terreno elige y comunica; el agente lo registra.
- **Dueño:** jefe de terreno.
- **Valor:** plazo, horas ociosas.
- **Métrica:** **horas de cuadrilla ociosa por día** (antes/después); % de ociosidad reasignada en <1 h; partidas con "inventario de trabajo liberado" (≥ 1 semana de reserva).
- **Baseline:** "falta de cancha" 33% de las CNC de la constructora y 13% del subcontrato (Sabbatino) [V]; el "inventario de tareas listas" es una métrica de Last Planner (Ballard, "workable backlog") [NV aquí]; sin horas ociosas medidas en Chile [hueco].
- **Evidencia de que paga:** indirecta, de make-ready (A1).
- **Demo:** factible, cierra el bucle de A2.

---

## 2. Ranking de los 5 principales

**Criterio:** valor × evidencia × medibilidad × factibilidad de demo, cada uno de 1 a 5 (máximo 625). Puntajes **míos**, con base en lo anterior; el valor es la importancia del dolor según evidencia y entrevistas, no un monto en pesos.

| # | Accionable | Valor | Evidencia | Medibilidad | Demo | Producto |
|---|---|---|---|---|---|---|
| 1 | **A1 Persecución de restricciones** | 5 | 5 | 5 | 4 | **500** |
| 2 | **A2 Confirmación día anterior** | 4 | 4 | 5 | 5 | **400** |
| 3 | **A6 Autoclasificación de CNC** | 3 | 4 | 5 | 5 | **300** |
| 4 | **A5 Anticipación de materiales** | 4 | 4 | 4 | 4 | **256** |
| 5 (empate) | **A4 Propagación de cambios** | 5 | 3 | 4 | 4 | **240** |
| 5 (empate) | **A3 Frente listo + hormigón** | 4 | 3 | 5 | 4 | **240** |
| 7 | A17 Alerta de deriva con costo/día | 3 | 4 | 4 | 4 | 192 |
| 8 | A8 Calor | 3 | 3 | 4 | 4 | 144 |
| 9 | A7 Reporte diario | 2 | 2 | 5 | 5 | 100 |
| 10 | A9 Conciliación EP (Track 3) | 4 | 2 | 3 | 2 | 48 |

**Desempate del quinto lugar.** A3 y A4 empatan. Recomiendo **A4 como quinto** porque es el dolor que más se repite en las entrevistas y el que el mentor de hormigón
reconoció, y no hay un producto documentado en Chile que lo cubra (`r2-agentes-competidores.md`). **A3 queda como extensión visual** y
es el más impactante en pantalla. Su evidencia chilena es solo la del proveedor y falta validar S1.

**Lectura honesta del ranking**
- **A1, A2, A6 y A18 forman un solo ciclo** (detectar restricción, perseguirla, confirmar, reasignar, clasificar lo que falló). Es el argumento más fuerte: se apoya en el mejor
  corpus chileno (IMPERA, GEPUC, IGLC) y las métricas ya existen en el lenguaje del planificador.
- **A7 no gana** aunque sea el más fácil: tiene competencia saturada y valor indirecto; sirve como fuente de datos.
- **A9** es de otro track y el más sensible políticamente; no lo vendería en Track 2.
- **A4 y A3 son los más diferenciadores pero con la evidencia más delgada.** Mejor mostrarlos como "segunda capa".

## 3. Cómo el jurado puede VER el valor en un demo

**Idea central:** un **replay A/B** sobre el mismo conjunto de datos, con y sin agente, y un marcador de 4 números que cambia en vivo. Aclarar desde el principio que el set es **simulado o anonimizado**
y que el efecto en una obra real no está medido (evita la crítica de "es un truco").

**Preparación (antes del demo)**
- Un programa de 6 semanas con ~30 restricciones, ~15 compromisos de subcontratos por semana, OC y guías, un cambio de plano v1→v2 y una alerta de calor. Semilla fija y manifiesto, para que se repita.
- Línea base "sin agente": cómo se habría comportado según los números de la literatura (PCR 50-71%, liberación en 16 días, 56-65% tarde). Etiquetada como **supuesto tomado de IGLC/Bellaver**, no como medición propia.

**Marcador en pantalla (antes → después)**

| Marcador | Antes (sin agente) | Después (con agente) | Cómo se calcula |
|---|---|---|---|
| **% de restricciones liberadas antes de la reunión semanal** (PCR) | ~50-71% (Sabbatino) | objetivo mostrado en el replay | restricciones liberadas / identificadas |
| **Días entre identificación y liberación** | ~16 (Lagos y Alarcón 2021a) | mediana del replay | fecha de liberación - fecha de identificación |
| **% de partidas del día confirmadas el día anterior** | 0% (hoy se supone) | % del replay | confirmaciones ≥12 h antes |
| **Tiempo entre el cambio de plano y el acuse del último afectado** (A4) | horas/días (medido a mano en el replay sin agente) | minutos | timestamp emisión → último acuse |
| **Minutos de espera del camión / m³ anulados** (A3, opcional) | ~120 min de ciclo con 40% de anulación [O, E1] | espera simulada | simulador de despacho |

**Guion de 3 minutos**
1. **Lunes, sin agente:** se muestra el tablero de la reunión semanal con 12 restricciones "en rojo", 5 sin responsable.
2. **Con agente:** el agente escribe a los responsables, uno confirma por audio, otro no responde; el marcador PCR sube y aparece "2 a escalar" (con aprobación del dueño en pantalla).
3. **Miércoles, 16:00:** confirmación con el subcontrato; responde "somos 3, no 8"; el agente propone plan B (A18) y el jefe aprueba con un toque.
4. **Cambio de plano:** el estructural sube v2; el agente avisa a aguas y electricidad con 3 líneas, y se ve el acuse; contador "minutos hasta acuse".
5. **Viernes:** autoclasificación de las CNC; se muestra la **tasa de acuerdo** con la clasificación de un experto sobre un set etiquetado.
6. **Cierre:** una diapositiva con **"qué hizo solo / qué pidió aprobación / quién es el dueño / cómo se corrige"** (las 5 preguntas de las bases) y el costo del día de atraso con el supuesto explícito de GG.

**Qué sí se puede medir de verdad en 48 h (y mostrar como medición, no como supuesto)**
- La **precisión de clasificación** de A6 contra un experto.
- La **latencia** de A4 (tiempo hasta el acuse) y de A1/A2 (tiempo de respuesta simulado con personas reales del equipo haciendo de capataces).
- La **tasa de falsas alarmas** de A3/A5 sobre un set etiquetado.

**Qué no se puede afirmar en 48 h**
- Ahorros de plazo o costo en una obra real; el efecto sobre el PPC; si la inasistencia baja por avisar (S4); si la espera del camión la causa la obra (S1).

**Datos que conviene pedir hoy** (Mom Test): un programa o lookahead anonimizado y 4-6 semanas de causas de no cumplimiento. Con eso se puede reemplazar el baseline "de la literatura" por uno **de una obra real**.

---

## 4. Huecos de evidencia (para no sobreprometer)

- Tiempo de propagación de cambios en obra: **no hay baseline publicado** (A4).
- Frecuencia de no llega/no hay/mala ejecución dentro de "mano de obra" y desglose de abastecimiento (A2, A5).
- Espera de camión por causa (obra vs planta vs tráfico) y quién paga la sobrestadía (A3, S1, S2).
- Costo de un día de atraso por tipo de obra en Chile (A17).
- Efecto causal de la confirmación diaria sobre la asistencia (A2).
- El 0,8% por punto de PPC (verificar en el PDF).
- Ningún estudio mide el efecto de un agente con dueño y límites; los competidores (Procore Agents, Trunk Tools, Brody, Spybee) publican métricas propias, no independientes.

---

## Fuentes

**Del repo (verificadas en notas previas)**
- `2026-12-19-r2-desglose-cnc.md` (Lagos y Alarcón 2021, IGLC-29, https://iglc.net/Papers/Details/1938, doi 10.24928/2021/0210; Sabbatino 2011, https://repositorio.uchile.cl/tesis/uchile/2011/cf-sabbatino_db/pdfAmont/cf-sabbatino_db.pdf; Andrade y Arrieta 2011, *Revista de la Construcción* 10(1), https://www.redalyc.org/pdf/1276/127620972005.pdf; UCSC 2017, https://tesis.ucsc.cl/bitstreams/4714cd13-f1a1-4872-a798-c728f3562699/download; Cases 2015, https://riunet.upv.es/server/api/core/bitstreams/e7d9bf8b-a75c-43b8-9e27-fc1cda8361cc/content; Bellaver et al. 2022, IGLC).
- `2026-12-19-r2-desviacion-plazo-costo.md` (IPLC 2025, CChC + CDT; GG).
- `2026-12-19-r2-agentes-competidores.md`, `../sintesis/2026-12-19-integracion-problematica-track-2.md`, `../sintesis/2026-12-19-reencuadre-dolor-entrevista-2.md`.

**Búsquedas de hoy (solo resumen o snippet; abrir antes de citar en pitch) [S]**
- Lagos y Alarcón 2020, "Using Percent Plan Completed for Early Success Assessment in the Last Planner System", IGLC-28, pp. 469-480, https://iglc.net/papers/Details/1788
- Hamzeh, Ballard y Tommelein 2012, "Rethinking Lookahead Planning to Optimize Construction Workflow", *Lean Construction Journal*, pp. 15-34, https://leanconstruction.org/lean-construction-journal/doi-info-2012-15-34/
- Jang y Kim 2007, PCR, IGLC-15 (vía https://www.iglc.net/Papers/ExportBibtex/497, id no confirmado) y Lindhard y Wandahl 2012, https://pure.au.dk/ws/files/51141782/Lindhard_and_Wandahl_2012_Improving_the_Making_Ready_Process.pdf
- PPC y cumplimiento de plazo/costo: tesis Texas A&M (70+ proyectos), https://oaktrust.library.tamu.edu/bitstream/1969.1/166273/1/13.Solis%20Nishi%2014MAR18.pdf ; PPC y series de tiempo, https://bvbvf1.bib-bvb.de/vufind/PrimoRecord/cdi_proquest_journals_2799097236
- Hormigón: MIT CSHub/NRMCA, https://cshub.mit.edu/wp-content/uploads/2024/01/CDPExecSummary_01.09.24.pdf ; HKIE Transactions (118 hormigonados), https://www.hkie.org.hk/hkietransactions/doc.php?id=886 ; Automatic data collection, https://koreascience.kr/article/CFKO201130758877565.pdf ; Zayed et al. 2005, *Construction Management and Economics* 23(8), https://ideas.repec.org/a/taf/conmgt/v23y2005i8p839-850.html
- RFIs: Aibinu et al. 2020, *BEPAM*, https://www.doi.org/10.1108/bepam-10-2018-0130 ; Procore, https://www.procore.com/blog/procore-benchmark ; Autodesk, https://www.autodesk.com/blogs/construction/construction-rfi-guide-template/ [V-ind]
- Retrabajo: ASCE 2026 (Love), https://www.asce.org/publications-and-news/civil-engineering-source/article/2026/01/22/how-much-does-field-rework-in-construction-actually-cost ; "Make or Break" (98 proyectos), https://eprints.whiterose.ac.uk/id/eprint/138021/1/Make-or-Break%20During%20Production.pdf ; Fayek et al. 2004 (venue no confirmado) y Love y Li, vía Curtin, https://espace.curtin.edu.au/bitstream/handle/20.500.11937/72898/73141.pdf?sequence=3
- Planos obsoletos [V-ind]: https://www.autodesk.com/blogs/construction/reduce-construction-rework/ ; https://constructible.trimble.com/projectsight-flipbooks/avoid-rework-with-drawing-centric-construction-project-management-software
- Materiales y clima: Thomas, Riley y Sanvido 1999, *JCEM*, https://pure.psu.edu/en/publications/loss-of-labor-productivity-due-to-delivery-methods-and-weather/ ; Thomas, Sanvido y Sanders 1989, *JCEM* 115, https://trid.trb.org/view/301745
- Direct work: Gouett (tesis Waterloo 2010), https://www.uwspace.uwaterloo.ca/handle/10012/5402 ; Porwal, O'Brien y Borcherding 2025, *Frontiers in Built Environment*, https://www.frontiersin.org/journals/built-environment/articles/10.3389/fbuil.2025.1621337/full ; Neve et al. 2020, *JCEM* (citado en el anterior)
- Calor: Hong Kong rebar, Yi y Chan 2017, https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5615592/ ; meta-análisis 2024, https://link.springer.com/article/10.1186/s12889-024-20744-x ; Harvard, https://hsph.harvard.edu/environmental-health/news/heat-stress-impacts-workers-and-the-bottom-line/ (el estudio de Beijing y el de Taipei [Nature Cities] no tienen URL verificada)
- Pagos [S, prensa, no oficial]: https://www.24horas.cl/actualidad/economia/por-atrasos-de-pago-del-minvu-cchc-aseguro-que-hay-empresas-afectadas ; https://www.df.cl/economia-y-politica/macro/en-que-quedo-el-plazo-de-30-dias-las-pymes-aun-resienten-retrasos-en-los
- Reportes diarios [V-ind, vendedores]: https://dancumberlandlabs.com/blog/commercial-construction-superintendent/ ; https://bdcnetwork.com/manual-data-entry-still-hampers-jobsite-construction?page=2

**Sin verificar en absoluto:** el 0,8% de desviación por punto de PPC; las cifras de Beijing y Taipei sobre calor (autores no identificados); "workable backlog" como métrica de Ballard (cita de memoria); el venue de Fayek et al. 2004.
