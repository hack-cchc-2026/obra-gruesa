# Síntesis: qué información existe, qué accionables valen y cómo ganar el hackathon

Fecha: 19 dic 2026. Integra tres investigaciones de hoy:
- `../fuentes/2026-12-19-r3-a-inventario-informacion.md`: 50 tipos de información;
- `../fuentes/2026-12-19-r3-b-accionables-valor-metricas.md`: 18 accionables con métricas;
- `../fuentes/2026-12-19-r3-c-estrategia-hackathon.md`: playbook de hackathon.

También integra el reencuadre tras la entrevista 2 y la evidencia anterior. Las cifras vienen con su
fuente en cada nota.

## Pregunta 1. Información, accionables, valor y medición

### 1.1 Qué información existe (en los tres canales del mentor de hormigón)

- **Se ingresa (documentos):**
  - programa (Gantt), lookahead, plan semanal, restricciones y causas de no cumplimiento (IMPERA las
    registra);
  - presupuesto, cubicaciones y estados de pago;
  - órdenes de compra, **guía de despacho electrónica** (DTE 52, XML del SII) y vale de bodega;
  - planos y sus versiones, especificaciones técnicas, consultas (RDI) y órdenes de cambio;
  - **Libro de Obra**: no anotar cambios de planos es infracción (Ley 20.703, art. 7);
  - protocolos de calidad (el "frente listo" formal antes de hormigonar), ensayos de hormigón
    (NCh1037) y no conformidades;
  - tarja y asistencia, documentos de subcontratos (Ley 20.123, F30-1);
  - matriz de riesgos (DS 44), análisis de trabajo seguro y charlas.
- **Se escucha:** audios y chats de WhatsApp, radio o walkie-talkie, reuniones y llamadas.
- **Se ve:** fotos de WhatsApp, cámaras (fijas, en grúa, en casco, 360°), drones y recorridos en video.
- **Sensores:** madurez del hormigón (NCh3565), clima, acceso RFID, GPS de camiones y maquinaria.
- **Externa:** clima de la DMC, despacho del proveedor de hormigón, tráfico y feriados.

**Qué hay disponible para la demo:**
- **Existe:** la API de Mercado Público (licencia CC0), modelos IFC de buildingSMART y bancos de
  imágenes de obra (SODA, OpenConstruction).
- **No existe, hay que fabricarlo:** una carta Gantt chilena real, planos con dos revisiones, audios
  de obra y datos de GPS de camiones.

**Los cruces que más valen** para el dolor de "frente no listo y cambio que no llega":
- plan semanal y lookahead × restricciones × confirmación del subcontrato;
- versión nueva del plano × lista de actores y frentes × plan (el caso del mentor de hormigón de los 2 cm);
- pedido de hormigón × protocolo de "frente listo" × foto o audio × clima;
- guía de despacho × orden de compra × lookahead (para anticipar faltantes).

### 1.2 Los accionables que generan valor real

De los 18 accionables catalogados, el ranking (valor × evidencia × medibilidad × factibilidad de
demo) da:

| # | Accionable | Qué hace solo / qué aprueba el dueño | Valor | Métrica (línea base) |
|---|---|---|---|---|
| 1 | **Perseguir restricciones antes de la reunión semanal** | Detecta las restricciones del lookahead, pregunta al responsable y registra la respuesta. El dueño decide si la partida entra al plan | Plazo: menos incumplimientos | % de restricciones liberadas antes de la reunión (**50-71% en Chile**); días desde la detección hasta la liberación (**~16**) |
| 2 | **Confirmar con cada subcontrato el día anterior** | Escribe por WhatsApp "¿mañana vienen al frente X con N personas?" y escala al dueño si no hay respuesta o es negativa | Plazo y horas de cuadrilla | % de partidas confirmadas; incumplimientos causados por subcontratos (**55% en altura**) |
| 3 | **Clasificar solas las causas de no cumplimiento** | Lee la reunión o el chat y propone la causa; el dueño corrige | Aprendizaje semana a semana | Coincidencia con la clasificación de un experto; tiempo ahorrado en el registro |
| 4 | **Anticipar faltantes de materiales** | Cruza el lookahead con las órdenes de compra y las guías de despacho, y avisa al encargado de compras | Plazo | Faltantes detectados antes de la fecha; incumplimientos por abastecimiento (**14-21%**) |
| 5 | **Avisar un cambio de plano a los afectados** | Detecta el cambio entre versiones y avisa en tres líneas a quien le afecta. Los avisos de alto riesgo esperan al dueño | Retrabajo y calidad | Minutos desde el cambio hasta que el afectado confirma recepción (**sin línea base publicada**) |
| 5b | **Verificar el frente antes de hormigonar** | Cruza el protocolo, la foto y el clima, y le confirma o reprograma el despacho al proveedor | Espera del camión, hormigón rechazado | Minutos de espera (**1,5-2 h según el mentor de hormigón**); m³ rechazados o anulados |

**La idea clave:** los accionables 1, 2 y 3 son **un mismo ciclo**: detectar lo que no está listo,
confirmar con quien tiene que llegar, registrar por qué falló y aprender. Se apoya en la mejor
evidencia chilena (Last Planner: IMPERA, GEPUC, IGLC) y es casi literal el ejemplo oficial del
Track 2.

Los accionables 5 y 5b son **el mismo motor con otra entrada** (un plano nuevo, un despacho de
hormigón): "algo cambió o no está listo → ¿a quién le afecta? → avisar o confirmar → el dueño
aprueba".

### 1.3 Qué es "el valor" y cómo se mide

- **El valor:** **enterarse antes y que la persona correcta actúe**. Eso se traduce en menos
  incumplimientos del plan, menos horas de cuadrilla parada, menos espera de camiones y menos
  retrabajo. El contexto es que las obras en altura se atrasan 15,9% en promedio (IPLC 2025).
- **Métricas accionables** (se miden por evento, no por volumen):
  - % de restricciones liberadas antes de la reunión semanal;
  - tiempo desde el cambio hasta que el afectado lo sabe;
  - % de partidas del día siguiente confirmadas;
  - falsas alarmas: avisos que el afectado marcó como "no me afecta".

  "Mensajes procesados" es una métrica de vanidad.
- **Lo que se puede afirmar con honestidad en 48 horas:**
  - la latencia de los avisos;
  - la precisión al clasificar y al decidir a quién afecta, con una mini-evaluación de 10-15 casos
    etiquetados;
  - las falsas alarmas.

  El efecto en obra (PPC, días de atraso) **no se puede afirmar**; se presenta como hipótesis para un
  piloto.
- **Valor en pesos:** solo como supuesto explícito. Los ~$2,2 MM de gastos generales por día son una
  estimación del investigador, no un promedio chileno. **Mejor preguntárselo a un mentor hoy.**

**Huecos de evidencia:**
- no hay línea base publicada del tiempo que tarda en propagarse un cambio;
- no hay costo chileno por día de atraso;
- el "0,8% de atraso por punto de PPC" sigue sin verificarse en el paper original.

## Pregunta 2. Qué recomiendo para ganar el hackathon

### 2.1 La tesis

> **El wow es ver el dolor ocurrir y evitarse en vivo.** Algo cambia o no está listo; el agente
> decide a quién le afecta; el dueño aprueba con un botón; un celular real recibe el WhatsApp y
> responde en el escenario.

Esto ataca los dos ítems de mayor peso en la final:
- **demo funcional (30%), que además desempata;**
- **pertinencia e impacto (25%).**

Además responde las cinco preguntas de las bases a la vista, sin explicarlas.

### 2.2 Alcance: una sola historia, un motor

Los investigadores B y C difieren en qué caso va primero. Mi recomendación integrada:

1. **Protagonista: "mañana el frente no va a estar listo".** Es lo **frecuente** (pasa todas las
   semanas, a diferencia del "1-2%" del cambio de plano), tiene la mejor evidencia chilena (55% del
   subcontrato, 50-71% de restricciones a tiempo) y es el ejemplo oficial del Track 2. En escena:
   1. El lookahead muestra una partida para mañana.
   2. El agente detecta que su restricción no está liberada y le escribe al subcontrato por WhatsApp.
   3. Llega la respuesta "vamos con 3 en vez de 6".
   4. El agente propone reprogramar, el jefe de obra aprueba y se avisa a quien corresponde.
2. **Segunda escena, de 30 segundos: el mismo motor con un plano.** El pilar corrido 2 cm, la frase del
   mentor de hormigón, el aviso al de sanitaria. Muestra que el motor es general sin vender una "plataforma".
3. **Escena de silencio:** entra un cambio que no le afecta a nadie y el agente **no avisa**. Responde
   al "si me dice lo que ya sé, chao" del mentor de hormigón y demuestra criterio.
4. **El hormigón** (verificar el frente antes del despacho) queda como diapositiva o extensión: "el
   mismo motor le contesta al proveedor".

### 2.3 Qué construir y qué simular (declarado)

- **Real:**
  - el envío y la respuesta por WhatsApp;
  - la decisión de a quién afecta;
  - la aprobación del dueño;
  - la corrección de una regla ("no me afecta" → el agente aprende);
  - el registro de la causa.
- **Simulado y declarado en pantalla** (etiquetas REAL, SIMULADO, DATOS FICTICIOS):
  - el lookahead y la lista de actores;
  - la comparación de planos;
  - una cámara o sensor como fuente (aquí entra el hardware del equipo, por ejemplo un botón o RFID
    de "frente listo").
- **WhatsApp:**
  - El sandbox de Twilio exige que cada celular envíe `join <código>` antes, y los mensajes iniciados
    por la empresa requieren plantilla.
  - Por eso hay que unir los celulares esa mañana y mandar un mensaje de prueba para abrir la ventana
    de 24 h.
  - Plan B: Telegram.
- **Robustez:**
  - un camino de punta a punta que funcione tres veces seguidas;
  - respuestas del modelo en caché;
  - un video de respaldo de 60-90 s.

### 2.4 El pitch (unos 4 minutos, alineado con la rúbrica)

1. **Dolor, 30 s:** una frase y una cita real (pedirle permiso al mentor de hormigón para atribuirla). Después una
   cifra con fuente: el subcontrato causa el 55% de los incumplimientos y las obras se atrasan 15,9%.
2. **Usuario y dueño, 15 s:** el jefe de obra y la oficina técnica.
3. **Demo en vivo, 2 min:** escenas 1, 2 y 3 con el marcador "sin agente / con agente" en pantalla.
4. **Medición, 30 s:** la mini-evaluación (precisión, latencia, falsas alarmas) y qué se mediría en
   un piloto (% de restricciones liberadas, PPC).
5. **"¿No lo hace Buildots?", 15 s:** ellos ven la obra y avisan al administrador; nosotros llevamos
   la consecuencia al afectado, por WhatsApp, sin BIM. Sus cámaras pueden ser una de nuestras fuentes.
6. **Cierre, 15 s:** pedir un piloto en una obra socia. El top 10 presenta a los socios el 13 de enero.

### 2.5 Riesgos a cubrir hoy

1. **Frecuencia y costo:** validar con 2-3 mentores con la guía corta. Que cuenten un caso reciente
   con costo vale más que cualquier cifra de la literatura.
2. **Datos reales:** pedir un lookahead anonimizado con 4-6 semanas de causas de no cumplimiento. Con
   eso, la línea base deja de ser de la literatura y pasa a ser de una obra real.
3. **El permiso del mentor de hormigón** para citarlo en el escenario.
4. **La tensión con lo físico:** el hardware entra como fuente ("frente listo" confirmado en
   terreno), no como el producto.
