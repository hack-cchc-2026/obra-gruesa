# R2: qué hacen de verdad solos los "agentes" de los competidores más cercanos

Fecha: 19 dic 2026. Continúa `../sintesis/2026-12-18-dolores-track-2.md` (punto 3 de la segunda ronda) y
`2026-12-18-c-startups-chile-latam.md`. Pregunta: separar la **acción autónoma documentada** del
marketing, para Spybee, Prevision/Sienge, Vobi, Ipsum/ProPlanner y agentes de obra globales.

Método y límites: búsqueda web + lectura de páginas de producto, centros de ayuda y prensa. No pude ver
videos de YouTube (sin transcripciones accesibles), ni LinkedIn, ni los sitios de Spybee e Ipsum (el de
Spybee v3 es una página dinámica que solo devolvió el título; `ipsumapp.co` devolvió vacío; Touchplan y
Kojo-BusinessWire dieron 403). Por eso en varias filas la evidencia es "solo afirmaciones de prensa".
Las etiquetas de calidad de evidencia son: **[Doc]** documentación o página de producto que describe
pasos concretos; **[Caso]** caso de cliente con números (de la propia empresa); **[Prensa]** nota
periodística o comunicado; **[Claim]** solo marketing; **[-]** sin dato. Todo lo que dice un modelo de
búsqueda sobre una página lo leí como "resumen de la página", no como verificación independiente.

## Resumen ejecutivo

1. **Ningún producto revisado persigue restricciones o confirma subcontratos de punta a punta con
   evidencia pública.** Lo más cercano a "confirmar con el subcontrato por llamada/texto y escalar" es
   **Buildalytic (Brody)**, de EE. UU., y su evidencia son casos de la propia empresa, no pruebas
   independientes. Es además un producto de reporte diario y papeleo de subcontratos, no de plan semanal.
2. **Spybee**: el discurso es el más agresivo ("la obra se gestiona sola", agentes que ajustan el
   programa "sin intervención manual"), pero **no hay documentación pública de qué decide el agente,
   de qué aprobación existe ni de métricas**. Y **no encontré ninguna evidencia de operación en Chile**
   (los clientes citados son colombianos; la expansión anunciada es a México). Esto contradice la nota C
   del 18 dic ("proyectos en Santiago"), que hay que marcar como **no verificado**.
3. **Prevision**: lo que sí está documentado es "la IA propone, tú revisas y aplicas" y un asistente de
   WhatsApp que **solo consulta** (no escribe a terceros ni actualiza datos). Los "21% de anticipación"
   y "30x ROI" no tienen metodología.
4. **Vobi**: agentes de diario, compras y financiero que **convierten lo que el usuario manda** (foto,
   audio) en registros. Sin evidencia de aprobación ni de acciones hacia otras personas. No hay rastro
   de operación en Chile.
5. **Ipsum/ProPlanner**: no hay ninguna fuente de IA ni de WhatsApp. Sigue siendo registro y reunión
   Last Planner con ingreso humano.
6. Los grandes (Procore, Autodesk, Trunk Tools, Outbuild, Bridgit) tienen un patrón común y
   documentado: **el agente redacta y analiza; una persona aprueba cualquier cosa que sale de la
   empresa o cambia el contrato/programa**. Es decir, el "qué tan solo" que usan es bajo y explícito.

## Ficha por producto

### 1. Spybee (Colombia), v3.0
- **Lo que dice:** "ingenieros digitales" que organizan tareas, detectan desviaciones en tiempo real y
  ajustan programas "sin intervención manual" [1]. Título de la página oficial: "La obra se gestiona
  sola" [2]. Otra descripción de la propia página (vía buscador) habla de agentes que "analizan y
  recomiendan", lo que es más débil que "deciden" [2][3] (no pude leer la página para confirmarlo).
- **Acciones autónomas concretas documentadas:** ninguna con detalle. No se dice a quién escribe el
  agente, si manda mensajes a subcontratos, ni qué cambios hace en el programa ni con qué aprobación [1].
- **Entradas de datos:** drones, cámaras 360, videos y mensajes de WhatsApp [1]. (La nota solo
  menciona WhatsApp como fuente de información, no como canal de salida.)
- **Rol dueño:** no declarado.
- **Despliegue:** prelanzamiento a grupo cerrado, disponibilidad general anunciada para septiembre de
  2025 [1]; la página v3 indica lanzamiento "01.12.25" (fecha ambigua) [2]; pilotos en Ciudad de
  México, Guadalajara y Monterrey, sin métricas [3].
- **Precio:** no público.
- **Clientes:** Cusezar, Constructora Bolívar, Zona Franca de Bogotá, Constructora Capital,
  TransMilenio; "más de 200 proyectos" en Colombia (autodeclarado) [3]. **Chile: no aparece** en las
  notas ni en la búsqueda dirigida [1][3].
- **Calidad de evidencia:** **[Prensa] y [Claim]**. Sin demo documentado, sin caso con números.
  Uno de los datos útiles es el contexto que cita (de la empresa): 14% de obras en Colombia y 22% en
  México usan tecnología digital avanzada [3].

### 2. Prevision / Sienge (Brasil)
Lo documentado en la página de IA [4]:
- **Crear programa:** propone dependencias y duraciones a partir del tipo de obra y de una obra de
  referencia. Cambia el programa **solo después de que el usuario revisa y aplica**. Requiere aprobación.
- **Configurar (ponderación y lotes):** una orden por texto o audio escribe la tabla de ponderación o
  crea/edita lotes. En lotes muestra resumen antes y deja historial. En ponderación pide revisar el
  resultado, sin paso de confirmación descrito.
- **Analizar:** compara el plan vigente con la línea base y escribe un resumen de atrasos. No cambia nada.
- **Ejecutar (plan semanal):** cruza actividades de la semana con programa, atrasos, pendientes,
  ruta crítica y **restricciones** y sugiere "puntos de atención". El usuario edita el texto y el equipo
  define las acciones. **No contacta a nadie.**
- **Asistente WhatsApp ("Consultar"):** responde preguntas por texto o audio sobre mediciones,
  restricciones, avance de paquetes y responsables, con datos ya cargados en Prevision. **No actualiza
  datos y no escribe a otras personas.** Se puede limitar a números autorizados [4].
- **Compras:** el Kanban de Prevision conecta compras y programa [5]. En el blog de suministros, la
  única función concreta es la cotización por WhatsApp registrada en Sienge Construcompras; la IA
  organiza el pedido y lo asocia a la obra correcta. Previsión de demanda, alertas de riesgo de
  proveedor y reposición automática se describen en genérico, sin nombre de producto: **aspiracional** [6].
- **Entradas:** datos que alguien cargó en Prevision (programa, mediciones, restricciones).
- **Rol dueño:** el planificador/jefe de planificación que usa el sistema [4][5].
- **Despliegue:** acompañamiento con importación de datos, configuración y capacitación; **plazo no
  informado**. Prueba gratis de 15 días solo de Línea de Balance [5].
- **Precio:** no público; por tipo de obra, número de proyectos y funciones [5].
- **Clientes:** "más de 650 constructoras y 7.500 obras" (autodeclarado). Casos nombrados: RDO
  (obra adelantada 112 días y ahorro de R$250.000, atribuido a varios factores), Masotti, CBA, CK [5].
  **Ningún cliente chileno** encontrado.
- **Calidad de evidencia:** **[Doc]** para la IA (la mejor de todo el estudio en transparencia), **[Caso]**
  débil para resultados (sin metodología), **[Claim]** para 21% y 30x.

### 3. Vobi (Brasil)
- **Agentes:** IA de Diario de Obra (fotos, videos, audios y textos del día pasan a un diario
  estructurado), IA de Compras (foto/audio/texto de un pedido de material genera solicitud, orden de
  compra y completa cotizaciones de proveedores), IA Financiero (lee factura/recibo y concilia con Open
  Finance) y búsqueda automática de notas fiscales en SEFAZ [7].
- **Acciones autónomas:** crear registros y órdenes a partir de lo que **el usuario envía**. No hay
  evidencia de mensajes hacia subcontratos o proveedores iniciados por el agente, ni de actualización de
  programa. La nota no dice si hay aprobación [7]. Mi inferencia (no documentada): el canal es WhatsApp
  para los dos primeros; la página oficial solo vincula WhatsApp a cobros a clientes [8].
- **Dueño:** el residente o dueño de obra que carga la información. Apunta a pymes [7][8].
- **Precio:** no público; un reclamo en Reclame Aqui muestra que el Diario de Obra **no viene en todos los
  planes** (el plan "Smart" no lo incluye) [9].
- **Tracción (empresa):** 70 mil profesionales, ronda de R$7M liderada por Y Combinator (2022), hasta
  70 horas ahorradas por obra [7]. **Chile: sin evidencia.**
- **Calidad:** **[Claim]/[Prensa]**. Sin caso numérico verificable.

### 4. Ipsum / ProPlanner (Chile)
- Plataforma web y móvil de Last Planner/Lean, control de avance, causas de no cumplimiento, alertas
  por tarea, integración MS Project y Primavera [10]. Más de 30 proyectos; Vial y Vives, Armas, Bravo
  Izquierdo, Precon. Precio "según tamaño del proyecto" [10].
- **Autonomía:** **no encontré ninguna fuente de IA, WhatsApp o agentes** en la búsqueda dirigida
  (2025-2026). La gestión de restricciones y el PPC los alimenta una persona. No pude abrir su sitio.
- **Calidad:** **[Doc/Prensa]** sobre lo que es; **[-]** sobre autonomía. Conclusión prudente: es el
  sistema de registro de referencia en Chile, no un agente.

### 5. Agentes globales de obra

| Producto | Qué hace de forma autónoma (documentado) | Qué requiere persona | Evidencia |
|---|---|---|---|
| **Procore Agents** (20 agentes; Agent Studio, nivel Enterprise) [11][12] | Redacta RFI, bitácora diaria desde fotos/voz, Schedule Analyst marca problemas de secuencia, Procurement Log Creator arma log de ítems de largo plazo y entregas. Agent Builder (beta, ahora cerrado a nuevas activaciones) permitía crear tareas/observaciones y notificar. "Create a Lookahead" y "Request a change on a task" existían como acciones. | "Los agentes reúnen datos, cruzan y redactan, pero no ejecutan decisiones finales"; en Agent Builder, crear y enviar piden confirmación [11][12]. Procore dice que no actúan sin visto bueno [13]. | [Doc]; sin números independientes |
| **Procore Materials** [14] | "Marca automáticamente riesgos de atraso de entrega" y sincroniza entregas con el programa maestro. | Para atrasos, el superintendente los registra y recién ahí se alerta a interesados. | [Doc] (no explica cómo se generan las marcas) |
| **Datagrid (Procore)** [15] | Agentes que marcan riesgo de envío contra el lookahead, stock bajo y consumo inusual; leen correos de proveedores y extraen confirmaciones. | Su propia guía recomienda dejar a humanos la compra, sustituciones y cambios de programa, y no reordenar automáticamente. | [Doc] guía de la empresa |
| **Trunk Tools** (8 agentes: Submittal, RFI, Bid, Change, etc.) [16][17] | Contrasta submittals con especificaciones, redacta respuestas y RFI, detecta eventos de cambio y redacta órdenes de cambio con costo. Caso: Cleveland Construction bajó revisión de submittals de ~2 h a <10 min [17]. | El centro de ayuda no dice si envía o si hay aprobación. | [Doc] + [Caso] (sin metodología). No toca plan semanal ni subcontratos en terreno |
| **Outbuild** (Assistant, Schedule Health, Co-Builder, Schedule Generator) [18][19] | Responde preguntas, hace chequeo de calidad del programa, genera actividades por instrucción. | Co-Builder: "revisa y aplica en un clic". **Nada sobre contactar subcontratos ni seguir restricciones.** | [Doc]; testimonios sin cifras ("450+ clientes" es claim) |
| **Autodesk Assistant** (en Forma) [20][21] | Asistente de preguntas y acciones sobre specs, RFI, submittals, programas; el agente "orquestador" que avisa antes de que el usuario pregunte es **plan para 2027**. | Funciona ante acción humana; AEC Magazine nota que Autodesk no ha mostrado permisos, bitácora ni reversión de acciones de agentes. | [Doc]/[Prensa]; lo agéntico es futuro |
| **Bridgit** (agentes de planificación de personal) [22] | Propone equipos y asignaciones, resumen de cambios. "Semi-autónomos". | El planificador revisa, cambia o rechaza. No hay mensajes a subcontratos. | [Prensa] |
| **PlanRadar** (agentes en todos los planes) [23] | Actúa tras un disparador "sin esperar aprobación"; busca en documentos, automatiza pasos, redacta respuestas de RFI. Registro de acciones atribuido. | Decisiones de proyecto quedan en el personal; no dice si envía respuestas sin revisión. | [Prensa] |
| **Touchplan (MOCA Systems)** [24] | BoardScan (mayo 2026): fotografías el tablero de planificación y la IA extrae tareas, roles y compromisos. Es captura, no agente. Ver página no fue posible (403). | Persona toma la foto y valida. | [Prensa] |
| **Kojo** (compras de materiales, EE. UU.) [25] | Lee albaranes y prepara recibos de entrega; cruza facturas con órdenes y entregas. Con la inversión de Wesco anuncia agentes para "seguimientos a distribuidores", pero fue **plan**, no función demostrada. | Revisión humana de recibos. | [Prensa]/[Claim] |
| **Buildalytic, agente "Brody"** (EE. UU.) [26][27] | **Llama o escribe por texto y correo** a capataces, subcontratos y proveedores, en su idioma, a la hora fijada; junta dotación, avance, entregas, inspecciones y atrasos; arma el reporte diario; avisa al PM de atrasos; en subcontratos envía "avisos del mismo día de áreas no listas" al contratista general. | Las reglas dicen qué hace solo y qué requiere persona: "precios y promesas esperan aprobación"; el superintendente aprueba el borrador por texto. Plan inicial US$199/mes por empresa; cuadrillas y subcontratos sin costo. | [Doc] + [Caso] propios: 97% de reportes diarios el mismo día; 62% menos llamadas de estado al PM; sin metodología ni muestra |
| **Contracts Connected** (beta) [27] | Agente con su correo y teléfono que persigue documentos faltantes y renovaciones de seguros de proveedores. | No indicado. | [Claim] |

Nota sobre voz: hay una oleada de proveedores de "agente de voz para construcción" que prometen llamar
a subcontratos para confirmar llegada y detectar ausencias a tiempo para reasignar [28]. Son páginas de
venta sin caso con resultados medidos; los trato como [Claim].

## Las cinco preguntas: qué responde cada uno

Preguntas: (1) dueño, (2) cuándo actúa, (3) hasta dónde solo, (4) cómo se corrige, (5) qué necesita en
una empresa real. "Sí" = respuesta explícita y documentada; "p" = parcial; "-" = no hay dato.

| Producto | 1 Dueño | 2 Cuándo actúa | 3 Hasta dónde solo | 4 Cómo se corrige | 5 Qué necesita |
|---|---|---|---|---|---|
| Spybee v3 | - | p (tiempo real, vago) | - (dice "sin intervención manual") | - | p (drones/360/WhatsApp) |
| Prevision IA | p (planificador) | Sí: a pedido del usuario | Sí: propone, no aplica; WhatsApp solo consulta | Sí: revisar y aplicar; historial en lotes | p (datos cargados en el sistema) |
| Vobi | p (residente/dueño) | p (cuando el usuario envía) | - | - | p (enviar a diario) |
| Ipsum | p (jefe de obra/oficina técnica) | Humano en reunión semanal | No hay agente | Manual | Sí (ingreso manual, capacitación) |
| Procore / Trunk / Outbuild / Autodesk | p (rol de la cuenta) | a pedido; futuro: proactivo | Sí: borrador, aprueba persona | Sí: aprobar, rechazar; permisos | p (sistema de gestión ya cargado) |
| Buildalytic (Brody) | p (PM/superintendente) | Sí: a la hora programada | Sí: lo "reglado" solo; precios y promesas con aprobación | Sí: aprobar o corregir por texto | Sí: reglas en lenguaje natural, números de contacto |

Lectura: **quien mejor contesta las preguntas 3 y 4 (hasta dónde y cómo se corrige) es Buildalytic y,
en documentos, Prevision y Procore**. Nadie contesta bien las cinco para el caso de obra chilena. La
pregunta 1 (un dueño nombrado dentro de la constructora) casi nunca se responde con rol concreto: es
un campo vacío en el mercado, y justo es lo que exige el Track 2.

## Brecha restante para una constructora mediana chilena

### (1) Subcontratos y prerrequisitos que rompen el plan semanal
- **Lo que existe:** registro de causas después del hecho (Ipsum); sugerencias de puntos de atención
  del plan semanal (Prevision, revisión humana); asistencia después de la ausencia (GeoVictoria,
  Talana, de la nota C); en EE. UU., Brody confirma por llamada/texto y avisa áreas no listas, pero
  en un ámbito de reporte diario, sin vínculo demostrado con un lookahead ni con la liberación de
  restricciones.
- **Lo que no encontré en ningún lado:** un agente que (a) tome las restricciones del lookahead
  (con fecha y responsable), (b) escriba al subcontrato o proveedor **antes** de la fecha, (c) registre la
  respuesta como "liberada" o "en riesgo", (d) reasigne o escale al jefe de obra con una regla
  explícita, y (e) muestre a los 30-60 días su efecto en el PPC. Ni siquiera Procore documenta una
  función de lookahead con seguimiento a subcontratos (en su página de agentes, "lookahead" no aparece).
- **Hueco en español/Chile:** todo lo que escribe a terceros (Brody) está en inglés/español de EE. UU.,
  sin WhatsApp como canal nativo declarado. En Chile el subcontratista responde por WhatsApp o llamada.
- **Por validar en entrevista:** si el jefe de obra aceptaría que un agente escriba a un subcontrato
  en su nombre, y si la restricción más frecuente es "no llegó" o "frente no listo" (lo que determina si
  basta confirmar asistencia o hay que verificar el frente).

### (2) Faltantes de materiales
- **Lo que existe:** iConstruye y Prevision (compras y bodega que registran), Procore Materials y Datagrid
  (riesgo de entrega contra lookahead, pero con un humano que valida; mismo Datagrid recomienda no
  reordenar automáticamente), Kojo (recepción y conciliación, EE. UU.), Vobi (pedido por foto/audio
  que crea solicitud y orden en Brasil), Sienge (cotización por WhatsApp).
- **Lo que no encontré:** un agente que cruce el **programa semanal real** de la obra con el stock y los
  pedidos en tránsito, y **llame al proveedor** para confirmar la fecha de entrega antes de que falte,
  avisando al jefe de obra. Las piezas (alerta contra lookahead, extracción de confirmaciones de
  correo) existen separadas y todas con humano.
- **Hueco chileno:** los proveedores confirman por teléfono o WhatsApp, rara vez por correo
  estructurado; las herramientas globales leen correos.

### Conclusión sobre defendibilidad
Un agente que sigue restricciones y confirma subcontratos/proveedores, con reglas escritas de qué hace
solo, cómo se corrige y quién es su dueño, **no tiene un competidor documentado en Chile y tiene solo
un análogo parcial en EE. UU. (Brody)**. El riesgo no es que ya exista, sino que **Spybee o Prevision
lo anuncien sin que se pueda verificar** y que el jurado los cite. La respuesta debe ser mostrar las
cinco preguntas con reglas concretas, que es justo lo que ellos no publican.

## Advertencias
- La ausencia de una función en una página no prueba que no exista: Spybee v3 e Ipsum no se pudieron
  leer directamente; pedir demo o ver videos de YouTube sigue pendiente.
- Casi todas las cifras son de las propias empresas. Ningún estudio independiente de eficacia de
  estos agentes apareció en esta pasada.
- Un listado de blog (Buildalytic) incluye a Buildalytic como una de sus propias opciones: sesgo
  comercial evidente.
- Datos de fecha de la página de Spybee ("01.12.25") son ambiguos (1 dic o 12 ene).

## Fuentes
[1] https://www.portafolio.co/tecnologia/construccion-incorpora-inteligencia-artificial-en-campo-con-nueva-solucion-tecnologica-638604
[2] https://v3.spybee.com.co/ (solo título legible; detalle vía resumen de buscador)
[3] https://startupslatam.com/spybee-la-startup-colombiana-que-acaba-con-los-retrasos-y-sobrecostos-en-el-sector-construccion-aterriza-en-mexico/ ; https://techla.pro/2025/11/26/la-startup-colombiana-spybee-aterriza-en-mexico-para-dinamizar-la-construccion-en-latinoamerica-mediante-ia/
[4] https://sienge.com.br/prevision-ia/
[5] https://sienge.com.br/prevision-obras/
[6] https://sienge.com.br/blog/ia-para-suprimentos/
[7] https://clickpetroleoegas.com.br/software-brasileiro-de-gestao-de-obras-investido-pela-y-combinator-aceleradora-que-apoiou-a-criacao-da-openai-aposta-em-agentes-de-ia-para-transformar-a-construcao-civil-ctl01/
[8] https://vobi.com.br/
[9] https://www.reclameaqui.com.br/home-hero/vobi-corta-servico-essencial-apos-meses-de-uso-e-muda-contrato-de-forma-unilateral-e-irregular_7FzVBc-V5q6OhkeM/
[10] https://news.microsoft.com/es-xl/startup-chilena-reconocida-las-100-plataformas-digitales-estan-transformando-la-construccion-nivel-mundial/
[11] https://www.procore.com/ai/agents
[12] https://support.procore.com/products/online/user-guide/project-level/agent-builder/faq/what-actions-are-available-in-agent-builder ; https://support.procore.com/products/online/user-guide/project-level/agent-builder/about-agent-builder
[13] https://www.buildalytic.com/blog/best-ai-agents-construction (cita a Procore: "nunca actúan sin visto bueno")
[14] https://www.procore.com/materials
[15] https://www.datagrid.com/blog/ai-agents-tracks-material-orders-construction-project
[16] https://intercom.help/trunk-tools/en/articles/12183125-ai-agents
[17] https://www.enr.com/articles/63178-trunk-tools-launches-cortex-ai-platform-to-interpret-construction-drawings (caso Cleveland Construction vía resumen de buscador)
[18] https://www.outbuild.com/q2-2026-launch
[19] https://www.outbuild.com/ai-agents-for-construction
[20] https://aecmag.com/ai/autodesk-extends-reach-of-ai-with-standalone-assistant/
[21] https://www.autodesk.com/blogs/construction/meet-autodesk-assistant-ai-native-intelligence-in-forma/
[22] https://itbrief.com.au/story/bridgit-launches-ai-agents-for-construction-planning
[23] https://itbrief.com.au/story/planradar-launches-ai-agents-for-project-workflows
[24] https://www.businesswire.com/news/home/20260505427076/en/ (403; datos vía buscador) ; https://investor.wedbush.com/wedbush/article/bizwire-2026-5-5-touchplan-gains-visual-intelligence-with-boardscan
[25] https://www.businesswire.com/news/home/20250418536028/en ; https://www.digitalcommerce360.com/2025/09/17/wesco-invests-kojo-ai-procurement-tools-construction/amp/ (vía buscador)
[26] https://www.buildalytic.com
[27] https://www.buildalytic.com/blog/best-ai-agents-construction
[28] https://allbots.io/industries/construction ; https://www.inwizards.com/ai-blog/ai-voice-agent-construction
