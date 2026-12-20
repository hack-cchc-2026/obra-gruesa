# Investigación: BIM y dolores de la construcción (fase "entender problemas")

Fecha: 2026-12-18 (Chile). Worker de investigación, solo lectura.

**Cómo leer el nivel de evidencia** (columna "Ev."):

- **A** = abrí la fuente primaria y leí la cifra en ella.
- **B** = la cifra aparece en varios resúmenes que citan la fuente primaria, pero no abrí el documento original (PDF bloqueado, 403/404).
- **NV** = no verificado. Circula, pero no lo pude respaldar.

Varios PDF oficiales chilenos (CNP en cnep.cl, BID, CDT, planbim.cl) devolvieron 404/403 o no resolvieron DNS desde este entorno. Por eso las cifras chilenas tienen menos respaldo que las internacionales.

---

## 1. BIM

### Qué es en la práctica
- BIM (Building Information Modeling) es un modelo 3D con objetos que llevan datos (material, cantidad, especialidad, fase), y además el proceso de coordinar a las especialidades alrededor de ese modelo. En la práctica se usa sobre todo para **visualización, coordinación 3D y detección de interferencias (clash detection)**. Menos para 4D (plazo), 5D (costo) u operación (6D/7D).
- **Madurez** (marco UK de Bew-Richards, 2008, "niveles 0-3"): nivel 0 = CAD 2D en papel; nivel 1 = CAD 2D/3D con intercambio de archivos; nivel 2 = un modelo por especialidad, federado y compartido en un entorno común (CDE); nivel 3 = un modelo abierto e integrado (openBIM/IFC) durante todo el ciclo de vida. *Ev. NV: es conocimiento estándar, pero en esta sesión no abrí el documento original.*
- **IFC** (Industry Foundation Classes, buildingSMART, ISO 16739) es el formato abierto para intercambiar modelos entre software distintos.

### Adopción
| Dato | Cifra | Fuente | Ev. |
|---|---|---|---|
| Meta Planbim | BIM en proyectos públicos de edificación al **2020** y en privados al **2025** | Corfo/Planbim, citado en MINVU (presentación Planbim 2018) y en una tesis UDD | B |
| Origen de la exigencia | Acuerdo público-privado de 2016 (MOP, MINVU, Economía, Hacienda, Corfo, CChC, Instituto de la Construcción) | Documento MINVU (resultados de búsqueda) | B |
| "BIM obligatorio en todos los proyectos públicos desde 2020" | En la práctica, la exigencia se aplica **mandante por mandante** (MOP, MINVU, etc.) mediante el *Estándar BIM para Proyectos Públicos* | Tesis UDD. No es una norma citada | **NV** como obligación universal |
| Usuarios BIM en Chile, 2016 | **53 %** de quienes respondieron la Encuesta Nacional BIM 2016 dicen usar BIM | CMS Expert Guide (cita la encuesta) | B |
| Profundidad de uso, 2013-2016 | Más de la mitad son usuarios, pero **ocasionales**, que usan "solo las capacidades más básicas". Hay brechas grandes entre disciplinas y prácticas "fragmentadas y no colaborativas" | Loyola & López, *Revista de la Construcción* 17(1):158-171, 2018 (revisado por pares) | B (abstract) |
| Brecha regional, 2024 | En Antofagasta, Valparaíso, Biobío y Los Lagos, la adopción, los usos, la colaboración y el conocimiento son "significativamente más bajos" que en la Encuesta Nacional 2022, cerca del nivel nacional de 2016. El uso más frecuente es visualización/revisión de arquitectura (51 %, muestra regional) | CDT, abril 2024 | B |
| Medición oficial | La Hoja de Ruta BIM (16 instituciones) adoptó la Encuesta Nacional BIM (FAU UChile, misma metodología desde 2013) como medición de referencia. Hay una edición 2025 en curso | Noticia UChile | B |
| % de adopción nacional 2019/2022 | No lo encontré | - | **NV** |

### Por qué falla o se subutiliza
1. **Brecha modelo-terreno / as-built.** Las causas más citadas de que los problemas detectados en terreno no se capturen en la coordinación BIM son: elementos que faltan en el modelo, que no se considera la operabilidad y el mantenimiento, y **actualizaciones as-built inexactas**. Fuente: estudio con entrevistas a expertos, UT Austin (repositorio; no es un artículo de revista). *Ev. B.* Muchas firmas usan BIM solo en diseño y no a lo largo de todo el ciclo (revisión de 32 barreras, Informa 2024). *Ev. B.* **Síntoma de una causa raíz contractual:** nadie tiene pagado ni asignado actualizar el modelo durante la obra. *Esto último es hipótesis: preguntar al experto.*
2. **Interoperabilidad.** NIST GCR 04-867 (2004) estima en **US$15,8 mil millones al año** (EE.UU., datos 2002) el costo de la mala interoperabilidad. **US$10,6 mil millones los pagan dueños/operadores**, US$1,8 mil millones los contratistas generales y US$1,2 mil millones arquitectos e ingenieros. Los autores la califican de estimación conservadora. *Ev. B (cifras consistentes entre NIST y ENR).* Es una cifra antigua, pero muestra **quién paga**: el mandante y operador, no quien modela.
3. **Quién paga, quién se beneficia.** Según NIST, el beneficio se concentra en el dueño/operador, mientras que el costo de modelar lo pone el diseñador o el contratista. Es un incentivo desalineado. *Interpretación propia a partir de NIST: NV como hallazgo empírico en Chile.*
4. **Herramientas que no se usan en terreno.** En el reporte FMI-PlanGrid 2018, el 75 % de los contratistas entrega dispositivos móviles a jefes de proyecto y supervisores, pero **solo el 18 %** usa apps de forma consistente para acceder a datos del proyecto. La tecnología falla por baja adopción (36 %), mal encaje con los procesos (25 %), capacitación insuficiente (22 %), dificultad de uso (22 %) y mala integración con otro software (22 %). Solo el 28 % dice que las necesidades del personal de terreno son una consideración principal al invertir. *Ev. A.*
5. **Clash detection y RFIs.** Según Dodge (SmartMarket sobre proyectos complejos), **74 %** de los contratistas dice que BIM tiene alto impacto en constructibilidad. *Ev. B; es una encuesta patrocinada por un proveedor.* No encontré un % verificable de "RFIs evitados por clash detection" (**NV**).
6. **Falta de habilidades.** Loyola & López (2018) describen usuarios ocasionales con poca profundidad de uso. Planbim tiene una línea de "capital humano". *Ev. B.*

---

## 2. Dolores generales

| # | Dolor | Cifra | Fuente + año | Rol afectado | Ev. | ¿Causa raíz o síntoma? |
|---|---|---|---|---|---|---|
| 1 | Productividad estancada | Productividad laboral global de la construcción: **~1 %/año** en 20 años, contra 2,8 % de la economía mundial y 3,6 % de la manufactura. Cerrar la brecha valdría **US$1,6 billones/año**; siete palancas, hasta +60 % | McKinsey Global Institute, *Reinventing Construction*, feb 2017 | Mandante, empresa constructora, país | B (resumen MGI) | Síntoma agregado. MGI lo atribuye a regulación, fragmentación, contratos, poca digitalización y diseño deficiente |
| 2 | Tiempo perdido en tareas no óptimas | **35 %** del tiempo (**14,1 h/semana** por persona): 5,5 h buscando información del proyecto, 4,7 h resolviendo conflictos, 3,9 h en errores y retrabajo. Equivale a **US$177,5 mil millones** en mano de obra (EE.UU., 2018). Muestra de ~600 líderes (abril 2018): 49 % de contratistas generales, 36 % de especialidades, 15 % de mandantes | FMI-PlanGrid (Autodesk), *Construction Disconnected*, 2018 | Jefe de proyecto (~14 h), jefe de terreno/supervisor (~13-14 h), encargado VDC (15,8 h/semana) | **A** | **Síntoma** de que la información no está disponible donde y cuando se necesita |
| 3 | Retrabajo por malos datos o mala comunicación | **52 %** del retrabajo a nivel global se debe a datos malos y comunicación deficiente. US$65 mil millones de retrabajo en EE.UU. (2018), de ellos **US$31,3 mil millones** por esta causa | FMI-PlanGrid 2018 | Contratista, subcontratos, terreno | **A** (es autodeclarado en una encuesta) | El informe lo presenta como causa del retrabajo. El estudio posterior *Harnessing the Data Advantage* (FMI-Autodesk 2021) da **14 %** del retrabajo por datos malos (US$88,69 mil millones, 2020): **las cifras no se pueden mezclar** |
| 4 | Costo del retrabajo (% del valor del contrato) | Muy variable: **2,4-12,4 %** en estudios antiguos basados en estimaciones (Burati 1992: 12,4 %; Love & Li 2000: 2,4-3,15 %; Love 2002: 6,4 %). Con datos reales medidos: **0,38 %** antes de la entrega y **0,76 %** contando las correcciones posteriores. Un estudio de 98 proyectos (US$8,5 mil millones) da **0,39 %**. Además, el retrabajo se **subreporta (~300 %)** | Revisión de Curtin (Love et al.); ASCE *Civil Engineering Source*, ene 2026 | Contratista (margen), mandante | B | Síntoma. Love atribuye el retrabajo a errores de diseño y documentación y a cambios. **Ojo: la cifra depende de cómo se mida** |
| 5 | Sobrecostos y atrasos en megaproyectos | **9 de cada 10** megaproyectos tienen sobrecosto. Sobrecostos de hasta 50 % en términos reales son comunes. Ferrocarriles: +44,7 % de costo promedio con 51,4 % menos demanda. Carreteras: +20,4 %. Represas: 45 % de atraso promedio. Gasto mundial en megaproyectos: US$6-9 billones/año (~8 % del PIB mundial). "Ley de hierro: sobre presupuesto, sobre plazo, una y otra vez" | Flyvbjerg, *Project Management Journal* 45(2):6-19, 2014 (revisado por pares) | Mandante público, contribuyente | **A** (texto arXiv 1409.0003) | Flyvbjerg identifica **causas raíz** en la planificación inicial: sesgo optimista y tergiversación estratégica |
| 6 | Atrasos y sobrecostos en proyectos grandes | Toman ~**20 % más** plazo y superan el presupuesto hasta en **80 %** | McKinsey, *Imagining construction's digital future*, 2016 | Mandante | B | Síntoma |
| 7 | Costo de los RFIs | **796 RFIs por proyecto**, **US$1.080** por revisarlos y responderlos, **9,7 días** de respuesta (mediana; algunas fuentes dicen promedio), **~22 %** sin respuesta. Estudio de 1 millón de RFIs en 1.300 proyectos | Navigant Construction Forum, *Impact & Control of RFIs*, 2013 | Oficina técnica, jefe de terreno (pregunta), proyectista (responde) | B (no es revisado por pares; no abrí el original) | **Síntoma** de diseño incompleto o incoherente y de mala coordinación entre especialidades |
| 8 | Interoperabilidad | US$15,8 mil millones/año, el 67 % pagado por dueños y operadores | NIST GCR 04-867, 2004 | Mandante/operador | B | Causa (falta de estándares de datos) |
| 9 | Brecha oficina-terreno | Solo el 18 % usa apps móviles de forma consistente. Solo el 52 % consulta a los usuarios antes de comprar tecnología | FMI-PlanGrid 2018 | Jefe de terreno, capataz | **A** | Síntoma de herramientas diseñadas sin el usuario de terreno |
| 10 | Seguridad (Chile) | Construcción: **3,6** accidentes por cada 100 trabajadores protegidos (2022), contra 2,8 del promedio nacional. Nacional 2023: 2,6 por cada 100; 184 fallecidos por accidentes del trabajo (mutualidades + ISL); mortalidad de 2,8 por cada 100 mil | SUSESO, Estadísticas de Accidentabilidad 2022/2023 | Trabajador, prevencionista, jefe de obra | B | Resultado (síntoma de muchos factores) |
| 11 | Reportes diarios / libro de obra | Sin cifra verificada de horas dedicadas al reporte diario | - | Jefe de terreno, ITO | **NV** | - |
| 12 | Órdenes de cambio | Sin cifra verificada que sea independiente de los estudios de retrabajo (Burati 1992 suma cambios + calidad = 12,4 %) | - | Mandante, contratista | **NV** | - |

**Patrón común:** lo que más se repite como causa (no como síntoma) es la **información de diseño incompleta o desactualizada que llega tarde a terreno**: RFIs, búsqueda de datos, retrabajo, as-built que no se actualiza. Para los megaproyectos, en cambio, la causa raíz está antes, en la **planificación y estimación inicial** (Flyvbjerg).

---

## 3. Chile

| Dato | Cifra | Fuente | Ev. |
|---|---|---|---|
| Peso del sector | ~7 % del PIB, ~9 % del empleo, ~55 % de la inversión del país | Veas & Hernández, Centro de Políticas Públicas UC, *Temas de la Agenda Pública* 168, oct 2023 | **A** |
| Estudio CNP | *Productividad en el sector de la construcción* (nov 2020): **135 hallazgos, 73 recomendaciones**; base de más de 27 mil proyectos de infraestructura pública (BIP) | CNP 2020 (vía DF, resultados de búsqueda) | B |
| Productividad frente a la OCDE | La brecha con el promedio de referencia OCDE subió de **43 a 52 pp** entre 2009 y 2018 | CNP 2020 / Matrix Consulting para CChC, citados por CPP UC 2023 | **A** (en CPP UC) |
| Productividad frente a EE.UU. | Chile tiene el **48 %** de la productividad en construcción de EE.UU. | CNP 2020, citada por CPP UC 2023 | A (cita secundaria) |
| Productividad frente al resto de la economía | ~**80 %** del promedio del resto de la economía | CNP 2020 (vía DF) | B |
| PTF | Caída de más de 6 pp en la última década; 2020 ≈ −12 pp (covid) | CNP 2021, citada por CPP UC | A (cita secundaria) |
| I+D | ~2,5 pp bajo la OCDE | Matrix Consulting 2020 (CChC), citado por CPP UC | A (cita secundaria) |
| Estructura empresarial | 97 % son mipymes, que generan ~45 % del empleo del sector; ~90 mil empresas formales | SII 2015, citado por CPP UC | A (cita secundaria) |
| Industrialización | Obra gruesa industrializada: **24-69 % menos tiempo** y **3-3,5 veces menos residuos** | Idiem UChile 2018, citado por CPP UC | A (cita secundaria) |
| Conflictos | "Conflictos permanentes entre mandante y constructora por el constante incumplimiento de plazos"; alta rotación de personal y subcontratos | CPP UC 2023 (cualitativo) | A |
| Atrasos en obra pública (MOP) | Hay un indicador DIPRES de "% de obras terminadas en plazo" con meta de 92 %, pero no obtuve el valor real | DIPRES/MOP 2020 | **NV** (valor) |
| % de empresas de edificación que entregan tarde | Lo menciona una presentación CDT/CChC (2023), sin cifra accesible | CDT 2023 | **NV** |
| Uso productivo de la jornada en obra (productivo/contributivo/no contributivo) | Hay metodología chilena desde 1988 (CChC, *Revista Ingeniería de Construcción* UC 1989), pero no encontré una cifra reciente | - | **NV** |

---

## 4. Preguntas abiertas para un experto de la industria

**BIM en obra**
1. En una obra pública chilena con exigencia BIM (MOP/MINVU), ¿quién mantiene el modelo durante la construcción, y está pagado en el contrato? ¿Se entrega un as-built real o un modelo de licitación?
2. ¿Qué porcentaje de las interferencias aparece en terreno y no en la coordinación BIM? ¿Por qué no se detectaron: el modelo estaba incompleto, había especialidades sin modelar, o se hicieron cambios después?
3. ¿El jefe de terreno o el capataz abre el modelo? Si no lo hace, ¿qué usa en su lugar (planos impresos, WhatsApp, libro de obra)?
4. ¿Cuántos RFIs tiene una obra típica de edificación en Chile, cuánto tardan en responderse y quién los responde?

**Dolores**
5. Si pudiera eliminar una sola tarea administrativa del jefe de terreno, ¿cuál sería? (reporte diario, libro de obra, estados de pago, control de subcontratos...)
6. ¿Qué parte del retrabajo viene de errores de diseño o información desactualizada, y qué parte de la ejecución? ¿Alguien lo mide?
7. ¿Dónde se pierde la información entre la oficina técnica y terreno? ¿Hay algún ejemplo reciente y concreto?
8. En los atrasos, ¿qué pesa más: permisos, suministro, mano de obra, cambios del mandante o diseño?
9. ¿Qué tecnología se compró y se dejó de usar, y por qué? (FMI: baja adopción y mal encaje con los procesos)

**Incentivos**
10. ¿Quién gana si el modelo está al día: el mandante, la constructora o el operador? ¿Alguien paga por ese beneficio?
11. ¿Las cifras de la CNP 2020 (brecha de 52 pp con la OCDE) se sienten en el día a día de la obra? ¿Cuál es la causa principal que ve el experto?

---

## Fuentes

- McKinsey Global Institute (2017), *Reinventing construction: A route to higher productivity*: https://www.mckinsey.com/capabilities/operations/our-insights/reinventing-construction-through-a-productivity-revolution
- McKinsey (2016), *Imagining construction's digital future*: https://www.mckinsey.com/capabilities/operations/our-insights/imagining-constructions-digital-future
- FMI & PlanGrid (2018), *Construction Disconnected* (PDF leído): https://pg.plangrid.com/rs/572-JSV-775/images/Construction_Disconnected.pdf
- Autodesk/FMI (2021), *Harnessing the Data Advantage*: https://construction.autodesk.com/resources/guides/harnessing-data-advantage-in-construction
- Flyvbjerg, B. (2014), "What You Should Know About Megaprojects and Why", *Project Management Journal* 45(2), DOI 10.1002/pmj.21409 (texto leído en arXiv): https://arxiv.org/abs/1409.0003
- NIST GCR 04-867 (2004): https://nvlpubs.nist.gov/nistpubs/gcr/2004/NIST.GCR.04-867.pdf
- Navigant Construction Forum (2013), RFIs (vía resúmenes): https://smartsheet.com/content/construction-rfi-guide, https://www.procore.com/jobsite/lower-the-cost-of-your-rfis
- ASCE Civil Engineering Source (2026), costo del retrabajo en terreno: https://www.asce.org/publications-and-news/civil-engineering-source/article/2026/01/22/how-much-does-field-rework-in-construction-actually-cost
- Revisión de costos de retrabajo (Curtin): https://espace.curtin.edu.au/bitstream/handle/20.500.11937/74733/75018.pdf
- Loyola & López (2018), *Revista de la Construcción* 17(1): https://repositorio.uchile.cl/handle/2250/169285
- CDT (2024), estudio BIM regional: https://www.cdt.cl/download/3596118/
- Encuesta Nacional BIM 2025 (UChile): https://uchile.cl/noticias/233249/fau-lanza-la-encuesta-nacional-bim-2025
- CMS Expert Guide, BIM en Chile: https://cms.law/en/int/expert-guides/cms-expert-guide-to-building-information-modelling-bim/chile
- Presentación Planbim MINVU (2018): https://csustentable.minvu.gob.cl/wp-content/uploads/2018/01/Presentacion_PlanBim_MINVU_Enero-2018.pdf
- CNP (2020), *Productividad en el sector de la construcción* (estudio completo en issuu CChC): https://issuu.com/camaraconstruccion/docs/cnp-productividad-estudiocompleto
- DF sobre la CNP: https://www.df.cl/branded-content/comision-de-productividad-propone-a-gobierno-73-recomendaciones-para
- Veas & Hernández (2023), CPP UC (PDF leído): https://politicaspublicas.uc.cl/content/uploads/2023/12/Temas-Agenda-168_Productividad-construccion_VF-2.pdf
- UT Austin, problemas de terreno no capturados en BIM: https://repositories.lib.utexas.edu/handle/2152/87528
- SUSESO, accidentabilidad: https://www.suseso.cl/607/articles-732522_archivo_01.pdf
- Dodge (complex projects), vía BuiltWorlds: https://builtworlds.com/?p=693
