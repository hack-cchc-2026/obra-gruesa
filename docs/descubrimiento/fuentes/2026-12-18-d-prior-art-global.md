# Ángulo D: estado del arte global, evidencia revisada por pares y código abierto

Fecha: 18 dic 2026. Alcance: dolores de obra para el Track 2 (brief: `2026-12-18-brief-busqueda-dolores-track-2.md`).
Separo **dolor** de **solución**. Cada cifra lleva URL; las que no tienen fuente primaria van marcadas **[NO VERIFICADA]**.
Límites honestos: varias búsquedas devolvieron solo abstracts; no pude leer los PDFs completos de la mayoría de los papers, así que no reproduzco porcentajes que no vi. No encontré hilos de r/ConstructionManagers ni de contractortalk (la búsqueda no los indexó); lo dicho de "quejas de usuarios" es limitado.

---

## 1. Verificación de la cifra "44% de entregas tarde/incompletas/defectuosas"

- **No es de Procore.** La página de Procore que se cita en la búsqueda (https://procore.com/jobsite/overcoming-the-big-3-excuses-for-bad-quality) no contiene el 44% al leerla directamente (WebFetch). Un buscador la atribuyó a Procore citando un estudio de Chalmers, pero no pude confirmar esa atribución en la página.
- **Fuente primaria hallada (leí el PDF):** Darvik y Larsson (2010), *The Impact of Material Delivery Deviations on Costs and Performance in Construction Projects*, **tesis de magíster**, Chalmers University of Technology, Göteborg. Medición en **3 proyectos residenciales de Skanska Suecia, 5 categorías de material, 198 entregas: 44% tuvo al menos una desviación** (atraso, calidad, cantidad, producto, embalaje). La causa más común fue **falla de comunicación** entre obra, compras y proveedor. En un proyecto los costos adicionales fueron **10,1% de lo facturado** del material medido (cota inferior, sin costos ocultos). Las desviaciones rara vez se reportan y el proveedor no sufre consecuencias. https://odr.chalmers.se/server/api/core/bitstreams/1af23ef9-0da8-43ad-81a7-bc398ab5f1c9/content
- **Veredicto:** cifra real pero **n pequeño, 3 obras suecas, tesis de 2010, no revisada por pares**. Úsese como "un estudio medido encontró 44%", no como estadística de la industria.
- **Corroboración más fuerte:** Thunberg y Persson (2014), *Using the SCOR model's performance measurements to improve construction logistics*, **Production Planning & Control** 25(13-14), 1065-1078: solo **38%** de las entregas en una obra sueca llegaron según lo acordado (citado de segunda mano en tesis de Chalmers; no leí el paper original). Un informe de Chalmers 2022 repite "menos de 40% llega a tiempo, en cantidad correcta, sin daño y en el lugar correcto". Fuentes: https://odr.chalmers.se/bitstreams/4e73b23c-e6cb-4875-b041-cabc9b50e437/download y https://odr.chalmers.se/server/api/core/bitstreams/35e73f6f-7954-42eb-92c1-32cd715fc5ef/content
- Otra cifra de entorno: 91% de los registros de entrega y retiro de residuos no cumplen estándar de calidad, de Qflow (UK, >1 millón de registros; vendor): https://www.building.co.uk/buildings-design-and-specification/two-thirds-of-construction-material-and-waste-data-unusable-report-warns/5136271.article. Es calidad del dato, no de la entrega.

---

## 2. Evidencia de tamaño del dolor (papers y estudios)

| Tema | Cifra | Venue / fuente | Calidad |
|---|---|---|---|
| Last Planner, Chile: PPC y desempeño | 25 proyectos chilenos: los exitosos tienen PPC significativamente mayor desde temprano, menos variabilidad y menos causas de no cumplimiento (CNC) por semana | Lagos y Alarcón, **IGLC 28 (2020)**: https://iglc.net/papers/ExportBibtex/1788 | Par revisado, abstract leído |
| CNC en Chile | 23 proyectos industriales; las métricas de CNC (índice de importancia relativa, % de CNC internas, % causadas por el contratista principal) difieren significativamente entre proyectos exitosos y no; el abstract no da porcentajes | Lagos, Alarcón, Basoalto, del Río, **IGLC 28 (2020)**, pp. 241-252: https://www.ing.uc.cl/publicaciones/using-reasons-for-non-compliance-to-assess-project-performance-in-the-last-planner-system/ | Par revisado |
| PPC por grupo | PPC promedio ~68,5% en proyectos que terminaron tarde vs ~83% en los que terminaron a tiempo; >800 semanas y >4.000 CNC | Presentación PUC Lagos y Alarcón 2020: https://educacionprofesional.ing.uc.cl/app/uploads/2025/08/Masterclass-Diplomado-Lean-PM-LFA.pdf | Diapositiva; **[NO VERIFICADA]** contra el paper |
| LPS en Irlanda por especialidad | M&E logra PPC mayor que cimientos/estructura y salas limpias; falta tiempo de gestión de las especialidades y falta un responsable dedicado de Last Planner; piden más estudios de CNC multi-proyecto | Power y Taylor (2019), **Lean Construction Journal**, pp. 131-146: https://leanconstruction.org/lean-construction-journal/doi-info-2019-131-146/ | Par revisado; el resumen de CNC viene de una presentación, no del paper |
| Pronóstico de PPC | Las CNC clave mejoran la predicción; sugieren ≥18 semanas de datos | Nguyen, Yeoh, Angelia (2023), **J. Construction Engineering and Management** | Par revisado; abstract (vía https://bvbvf1.bib-bvb.de/vufind/PrimoRecord/cdi_proquest_journals_2799097236) |
| Retrabajo (rango) | Entre <1% y >12% del costo según definición: 12,4% (AGC, 9 proyectos industriales), 3,15% y 2,40% (dos casos australianos), 6,4% (directo+indirecto, 161 proyectos australianos), 0,39% (19.605 eventos en 346 proyectos, Curtin) | Resumen y fuentes: https://espace.curtin.edu.au/bitstream/handle/20.500.11937/72898/73141.pdf?sequence=3 y https://repository.hku.hk/bitstreams/10722/146192/2/Content.pdf | Mixta. Love (2002) JCEM: retrabajo = 52% del crecimiento de costo (abstract); el 6,4% es de Love y Edwards (2005), *Civil Eng. and Environmental Systems*, no de JCEM. El 5,6% indirecto **[NO VERIFICADA]** |
| Retrabajo en Chile | 5,5% del costo de la etapa de túneles en los piques de Línea 3 de Metro (un caso) | Tesis U. de Chile: https://repositorio.uchile.cl/handle/2250/137065 | Un caso |
| Defectos y su costo | 7 obras suecas, 2.879 defectos; costo = **4,4% del costo de producción**, corregirlos = **7% del tiempo de trabajo**; tipos comunes: falta de diseño coordinado, errores de planificación de producción, mano de obra, **entregas tardías** | Josephson (Chalmers): https://research.chalmers.se/en/publication/201455 | Informe/paper de 1998, abstract |
| Desconexión y retrabajo | ~600 encuestados: 14+ h/semana por miembro del equipo en conflictos, retrabajo y otros; 48% del retrabajo en EE.UU. por mala data y comunicación (USD 31,3 mil M); 5,5 h/sem buscando información (dato de un resumen de Plexa) | FMI y PlanGrid, *Construction Disconnected* (2018): https://www.autodesk.com/blogs/construction/construction-disconnected-fmi-report/ | Encuesta de proveedor (PlanGrid, hoy Autodesk); no es paper |
| Desperdicio en MEP | Cascos con cámara, 15 trabajadores y capataces, 4 proyectos, 411 h de video; las perturbaciones de largo plazo (área de trabajo no lista) causan desperdicio por **búsqueda de materiales y coordinación**; no vi los porcentajes | Görsch, Seppänen, Peltokorpi, Lavikka (2024), **J. Construction Engineering and Management** 150(9), 04024108: https://ascelibrary.com/doi/10.1061/JCEMD4.COENG-14204 | Par revisado, solo abstract |
| Trabajo directo | 35-45% del tiempo del oficio en trabajo directo; solo ~10% de las actividades de campo agregan valor | CII vía United Rentals: https://es.unitedrentals.com/project-uptime/expertise/boost-productivity-activity-analysis y https://www.construction-institute.org/lean-principles-in-construction | Secundaria; cifra de 10% **[NO VERIFICADA]** en origen |
| Tiempo buscando/moviendo materiales | ~15% de la jornada (Sezer et al.) | Citado en tesis Chalmers 2023: https://odr.chalmers.se/server/api/core/bitstreams/35e73f6f-7954-42eb-92c1-32cd715fc5ef/content | Segunda mano; **[NO VERIFICADA]** |
| Calor | Pérdida de productividad 29-41% en obras de Taipei con sensores portátiles (Nature Cities); metaanálisis: ~60% de los trabajadores expuestos pierde productividad, más allá de WBGT 28 °C; ~0,57% menos por cada +1 °C WBGT (Beijing) | https://hsph.harvard.edu/environmental-health/news/heat-stress-impacts-workers-and-the-bottom-line/ y https://link.springer.com/article/10.1186/s12889-024-20744-x (BMC Public Health 2024) | Par revisado; ojo, Taipei y Beijing no son clima de Chile |
| Ausentismo | Es la mayor amenaza al plazo según un paper de simulación; ausentismo promedio 9,13% con pérdida de productividad (electricidad) | Archives of Civil Engineering 2022: https://doaj.org/article/9bce0abab23e498495bb9c4a08646f99; 9,13% **[NO VERIFICADA]** | Ausentismo de obreros, **no es lo mismo que subcontrato que no llega** |
| Robos | Equipo robado en EE.UU. entre USD 300 M y 1.000 M al año (NER), promedio USD 30.000 por hecho; excluye herramientas y materiales; subregistro | https://www.constructconnect.com/blog/operating-insights/high-cost-construction-equipment-theft/ y https://www.deepsentinel.com/blogs/construction-site-theft-by-the-numbers/ | Blogs de proveedores de seguridad; **[NO VERIFICADA]** como estadística primaria. Sin evidencia hallada sobre robo interno |
| Juntas frías | El intervalo de colada es causa principal; hay sistemas de alerta que siguen producción, transporte y vaciado | Buildings (MDPI) 2025: https://www.mdpi.com/2075-5309/15/17/3096/html | Par revisado. No hallé estudio que cuantifique espera de camión y juntas frías |
| Reportes diarios | ">1 h por día" (Raken), "5-8 h/semana por capataz" (Rhumbix), "4,2-7,1 h/semana" (modelado por blog) | https://www.rhumbix.com/blog/why-your-best-field-foremen-are-spending-6-hours-a-week-on-paperwork-and-what-its-costing-you | Todas de proveedores; **[NO VERIFICADA]**, no hay medición independiente |

**Lectura:** hay buena evidencia de que el incumplimiento semanal (PPC), la falta de materiales/información y el retrabajo cuestan, y la mejor evidencia local es del grupo de Alarcón (PUC). Faltan estudios que midan inasistencia de subcontratos, reportes diarios y robo interno.

---

## 3. Productos y prior art

Formato: dolor que dicen atacar / rol / costo y despliegue / requisitos / límites. Casi todo es material del proveedor.

### Monitoreo de avance (el espacio de la idea del video diario)
- **Buildots** (Israel). Dolor: atrasos y falta de visibilidad del avance real. Rol: gerencia de proyecto/planificación, jefes de obra. Cámara 360 en casco + modelo BIM + programa; contratos anuales, sin precio público. Resultados propios (sin línea base): Intel 4,3% menos retrabajo y ~4 semanas evitadas por planta; NCC Finlandia x2,3 tareas a tiempo (PPC) y -70% reporte manual; VINCI -66% tiempo de captura manual; "hasta 50% menos atrasos" (marketing). Límites: costo puede superar el valor en obras chicas/simples (reseña de terceros); en G2 solo 2 reseñas, 3,5/5. https://buildots.com/case-studies/ncc-partners-with-buildots/ , https://buildots.com/case-study/intel-partners-with-buildots/ , https://www.g2.com/products/buildots-buildots/reviews
- **OpenSpace + Disperse** (Disperse adquirida en 2025). Captura 360 en caminata + análisis de IA y verificación humana; se integra con P6, MS Project, Asta, Excel. Se vende como complemento a la suscripción de captura; sin precio público. Comparaciones sugieren que es más documentación que métricas (la fuente es de Doxel, parcial). https://www.openspace.ai/?p=10674 , https://doxel.ai/?p=2833
- **Doxel** (LiDAR + robots/captura, seguimiento de ~80 etapas según su web). Sin precio; orientado a grandes proyectos. https://spectrum.ieee.org/doxel-ai-startup-using-lidar-equipped-robots-on-construction-sites
- **Dusty Robotics / Avvir / Touchplan / Outbuild**: no obtuve datos verificados (la búsqueda no los devolvió). **[PENDIENTE]**
- **Brecha común (inferida):** todos suponen BIM o programa digital limpio, ofertas para obras grandes y contratos anuales. Una obra mediana chilena con Gantt en Excel/MS Project y sin BIM queda poco cubierta. Es inferencia mía, no hallazgo citado.

### Gestión de obra generalista
- **Procore**: sin precio público, contratos anuales por volumen de construcción; referencia de Capterra desde USD 10 mil/año; críticas por precio y por la dificultad de integraciones (fuentes de competidores). https://www.capterra.com/p/56250/Procore/pricing/ , https://www.fieldwire.com/blog/procore-competitors/
- **Fieldwire**: declara ahorro de hasta 7,5 h/semana en reportes diarios (proveedor).

### Materiales
- **Kojo** (San Francisco): dolor = sobrecostos y mala gestión de materiales; dice que los supervisores gastan 38% menos tiempo en materiales (proveedor). Serie C de USD 39 M y extensión de USD 10 M de Wesco (2025); capa de IA para compras y pedidos. https://www.digitalcommerce360.com/2025/09/17/wesco-invests-kojo-ai-procurement-tools-construction/ , https://prnewswire.com/news-releases/kojo-raises-39-million-series-c-to-accelerate-modernizing-the-construction-industry-301624113.html
- **Qflow (UK) y Comstruct**: competidores de Kojo, logística de entregas y compras. https://techcrunch.com/2025/02/06/comstruct-a-platform-to-digitize-the-construction-industry-raises-135-million/

### Calor
- **Kenzen** (sensor en brazo, app y panel para supervisor): piloto de Garney Construction en 12 obras con unos cientos de trabajadores. No hallé validación revisada por pares de Kenzen; SlateSafety solo aparece como figura de comparación con termómetro rectal en un artículo de AIHA. Una revisión de alcance (2025) dice que el conocimiento práctico para integrar wearables es limitado. Sin precio por trabajador publicado. https://www.enr.com/articles/50929-wearable-biometric-sensor-brings-better-data-on-heat-related-illness-in-construction , https://publications.aiha.org/202304-wearable-sensors-heat , https://pmc.ncbi.nlm.nih.gov/articles/PMC12372262/

### Hormigón
- **Giatec (sensores de madurez)**: ataca la espera de ensayos de probetas (caso en Boston: tensado de losa dentro de 1 h de alcanzar resistencia vs mínimo 24 h). Es cuándo desmoldar/tensar, **no** juntas frías por camiones tardíos. Datos de proveedor. https://www.giatecscientific.com/education/how-concrete-cylinder-testing-is-delaying-your-project-timeline/ . Converge: sin información hallada.

### Robo y control de acceso
- Predominan cámaras con monitoreo remoto (Deep Sentinel, Pro-Vigil, Abax con rastreo de activos); casi todos enfocados en robo externo de equipo pesado. No hallé productos de control de acceso por especialidad con RFID dentro de obra ni evidencia de robo interno. https://www.deepsentinel.com/blogs/construction-site-theft-by-the-numbers/

### Agentes de IA para operación de obra (LinkedIn 2024-2026)
- No logré identificar startups verificables con las búsquedas hechas; solo Kojo menciona "agentes de IA" en compras. **[PENDIENTE]**; conviene una búsqueda dedicada.

---

## 4. GitHub (código abierto), consultado con `gh search repos`

Ecosistema **muy delgado**; casi nada de producción.

| Repo | Estrellas | Último push | Qué es |
|---|---|---|---|
| tu-darmstadt-ros-pkg/3d_coverage_path_planning | 26 | 2023-06 | Planificación de ruta de robot para monitoreo de avance (paper IEEE SSRR 2022), no es de uso directo |
| coolwolf5414-4x3t1/construction-progress-report | 18 | 2026-07 | Sin descripción |
| terrsoshi/construction-progress-monitoring-image-processing | 10 | 2021-07 | Procesamiento de imágenes, inactivo |
| jeffersonbim/lean-planning-mcp | 11 | 2026-07 | Servidor MCP que lee MS Project, P6 y Synchro y agrega capas AWP y Last Planner (49 herramientas). El más cercano a la idea de agente de restricciones |
| BIM-and-Automation-Laboratory/IBSConstructionManagementProgressTracker | 5 | 2022-03 | Seguimiento web con bitácora y gráficos |
| bicalhobim/ifc-coral | 1 | 2026-11 | Laboratorio didáctico de IFC, BIM 4D, Last Planner y suministros |
| flokilothbrok/arena-last-planner | 0 | 2026-05 | Last Planner para una constructora chilena (Araucaria), 0 estrellas |

- Búsquedas sin resultados: reportes diarios con LLM, ESP32 para obra/acceso/estrés térmico, robo en obra, predicción de entregas. **No encontré proyectos open source relevantes en hardware ESP32 de obra.** (Las búsquedas con `gh search code` no se ejecutaron; limitación.)
- Implicación: no hay "baseline" abierto que reutilizar; el prior art está en software comercial y en papers.

---

## 5. Mapeo a los 13 dolores del brief

| # | Dolor | Evidencia hallada | Fuerza |
|---|---|---|---|
| 1 | Subcontratos que no llegan | Power y Taylor (LFJ 2019): PPC por especialidad y falta de gestión de especialidades; tesis peruana: causas de no cumplimiento ligadas a subcontratos (truncada); sin estudio cuantitativo de no-shows | Media-baja |
| 2 | Especialidades fuera de secuencia | Görsch et al. (JCEM 2024): áreas no listas y búsqueda de materiales en MEP; Josephson: errores de planificación de producción | Media |
| 3 | Una especialidad daña a otra | Retrabajo general (3-12% del costo según estudio); sin evidencia específica tabiquería vs electricidad | Media (genérica) |
| 4 | Instrucciones perdidas en fotos/WhatsApp | FMI/PlanGrid: 48% del retrabajo por mala data y comunicación; Darvik: causa más común de desvío de entregas es falla de comunicación | Media (encuesta de proveedor + tesis) |
| 5 | Reportes diarios de memoria | Solo cifras de proveedores (1 h/día a 8 h/sem) | Baja, sin fuente independiente |
| 6 | La oficina no ve el terreno | Buildots/OpenSpace/Doxel existen; casos con -66% a -70% de captura manual (proveedor) | Media (mercado grande, evidencia de proveedor) |
| 7 | Materiales con errores | **44%** (Darvik y Larsson 2010, tesis Chalmers, n=198) y 38% (Thunberg y Persson 2014, PPC); costo adicional 10,1% del material | **Alta** |
| 8 | Hormigón y juntas frías | Mecanismo conocido (intervalo de colada, MDPI 2025), sin cuantificación del dolor | Baja |
| 9 | Robos | NER USD 300 M-1.000 M/año en EE.UU., de blogs; nada sobre robo interno | Baja-media |
| 10 | Calor extremo | Pérdida de 29-41% (Taipei) y metaanálisis BMC 2024; clima distinto al chileno | Media-alta como dolor, baja como solución validada |
| 11 | Aseo | Sin evidencia hallada | Nula |
| 12 | Mano de obra polivalente | Sin evidencia hallada (no busqué específicamente) | Nula |
| 13 | Jefe de obra saturado | Construction Dive: sobrecarga de superintendentes (encuesta de 163, sin horas); FMI: 14 h/sem en conflictos y retrabajo | Baja-media |

### Los 5 dolores mejor respaldados con números
1. **Incumplimiento de la planificación semanal y sus causas (puente a #1, #2, #3).** PPC ~68,5% (tarde) vs ~83% (a tiempo) en la muestra PUC (diapositiva, por verificar); en 25 y 23 proyectos chilenos el PPC y las CNC distinguen obras exitosas (IGLC 2020). Mejor evidencia local y par revisada. https://iglc.net/papers/ExportBibtex/1788
2. **Materiales y entregas (#7).** 44% con al menos una desviación (n=198, tesis Chalmers 2010) y 38% de cumplimiento (PPC 2014); costo extra 10,1% del material; la causa dominante es comunicación. https://odr.chalmers.se/server/api/core/bitstreams/1af23ef9-0da8-43ad-81a7-bc398ab5f1c9/content
3. **Retrabajo por mala información y comunicación (#3, #4).** 3-12% del costo según estudio (rango); 48% del retrabajo por mala data (FMI/PlanGrid, encuesta ~600); Josephson 4,4% del costo y 7% del tiempo. https://espace.curtin.edu.au/bitstream/handle/20.500.11937/72898/73141.pdf?sequence=3
4. **Tiempo perdido por falta de prerrequisitos y búsqueda (#2, #13).** Trabajo directo 35-45% del tiempo; ~15% buscando materiales (secundaria); JCEM 2024 confirma con video que el área no lista genera desperdicio. https://ascelibrary.com/doi/10.1061/JCEMD4.COENG-14204
5. **Calor (#10).** Pérdidas de productividad de 29-41% en un estudio con sensores y ~60% de expuestos con pérdida en metaanálisis; falta traducir a Chile. https://link.springer.com/article/10.1186/s12889-024-20744-x

Menciones: robo (#9) tiene cifras de mercado pero de proveedores; reportes diarios (#5) y no-shows (#1) tienen mucha queja y casi nada medido de forma independiente, lo que es en sí una brecha y una oportunidad de levantar el dato con entrevistas.

### Hallazgos para decidir
- Vale la pena **corregir el 44%** en cualquier pitch: no es de Procore, es una tesis sueca de 2010 con 198 entregas.
- La idea de "agente de restricciones Last Planner" tiene el respaldo académico más sólido (origen chileno, IGLC) y un solo repo abierto relacionado (lean-planning-mcp, 11 estrellas).
- La idea de video diario vs Gantt compite con productos pagados (Buildots, OpenSpace, Doxel) pensados para BIM y obras grandes; el hueco posible es obra mediana sin BIM (hipótesis, sin evidencia directa).

---

## Fuentes (agrupadas)

- Entregas de materiales: https://odr.chalmers.se/server/api/core/bitstreams/1af23ef9-0da8-43ad-81a7-bc398ab5f1c9/content ; https://odr.chalmers.se/bitstreams/4e73b23c-e6cb-4875-b041-cabc9b50e437/download ; https://odr.chalmers.se/server/api/core/bitstreams/35e73f6f-7954-42eb-92c1-32cd715fc5ef/content ; https://procore.com/jobsite/overcoming-the-big-3-excuses-for-bad-quality ; https://www.building.co.uk/buildings-design-and-specification/two-thirds-of-construction-material-and-waste-data-unusable-report-warns/5136271.article
- Last Planner / PPC: https://iglc.net/papers/ExportBibtex/1788 ; https://iglc.net/Papers/Details/1815 ; https://www.ing.uc.cl/publicaciones/using-reasons-for-non-compliance-to-assess-project-performance-in-the-last-planner-system/ ; https://leanconstruction.org/lean-construction-journal/doi-info-2019-131-146/ ; https://educacionprofesional.ing.uc.cl/app/uploads/2025/08/Masterclass-Diplomado-Lean-PM-LFA.pdf ; https://bvbvf1.bib-bvb.de/vufind/PrimoRecord/cdi_proquest_journals_2799097236
- Retrabajo y defectos: https://espace.curtin.edu.au/bitstream/handle/20.500.11937/72898/73141.pdf?sequence=3 ; https://repository.hku.hk/bitstreams/10722/146192/2/Content.pdf ; https://repositorio.uchile.cl/handle/2250/137065 ; https://research.chalmers.se/en/publication/201455 ; https://ro.ecu.edu.au/ecuworks/2401/ ; https://www.autodesk.com/blogs/construction/construction-disconnected-fmi-report/
- Productividad: https://ascelibrary.com/doi/10.1061/JCEMD4.COENG-14204 ; https://es.unitedrentals.com/project-uptime/expertise/boost-productivity-activity-analysis ; https://www.construction-institute.org/lean-principles-in-construction
- Calor: https://hsph.harvard.edu/environmental-health/news/heat-stress-impacts-workers-and-the-bottom-line/ ; https://link.springer.com/article/10.1186/s12889-024-20744-x ; https://pmc.ncbi.nlm.nih.gov/articles/PMC12372262/ ; https://www.enr.com/articles/50929-wearable-biometric-sensor-brings-better-data-on-heat-related-illness-in-construction ; https://publications.aiha.org/202304-wearable-sensors-heat
- Hormigón: https://www.mdpi.com/2075-5309/15/17/3096/html ; https://www.giatecscientific.com/education/how-concrete-cylinder-testing-is-delaying-your-project-timeline/
- Robo: https://www.constructconnect.com/blog/operating-insights/high-cost-construction-equipment-theft/ ; https://www.deepsentinel.com/blogs/construction-site-theft-by-the-numbers/
- Ausentismo y subcontratos: https://doaj.org/article/9bce0abab23e498495bb9c4a08646f99 ; https://www.constructiondive.com/news/how-gcs-can-cope-with-problem-subs/748863/ ; https://www.joist.com/?p=25427
- Reportes diarios: https://www.rhumbix.com/blog/why-your-best-field-foremen-are-spending-6-hours-a-week-on-paperwork-and-what-its-costing-you ; https://www.constructiondive.com/news/construction-pros-say-superintendents-job-is-harder-than-any-other/370859/
- Productos: https://buildots.com/case-studies/ncc-partners-with-buildots/ ; https://buildots.com/case-study/intel-partners-with-buildots/ ; https://www.g2.com/products/buildots-buildots/reviews ; https://www.openspace.ai/?p=10674 ; https://doxel.ai/?p=2833 ; https://spectrum.ieee.org/doxel-ai-startup-using-lidar-equipped-robots-on-construction-sites ; https://www.capterra.com/p/56250/Procore/pricing/ ; https://www.fieldwire.com/blog/procore-competitors/ ; https://www.digitalcommerce360.com/2025/09/17/wesco-invests-kojo-ai-procurement-tools-construction/ ; https://prnewswire.com/news-releases/kojo-raises-39-million-series-c-to-accelerate-modernizing-the-construction-industry-301624113.html ; https://techcrunch.com/2025/02/06/comstruct-a-platform-to-digitize-the-construction-industry-raises-135-million/
- GitHub: https://github.com/jeffersonbim/lean-planning-mcp ; https://github.com/tu-darmstadt-ros-pkg/3d_coverage_path_planning ; https://github.com/flokilothbrok/arena-last-planner (datos vía `gh search repos`, 18 dic 2026)
