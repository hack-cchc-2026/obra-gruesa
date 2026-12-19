# R3-A. Inventario de tipos de información en una obra de edificación (Chile) que un agente podría integrar

Fecha: 19 dic 2026. Pedido del mentor de hormigón (sesión 19 dic): clasificar las fuentes en **se
ingresa / se escucha / se ve** y "buscar tres de cada una". Contexto: Track 2, Hack CChC 2026; dolor
reencuadrado = "el frente no está listo cuando llega la cuadrilla, el subcontrato o el camión" y "los
cambios no llegan al afectado" (ver `../sintesis/2026-12-19-reencuadre-dolor-entrevista-2.md`).

**Convenciones.** `[V]` verificado en la fuente citada (al final); `[NV]` no verificado, es conocimiento
general del rubro o inferencia mía. Frecuencia: T = tiempo real, H = horaria, D = diaria, S = semanal,
E = por evento, M = mensual. Estructura: **Alta** (campos fijos, XML/CSV/IFC), **Media** (planilla con
columnas pero libres), **Baja** (texto libre, imagen, audio). Los formatos "típicos hoy" son
observaciones del rubro en general, no una encuesta; los de obras medianas están por validar con un jefe de
obra (hueco de evidencia ya señalado: ninguna entrevista es a un jefe de obra).

Siglas de actores: JO jefe de obra, OT oficina técnica, CAP capataz, SUB subcontrato, ITO inspección
técnica de obra, PREV prevencionista, BOD bodega/bodeguero, PROV proveedor, MAN mandante, ADM
administrador de obra, CC oficina central.

---

## 0. Hallazgo previo: lo que **sí** se puede verificar de lo legal y lo público

- **Libro de Obras (LGUC/OGUC).** La Ley 20.703 (registros de ITO y revisores) tipifica como infracción
  leve no anotar en el Libro de Obras los cambios a planos o especificaciones (art. 7) [V: BCN / MINVU
  ley 20703]. Un borrador de la modificación de la OGUC lo define como documento "en soporte de papel o
  digital", parte del expediente oficial de la obra, actualizado durante la ejecución; MINVU respondió
  que el libro digital se vería "en otra modificación" [V, borrador de consulta, **vigencia actual no
  confirmada**]. El número exacto de artículo OGUC (suele citarse 1.2.7) **no pude confirmarlo** [NV].
  En obra pública, la DGOP del MOP ya exige un estándar de comunicaciones para el Libro de Obra Digital
  (calidad, prevención de riesgos, medio ambiente, participación ciudadana) [V: oficio DGOP 093 y
  DGOP012].
- **Guía de despacho electrónica.** DTE tipo 52, XML con esquema del SII; el formato vigente publicado es
  la versión 2.5 de febrero 2026; la obligación de emitirla en formato electrónico viene de la Ley 21.131
  [V: SII, Res. 121/2026]. Hay Libro de Guías de Despacho electrónico [V]. Para un hackathon: el XSD
  público permite **generar guías sintéticas válidas**.
- **Subcontratación (Ley 20.123).** Arts. 183-A y ss. del Código del Trabajo; el reglamento es el DS 319
  de 2006 [V: BCN]. El F30-1 es el certificado de cumplimiento de obligaciones laborales y previsionales
  por obra y período, hoy solicitado en el portal Mi DT [V: DT]. La empresa principal tiene derecho de
  retención (art. 183-C) [V, vía fuente comercial; confirmar con la norma].
- **DS 44 (gestión preventiva de riesgos laborales).** Exige matriz IPER por puesto de trabajo, con
  revisión al menos anual [V: ACHS, IST]. **No pude verificar** cómo articula el AST/ART en faenas [NV];
  el AST/ART es práctica de prevención habitual en obra, no un formulario único oficial [NV].
- **Hormigón.** NCh1017 (confección y curado de probetas en obra), NCh1037 (compresión), NCh170
  (requisitos generales; la versión 2016 introduce madurez) y NCh3565 (cómo medir madurez) [V: Manual
  de ensayos MINVU-ICH 2025 y artículos]. **No encontré un formato tipo de informe de ensayo** [NV].
- **Last Planner en Chile.** IMPERA (PUC) mide PPC, PCR (restricciones liberadas) y CNC (causas de no
  cumplimiento) con >800 semanas y >4.000 causas de 23-25 obras [V: Masterclass PUC]. PPC = actividades
  completadas / comprometidas [V].

---

## 1. Canal (1): SE INGRESA (alguien lo tipea o sube un documento)

Tabla compacta; el detalle de campos clave y muestras va más abajo. Productor → consumidor.

| # | Tipo (término obra / English) | Qué contiene | Produce → consume | Formato típico hoy | Frec. | Estructura | Origen legal |
|---|---|---|---|---|---|---|---|
| 1 | **Programa / Carta Gantt** / master schedule | Partidas, duraciones, dependencias, hitos, fechas contractuales | OT/JO → todos, MAN, CC | MS Project (.mpp/.xml), Primavera P6 (.xer), Excel, PDF impreso; Ipsum/IMPERA en Lean | S-M | Alta si .mpp/.xer; Media si Excel | Contrato (bases/ plazos) [NV] |
| 2 | **Lookahead** (programa intermedio 3-6 sem.) | Subconjunto del Gantt con prerrequisitos y restricciones por semana | OT/JO → CAP, SUB | Excel, IMPERA/Ipsum, pizarra con post-its | S | Media | No [V: práctica LPS] |
| 3 | **Plan semanal (LPS) y PPC** | Compromisos de la semana por frente/cuadrilla, cumplido sí/no | JO/CAP/SUB → OT, CC | Excel, IMPERA, papel en reunión | S | Media | No |
| 4 | **Restricciones** / constraints log | Qué falta para liberar una actividad (material, plano, permiso, frente previo), responsable, fecha | OT → JO, PROV, SUB | Excel, IMPERA | S (revisión D) | Media | No |
| 5 | **CNC** causas de no cumplimiento | Categoría de causa por compromiso fallido (subcontrato, frente no listo, clima, diseño...) | JO/OT → CC, investigación | IMPERA, Excel | S | Alta (catálogo cerrado de causas) | No |
| 6 | **Presupuesto / itemizado / APU** | Partidas, cantidades, precios unitarios | OT/CC → JO, MAN | Excel, Presto, Opus, S10 [NV] | Al inicio, cada cambio | Media-Alta | Contrato suma alzada/serie precios [NV] |
| 7 | **Cubicaciones** / take-off | Cantidades por partida y por piso/frente | OT → compras, SUB | Excel, PDF, desde BIM (si hay) | E | Media | Contrato |
| 8 | **Estado de pago (EP)** de subcontrato y de mandante | Avance valorizado por partida, retenciones, anticipos | SUB/OT → JO, ADM, MAN, ITO | Excel + PDF firmado | M (a veces quincenal) | Media | Contrato; Ley 20.123 (retención y F30-1 antes de pagar) [V] |
| 9 | **Orden de compra (OC)** | Ítems, cantidades, fecha de entrega pedida, proveedor, destino | OT/ADM/bodega → PROV, CC | ERP (iConstruye, Sienge/Prevision, INQSOL), Excel, correo | E | Alta (ERP) | Tributario general |
| 10 | **Solicitud de materiales / pedido de bodega** | Qué se necesita, para qué partida, para cuándo | CAP/JO → BOD/OT | Papel, WhatsApp, planilla | D | Baja-Media | No |
| 11 | **Guía de despacho electrónica (DTE 52)** | Emisor, receptor, ítems, cantidades, patente, fecha/hora | PROV → BOD, ADM | XML SII + PDF; foto del papel firmado | E | **Alta** | Ley 21.131, SII Res. [V] |
| 12 | **Factura (DTE 33/34)** | Monto, ítems, OC referenciada | PROV → ADM, CC | XML SII (RCV), PDF | E | **Alta** | SII [V] |
| 13 | **Vale de consumo / salida de bodega / stock** | Qué salió, quién lo retiró, a qué partida | BOD → OT, CC | Papel, ERP, Excel | D | Media | No |
| 14 | **Planos y versiones** (arquitectura, estructura, sanitaria, eléctrica, clima) | Geometría, cotas, revisión (rev. A, B...), fecha | Proyectistas/OT → JO, CAP, SUB | PDF, DWG, Revit/RVT, IFC; carpeta/Drive/correo; impreso en obra | E (semanas) | Media (DWG/IFC Alta; PDF Baja) | Permiso de edificación; Ley 20.703: cambios deben anotarse en Libro de Obras [V] |
| 15 | **Especificaciones técnicas (EETT)** | Calidades, normas, marcas, procedimientos por partida | Proyectistas → OT, ITO, SUB | PDF/Word | Al inicio, con modificaciones | Baja | Permiso y contrato |
| 16 | **RDI / consultas / RFI** | Pregunta de obra a proyectista/mandante y respuesta | OT/JO → proyectista, MAN | Correo, Excel, plataformas (Procore, etc.) | E | Media | Contrato |
| 17 | **Órdenes de cambio / aumentos de obra** | Cambio de alcance, precio y plazo | MAN/ITO → JO, OT, SUB | PDF firmado, Excel, correo | E | Media | Contrato; modificaciones deben quedar en Libro de Obras [V: Ley 20.703 art. 7] |
| 18 | **Libro de Obra** | Anotaciones numeradas: instrucciones del ITO, cambios, hechos relevantes | ITO/JO/arquitecto/calculista → todos; Municipalidad/DOM | Papel foliado (privado); digital en obra pública MOP | E (D en obras activas) | Baja (texto libre) pero con fecha, autor y folio | **OGUC / LGUC; Ley 20.703 art. 7 [V]**; estándar DGOP para LOD [V] |
| 19 | **Protocolos de calidad / checklists de recepción** (moldaje, enfierradura, hormigonado, instalaciones) | Lista de verificación por elemento y frente, firmas; "frente listo" formal | CAP/OT/calidad/ITO → JO, PROV (para hormigonar) | Papel con firmas, PDF, apps tipo Fieldwire/iConstruye Calidad [NV] | E (diario en obra gruesa) | Media (campos fijos) | Contrato y sistema de gestión (ISO 9001) [NV] |
| 20 | **Ensayos de hormigón** (probetas, asentamiento, madurez) | Resistencia a 7/28 días, asentamiento, ID de camión/elemento | Laboratorio → OT, PROV, ITO, calculista | PDF del laboratorio, Excel | E (7/28 d) | Media | NCh1017, NCh1037, NCh170 [V]; NCh3565 madurez [V] |
| 21 | **No conformidades (NC) / observaciones / punch list** | Defecto, ubicación, responsable, plazo, cierre | ITO/MAN/calidad → JO, SUB | Excel, PDF, apps | E | Media | Contrato / ISO [NV] |
| 22 | **Tarja / asistencia / control de acceso** | Quién estuvo, horas, cuadrilla, partida | CAP/ADM → OT, RR.HH., SUB | Papel, reloj control, tarja diaria, Excel | D | Media | Código del Trabajo (control de asistencia) [NV] |
| 23 | **Contratos de subcontrato + documentación laboral** | Alcance, plazo, precio, F30-1, cotizaciones, certificado de accidentabilidad, seguros | SUB/ADM → CC, PREV | PDF, carpeta | Mensual (F30-1) | Baja-Media | **Ley 20.123 + DS 319 [V]**; F30-1 en Mi DT [V] |
| 24 | **AST/ART, charlas de 5 minutos, MIPER** | Riesgos por tarea, medidas, firmas de asistentes | PREV/CAP → trabajadores, PREV, ISL/mutual | Papel firmado, PDF, apps | D | Media | **DS 44 (matriz IPER) [V]**; AST/ART como práctica [NV] |
| 25 | **Permisos de trabajo** (altura, caliente, espacios confinados, izaje, cierres de vía) | Autorización puntual con condiciones | PREV/JO → CAP, SUB | Papel, formularios | E | Media | Normativa preventiva y procedimientos propios [NV] |
| 26 | **Informe ITO / informe de avance al mandante** | Avance físico y financiero, observaciones | ITO/JO → MAN | PDF/Word/Excel | S-M | Baja-Media | Contrato; LGUC art. 143 (ITO) [V: Ley 20.703 hace referencia] |
| 27 | **Parte diario / reporte diario de obra** | Dotación, equipos, actividades, clima, incidentes, de memoria | JO/ADM/CAP → CC, MAN | Excel, Word, WhatsApp, apps | D | Baja-Media | No (contrato) |
| 28 | **Programa de hormigonado / pedido de hormigón** | Elemento, m³, tipo, fecha y hora, bomba | OT/CAP/ADM/bodeguero → PROV | Llamada, WhatsApp, app del proveedor | E (semanas antes + confirmación) | Media | No |

**Notas por tipo clave para el dolor (más detalle):**

- **Planos y versiones (14).** Es la fuente contra la cual contrastar (pedido del mentor de hormigón: "aunque sea una
  servilleta"). Estructura real: PDF por especialidad y revisión. Se puede detectar un cambio comparando
  *cuadros de revisiones/ rótulos* o diferencia visual entre revisiones (visión) sin necesidad de BIM.
- **Libro de Obra (18).** Es el registro legalmente relevante donde *debería* estar el cambio; en la
  práctica llega tarde o incompleto [NV]. Fuente ideal para detectar "quién debía enterarse".
- **Guía de despacho (11).** La única con **estructura alta, obligatoria y que ya está en digital**;
  disparador natural de "llega un camión/material" (hora real, patente, qué trae).
- **Protocolos (19).** Aquí vive formalmente el "frente listo". Si el protocolo de hormigonado no está
  firmado, el frente no está listo.

---

## 2. Canal (2): SE ESCUCHA

| # | Tipo | Qué contiene | Produce → consume | Formato hoy | Frec. | Estructura | Origen legal | Datos de muestra |
|---|---|---|---|---|---|---|---|---|
| 29 | **Audio de WhatsApp** (pedidos, avisos, "ya está listo") | Instrucciones y estado en lenguaje natural | CAP/JO/SUB/BOD ↔ todos | Mensajes de voz (.opus) | T | Baja | No | No hay público. Generar sintético (voz) |
| 30 | **Reunión semanal de planificación (LPS)** y reuniones de coordinación/ITO | Compromisos, restricciones, quién avisa a quién | JO/OT/SUB/ITO | Voz, acta en Word/Excel, a veces nada | S | Baja | Contrato (reuniones de obra) [NV] | Grabar simulacro con el equipo |
| 31 | **Radio / walkie-talkie** | Coordinación de grúa, izaje, bodega ("sube el camión") | CAP, gruero, JO | Voz sin registro | T | Baja | No (señaleros en izaje: normativa preventiva [NV]) | No hay |
| 32 | **Llamadas** (proveedor-obra, obra-oficina) | Confirmaciones de pedidos, cambios de hora | JO/ADM ↔ PROV, CC | Teléfono, sin registro | T | Baja | No | No hay |
| 33 | **Charla de 5 minutos / charla de seguridad** | Riesgos del día, asistencia | PREV/CAP → cuadrilla | Voz + registro de firmas | D | Baja (la hoja es Media) | DS 44 / prevención [V parcial] | No hay |
| 34 | **Mensajes de texto de WhatsApp (grupos de obra)** | Fotos, avisos, planos reenviados | Todos | Chat exportable (.txt + media) | T | Baja | No | Exportación sintética; **no hay público** |

Nota: el audio y el chat son la fuente **más rica y menos estructurada**; el dato (cambio, hora, frente)
hay que extraerlo con un modelo de voz a texto (en Chile hay ruido y modismos) y luego un extractor de
entidades. Esto se puede probar con grabaciones sintéticas en español de Chile; **no encontré datasets
públicos de audio de obra chilena** [NV: no se buscó en profundidad].

---

## 3. Canal (3): SE VE

| # | Tipo | Qué contiene | Produce → consume | Formato hoy | Frec. | Estructura | Origen legal | Datos de muestra |
|---|---|---|---|---|---|---|---|---|
| 35 | **Fotos por WhatsApp** | Evidencia puntual (frente, defecto, entrega) | CAP/JO/PREV/ITO | JPEG con metadato EXIF (fecha, a veces GPS) | E | Baja | No | SODA (19.846 imágenes, VOC) [V: arXiv 2202.09554]; Roboflow Universe (varios, licencias variables) [V] |
| 36 | **Cámaras fijas / en grúa (time-lapse)** | Panorama continuo del avance | CC/JO/MAN | RTSP/MP4, nube del proveedor | T / cada 5-15 min | Baja | No (privacidad de datos personales, Ley 19.628 [NV]) | Dataset de 1.046 frames de 4 cámaras fijas [V: PMC8933580] |
| 37 | **Cámara de casco / recorrido en video** | Recorrido diario del frente | JO/ITO | MP4 | D | Baja | No | OpenConstruction cataloga **51 datasets visuales** (imágenes, video, nubes de puntos) [V: arXiv 2508.11482] |
| 38 | **360° (OpenSpace, Spybee, etc.)** | Captura por recorrido, ligada a plano/BIM | OT/CC/MAN | Fotos 360, plataforma del proveedor | S | Media (si hay referencia al plano) | No | No encontré 360 abierto de obra [NV] |
| 39 | **Dron** | Ortomosaico, volumen de acopios, fachada, cubierta | CC/OT | Imagen, nube de puntos | S-M | Baja-Media | DAN 151 DGAC (vuelo de drones) [NV] | AIDCON: 9.563 máquinas, imágenes aéreas [V: resultado de búsqueda] |
| 40 | **Series de detección de cambio** | Mismas vistas en el tiempo | OT | Pares de imágenes | S | Baja | No | iVISION-2DCD (ICRA 2026) [V: resultado de búsqueda] |

Visión útil para el dolor: PPE y personas son los más abundantes en datasets públicos, pero **no
resuelven "frente listo"** (moldaje armado, enfierradura, camión en puerta). Esa señal hay que
construirla con fotos propias (o sintéticas) [S: supuesto mío].

---

## 4. Sensores / IoT (se ve o se mide; los dejo aparte porque no son ni lo uno ni lo otro)

| # | Tipo | Qué contiene | Formato hoy | Frec. | Estructura | Muestra |
|---|---|---|---|---|---|---|
| 41 | **Madurez del hormigón** (sensores de temperatura embebidos) | Curva de madurez → resistencia estimada; decide desmolde/descimbre | Plataforma del fabricante; **NCh3565 define el método** [V] | T (cada 15 min) | Alta | Sintetizable con la ecuación de Nurse-Saul [NV]; no hay público chileno |
| 42 | **Clima en obra** (estación, anemómetro de grúa) | Viento, temperatura, humedad, lluvia | Estación IoT, grúa | T | Alta | DMC (ver §5) |
| 43 | **Control de acceso (RFID/biométrico/QR)** | Quién entra y sale, a qué hora | Software del control, planillas | T | Alta | No público; sintetizable |
| 44 | **GPS de camiones mixer y maquinaria** | Posición, ETA, velocidad | Telemetría del proveedor de hormigón | T | Alta | No público; **ETA del camión es el dato que el proveedor ya tiene** [S: supuesto, hay que confirmar con el mentor de hormigón] |
| 45 | **Sensores de prevención** (TGBH/calor, ruido, polvo) | Índice de estrés térmico | Equipos portátiles | H | Alta | DS 594 art. 96/98 bis ya exigen medir/seguir alertas (según el doc de integración) [V en el repo, no re-verificado aquí] |

---

## 5. Información **externa** al proyecto

| # | Tipo | Qué contiene | Fuente | Formato | Frec. | Estructura | Muestra / acceso |
|---|---|---|---|---|---|---|---|
| 46 | **Clima DMC** | Pronóstico 5 días; estaciones; condiciones de riesgo de incendio | Portal de Servicios Climáticos de la DMC | JSON (servicios web), modelo WRF basado en GFS; registro puede requerirse en algunos productos | H / D | Alta | [V: climatologia.meteochile.gob.cl]. **No hallé API pública documentada con endpoints**: requiere registro [NV] |
| 47 | **Despacho del proveedor de hormigón** | Pedido, hora de salida de planta, ETA, volumen | App/portal/WhatsApp del proveedor | Propietario | T | Alta (interno) | Solo con convenio. El mentor de hormigón lo tiene [S] |
| 48 | **Tráfico** | Tiempo de viaje planta-obra | Google/Waze/Here (API de pago), tráfico de Santiago | JSON | T | Alta | Sintetizable; [NV] sobre costo/licencia |
| 49 | **Feriados y calendario** | Feriados legales, días no laborables, "puentes" | Datos abiertos (p. ej. API pública de feriados de Chile) [NV: no verifiqué endpoint] | JSON | A | Alta | Trivial de bajar |
| 50 | **Normativa y precios públicos** | Bases de licitación, EETT tipo, itemizados de obras públicas | Mercado Público/ChileCompra, MOP, SERVIU | PDF, API | E | Baja-Media | Ver §6 |

---

## 6. Datos de muestra: qué se puede usar en un hackathon

| Recurso | Qué da | Estado | Fuente |
|---|---|---|---|
| **API Mercado Público** | Licitaciones y órdenes de compra de >1.000 entidades; ticket con Clave Única; consultas por código, fecha, estado | [V] pero **se anuncia reemplazo de las API en 2026** (licitación de agosto 2026) | chilecompra.cl/api |
| **OCDS Chile (Open Contracting)** | Procesos de compra 2022 a nov 2026, JSON/CSV/Excel, CC0, ~2 GB | [V] | data.open-contracting.org/en/publication/144 |
| ... sobre obras públicas | El portal advierte que MOP y MINVU deben usar Mercado Público **excepto obras**, por lo que licitaciones de obras MOP/SERVIU probablemente **no están completas** ahí [V la advertencia; la conclusión es inferencia mía] | [NV] | idem |
| **Bases y EETT de licitaciones SERVIU/MOP** | PDF públicos con EETT, itemizado, programa de obra | [NV: no navegué los portales; suelen estar en mercadopublico.cl, mop.gob.cl y serviu regionales] | n/a |
| **Libro de Obra Digital, MOP** | Estándar de comunicaciones (campos mínimos, ámbitos) | [V: documento DGOP012] | dgop.mop.gob.cl |
| **Esquema XML DTE (guía de despacho, factura)** | XSD y formato v2.5 (feb 2026) | [V] | sii.cl |
| **Manual de ensayos de hormigón MINVU-ICH 2025** | Procedimiento y datos del ensayo de probetas | [V] | minvu.gob.cl |
| **IFC de ejemplo** | buildingSMART "Sample-Test-Files" (IFC 2x3, 4.0.2.1, 4.3.2.0), copyright buildingSMART, repo orientado a certificación [V]; IfcOpenShell/files [V]; Schependomlaan (ROOT bv, Archicad) en openBIMstandards [V]; Duplex Apartment como modelo común IFC2x3 [V como mención; repo oficial no confirmado] | **Falta confirmar** qué archivos tienen estructura y sanitaria | github.com/buildingSMART/Sample-Test-Files, github.com/IfcOpenShell/files |
| **Imágenes y video** | SODA (19.846 imgs; VOC); Roboflow Universe (varios, p. ej. "Construction Site Safety" CC BY 4.0); OpenConstruction (catálogo de 51); AIDCON; iVISION-2DCD; ConSynth-X sintético (34.199 imgs) | [V] existencia; **licencias por revisar** una a una | ver fuentes |
| **Gantt de ejemplo** | No encontré un Gantt chileno real abierto. Formularios tipo de plan semanal en tesis PUCE (Ecuador) y PUCP/UNI (Perú) [V que existen; formato no verificado] | Fabricar uno sintético | repositorios de tesis |
| **IMPERA / LPS Chile** | Resultados agregados (PPC, PCR, CNC) de la PUC; el dato crudo no es público [V que es agregado] | n/a | PUC Masterclass |

---

## 7. Qué 8-10 tipos conviene **cruzar** para el dolor "el frente no está listo / el cambio no llega"

Criterio: (a) responde la pregunta "¿está listo el frente para recibir X en las próximas horas/días?" o
"¿a quién le afecta este cambio?", (b) tiene **fecha/hora y ubicación (frente, piso, eje)**, (c) se puede
conseguir o sintetizar, (d) el mentor de hormigón lo pediría: "contrastar contra algo original".

| Rango | Tipo | Rol en el cruce | Canal |
|---|---|---|---|
| 1 | **Plan semanal / lookahead (2, 3)** | Lo prometido: qué frente se libera y cuándo; "lo original" | Ingresa |
| 2 | **Restricciones (4) + CNC (5)** | Qué falta; el historial de por qué fallaron | Ingresa |
| 3 | **Planos y versiones (14)** | Qué cambió y en qué especialidad | Ingresa |
| 4 | **Libro de Obra / órdenes de cambio / RDI (17, 18, 16)** | La fuente formal del cambio y su fecha | Ingresa |
| 5 | **Protocolos de calidad (19)** | "Frente listo" formal: moldaje, enfierradura, instalaciones recibidas | Ingresa |
| 6 | **Guía de despacho y OC (11, 9)** | Qué llega, a qué hora; pedido vs entrega | Ingresa |
| 7 | **Pedido de hormigón + ETA del camión (28, 44, 47)** | El evento crítico con deadline duro (vida ~2 h, según E1) | Ingresa/externo |
| 8 | **Audio/WhatsApp del grupo de obra (29, 34)** | El estado real y los cambios informales; el "no me avisaron" | Escucha |
| 9 | **Foto del frente o recorrido (35, 37)** | Evidencia no declarada de que el frente está/no está listo (soporta el supuesto "la gente se equivoca, no miente") | Ve |
| 10 | **Clima DMC + feriados (46, 49)** | Contexto barato que mueve la fecha (lluvia, puente) | Externo |

Cruces de mayor valor (hipótesis de diseño, [S]):

1. **Plano rev. nueva (14) × lista de actores/frentes × plan (2)** → "este cambio afecta a sanitaria, piso 5,
   semana 3; no consta que lo sepa" (dolor 2 de la sesión con el mentor de hormigón).
2. **Pedido de hormigón (28) × protocolo de hormigonado (19) × foto/audio del frente (35, 29) × clima (46)** →
   "el camión sale a las 8:00; el protocolo no está firmado y el audio del grupo dice que falta enfierradura".
3. **Restricciones (4) × guía de despacho (11) × plan semanal (3)** → "el material de la restricción R-17 no ha
   llegado; el compromiso del miércoles está en riesgo".
4. **Libro de Obra (18) × lista de actores** → "se anotó el cambio; ¿quién no lo ha acusado?".

**Qué se descarta como integración inicial** por baja relación con el dolor o por saturación: BIM completo,
drones, madurez del hormigón, control de acceso, presupuesto/APU, estados de pago.

---

## 8. Dataset mínimo viable para la demo

Objetivo: demostrar **un caso de punta a punta** (cambio o frente no listo → aviso de tres líneas al afectado
→ acuse) con datos sintéticos pero plausibles. Lo mínimo que hace falta (todo fabricable en horas; **no
hay datos reales públicos para esto**):

1. **Programa/lookahead** de 3 semanas, ~25 actividades, 2 pisos de obra gruesa, 4 especialidades
   (estructura, sanitaria, eléctrica, terminaciones), con restricciones y responsables. Excel o CSV.
2. **Lista de actores y frentes** (organigrama de obra): 8-10 actores, qué especialidad y qué frente
   atienden (hipótesis S3 del reencuadre).
3. **Dos revisiones de plano** de una misma planta (PDF; estructura y sanitaria) con un cambio de ~2 cm,
   para reproducir el caso del mentor de hormigón; idealmente basado en un plano real anonimizado o en un IFC de ejemplo.
4. **Una entrada del Libro de Obra** y **una orden de cambio** (texto) con fecha.
5. **Una guía de despacho electrónica sintética** (XML válido según XSD del SII) y la **orden de compra** que la
   origina.
6. **Un pedido de hormigón** con hora y un **protocolo de hormigonado** (firmado/sin firmar).
7. **Un audio de WhatsApp** (15-30 s, voz chilena, ruido de obra) y **2-3 fotos** del frente (listo / no listo).
8. **Pronóstico DMC** de los 3 días del escenario (o un JSON sintético con la misma forma).

Con eso se puede mostrar: *detectar* (diff de plano o falta de protocolo), *identificar al afectado* (tabla de
actores), *redactar y enviar el aviso* y *medir* "tiempo desde el cambio hasta que el afectado lo supo".
Los tres ejemplos por canal que pidió el mentor de hormigón, listos para su presentación:

- **Se ingresa:** nueva revisión de plano, guía de despacho, plan semanal/restricciones.
- **Se escucha:** audio de WhatsApp, reunión semanal, radio.
- **Se ve:** foto de WhatsApp, cámara fija/en grúa, recorrido en video.

**Validación pendiente (ordenada por riesgo):** (1) pedir a un jefe de obra o al mentor de hormigón un plano con dos
revisiones y un Excel de lookahead reales anonimizados; (2) confirmar si el proveedor de hormigón expone
ETA o estado del pedido (¿quién pide hoy el hormigón?); (3) confirmar si en obras medianas el Libro de Obra
es de papel; (4) ver si la API de DMC está disponible sin trámite.

---

## Fuentes

- Ley 20.703 (BCN y MINVU): https://www.bcn.cl/leychile/navegar?idNorma=1055816 ; https://participacionciudadana.minvu.gob.cl/sites/default/files/ley_20703_0.pdf ; art. 7: https://iura.cl/20703/7
- Libro de Obra, propuesta de modificación OGUC y respuesta ministerial: https://participacionciudadana.minvu.gob.cl/sites/default/files/respuesta_ministerial_calidadagilizacion.pdf ; https://www.aoa.cl/wp-content/uploads/2024/01/Observaciones-AOA_decreto_calidad_a_consulta_publica_-14.05.2021.pdf
- MOP, estándar de comunicaciones del Libro de Obra Digital: https://dgop.mop.gob.cl/uploads/sites/5/2024/08/DGOP012.pdf ; https://dgop.mop.gob.cl/areasdgop/ContratosConsultorias/Documents/OF-DGOP%20-%2014655824%20-%20093%20(Carpeta%20Digital).pdf
- SII, guía de despacho y formato DTE: https://www.sii.cl/factura_electronica/factura_mercado/formato_dte_202602.pdf ; https://www.sii.cl/normativa_legislacion/resoluciones/2026/reso121.pdf ; https://www.sii.cl/servicios_online/1039-formato_xml-1184.html
- Ley 20.123 y F30-1 (Dirección del Trabajo, BCN): https://www.dt.gob.cl/portal/1626/w3-article-93827.html ; https://www.bcn.cl/leychile/navegar?idNorma=257655 ; https://www.mintrab.gob.cl/ley-de-subcontratacion/
- DS 44 / matriz IPER: https://achs.cl/decreto-44/matriz-de-identificacion-de-peligros-y-evaluacion-de-riesgos/ ; https://ist.cl/wp-content/uploads/2025/04/Lanzamiento_post_DS44_6_8.pdf ; https://previsionsocial.gob.cl/DS44/
- Ensayos de hormigón (Manual MINVU-ICH 2025): https://www.minvu.gob.cl/wp-content/uploads/2025/03/MANUAL-ENSAYOS-DE-HORMIGON-2025.pdf
- DMC, Portal de Servicios Climáticos: https://climatologia.meteochile.gob.cl/application/index/acercaDe ; https://climatologia.meteochile.gob.cl/application/documentacion/getDocumento/24
- Last Planner / IMPERA (PUC): https://educacionprofesional.ing.uc.cl/app/uploads/2025/08/Masterclass-Diplomado-Lean-PM-LFA.pdf ; https://iglc.net/papers/Details/1788
- ChileCompra API y OCDS: https://www.chilecompra.gob.cl/api/ (redirige desde chilecompra.cl/api) ; https://data.open-contracting.org/en/publication/144
- IFC de ejemplo: https://github.com/buildingSMART/Sample-Test-Files ; https://github.com/IfcOpenShell/files ; https://forums.buildingsmart.org/t/ifc-sample-files-on-github/1389
- Imágenes/video: SODA https://arxiv.org/pdf/2202.09554 ; OpenConstruction https://arxiv.org/abs/2508.11482 ; iVISION-2DCD https://arxiv.org/pdf/2607.03553 ; ConSynth-X https://arxiv.org/pdf/2609.24075 ; cámaras fijas https://pmc.ncbi.nlm.nih.gov/articles/PMC8933580 ; Roboflow Universe (ejemplos) https://universe.roboflow.com/shreyashacxtech/construction-site-safety-jfdrt

**Límites de esta investigación:** los resultados de búsqueda se leyeron en extracto (solo se abrieron 3
páginas completas: OCDS, buildingSMART, OpenConstruction); no se verificó el texto vigente del artículo
OGUC del Libro de Obras, la API de la DMC, el contenido de los IFC de buildingSMART ni las licencias de los
datasets de imágenes. Los formatos "típicos hoy" y las frecuencias de las obras medianas chilenas son
conocimiento general del rubro, sin encuesta.
