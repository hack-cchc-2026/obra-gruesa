# R2: desglose de las causas de no cumplimiento (CNC) y estado de las restricciones en Chile

Fecha: 19 dic 2026. Continúa `../sintesis/2026-12-18-dolores-track-2.md` y `2026-12-18-b-programas-chile.md`.
Pregunta: ¿qué hay realmente dentro del "subcontrato 55%" y del "abastecimiento 14-21%"? ¿Cómo se gestionan y
cuánto tardan las restricciones?

Leyenda: **[LC]** leído completo (PDF bajado y leído con `pdftotext`); **[LP]** leído en parte (solo las
secciones citadas); **[R]** solo resumen, abstract o cita de segunda mano; **[NV]** no verificado.
Los números de página son los impresos en el PDF, salvo que se indique otra cosa.

## 0. Resumen ejecutivo

1. **El paper de Lagos y Alarcón (IGLC 2021) NO publica subcategorías.** Clasifica cada CNC en tres ejes
   independientes (8 tipos, 4 responsables, 2 orígenes) y no los cruza. El "55% subcontrato" es un
   *responsable*, no un tipo, y el paper no dice qué falló dentro de ese 55% [LC]. Tampoco publica
   la tabla tipo x responsable. El desglose fino existe en IMPERA (cada CNC tiene "descripción detallada"),
   pero no se publicó. Está probablemente en la tesis doctoral de Lagos, que no encontré en abierto.
2. **Lo más cercano a un desglose del subcontrato, con datos chilenos de IMPERA, es la memoria de Sabbatino
   (U. de Chile, 2011; 15 obras de GEPUC, 11 en altura).** Dentro de las CNC cuyo origen es el subcontrato:
   falta de mano de obra 38%, falta de materiales 18%, mala estimación de rendimiento 14%, falta de cancha 13%,
   falta de prerrequisito 9% [LC]. Para la constructora, la primera causa es la falta de cancha (33%).
   Son obras de 2008-2010 aprox. y la muestra es chica, pero es el único desglose cuantitativo que hallé con
   la misma herramienta.
3. **"Falta de mano de obra" en subcontrato es, en la práctica, inasistencia o cuadrilla incompleta.** La
   taxonomía estándar chilena la separa en "no llega", "no hay" y "mala ejecución" (UACh 2009; Andrade y Arrieta
   2011), pero **ningún estudio que pude abrir publica la frecuencia de cada una** (solo hay gráficos sin cifras
   extraíbles). Ese dato sigue siendo un hueco: hay que preguntarlo en entrevista o pedírselo a GEPUC/Ipsum.
4. **Prerrequisito y cancha pesan tanto o más que la asistencia**: en terminaciones, "falta de cancha" es la
   primera CNC (mediana 27%, promedio 29%) y mano de obra la segunda (23% / 32%) (Sabbatino, Tabla 4.8). En un
   edificio de Santiago, "tareas precedentes" fue el 30% de las CNC, y la mano de obra del subcontrato 16%
   (Cases 2015). En la UCSC, las 3 primeras semanas fallaron "exclusivamente" por falta de prerrequisitos.
5. **Abastecimiento** (14% en altura, 21% en industrial): no hay desglose chileno publicado por subtipo
   (no llegó / defectuoso / equivocado / no se pidió a tiempo). La taxonomía de subtipos existe (7 subtipos de
   material, 6 de equipo) pero sin frecuencias. Un caso: en un subcontrato de cerámicas, las causas de
   material pasaron a ser 52% de sus CNC una vez controladas las fallas propias (Andrade y Arrieta).
6. **Restricciones: el dato más duro es que se liberan tarde.**
   - Chile, 69 obras (Chile y Colombia), 24.000 restricciones: se identifican en promedio **10 días antes**
     de la ejecución y **tardan 16 días en liberarse** (Lagos y Alarcón 2021a, citado en Lagos et al. 2024 [LC del
     segundo; el primero es acceso restringido]).
   - Chile, 71 obras de altura: **más de 70%** se identifican con menos de 2 semanas de anticipación (Pérez et
     al. 2022, citado en Lagos et al. 2024 [R]).
   - Brasil, 162 obras de una constructora grande: **56-65% de las restricciones no se liberan a tiempo**, con
     20 días de atraso promedio; 55% de las restricciones son de materiales (Bellaver et al. 2022 [LC]).
   - Chile, Sabbatino 2011: el % de restricciones cumplidas (PCR) tiene mediana 50% en períodos de avance
     deficiente y 71% en períodos eficientes [LC].
7. **Correcciones a la síntesis del 18 dic:** las "11 restricciones y 7 incumplimientos por semana" y el PPC de
   66-70% son de **23 obras industriales** (IGLC 2020, Lagos et al.), no de edificación. El "0,8% de desviación
   por punto de PPC" sí es de 25 obras de edificación en altura.

## 1. Lagos y Alarcón 2021 (IGLC29, Lima, pp. 817-826): qué trae y qué no [LC]

Fuente: https://iglc.net/Papers/Details/1938 (PDF: https://iglc.net/papers/details/1938/pdf) ; DOI 10.24928/2021/0210.
Muestra: 25 obras de edificación en altura (HR) y 25 industriales (IC), 12 constructoras, 2012-2019, 22.636 CNC
(mín. 22 y máx. 2.845 por obra; promedio 9,8 CNC por semana, rango 1,2 a 44,1) (p. 821).

**Cómo clasificaron (p. 820):** las CNC se consolidaron "a partir de la información detallada disponible" en
8 tipos basados en los 7 flujos. Responsables: contratista principal, subcontratos, mandante, terceros
(proveedores, agentes externos). Origen: interno (el contratista pudo prevenirlo) o externo.
No hay una tabla de subtipos. La palabra "subcategoría" no aparece.

### 1.1 Tipos (RFI = frecuencia relativa; RII = impacto relativo en días-tarea)

Tabla de tipos, toda la muestra (p. 822; el paper la rotula "Table 1" por error):

| Tipo | RFI | RII |
|---|---|---|
| Mano de obra | 20,7% | 22,4% |
| Abastecimiento | 17,2% | 16,9% |
| Condiciones de obra | 16,9% | 16,5% |
| Productividad | 13,1% | 12,1% |
| Planificación | 11,2% | 10,8% |
| Ingeniería y diseño | 10,3% | 11,4% |
| Imprevistos | 6,2% | 6,0% |
| Calidad | 4,4% | 3,8% |

Edificación en altura vs industrial (p. 822, "Table 2" en el paper):

| Tipo | RFI HR | RFI IC | RII HR | RII IC |
|---|---|---|---|---|
| Mano de obra | 33% | 9% | 37% | 8% |
| Productividad | 17% | 9% | 16% | 8% |
| **Abastecimiento** | **14%** | **21%** | 13% | 20% |
| Planificación | 11% | 12% | 11% | 11% |
| Condiciones de obra | 11% | 22% | 11% | 23% |
| Calidad | 7% | 1% | 6% | 2% |
| Ingeniería y diseño | 3% | 17% | 4% | 19% |
| Imprevistos | 3% | 10% | 3% | 9% |

El "supply 14-21%" de la síntesis es, entonces, **14% en edificación en altura y 21% en industrial**. Para
nuestro caso (edificación) la cifra relevante es 14%, no 14-21%.

### 1.2 Responsables

Toda la muestra (p. 823): contratista principal 45%, subcontrato 29%, mandante 18%, terceros 8%.

Edificación en altura vs industrial (p. 823, "Table 4" en el paper), frecuencia / impacto:

| Responsable | HR RFI | HR RII | IC RFI | IC RII |
|---|---|---|---|---|
| Subcontrato | **55%** | 57% | 4% | 4% |
| Contratista principal | 41% | 39% | 50% | 51% |
| Mandante | 1% | 2% | 34% | 31% |
| Terceros | 3% | 3% | 12% | 15% |

### 1.3 Lo que la síntesis no debería inferir

- **Mano de obra (33%) y subcontrato (55%) son ejes distintos y el paper no los cruza.** Que ambos sean altos
  sugiere solapamiento, pero la proporción exacta no se puede sacar del paper. (Inferencia mía, no del paper: si
  se suman mano de obra 33%, productividad 17% y calidad 7% en HR dan 57%, parecido al 55% de subcontrato.
  Es coincidencia numérica hasta que alguien muestre la tabla cruzada.)
- El análisis de origen interno/externo usa una submuestra: la Tabla 8 (p. 824) cuenta 408+322 RNC en HR y
  95+79 en IC, es decir ~900, no 22.636, y la "Table 6" suma 252+201 (p. 823-824). El paper no explica la
  diferencia. Resultado: 58% interno en HR y 53% en IC (Tabla 7); la conclusión dice que "al menos la mitad"
  es evitable por el contratista y "casi 90%" con colaboración de mandante y subcontratos. El "2 de cada 3"
  del abstract viene de la suma de *tipos* potencialmente controlables (mano de obra, productividad,
  planificación, calidad, condiciones de obra = ~66%; 79% en HR), no de la clasificación de origen.
- "Subcontrato 55%" mide *quién registró la causa como responsable*. Un capataz que anota "subcontrato" no
  distingue inasistencia, atraso, cuadrilla corta o baja productividad.

## 2. Qué hay dentro del subcontrato: lo que sí se puede decir con datos chilenos

### 2.1 Sabbatino 2011, U. de Chile (memoria; guía Luis F. Alarcón) [LP]

"Directrices y recomendaciones para una buena implementación del sistema Last Planner en proyectos de edificación
en Chile". https://repositorio.uchile.cl/tesis/uchile/2011/cf-sabbatino_db/pdfAmont/cf-sabbatino_db.pdf
(leídos caps. 3-4, 6). 15 proyectos de la base IMPERA de GEPUC (11 edificación en altura y 4 en extensión),
251 períodos semanales; las CNC se extrajeron con el reporte "Distribución de CNC por función" (pp. 52-53).
Los porcentajes son la **participación de cada CNC dentro de las causas atribuidas a cada empresa de origen**
(promedio de proyectos), no sobre el total de CNC. Solo se muestran las 5 mayores.

**Origen: subcontrato** (15 proyectos; Tabla 4.4, p. 54):

| CNC | Incidencia |
|---|---|
| Falta de mano de obra | 38% |
| Falta de materiales | 18% |
| Mala estimación de rendimiento | 14% |
| Falta de cancha | 13% |
| Falta de prerrequisito | 9% |

Las 5 suman 92% (el texto dice que las 3 primeras son 70%, p. 56).

**Origen: constructora** (15 proyectos; Tabla 4.3, p. 53): falta de cancha 33%, mala estimación de rendimiento
20%, falta de materiales 11%, falta de mano de obra 10%, otros 8%.

**Origen: mandante** (9 proyectos con datos; Tabla 4.5, p. 55): cambios de proyecto 54%, diseño de proyecto 21%,
falta de cancha 13%, otros 11%, falta de prerrequisito 1%.

**Por etapa, períodos de avance deficiente, 11 obras de altura** (mediana / promedio / desv. est.; pp. 58-60):
- Fundaciones: mano de obra 13% / 23% / 32%; cancha 0 / 17%; materiales 0 / 16%; rendimiento 0 / 15%.
- Obra gruesa: mano de obra 20% / 18%; cancha 11% / 16%; mala estimación de rendimiento 0 / 23% (desv. 31%);
  prerrequisito 0 / 16% (desv. 25%).
- **Terminaciones: cancha 27% / 29% / 26%; mano de obra 23% / 32% / 29%; rendimiento 13% / 16%; materiales 5% / 8%.**

Lectura: en obra gruesa lo que más aparece es la mano de obra; en terminaciones domina la cancha. La
dispersión es enorme (muchas medianas en 0%), por lo que son órdenes de magnitud, no cifras de pitch.
Límites: 2011, muestra de 15 obras, taxonomía de IMPERA elegida por el usuario (los autores tuvieron que fusionar
"mala estimación de rendimiento" con "mala programación" y "diseño" con "indefinición", p. 58), y sin
distinguir si la "falta de mano de obra" es no llegó, llegó incompleta o se fue.

### 2.2 Andrade y Arrieta 2011, Revista de la Construcción 10(1): 36-52 [LC]

"Last planner en subcontrato de empresa constructora". https://www.redalyc.org/pdf/1276/127620972005.pdf
Un edificio en Chile, subcontrato de cerámicas y porcelanatos, 558 CNC de la obra al 14 de octubre.
- **Tabla 4 (hacia el final del artículo)**: "falla de subcontrato" = 373 CNC = **67% de las CNC de la obra**
  (361 de otros subcontratos, 12 del subcontrato capacitado). Es decir, en esta obra "subcontrato" es una
  categoría-cajón: el 67% no dice por qué falló. Falta de material 4%, falta de mano de obra 3%, cambio de
  proyecto 3%, otros 17%, problemas de pago 4%.
- El texto enumera la taxonomía que usaba la obra (Tabla 3): material (no llegó en fecha solicitada; llegó
  defectuoso; llegó pero no corresponde al especificado; mal estado; mal contabilizado; no se ha comprado; no se
  pidió con tiempo), mano de obra (**no llega / no hay / mala ejecución**), cambios de proyecto (arquitectura,
  cálculo, instalaciones), equipos/herramientas (no llega de proveedor).
- En el subcontrato capacitado, las CNC internas bajaron de 46% a 24% tras aplicar Last Planner. Desglose antes
  del sistema: falla del subcontrato 46%, cambios de proyecto 23%, otros 15%, material 12%, pago 2%. Con todo el
  período: material 52%, falla del subcontrato 24%, cambios de proyecto 12%, otros 8%, rendimiento y pago 2%
  cada uno. Solo después del sistema: material 96% y rendimiento 4%. El 85% de las CNC de material de la obra
  correspondían a este subcontrato (17 de 20).
- Una sola obra y un solo subcontrato; sirve como ilustración de cómo se vería el desglose, no como estadística.

### 2.3 UCSC, Simposio de Habilitación Profesional 2017 [LC]

https://tesis.ucsc.cl/bitstreams/4714cd13-f1a1-4872-a798-c728f3562699/download (Edificio SERVIU-SEREMI, Concepción).
PAC (equivalente de PPC) del subcontrato de porcelanato: 41% en las 3 primeras semanas, y las CNC "se debieron
exclusivamente a la falta de prerrequisitos, de origen externo al subcontrato". Semanas 5-8 a nivel de obra:
PAC 87%, CNC por cambio de prioridades, subcontrato, diseño, mandante y prerrequisito; 31,2% internas y 68,9%
externas. Restricciones de la obra: 80% resueltas y el 20% restante eran de diseño (origen externo). Tres a ocho
semanas, una obra.

### 2.4 Cases Company 2015, UPV (máster; obra residencial en Santiago) [LP]

https://riunet.upv.es/server/api/core/bitstreams/e7d9bf8b-a75c-43b8-9e27-fc1cda8361cc/content (cap. 7-8,
pp. 78-79 y 92-94). Proyecto: 2 edificios (2 subterráneos + 3 pisos) y 8 casas. PPC promedio 62% en el primer
período y 52% en el segundo (p. 78).
- CNC por origen: **tareas precedentes 30%**, mano de obra del subcontrato 16%, imprevistos 13%, reprogramación
  12%, mano de obra propia 9%, materiales 9%, maquinaria 6%; coordinación, diseño, seguridad, calidad y
  herramientas casi nulos (p. 78-79).
- Restricciones por origen: mano de obra 42%, tareas precedentes 24%, materiales 15%, maquinaria 12% (p. 79).
- El autor interpreta que el 42% de restricciones por mano de obra vs 25% de CNC por mano de obra refleja "alta
  variabilidad de asistencia laboral" y que la variabilidad es "el doble" en subcontratos que en mano de obra
  propia, por lo que "los subcontratos tienen una baja fiabilidad" (p. 93). Es interpretación del autor, no
  medición de ausentismo.
- Un caso con otra pista: retraso del hormigón premezclado fuera de horario obligaba a reprogramar, y la bomba
  compartida entre sectores amplificaba el atraso (p. 93-94). Es de las pocas descripciones de la cadena
  "hormigón tarde -> reprogramación -> descoordinación de la bomba".

### 2.5 Perú, UCSM 2019 (tesis, edificio multifamiliar de gran altura en Lima) [LP]

https://repositorio.ucsm.edu.pe/server/api/core/bitstreams/fa8e7847-9598-4efa-90af-9675eaef60ec/content
(Tablas 52-53, pp. 120-121). Semanas 5 a 20, 103 CNC contadas en la tabla: subcontratas 54 (**52%**),
programación 29 (28%), logística 13 (13%), administrativos 4 (4%), externos 2 (2%), ejecución 1 (1%). La
conclusión de la tesis escribe "55%" y "33 causas" (p. 143), lo que no cuadra con la tabla: usar la tabla. Una
obra, 16 semanas. Consistente en dirección con Lagos y Alarcón (el subcontrato es más de la mitad).
La categoría "subcontratas" incluye "falla en la entrega de algún recurso subcontratado o atraso por no
cumplimiento de alguna labor" (catálogo, Tabla 40), sin desglose.

### 2.6 Brasil, Bortolazza y Formoso 2006 (IGLC14, Santiago) [LP]

"A Quantitative Analysis of Data Collected from the Last Planner System in Brazil", https://iglc.net/papers/Details/415
(Tabla 4, p. 632). 105 obras, causas de no cumplimiento de paquetes de trabajo:

| Causa | Todas | Residencial y comercial |
|---|---|---|
| Mano de obra | 34,8% | 40,7% |
| Planificación | 30,3% | 33,1% |
| Clima | 14,2% | 9,5% |
| Materiales | 5,8% | 7,9% |
| Clientes | 4,1% | 0,2% |
| Proveedores | 4,7% | 4,9% |
| Equipos | 3,4% | 1,7% |
| Diseño | 2,8% | 2,0% |

Datos 1990s-2005. Sirve para triangular: mano de obra y planificación son ~65-75% de las CNC en edificios
residenciales y comerciales, y materiales es solo 6-8%. Lagos y Alarcón (HR Chile) da abastecimiento 14%, más
del doble que Brasil, pero la clasificación no es la misma ("abastecimiento" puede incluir equipo y servicios).
El mismo paper de Lagos 2021 cita a Formoso y Moura (2009): 81% de las CNC en 69 obras brasileñas eran
causas internas controlables [R, no abierto].

## 3. Abastecimiento: qué se sabe y qué no

- Cifra: 14% de las CNC en edificación en altura y 21% en industrial (Lagos y Alarcón 2021, p. 822) [LC].
  Impacto (RII) 13% y 20%, o sea, el atraso por CNC de abastecimiento no es más largo que el de las demás.
- Sabbatino: "falta de materiales" es 11% de las CNC de la constructora y 18% de las del subcontrato; en
  terminaciones, materiales es la 4a causa (mediana 5%, promedio 8%), no la primera [LC].
- Cases 2015: materiales 9% de las CNC y 15% de las restricciones; maquinaria 6% y 12%. La diferencia entre
  restricciones y CNC sugiere que muchas restricciones de materiales se liberan a tiempo o se absorben, pero
  es una sola obra [LP].
- Bellaver et al. 2022 (Brasil): 55% de las restricciones son de materiales, 15% equipos y herramientas, 14% mano
  de obra; el paquete de moldaje es el 21% de todas las restricciones [LC, p. 758]. **Lo notable: en
  restricciones (lo que se ve antes de la semana) domina el material; en CNC (lo que falla en la semana) dominan
  mano de obra y prerrequisito.** Es consistente con la hipótesis de que el material es lo que más se
  *identifica*, y lo que más se *libera*, antes de la semana, mientras que la mano de obra y el prerrequisito se
  descubren tarde. Esto es una hipótesis para validar, no un resultado.
- No hallé ningún estudio chileno de edificación con la frecuencia de los subtipos de material (no llegó /
  defectuoso / no corresponde / no se pidió a tiempo / mal cubicado). Para el pitch, la cifra de pedidos
  incompletos de iConstruye (7% a 14%) de la síntesis sigue siendo de prensa [P] y no la pude contrastar acá.
- Retrabajo y pérdidas de material, de la nota B del 18 dic, siguen siendo [R].

## 4. Prerrequisitos y cancha

- Taxonomía IMPERA: "falta de cancha" (el frente o espacio no está disponible) y "falta de prerrequisito" (la
  tarea previa no terminó) son causas separadas (Sabbatino, p. 57; UACh 2009 las lista como "actividad
  predecesora no terminó a tiempo").
- Cifras: terminaciones, cancha 27-29% (Sabbatino, Tabla 4.8); obra gruesa, prerrequisito promedio 16% con
  mediana 0% (Tabla 4.7); subcontrato: cancha 13% + prerrequisito 9% = 22% (Tabla 4.4); constructora: cancha
  33% (Tabla 4.3); Cases 2015: tareas precedentes 30% de las CNC y 24% de las restricciones; UCSC: 100% de las
  CNC de las 3 primeras semanas.
- El CDT (2013) clasifica "faltas de cancha, trabajos rehechos, cambios de frente y falta de asignación de
  tareas" como el grueso de los problemas de coordinación interna, la principal causa de tiempo perdido en
  edificación en altura; más de 80% de las causas son evitables. Eso está en la tesis USM de Ipsum
  (leída, pp. 34-35) como cita al informe CDT 2013 [R]. Las barras con los porcentajes están en gráficos
  (Gráfica 9-12) que el texto no entrega. Una búsqueda devolvió "coordinación interna 36%, metodología de
  trabajo 23%, abastecimiento 11%" atribuido a CDT en otra tesis [NV: no pude abrir esa tesis ni el informe, que
  `cdt.cl/download/132812` devuelve 404].

## 5. Restricciones: seguimiento, responsables, tiempos

### 5.1 Cómo se rastrean hoy (lo que muestran las fuentes)

- **Definición del indicador.** PCR (porcentaje de cumplimiento de restricciones) = (A + B) / C, con A =
  restricciones liberadas en el período cuya fecha comprometida cae en el período, B = comprometidas en el
  período pero liberadas antes, C = total comprometidas en el período (Sabbatino, p. 50 [LC]). Es decir, **PCR
  mide justamente "liberadas a tiempo o antes"**, y es el único dato chileno publicado de liberación a tiempo.
- Registro: IMPERA (PUC) y Proplanner (Ipsum) asignan restricciones y CNC a cada tarea, con responsable
  y fecha comprometida. En la tesis USM de Ipsum se describe que el análisis semanal de restricciones y CNC de
  una obra ("Marina Sporting", Ingevec) **no se alimentaba desde la plataforma**: los avances se llenaban en
  planillas y luego se traspasaban, la app móvil no admite avance parcial, y las analíticas "no son
  representativas" por mala actualización [LP, pp. 76-77]. Un solo caso, pero ilustra que el registro depende del
  ingreso manual.
- **Responsables.** Las guías y tesis revisadas piden asignar a cada restricción un responsable y una fecha
  comprometida (Sabbatino cap. 3 y 6; Andrade y Arrieta usaban una planilla con responsable y seguimiento). No
  encontré medición de quién libera qué (obra, oficina técnica, compras, mandante, subcontrato).
- **Horizonte.** Lookahead de 4 a 8 semanas en las obras chilenas revisadas (Andrade y Arrieta usaron 4 semanas;
  UPV/Cases cita 4 a 8). Lagos et al. 2024 señalan que el horizonte "citado" de 4 a 6 semanas puede ser mayor
  para materiales complejos [LC].
- **Adopción.** Las implementaciones parciales suelen concentrarse en el plan semanal y el PPC y saltan el análisis de
  restricciones y el uso de las CNC como insumo para acciones (Lagos y Alarcón 2021, pp. 819-820; Lagos et al. 2024,
  p. 366) [LC].

### 5.2 Tiempos de liberación y % a tiempo (todo lo medido que encontré)

| Dato | Muestra | Fuente | Lectura |
|---|---|---|---|
| Restricciones se identifican en promedio **10 días corridos antes** de la ejecución; toma **16 días** liberarlas | 69 obras Chile y Colombia; >24.000 restricciones; 3.700 semanas | Lagos y Alarcón 2021a (JME 37(5), 04021046, DOI 10.1061/(ASCE)ME.1943-5479.0000942), citado en Lagos et al. 2024, p. 367 [R sobre el primero; LC sobre el citante] | Si identificar es 10 días antes y liberar toma 16, el promedio llega **6 días tarde**. Es una resta mía de dos promedios, no un dato del paper |
| **>70%** de las restricciones se identifican con menos de 2 semanas de anticipación | 71 obras de altura, Chile | Pérez, Lagos y Alarcón 2022 (JCEM 148(1), DOI 10.1061/(ASCE)CO.1943-7862.0002209), citado en Lagos et al. 2024, p. 366 [R] | |
| Tiempo de liberación de las obras exitosas es **48% menor** que el de las que no cumplieron el plazo (aprox. 11,8 vs 22,7 días: [NV], cifras que vi en un resumen de búsqueda, consistentes con el 48%) | 71 obras de altura | mismo paper | |
| Obras exitosas vs fallidas: 47% de diferencia en eficiencia de remoción y 42% en eficiencia de planificación de restricciones; sube más de 150% al excluir las intermedias | 69 obras (37 exitosas, 32 fallidas) | Lagos y Alarcón 2021a vía Lagos et al. 2024, p. 367 [R] | |
| PCR promedio **59,9%** (obras exitosas) vs **67,8%** (menos exitosas), diferencia no significativa | 23 obras industriales | Lagos et al. 2020, IGLC28, Tabla 4, p. 247 [LC] | El PCR por sí solo no discrimina; lo que sí discrimina es cuántas restricciones por tarea se manejan (8,4 vs 4,1 por 100 tareas por semana) |
| Mediana de PCR **50%** en períodos de avance deficiente y **71%** en eficientes | 15 obras, 251 períodos | Sabbatino 2011, Tabla 4.2, p. 50 [LC] | Aprox. 1 de cada 2 restricciones comprometidas no se liberan a tiempo en los períodos malos |
| **56%** (abstract y resultados) o **65%** (conclusión) de las restricciones no se liberan a tiempo; atraso promedio **20 días** | 162 obras de una constructora grande de Brasil; 2.363 acciones en un mes; primeras 25 semanas de 2022; datos preliminares | Bellaver et al. 2022, IGLC30, pp. 750-761, esp. 758-759 [LC] | El 65% = 23% con acciones atrasadas + 42% completadas tarde; el 56% parece error de tipeo o definición distinta. Reportar "56-65%" |
| 55% de las restricciones se liberan después de lo requerido | Brasil | Bellaver vía Lagos et al. 2024, p. 366 [LC] | Mismo estudio |
| Solo un tercio de las restricciones tenía fecha de liberación comprometida (versión 2 de la herramienta) | 92 obras Brasil | Bellaver vía Lagos et al. 2024, p. 366-367 [LC] | |
| 80% de las restricciones resueltas, 20% pendientes por diseño (externas) | 1 obra, 3 semanas | UCSC 2017, gráfico 4 [LC] | Anécdota |
| 344 restricciones por obra (rango 68 a 1.272), 11 por semana, y 175 CNC por obra (7 por semana) | 23 obras industriales | Lagos et al. 2020, p. 244 [LC] | **No son edificación** |

Quién libera: no hay medición publicada de responsable ni de tiempo por responsable. En Brasil (Bellaver) las
restricciones de seguridad laboral causan los atrasos más largos (17 días), pero el paper no desglosa por
responsable y su dato no cuadra del todo con el promedio de 20 días [LC; interpretar con cautela].

### 5.3 Qué aporta cada nota a la pregunta "qué hace el agente"

- Con esos números, la ventana de oportunidad es concreta: la restricción típica se identifica ~10 días antes y se
  libera ~16 días después, o sea con ~6 días de atraso, y entre ~50 y ~65% de las restricciones comprometidas
  llegan tarde según qué fuente (Brasil, Chile 2011). Eso se parece más a un problema de seguimiento y persecución
  que de identificación.
- La taxonomía de restricciones que usa IMPERA en 2024 (Lagos et al., Figura 1, p. 370) es: materiales, mano de
  obra, equipos, herramientas, condiciones e información, con 16 subcategorías (aparecen en la figura:
  procurement, supply, securing, coordination, load-balancing, maintenance, availability, site preparation,
  prior work, quality check, specifications, inspection; el mapeo a cada categoría no es legible en el texto
  extraído). Sirve de esqueleto para el modelo de datos del agente. No hay porcentajes.
- Datos de IMPERA que sí existen pero no están en abierto: 30 obras de altura (muestra de 110), 1.000 tareas,
  3.300 restricciones, 4.100 CNC prevenibles (Lagos et al. 2024, p. 369-370); y las 22.636 CNC con descripción de
  texto libre. Lo más directo para obtener el desglose es pedírselo a GEPUC (Alarcón) o a Lagos.

## 6. Qué no pude abrir y cuál es el hueco real

- **Acceso restringido o bloqueado por protección anti-bot** (no intenté eludirla): Lagos y Alarcón 2021a (JME,
  ASCE); Pérez et al. 2022 (JCEM, solo abstract); repositorio.uchile.cl (González 2012, Cisterna, Letelier,
  gestión de bodega, Acevedo); tesis.pucp.edu.pe (tesis de vivienda multifamiliar con PPC 84,62% y "problemas con
  subcontratas" como principal causa, solo por snippet de búsqueda [R]); repositorio.uc.cl; core.ac.uk;
  scielo.cl (el texto de Andrade y Arrieta se leyó por Redalyc); ResearchGate; informe CDT 2013.
- **No encontré** la tesis doctoral de Camilo Lagos en acceso abierto.
- **Colombia:** Herrera y Reyes (Ingenium 18(35), 2017, pp. 91-104; en realidad es una obra chilena de ~10.000 m2,
  autores de la PUCV; el pareto está en la Figura 4 como imagen sin cifras) [LP]: las 3 causas principales, que
  suman cerca de 80%, son mala estimación del rendimiento, falta de mano de obra y falta de material y equipos.
  El estudio de Lagos y Alarcón 2021a incluye obras colombianas pero no pude abrirlo. No hallé desglose de CNC de
  edificación colombiana con cifras.
- **Perú:** UCSM 2019 (sección 2.5). No hay estudio con muestra grande abierto que haya aparecido.
- **Hueco central para la entrevista o para GEPUC:** dentro de "falla del subcontrato", la fracción que es
  (a) no llegó, (b) llegó incompleto, (c) llegó tarde, (d) rendimiento menor al comprometido. Las 5 mayores CNC
  de Sabbatino sugieren que (b) mano de obra insuficiente es lo más grande (38%), pero eso mezcla a)+b)+c).

## 7. Fuentes (URL y dónde está el número)

| Fuente | URL | Estado | Dónde |
|---|---|---|---|
| Lagos y Alarcón 2021, IGLC29 | https://iglc.net/papers/details/1938/pdf (DOI 10.24928/2021/0210) | LC | Tablas pp. 822-824 |
| Lagos, Alarcón, Basoalto y del Río 2020, IGLC28 | https://iglc.net/papers/details/1815/pdf (DOI 10.24928/2020/0090) | LC | pp. 244-247 |
| Lagos y Alarcón 2020, IGLC28, PPC | https://iglc.net/papers/details/1788/pdf (DOI 10.24928/2020/0052) | LP (grep) | Tabla de PPC y RNC por grupo |
| Lagos, Herrera, Mac Cawley y Alarcón 2024, IGLC32 | https://iglcstorage.blob.core.windows.net/papers/attachment-454f13cc-060a-440b-8b42-df0779d5d422.pdf (DOI 10.24928/2024/0155) | LC | pp. 365-370 |
| Lagos, Herrera, Muñoz y Alarcón 2022, IGLC30 | https://iglc.net/papers/details/1958/pdf | LP | Proyecto A: sobreestimación de productividad 32% y cambios de información 19%; proyecto B: cambio de prioridades 41% y clima 11% |
| Lagos y Alarcón 2021a, JME | https://structurae.net/en/literature/journal-article/assessing-the-relationship-between-constraint-management-and-schedule-performance-in-chilean-and-colombian-construction-projects (DOI 10.1061/(ASCE)ME.1943-5479.0000942) | R | abstract |
| Pérez, Lagos y Alarcón 2022, JCEM | https://structurae.net/en/literature/journal-article/key-last-planner-system-metrics-to-assess-project-performance-in-high-rise-building-and-industrial-construction-projects | R | abstract |
| Bellaver et al. 2022, IGLC30 | https://iglc.net/papers/details/2004/pdf (DOI 10.24928/2022/0186) | LC | pp. 757-759 |
| Bortolazza y Formoso 2006, IGLC14 | https://iglc.net/papers/details/415/pdf | LP | Tabla 4, p. 632 |
| Sabbatino 2011, U. de Chile | https://repositorio.uchile.cl/tesis/uchile/2011/cf-sabbatino_db/pdfAmont/cf-sabbatino_db.pdf | LP | Tablas 4.2-4.8, pp. 50-60 |
| Andrade y Arrieta 2011, Rev. Construcción | https://www.redalyc.org/pdf/1276/127620972005.pdf | LC | Tablas 3-4, gráficos 8-14 |
| UCSC 2017 | https://tesis.ucsc.cl/bitstreams/4714cd13-f1a1-4872-a798-c728f3562699/download | LC | gráficos 4, 24 |
| Cases 2015, UPV | https://riunet.upv.es/server/api/core/bitstreams/e7d9bf8b-a75c-43b8-9e27-fc1cda8361cc/content | LP | pp. 78-79, 92-94 |
| UACh 2009 (taxonomía de CNC) | http://cybertesis.uach.cl/tesis/uach/2009/bmfcib2751i/doc/bmfcib2751i.pdf | LP | Figura 4.15, p. 76 |
| Herrera y Reyes 2017, Ingenium | https://dialnet.unirioja.es/descarga/articulo/6089823.pdf | LP | Figura 4, p. 99 |
| UCSM 2019, Lima | https://repositorio.ucsm.edu.pe/server/api/core/bitstreams/fa8e7847-9598-4efa-90af-9675eaef60ec/content | LP | Tablas 52-53, pp. 120-121 |
| USM, análisis con Ipsum | https://repositorio.usm.cl/bitstreams/61be8ee8-7610-41c7-8927-65957edce54a/download | LP | pp. 34-35, 76-77 |
