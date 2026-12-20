# Hackathons y desafíos previos sobre ejecución de obra (ángulo A)

Fecha: 18 dic 2026. Alcance: Hack CChC 2025 (*Seguridad sin Papeleo*), otros desafíos CChC / CDT /
Construir Innovando, hackathons regionales y globales de construcción, repos en GitHub. Brief:
`2026-12-18-brief-busqueda-dolores-track-2.md`.

## Resumen ejecutivo

1. **La edición 2025 no atacó la ejecución de obra.** Su desafío fue un solo dolor, de prevención:
   los equipos de prevención pierden la jornada en planillas, reportes y validaciones, y eso les
   quita tiempo en terreno ([innovacion.cchc.cl/retos/seguridad](https://innovacion.cchc.cl/retos/seguridad)).
   Casi nada de lo que se construyó toca los 13 dolores de Track 2 (el más cercano es el 5, reportes).
2. **Resultados públicos escasos.** Solo hay un ganador identificado (equipo "The Code Cookers", UDD),
   sin descripción de qué construyó. No hay lista pública de los 6 finalistas ni de las menciones
   honrosas (la página de resultados de CChC estaba vacía al revisarla; la edición 2026 solo dice
   "más de 100 asistentes y seis equipos finalistas").
3. **Lo más cercano a Track 2 sale de otro programa:** *Reto Construye Academia* (CChC + CDT +
   Construir Innovando), con desafíos de medir avance de obra y de productividad; en 2026 ganaron
   propuestas de **bodega/inventario** y **pérdida de materiales por foto/dron**.
4. **Lo que premió el jurado en 2025** está en la rúbrica, no en un acta: 30% viabilidad de
   implementación y 30% originalidad e impacto (reducción de carga administrativa, presencia en
   terreno). Ver sección final.

## 1. Hack CChC 2025: *Seguridad sin Papeleo*

- Organizan CChC, Construir Innovando y CommunityOS; webinar previo el 17 nov 2025 dentro de Chile
  Tech Week ([Luma](https://luma.com/8is04lbk)). Evento presencial 19-20 dic 2025; hasta 6 finalistas;
  premios: 1º $3.000.000, dos menciones de $1.000.000 y un fondo de hasta $10.000.000 para pilotos en
  obra real ([bases 2025](https://cdn.prod.website-files.com/66e9a5e2615abeb0c3fc387d/6908fdce25e1e87baac8b660_Bases%20Generales%20-%20Seguridad%20Sin%20papeleo.pdf),
  [página del reto](https://innovacion.cchc.cl/retos/seguridad)).
- **Dolor declarado.** "Gran parte de la jornada de los equipos de prevención se pierde en planillas,
  reportes y validaciones burocráticas"; menos tiempo en terreno reduce la capacidad de anticipar
  riesgos ([página del reto](https://innovacion.cchc.cl/retos/seguridad)). Las bases piden reducir la
  carga administrativa, aumentar la presencia en terreno y mejorar resultados de seguridad y
  productividad. Ninguna cifra de costo aparece en esas fuentes.
- **Quién lo sufre:** prevencionista de obra (y, por arrastre, mandante y contratista principal por
  riesgo subsidiario; ver Aerus abajo).

### Proyectos identificados

| Proyecto | Evento / año | Equipo / org (público) | Dolor atacado | Quién lo sufre | Qué construyó | Resultado | Enlace |
|---|---|---|---|---|---|---|---|
| App de prevención de riesgos (nombre no publicado) | Hack CChC 2025 | Equipo "The Code Cookers", estudiantes de Ing. Civil en Informática, UDD | Carga administrativa de prevención (inferido; la nota no lo detalla) | Prevencionista | "App orientada a prevenir riesgos"; funciones no descritas | **1er lugar**; la CChC quiere pilotear en una obra real; premiación 6 ene 2026 | [UDD](https://ingenieria.udd.cl/noticias/2026/01/estudiantes-de-la-carrera-de-ingenieria-civil-en-informatica-udd-ganan-el-primer-lugar-en-la-hackathon-seguridad-sin-papeleo-organizada-por-la-cch/) |
| "Seguridad sin Papeleo" (iniciativa presentada por el equipo ganador) | Semana de la SSL, oct 2026 | Equipo ganador del hackathon 2025 según SUSESO | Igual | Prevencionista | No descrito en la fuente | Continuó: se presentó en la Semana de la SSL (no verificado si es producto en uso) | [SUSESO](https://www.suseso.gob.cl/605/w3-article-791477.html) |
| Aerus (ecosistema de gobernanza técnica y legal) | Hack CChC 2025 (repo "aerus-hackathon-cchc") | Equipo "Krivia" (nombre de la org del repo) | Brecha entre cumplimiento normativo (DS 44, leyes laborales) y la velocidad del terreno; acreditación de contratistas/trabajadores; riesgo subsidiario del mandante | Contratista, mandante, prevencionista | App Flutter validadora de documentos; visión con IA (RAG), QR de asistencia/firma, blockchain. El README admite TRL-3 durante el hack | Sin dato de premio; continuó como proyecto (README con actualización de enero) | [GitHub](https://github.com/rodrigotobar-krivialabs/aerus-hackathon-cchc) |
| Sistema de gestión de seguridad laboral ("buildandserve") | Hack CChC 2025 (repo creado 18 dic 2025) | Autor del repo, sin equipo explícito | Papeleo de seguridad: firmas, documentos, incidentes | Prevencionista, trabajador | Web React + AWS serverless; **firmas offline** (PWA, sin red en terreno), incidentes, encuestas, dashboard; transcripción de audio | Sin dato de premio | [GitHub](https://github.com/Mrnooqmal/Hackaton_CCHC) |
| Detección de EPP con YOLO + alerta Telegram | Hack CChC 2025 (repo creado 19 dic 2025) | Repo "seguridad-sin-papeleo-backend" | Verificar uso de EPP sin que un prevencionista recorra | Prevencionista | Backend FastAPI, detección YOLO sobre frames de cámara, alertas por Telegram | Sin dato de premio | [GitHub](https://github.com/Coragg/seguridad-sin-papeleo-backend) |
| Easy Secure | Hack CChC 2025 (repo "seguridad_sin_papeleo") | Autor individual | Gestión de información de seguridad | Prevencionista | App web Node + Supabase; README sin funciones | Sin dato | [GitHub](https://github.com/migueloip/seguridad_sin_papeleo) |
| Repos del equipo "Informática UDD" (SafeCommunity y otros) | Hack CChC 2025 | Estudiantes UDD | Seguridad | Prevencionista | READMEs vacíos; no se pudo ver el producto | Probablemente el ganador (3 repos UDD con la misma leyenda; no verificado que correspondan a "The Code Cookers") | [1](https://github.com/Brickdkk/Hackaton-CChC), [2](https://github.com/mcluunaa/Hackaton-CChC-SafeCommunity), [3](https://github.com/salchicasconpuree-png/Hackaton-CChcC-Informatica-UDD) |

Búsqueda en GitHub: `gh search repos "hack cchc"`, `"seguridad sin papeleo"`, `"cchc hackathon"`.
El repo `Mrnooqmal/Hackaton_CCHC` también apareció con actividad el 3 dic 2026 (reutilización
posible para 2026; no verificado). Búsquedas de LinkedIn o prensa sobre los otros 5 finalistas no
devolvieron nada: **no hay lista pública**.

### Patrón de las soluciones de 2025 (observación, no ranking)

Todas reproducen el mismo esquema: digitalizar el documento (firma, checklist, carpeta) y, en el
mejor caso, validarlo con IA. Ninguna aparece como agente con dueño y reglas de autonomía, que es
justo lo que piden las bases 2026. Es un hueco, pero también un aviso: el "papeleo" ya fue
cubierto por 6 equipos.

## 2. Otros desafíos CChC / CDT / Construir Innovando

| Programa | Qué es | Dolores / desafíos | Resultado | Enlace |
|---|---|---|---|---|
| **Reto Construye Academia** (CChC + CDT + Construir Innovando; ejecuta Socialab) | Concurso universitario, equipos de 3 + docente guía; final en Edifica | Bases 2024: "¿cómo aumentar la precisión en la medición de avances en obra de la forma más eficiente?" y facilitar el levantamiento y uso oportuno de información de avance, eficiencia y productividad; otro eje: consumo de agua (según extractos de búsqueda; los PDF de bases no se pudieron abrir) | 2024 Valparaíso: ganó "Paredes Inalámbricas" (INACAP, ingeniería en energía; no relacionado con avance). 2026 | [Bases 2024](https://cl.socialab.com/uploads/Desafios/FINAL_Bases_Reto_Construye_Academia_2024.docx1.pdf), [Bases VB](https://cl.socialab.com/uploads/Desafios/Bases_Reto_Construye_Academia_VB.pdf), [Mediabanco](https://mediabanco.com/?p=282411) |
| Reto Construye Academia 2026, final regional Valparaíso | 6 finalistas (PUCV, UTFSM, INACAP) | La obra pierde materiales, pierde de vista recursos y acumula stock excesivo, lo que baja la productividad | Ganó **Obra Scan 360** (INACAP Valparaíso): fotos o dron de la obra + IA para datos de materiales y recursos; representa a la región en la final nacional (Edifica, oct 2026). Resultado nacional **no encontrado** | [G5 Noticias](https://g5noticias.cl/2026/06/23/reto-de-innovacion-equipo-de-inacap-gano-final-regional-con-solucion-basada-en-ia-para-mejorar-productividad-en-obras/) |
| Reto Construye Academia 2026, pitch Concepción | Universidades del Biobío | Control de bodega e inventarios en obra | Ganó sistema de monitoreo y gestión logística de inventarios de bodega (UBB) | [Mediabanco](https://www.mediabanco.com/alumnos-de-la-universidad-del-bio-bio-son-los-ganadores-del-reto-construye-academia-en-concepcion/) |
| **Construir Innovando Ventures (CIV)** 2022 | Convocatoria abierta a startups con 9 socias CChC (p. ej. Echeverría Izquierdo, Salfacorp) | Retos de las socias: comunicación con grupos de interés, gestión de datos, gestión ambiental, relación con comunidades | Sin ganadores revisados | [Caso Socialab](https://socialab.com/casos-empresas/assets/2023/construir-innovando-venture/caso.pdf) |
| **Reto BIM** y reto de economía circular (Construir Innovando) | Concursos de innovación abierta para pymes | BIM en pymes de vivienda; residuos | Ganó Ingestruc (Reto BIM; año no confirmado) | [Portal Innova](https://portalinnova.cl/final-reto-bim-ingestruc-se-corona-ganadora-de-un-desafio-marcado-por-la-colaboracion-y-la-transformacion/) |
| **Aceleradora Construir Innovando** (2026, con ChileGlobal Ventures) | Pilotos de tecnologías de otros sectores en constructoras socias | Productividad, sostenibilidad, industrialización; "soluciones que existen en otras industrias no llegan a la obra" | Batch 1 de 10 soluciones (lista no revisada); desafíos específicos **no publicados** en lo encontrado | [Portal Innova](https://portalinnova.cl/cchc-lanza-la-aceleradora-construir-innovando-para-acercar-tecnologias-a-los-desafios-de-la-construccion/), [Pauta](https://www.pauta.cl/actualidad/2026/07/31/cchcl-lanza-aceleradora-para-incoprorar-soluciones-tecnologicas-e-impulsar-la-innovacion-en-la-construccion.html) |
| **Fraguando Lab** (proveedor de hormigón y ChileGlobal Ventures, ago 2026) | Pilotos 3 meses, ~US$20.000 (cifra del medio) | Visibilidad de pedidos para clientes de hormigón, logística y mantención de flota, estimación de demanda | Resultados en Edifica 2026 (no revisados) | [Emol](https://www.emol.com/noticias/Economia/2026/08/10/1208053/innovacion-convocatoria-construccion.html) |
| **CDT, Eje de Productividad** | Encuentros con Lean Construction Institute (preconstrucción colaborativa) | Productividad y planificación; estudio CChC/CDT dic 2025: índice de productividad laboral +8% vs 2020 (vía UChile; no verificada la primaria) | No es un concurso | [Portal Innova](https://portalinnova.cl/cdt-y-lean-construction-institute-impulsan-la-preconstruccion-colaborativa-en-chile-con-encuentro-tecnico/), [UChile](https://uchile.cl/noticias/236313/hacia-un-ecosistema-tecnologico-y-sustentable-de-la-construccion) |

Producto comercial presentado en la Semana SSL 2026 (competidor, no hackathon): Foco PrevenIA, IA
sobre imágenes de obra, 68.000 muestras de septiembre ([Portal Innova](https://portalinnova.cl/?p=258716)).

## 3. Otros hackathons (Chile, LatAm, global)

Cobertura delgada: no encontré hackathons chilenos o latinoamericanos de construcción distintos de los
de la CChC. Lo hallado:

| Proyecto / evento | Dolor | Quién | Qué construyó | Resultado | Enlace |
|---|---|---|---|---|---|
| Platanus Hack (Chile) | Sin proyecto de construcción encontrado | n/a | n/a | n/a | [DF](https://www.df.cl/df-mas/punto-de-partida/36-horas-de-programacion-nonstop-asi-fue-la-primera-platanus-hack) |
| Ironsite Hackathon (UMD, 2026) | Cámaras de casco y fijas generan mucho video del que no se sacan insights | Prevencionista / gerencia de obra (EE.UU.) | Dashboard que marca violaciones (falta de EPP, posturas, cercanía a maquinaria) con frame exacto, verificado con modelos de visión | 1er lugar, US$10.000 | [UMD](https://www.cs.umd.edu/node/28134) |
| Devpost: Tomok | Programa desactualizado respecto de reportes diarios | Planificador / jefe de obra | Regenera pronósticos y riesgos al subir el reporte diario; contrasta ruta crítica con lookahead | Sin premio verificado | [Devpost](https://devpost.com/software/tomok) (no se pudo abrir; datos del buscador) |
| Devpost: LynkPro, SiteOps AI | Reporte diario escrito de memoria | Capataz / jefe de obra | Narrativa de reporte con IA a partir de notas o dictado | Sin premio verificado | [LynkPro](https://devpost.com/software/lynkpro), [SiteOps](https://devpost.com/software/siteops-ai) (no se pudieron abrir) |
| AEC Hackathon (varias sedes) | Coordinación de planos, conflictos entre documentos, riesgo del entorno | Proyectistas, no obra | Ej.: agente que detecta contradicciones entre planos y especificaciones (F1 sobre errores); mapa 3D con registros públicos del entorno | Ver repos; premios no verificados salvo Excobot 2019 | [agente](https://github.com/Kliton1/aec-hackathon-agent), [4site](https://github.com/jkhari14/aec_hackathon_smart_plan) |
| Trimble 0-60 Challenge (2026) | Datos y coordinación en campo | Obra (no hackathon, aceleradora) | Ej.: subcontratistas (prequalificación), navegación sin GPS | Ganadores por categoría | [engineering.com](https://www.engineering.com/trimble-names-0-60-challenge-winners/) |
| Conferencia Camacol (Colombia, jul 2026) | Medir avance sin intervención humana | Residente | Charla de ObraLink con casos en Chile, Perú, México (no hackathon) | n/a | [Portafolio](https://www.portafolio.co/tecnologia/construccion-incorpora-inteligencia-artificial-en-campo-con-nueva-solucion-tecnologica-638604) |

Dato de contexto sobre atrasos (no es de un hackathon): "70% de los contratistas y desarrolladores de
LatAm entrega tarde" es una cifra sin fuente primaria en la nota de Portafolio: **no verificada**
([Portafolio](https://www.portafolio.co/economia/empleo/siete-de-cada-diez-constructores-en-america-latina-entregan-tarde-y-el-problema-no-es-la-falta-de-tecnologia-508312)).

## 4. Mapa hacia los 13 dolores del brief

| # | Dolor | Evidencia en eventos previos | Cobertura previa |
|---|---|---|---|
| 1 | Subcontratos que no llegan | Solo Trimble 0-60 (prequalificación de subcontratistas, no asistencia). Nada en Chile | Ninguna |
| 2 | Especialidades fuera de secuencia | Nada. Tomok (Devpost) toca programación pero desde el reporte diario | Casi ninguna |
| 3 | Una especialidad daña a otra | Nada | Ninguna |
| 4 | Instrucciones perdidas en fotos/WhatsApp | Aerus y "buildandserve" atacan comunicación y documentos, pero de seguridad; no instrucciones de obra | Parcial, solo seguridad |
| 5 | Reportes diarios de memoria | 2025 fue de reportes/planillas de prevención; LynkPro y SiteOps en Devpost (reporte diario general) | **Cubierta** en prevención; abierta en avance/producción |
| 6 | Oficina no ve el terreno | Reto Construye Academia pide medir avance con precisión; Obra Scan 360 (foto/dron); conferencia Camacol. Su idea previa (video diario vs Gantt) ya tiene vecinos | **Existe actividad**; sin producto ganador de hackathon publicado |
| 7 | Materiales con errores/entregas tardías | Obra Scan 360 (pérdida y excesos de stock); Fraguando Lab (visibilidad de pedidos, lado proveedor de hormigón) | Parcial; lado proyecto/obra casi vacío |
| 8 | Hormigón que no llega a tiempo (junta fría) | Fraguando Lab ataca logística y visibilidad del pedido desde el proveedor. Ningún hackathon en el lado obra | Proveedor sí; obra no |
| 9 | Robos en obra / bodega | Pitch UBB en Concepción (inventario de bodega) y Obra Scan 360 (materiales). No hay antirrobo | Parcial, inventario |
| 10 | Calor extremo | Nada | Ninguna |
| 11 | Aseo que nadie asume | Nada | Ninguna |
| 12 | Falta de mano de obra polivalente | Solo contexto (informalidad 40-60%, cifra sin fuente primaria; mismo artículo de Portafolio) | Ninguna |
| 13 | Jefe de obra saturado | Nada directo; las bases 2026 lo implican en Track 2 | Ninguna |

Lectura: en hackathons previos solo se tocaron prevención, avance (en concursos estudiantiles) y
bodega. Los dolores 1, 2, 3, 10, 11, 12 y 13 no tienen proyecto previo visible, así que no se puede
afirmar que sean "dolores validados por el sector": significa que nadie los ha publicado, no que
no duelan.

## 5. Qué recompensaron los jueces (lo discoverable)

- **Rúbrica 2025 (final de selección):** Originalidad e Impacto 30%, Viabilidad de Implementación
  30%, Profundidad Técnica 25%, Valor de Uso 15%. Viabilidad significa escalar, ser realista en
  entornos reales y usar herramientas abiertas con licencia adecuada. Impacto incluye reducción de
  carga administrativa, más presencia en terreno y mejoras medibles ([bases 2025](https://cdn.prod.website-files.com/66e9a5e2615abeb0c3fc387d/6908fdce25e1e87baac8b660_Bases%20Generales%20-%20Seguridad%20Sin%20papeleo.pdf)).
  La rúbrica 2026 cambia el peso hacia demo funcional (30%) y avance construido durante el evento
  (30%) ([bases 2026](2026-12-06-bases-hack-cchc-2026.md)).
- **Ganador 2025:** la nota universitaria dice que se valoró "pertinencia e innovación" (no hay acta);
  el equipo reportó que lo más difícil fue definir la idea y el cansancio ([UDD](https://ingenieria.udd.cl/noticias/2026/01/estudiantes-de-la-carrera-de-ingenieria-civil-en-informatica-udd-ganan-el-primer-lugar-en-la-hackathon-seguridad-sin-papeleo-organizada-por-la-cch/)).
- **Señal de continuidad:** la CChC ofrece hasta $10.000.000 para pilotos en obra real, y los
  organizadores impulsan publicar en código abierto; el criterio de viabilidad apunta a esto.
- **Jurado del Reto Construye Academia 2026 (Valparaíso):** presidido por un gerente comercial de una
  empresa socia; elogió que el proyecto "aborda un problema concreto con potencial práctico"
  ([G5 Noticias](https://g5noticias.cl/2026/06/23/reto-de-innovacion-equipo-de-inacap-gano-final-regional-con-solucion-basada-en-ia-para-mejorar-productividad-en-obras/)).
- **Ironsite (global):** ganó una solución que verifica sus propias predicciones con un segundo
  modelo y muestra el frame exacto ([UMD](https://www.cs.umd.edu/node/28134)).

## 6. Límites de esta búsqueda

- Sin acta, sin lista de finalistas, sin descripción funcional del ganador 2025 (pedir a la CChC o
  CommunityOS; innovacion@cchc.cl).
- No pude abrir los PDF de bases de Reto Construye Academia (error de red); sus citas vienen de
  extractos del buscador y deben verificarse.
- Devpost devolvió 403; esos proyectos se citan solo con lo que mostró el buscador.
- Los repos son públicos pero no se sabe cuáles eran finalistas; no se infiere ranking.

## Fuentes

- Luma, webinar: https://luma.com/8is04lbk
- Página del reto 2025: https://innovacion.cchc.cl/retos/seguridad
- Bases 2025: https://cdn.prod.website-files.com/66e9a5e2615abeb0c3fc387d/6908fdce25e1e87baac8b660_Bases%20Generales%20-%20Seguridad%20Sin%20papeleo.pdf
- Hack 2026 (tracks y resumen de 2025): https://innovacion.cchc.cl/hack2026cchc
- UDD, ganador: https://ingenieria.udd.cl/noticias/2026/01/estudiantes-de-la-carrera-de-ingenieria-civil-en-informatica-udd-ganan-el-primer-lugar-en-la-hackathon-seguridad-sin-papeleo-organizada-por-la-cch/
- SUSESO: https://www.suseso.gob.cl/605/w3-article-791477.html
- Repos: https://github.com/rodrigotobar-krivialabs/aerus-hackathon-cchc, https://github.com/Mrnooqmal/Hackaton_CCHC, https://github.com/Coragg/seguridad-sin-papeleo-backend, https://github.com/migueloip/seguridad_sin_papeleo, https://github.com/Brickdkk/Hackaton-CChC, https://github.com/mcluunaa/Hackaton-CChC-SafeCommunity, https://github.com/salchicasconpuree-png/Hackaton-CChcC-Informatica-UDD
- Reto Construye Academia: https://g5noticias.cl/2026/06/23/reto-de-innovacion-equipo-de-inacap-gano-final-regional-con-solucion-basada-en-ia-para-mejorar-productividad-en-obras/, https://www.mediabanco.com/alumnos-de-la-universidad-del-bio-bio-son-los-ganadores-del-reto-construye-academia-en-concepcion/, https://mediabanco.com/?p=282411, https://cl.socialab.com/uploads/Desafios/FINAL_Bases_Reto_Construye_Academia_2024.docx1.pdf, https://cl.socialab.com/uploads/Desafios/Bases_Reto_Construye_Academia_VB.pdf
- Construir Innovando: https://socialab.com/casos-empresas/assets/2023/construir-innovando-venture/caso.pdf, https://portalinnova.cl/final-reto-bim-ingestruc-se-corona-ganadora-de-un-desafio-marcado-por-la-colaboracion-y-la-transformacion/, https://portalinnova.cl/cchc-lanza-la-aceleradora-construir-innovando-para-acercar-tecnologias-a-los-desafios-de-la-construccion/, https://www.pauta.cl/actualidad/2026/07/31/cchcl-lanza-aceleradora-para-incoprorar-soluciones-tecnologicas-e-impulsar-la-innovacion-en-la-construccion.html, https://g5noticias.cl/2026/07/29/cchc-invita-a-empresas-de-la-region-de-valparaiso-a-sumarse-a-la-aceleradora-construir-innovando/
- Fraguando Lab: https://www.emol.com/noticias/Economia/2026/08/10/1208053/innovacion-convocatoria-construccion.html
- CDT / productividad: https://portalinnova.cl/cdt-y-lean-construction-institute-impulsan-la-preconstruccion-colaborativa-en-chile-con-encuentro-tecnico/, https://uchile.cl/noticias/236313/hacia-un-ecosistema-tecnologico-y-sustentable-de-la-construccion
- Foco PrevenIA: https://portalinnova.cl/?p=258716
- Globales: https://www.cs.umd.edu/node/28134, https://devpost.com/software/tomok, https://devpost.com/software/lynkpro, https://devpost.com/software/siteops-ai, https://github.com/Kliton1/aec-hackathon-agent, https://github.com/jkhari14/aec_hackathon_smart_plan, https://www.engineering.com/trimble-names-0-60-challenge-winners/
- LatAm: https://www.portafolio.co/economia/empleo/siete-de-cada-diez-constructores-en-america-latina-entregan-tarde-y-el-problema-no-es-la-falta-de-tecnologia-508312, https://www.portafolio.co/tecnologia/construccion-incorpora-inteligencia-artificial-en-campo-con-nueva-solucion-tecnologica-638604
- Platanus Hack: https://www.df.cl/df-mas/punto-de-partida/36-horas-de-programacion-nonstop-asi-fue-la-primera-platanus-hack
