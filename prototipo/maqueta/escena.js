// Simulated scene for the mockup (obra Clorinda, lunes 21 de diciembre).
// Photos are real; people, programa, tarja and messages are simulated and match prototipo/datos/*.csv
// (times there are UTC; Chile in December is UTC-3). Arrays indexed by step hold one value per step (0..4).
window.ESCENA = {
  obra: "Obra Clorinda",
  subtitulo: "Remodelación, terminaciones",
  dueno: { nombre: "Camila Rojas", rol: "Oficina técnica", iniciales: "CR" },
  fecha: "Lunes 21 de diciembre",
  grupo: "Obra Clorinda · Terreno",

  // Gantt window: jueves 17 to sábado 26. Domingo 20 and Navidad (25) are not worked.
  dias: [
    { d: 17, n: "J" }, { d: 18, n: "V" }, { d: 19, n: "S" }, { d: 20, n: "D", libre: true }, { d: 21, n: "L" },
    { d: 22, n: "M" }, { d: 23, n: "M" }, { d: 24, n: "J" }, { d: 25, n: "V", libre: true, nota: "Navidad" }, { d: 26, n: "S" },
  ],
  hoy: 4,
  hoyHora: 0.92, // 18:15, past the end of the workday

  pasos: [
    { hora: "18:15", titulo: "Llegó el día", agente: { texto: "Recibiendo lo de terreno", cls: "" },
      tel: { vista: "grupo" }, nota: "El grupo de WhatsApp de la obra, en el teléfono de Andrés Soto" },
    { hora: "18:16", titulo: "El agente revisa mañana", agente: { texto: "Revisó mañana a las 18:16", cls: "" },
      tel: { vista: "privado", con: "luis" }, nota: "El agente le escribe a Luis Pérez, capataz de carpintería" },
    { hora: "18:20", titulo: "Llama al capataz eléctrico", agente: { texto: "En llamada con Jorge Muñoz", cls: "amber" },
      tel: { vista: "llamada" }, nota: "El agente llama a Jorge Muñoz, capataz eléctrico" },
    { hora: "18:22", titulo: "Vuelven las respuestas", agente: { texto: "Revisó mañana a las 18:22", cls: "" },
      tel: { vista: "privado", con: "luis" }, nota: "Luis Pérez responde en el chat" },
    { hora: "18:30", titulo: "Cierre del día", agente: { texto: "Día cerrado a las 18:30", cls: "green" },
      tel: { vista: "privado", con: "andres" }, nota: "Andrés Soto, jefe de obra, recibe lo aprobado" },
  ],

  kpis: [
    { id: "reporte", label: "Reporte del día", valores: ["52%", "61%", "74%", "92%", "100%"],
      sub: ["faltan datos de 2 partidas", "el agente está completando", "completando en la llamada", "faltan tus aprobaciones", "borrador listo para enviar"] },
    { id: "fallas", label: "Fallas para mañana" },
    { id: "partidas", label: "Partidas de hoy con reporte", valores: ["2 de 3", "2 de 3", "2 de 3", "3 de 3", "3 de 3"],
      sub: ["sin reporte: focos del hall", "sin reporte: focos del hall", "preguntando por los focos", "todas", "todas"] },
    { id: "hh", label: "HH adicionales sin respaldo", opcion: true, valores: ["0", "9", "9", "9", "0"],
      sub: ["sin posibles adicionales", "1 posible adicional · 2 × 4,5 h", "1 posible adicional · 2 × 4,5 h", "1 posible adicional · 2 × 4,5 h", "respaldo N° 07 enviado"] },
  ],

  // Bars are [start, end) in day units of the window; .3 = 11:00, .6 = 14:00 (workday 08:00 to 18:00).
  partidas: [
    { id: "P01", nombre: "Retiro revestimiento", frente: "Escalera", capataz: "Luis Pérez", plan: [0, 2], marcas: [{ x: 4.07, tipo: "foto", t: "Foto de Luis Pérez, 08:40" }], visto: [100, 100, 100, 100, 100] },
    { id: "P02", nombre: "Revestimiento madera", frente: "Escalera", capataz: "Luis Pérez", plan: [5, 8], marcas: [{ x: 4.01, tipo: "foto", t: "Foto de Rodrigo Silva, 08:05: llegó la madera" }], visto: [0, 0, 0, 0, 0], falla: "escalera",
      cambios: { 3: { tramo: [5.2, 10], tipo: "propuesto", label: "2 personas, hasta el sáb 26" }, 4: { tramo: [5.2, 10], tipo: "aprobado", label: "2 personas, hasta el sáb 26" } } },
    { id: "P06", nombre: "Canalización eléctrica", frente: "Oficina 7", capataz: "Jorge Muñoz", plan: [0, 5], marcas: [{ x: 4.87, tipo: "mensaje", t: "Mensaje de Jorge Muñoz, 16:45" }], visto: [70, 70, 70, 70, 70], falla: "oficina7",
      cambios: { 3: { tramo: [0, 5.3], tipo: "compromiso", label: "lista mar 11:00" }, 4: { tramo: [0, 5.3], tipo: "compromiso", label: "lista mar 11:00" } } },
    { id: "P07", nombre: "Tabiquería, segunda cara", frente: "Oficina 7", capataz: "Pedro Vidal", plan: [5, 7], visto: [0, 0, 0, 0, 0], falla: "oficina7",
      cambios: { 3: { tramo: [5.6, 7.6], tipo: "propuesto", label: "desde las 14:00" }, 4: { tramo: [5.6, 7.6], tipo: "aprobado", label: "desde las 14:00" } } },
    { id: "P03", nombre: "Pintura puertas", frente: "Hall 2º piso", capataz: "Marcela Díaz", plan: [4, 6], marcas: [{ x: 4.63, tipo: "foto", t: "Foto de Marcela Díaz, 14:20" }], visto: [50, 50, 50, 50, 50], falla: "adicional" },
    { id: "P04", nombre: "Focos empotrados", frente: "Hall 2º piso", capataz: "Jorge Muñoz", plan: [4, 6], visto: [null, null, null, 100, 100], falla: "focos" },
    { id: "P05", nombre: "Aseo final", frente: "Dormitorio 2", capataz: "Sofía Navarro", plan: [5, 6], marcas: [{ x: 4.42, tipo: "foto", t: "Foto de Sofía Navarro, 12:10: frente listo" }], visto: [0, 0, 0, 0, 0] },
    { id: "P11", nombre: "Retiro protección", frente: "Pasarela", capataz: "Sofía Navarro", plan: [6, 7], marcas: [{ x: 4.7, tipo: "foto", t: "Foto de Sofía Navarro, 15:00: frente listo" }], visto: [0, 0, 0, 0, 0] },
  ],

  // Tomorrow's crews: programa (personas) against tarja del martes 22.
  manana: [
    { partida: "Revestimiento madera", frente: "Escalera", pide: 3, tarja: 1, falla: "escalera", notas: ["", "licencia y traslado", "licencia y traslado", "+1 a las 10", "2 desde las 10"] },
    { partida: "Tabiquería, segunda cara", frente: "Oficina 7", pide: 2, tarja: 2, falla: "oficina7", notas: ["", "frente no listo", "frente no listo", "frente a las 11", "entra a las 14:00"] },
    { partida: "Pintura puertas", frente: "Hall 2º piso", pide: 2, tarja: 2 },
    { partida: "Focos empotrados", frente: "Hall 2º piso", pide: 1, tarja: 1 },
    { partida: "Aseo final", frente: "Dormitorio 2", pide: 2, tarja: 2 },
  ],

  // "Lo que llegó hoy". desde = first step (0-based) where the item exists.
  novedades: [
    { hora: "08:05", autor: "Rodrigo Silva", rol: "Bodega", fotos: ["foto-02.jpg"], texto: "Llegó la madera para la escalera",
      chips: ["Patio y acopio", "Revestimiento madera"], marca: { cls: "green", texto: "Libera una restricción" } },
    { hora: "08:40", autor: "Luis Pérez", rol: "Carpintería", fotos: ["foto-03.jpg"], chips: ["Escalera", "Retiro revestimiento"], marca: { cls: "", texto: "Terminado" } },
    { hora: "08:50", autor: "Sofía Navarro", rol: "Aseo", fotos: ["foto-01.jpg"], chips: ["Acceso 1er piso"], marca: { cls: "", texto: "Sin partida esta semana" } },
    { hora: "12:10", autor: "Sofía Navarro", rol: "Aseo", fotos: ["foto-06.jpg"], chips: ["Dormitorio 2", "Aseo final"], duda: "¿Dormitorio 2? Sofía: \"si\"" },
    { hora: "14:20", autor: "Marcela Díaz", rol: "Pintura", fotos: ["foto-09.jpg"], chips: ["Hall 2º piso", "Pintura puertas"], marca: { cls: "", texto: "50%" } },
    { hora: "15:00", autor: "Sofía Navarro", rol: "Aseo", fotos: ["foto-04.jpg"], chips: ["Pasarela", "Retiro protección"], marca: { cls: "", texto: "Frente listo" } },
    { hora: "16:45", autor: "Jorge Muñoz", rol: "Electricidad", texto: "Oficina 7: no alcanzamos a terminar la canalización, faltaron cajas de derivación. Mañana temprano las compro",
      chips: ["Oficina 7", "Canalización eléctrica"], marca: { cls: "red", texto: "No dice cuándo termina" } },
    { hora: "17:40", autor: "Marcela Díaz", rol: "Pintura", audio: "0:18", texto: "Tuvimos que lijar de nuevo las puertas del hall, el dueño pidió otro color después de la primera mano. Los dos toda la tarde, desde la una y media.",
      chips: ["Hall 2º piso", "Pintura puertas"], marca: { cls: "money", texto: "Posible adicional · opción B" } },
    { hora: "17:50", autor: "Marcela Díaz", rol: "Pintura", texto: "Puertas del hall con primera mano, mañana segunda", chips: ["Hall 2º piso", "Pintura puertas"] },
    { hora: "18:05", autor: "Andrés Soto", rol: "Jefe de obra", fotos: ["foto-05.jpg", "foto-08.jpg", "foto-07.jpg"],
      chips: ["Dormitorio 1", "Dormitorio 3", "Oficina 7"], marca: { cls: "", texto: "Recorrido, sin avance nuevo" } },
    { hora: "18:21", autor: "Llamada a Jorge Muñoz", rol: "1 min 10 s", llamada: true, desde: 3, texto: "Canalización de la oficina 7 lista mañana a las 11. Focos del hall terminados hoy.",
      chips: ["Oficina 7", "Hall 2º piso"], marca: { cls: "green", texto: "Respuesta" } },
    { hora: "18:21", autor: "Luis Pérez", rol: "Carpintería · chat", desde: 3, texto: "consigo uno para las 10",
      chips: ["Escalera", "Revestimiento madera"], marca: { cls: "green", texto: "Respuesta" } },
  ],
  descartados: "1 saludo descartado",

  fallas: [
    {
      id: "oficina7", tipo: "Frente no listo", icono: "alert",
      titulo: "Mañana la tabiquería cerraría la oficina 7 sobre una canalización sin recibir",
      donde: "Tabiquería, segunda cara · Oficina 7 · mar 08:00",
      evidencia: [
        { tipo: "mensaje", autor: "Jorge Muñoz", hora: "16:45", texto: "no alcanzamos a terminar la canalización, faltaron cajas de derivación",
          fuente: { tipo: "mensaje", autor: "Jorge Muñoz", rol: "Capataz eléctrico", hora: "16:45", texto: "Oficina 7: no alcanzamos a terminar la canalización, faltaron cajas de derivación. Mañana temprano las compro" } },
        { tipo: "restriccion", texto: "Protocolo de recepción de la canalización: pendiente (Paula Fuentes, calidad)",
          fuente: { tipo: "restriccion", descripcion: "Protocolo de recepción de la canalización eléctrica firmado antes de cerrar el tabique",
            filas: [["Partida", "Tabiquería oficina 7 (cierre de segunda cara)"], ["Categoría", "Condiciones"], ["Responsable", "Paula Fuentes, calidad"], ["Se necesita", "martes 22"], ["Comprometida para", "lunes 21"], ["Estado", "pendiente"]] } },
      ],
      estados: [
        null,
        { estado: "persiguiendo", acciones: [
          { h: "18:16", t: "Le escribí a Jorge Muñoz para saber a qué hora termina." },
          { h: "18:19", t: "Sin respuesta. Pedro Vidal llega a las 8, así que lo llamo a las 18:20." } ] },
        { estado: "persiguiendo", acciones: [
          { h: "18:16", t: "Le escribí a Jorge Muñoz para saber a qué hora termina." },
          { h: "18:20", t: "Llamando a Jorge Muñoz", vivo: true } ] },
        { estado: "decidir", acciones: [
          { h: "18:16", t: "Le escribí a Jorge Muñoz. Sin respuesta." },
          { h: "18:20", t: "Lo llamé (1 min 10 s). Dijo: \"compro las cajas a las 8 y a las 11 está lista\"." } ],
          propuesta: "Mover la tabiquería a las 14:00 y avisar a Pedro Vidal (Tabiques Sur) y a Andrés Soto." },
        { estado: "resuelto", resumen: "Tabiquería pasa a las 14:00. Canalización lista a las 11.", acciones: [
          { h: "18:20", t: "Llamé a Jorge Muñoz: canalización lista a las 11." },
          { h: "18:28", t: "Camila Rojas aprobó. Avisé a Pedro Vidal y a Andrés Soto." } ] },
      ],
    },
    {
      id: "escalera", tipo: "Cuadrilla incompleta", icono: "users",
      titulo: "Mañana llega 1 de 3 carpinteros a la escalera",
      donde: "Revestimiento madera · Escalera · mar 08:00",
      evidencia: [
        { tipo: "tarja", texto: "Tarja del martes 22: Hugo Castro con licencia (L) e Iván Torres trasladado de obra (TR)",
          fuente: { tipo: "tarja", dia: "2026-12-22", titulo: "Tarja del martes 22", especialidad: "Carpintería", destacar: ["Hugo Castro", "Iván Torres"],
            nota: "El programa pide 3 carpinteros para el revestimiento de la escalera. La tarja deja 1 presente." } },
        { tipo: "restriccion", texto: "La restricción \"cuadrilla de 3 confirmada\" figura liberada desde el 17",
          fuente: { tipo: "restriccion", descripcion: "Cuadrilla de 3 carpinteros confirmada",
            filas: [["Partida", "Revestimiento escalera con madera nueva"], ["Categoría", "Mano de obra"], ["Responsable", "Luis Pérez, carpintería"], ["Se necesita", "martes 22"], ["Estado", "liberada el jueves 17"], ["Respaldo", "confirmación por WhatsApp del 17 dic"]] } },
      ],
      estados: [
        null,
        { estado: "persiguiendo", acciones: [{ h: "18:16", t: "Le pregunté a Luis Pérez por el chat si consigue 2 carpinteros para mañana." }], espera: "Esperando respuesta" },
        { estado: "persiguiendo", acciones: [{ h: "18:16", t: "Le pregunté a Luis Pérez por el chat si consigue 2 carpinteros para mañana." }], espera: "Luis está escribiendo" },
        { estado: "decidir", acciones: [
          { h: "18:16", t: "Le pregunté a Luis Pérez si consigue 2 carpinteros." },
          { h: "18:21", t: "Luis respondió: \"consigo uno para las 10\"." } ],
          propuesta: "Partir con 2 carpinteros desde las 10 y correr el término del jueves 24 al sábado 26. Avisar a Andrés Soto." },
        { estado: "resuelto", resumen: "Parte con 2 desde las 10. Término el sábado 26.", acciones: [
          { h: "18:21", t: "Luis consigue un carpintero para las 10." },
          { h: "18:29", t: "Camila Rojas aprobó. Programa actualizado; avisé a Luis Pérez y a Andrés Soto." } ] },
      ],
    },
    {
      id: "focos", tipo: "Sin reporte", icono: "eyeoff",
      titulo: "Los focos del hall no tienen reporte hoy y el programa los cierra mañana",
      donde: "Focos empotrados · Hall 2º piso · Jorge Muñoz",
      evidencia: [{ tipo: "programa", texto: "Ninguno de los 12 mensajes de hoy es de esta partida",
        fuente: { tipo: "programa", descripcion: "Focos empotrados hall 2º piso",
          filas: [["Frente", "Hall 2º piso"], ["Especialidad", "Electricidad"], ["Responsable", "Jorge Muñoz"], ["Inicio", "lunes 21"], ["Término", "martes 22"], ["Personas", "1"], ["Estado", "en curso"], ["Novedades de hoy", "ninguna de 12"]] } }],
      estados: [
        null,
        { estado: "persiguiendo", acciones: [{ h: "18:16", t: "Lo pregunto en la misma llamada a Jorge Muñoz, que es el capataz." }] },
        { estado: "persiguiendo", acciones: [{ h: "18:16", t: "Lo pregunto en la misma llamada a Jorge Muñoz, que es el capataz." }] },
        { estado: "resuelto", resumen: "Jorge confirmó en la llamada que quedaron listos.", acciones: [
          { h: "18:21", t: "En la llamada Jorge dijo: \"sí, los focos quedaron listos\". Lo marqué como avance del día." },
          { h: "18:22", t: "Le pedí una foto por el chat para el respaldo." } ] },
        { estado: "resuelto", resumen: "Jorge confirmó en la llamada que quedaron listos.", acciones: [
          { h: "18:21", t: "Jorge confirmó en la llamada. Marcado como avance del día." },
          { h: "18:22", t: "Le pedí una foto por el chat para el respaldo." } ] },
      ],
    },
    {
      id: "adicional", tipo: "Posible adicional", icono: "money", opcion: true,
      // The notice deadline is an assumption until the follow-up interview gives the real one. Quantified in HH only.
      evento: { hh: 9, detalleHH: "2 × 4,5 h", plazoDias: 2 },
      titulo: "9 HH de pintura por rehacer un trabajo que no está en el programa",
      donde: "Pintura puertas · Hall 2º piso · Marcela Díaz",
      evidencia: [
        { tipo: "audio", autor: "Marcela Díaz", hora: "17:40", dur: "0:18", texto: "el dueño pidió otro color después de la primera mano",
          fuente: { tipo: "audio", autor: "Marcela Díaz", rol: "Capataz de pintura", hora: "17:40", dur: "0:18", texto: "Tuvimos que lijar de nuevo las puertas del hall, el dueño pidió otro color después de la primera mano. Los dos toda la tarde, desde la una y media.",
            extraido: [["Trabajo", "lijar de nuevo las puertas del hall"], ["Causa", "cambio de color pedido por el mandante después de la primera mano"], ["Personas", "2 (Marcela Díaz y Nicolás Vera)"], ["Tiempo", "13:30 a 18:00 = 9 HH"]] } },
        { tipo: "tarja", texto: "Tarja de hoy: Marcela Díaz y Nicolás Vera presentes, \"los dos toda la tarde\" = 9 HH",
          fuente: { tipo: "tarja", dia: "2026-12-21", titulo: "Tarja del lunes 21", especialidad: "Pintura", destacar: ["Marcela Díaz", "Nicolás Vera"],
            nota: "2 personas × 4,5 h (13:30 a 18:00: \"desde la una y media\" según el audio) = 9 HH. La tarja no registra la hora; la sale del audio." } },
        { tipo: "foto", texto: "Foto de Marcela Díaz, 14:20: puertas del hall en pintura",
          fuente: { tipo: "foto", foto: "foto-09.jpg", autor: "Marcela Díaz", rol: "Capataz de pintura", hora: "14:20", frente: "Hall 2º piso", partida: "Pintura puertas" } },
      ],
      estados: [
        null,
        { estado: "decidir", acciones: [{ h: "18:16", t: "Armé la carpeta de respaldo con el audio, la foto de las 14:20 y la tarja." }],
          propuesta: "Registrar 9 HH como adicional por el cambio de color que pidió el mandante, con su respaldo, y avisar a Andrés Soto." },
        { estado: "decidir", acciones: [{ h: "18:16", t: "Armé la carpeta de respaldo con el audio, la foto de las 14:20 y la tarja." }],
          propuesta: "Registrar 9 HH como adicional por el cambio de color que pidió el mandante, con su respaldo, y avisar a Andrés Soto." },
        { estado: "decidir", acciones: [{ h: "18:16", t: "Armé la carpeta de respaldo con el audio, la foto de las 14:20 y la tarja." }],
          propuesta: "Registrar 9 HH como adicional por el cambio de color que pidió el mandante, con su respaldo, y avisar a Andrés Soto." },
        { estado: "resuelto", resumen: "Respaldo N° 07 enviado a Andrés Soto.", acciones: [
          { h: "18:30", t: "Camila Rojas aprobó. Mandé el respaldo N° 07 a Andrés Soto." } ] },
      ],
    },
  ],

  // Tarja simulada (datos/tarja_simulado.csv). P presente, L licencia, TR trasladado, NJ falta sin justificar, - sin turno.
  tarja: [
    { nombre: "Luis Pérez", especialidad: "Carpintería", "2026-12-21": "P", "2026-12-22": "P" },
    { nombre: "Hugo Castro", especialidad: "Carpintería", "2026-12-21": "P", "2026-12-22": "L" },
    { nombre: "Iván Torres", especialidad: "Carpintería", "2026-12-21": "NJ", "2026-12-22": "TR" },
    { nombre: "Marcela Díaz", especialidad: "Pintura", "2026-12-21": "P", "2026-12-22": "P" },
    { nombre: "Nicolás Vera", especialidad: "Pintura", "2026-12-21": "P", "2026-12-22": "P" },
    { nombre: "Jorge Muñoz", especialidad: "Electricidad", "2026-12-21": "P", "2026-12-22": "P" },
    { nombre: "Pedro Vidal", especialidad: "Tabiquería", "2026-12-21": "-", "2026-12-22": "P" },
    { nombre: "Matías Herrera", especialidad: "Tabiquería", "2026-12-21": "-", "2026-12-22": "P" },
    { nombre: "Sofía Navarro", especialidad: "Aseo", "2026-12-21": "P", "2026-12-22": "P" },
    { nombre: "Carla Ibáñez", especialidad: "Aseo", "2026-12-21": "P", "2026-12-22": "P" },
    { nombre: "Tomás Reyes", especialidad: "Pisos", "2026-12-21": "-", "2026-12-22": "-" },
  ],
  codigosTarja: { P: "presente", L: "licencia", TR: "trasladado de obra", NJ: "falta sin justificar", "-": "sin turno" },

  resueltasAntes: [
    { titulo: "Madera de la escalera", detalle: "Rodrigo Silva confirmó el despacho para el lunes 21", cuando: "vie 18" },
    { titulo: "Cuadrilla de la escalera", detalle: "Luis Pérez confirmó 3 carpinteros para el martes 22", cuando: "jue 17" },
  ],

  reporte: { titulo: "Borrador del reporte del día listo", detalle: "11 novedades y 4 fallas resueltas, con 9 HH adicionales respaldadas. Lo completé con la llamada y el chat." },

  // Phone: the obra's WhatsApp group, seen on Andrés Soto's phone (his messages are outgoing).
  telefono: {
    colores: { "Rodrigo Silva": "#1f7aec", "Luis Pérez": "#c4532c", "Sofía Navarro": "#a62c8d", "Marcela Díaz": "#2a8f5f", "Jorge Muñoz": "#d0731a", "Torre de control": "#0f6f86" },
    miembros: "Andrés, Jorge, Luis, Marcela, Pedro, Rodrigo, Sofía, Torre de control",
    grupo: [
      { dia: "Hoy" },
      { de: "Rodrigo Silva", h: "08:05", foto: "foto-02.jpg", texto: "Llegó la madera para la escalera" },
      { de: "Luis Pérez", h: "08:40", foto: "foto-03.jpg" },
      { de: "Sofía Navarro", h: "08:50", foto: "foto-01.jpg" },
      { de: "Sofía Navarro", h: "09:30", texto: "buenos días a todos" },
      { de: "Sofía Navarro", h: "12:10", foto: "foto-06.jpg" },
      { de: "Torre de control", h: "12:11", cita: { de: "Sofía Navarro", texto: "Foto", foto: "foto-06.jpg" }, texto: "Sofía, ¿esta foto es del dormitorio 2?", botones: ["Sí", "No, es otro"], respondidoDesde: 0 },
      { de: "Sofía Navarro", h: "12:14", texto: "si" },
      { de: "Marcela Díaz", h: "14:20", foto: "foto-09.jpg" },
      { de: "Sofía Navarro", h: "15:00", foto: "foto-04.jpg" },
      { de: "Jorge Muñoz", h: "16:45", texto: "Oficina 7: no alcanzamos a terminar la canalización, faltaron cajas de derivación. Mañana temprano las compro" },
      { de: "Marcela Díaz", h: "17:40", audio: "0:18" },
      { de: "Marcela Díaz", h: "17:50", texto: "Puertas del hall con primera mano, mañana segunda" },
      { yo: true, h: "18:05", album: ["foto-05.jpg", "foto-08.jpg", "foto-07.jpg"] },
    ],
    privados: {
      luis: {
        contacto: "Torre de control", dueno: "Luis Pérez",
        estado: ["en línea", "en línea", "en línea", "en línea", "en línea"],
        escribe: [false, false, true, false, false],
        mensajes: [
          { aviso: "Torre de control es el agente de la obra Clorinda. Escribe a nombre de la oficina técnica y lo que toca a terceros lo aprueba una persona." },
          { dia: "Jueves 17" },
          { h: "10:02", texto: "Luis, ¿confirmas la cuadrilla de 3 carpinteros para la escalera el martes 22?", botones: ["Sí, confirmo", "No"], respondidoDesde: 0 },
          { yo: true, h: "10:15", texto: "si confirmado" },
          { dia: "Hoy" },
          { h: "18:16", texto: "Luis, mañana a las 8 parte el revestimiento de la escalera con 3 carpinteros. En la tarja salen Hugo con licencia e Iván trasladado de obra.\n\n¿Consigues 2 para mañana?", botones: ["Sí, consigo 2", "Consigo 1", "No consigo"], respondidoDesde: 3 },
          { yo: true, h: "18:21", texto: "consigo uno para las 10", desde: 3 },
          { h: "18:21", texto: "Gracias, Luis. Se lo paso a Camila Rojas para que decida y te aviso.", desde: 3 },
          { h: "18:29", texto: "Quedó así: mañana parten 2 desde las 10 y el término pasa al sábado 26. Andrés Soto ya está avisado.", desde: 4 },
        ],
      },
      andres: {
        contacto: "Torre de control", dueno: "Andrés Soto",
        estado: ["en línea", "en línea", "en línea", "en línea", "en línea"],
        mensajes: [
          { aviso: "Torre de control es el agente de la obra Clorinda. Escribe a nombre de la oficina técnica y lo que toca a terceros lo aprueba una persona." },
          { dia: "Hoy" },
          { h: "18:29", texto: "Andrés, Camila aprobó dos cambios para mañana:\n\n• Oficina 7: la tabiquería pasa a las 14:00. Jorge compra las cajas a las 8 y la canalización queda lista a las 11. Ya avisé a Pedro Vidal.\n• Escalera: parten 2 carpinteros desde las 10 (Hugo con licencia, Iván trasladado). El término pasa al sábado 26." },
          { h: "18:30", doc: { nombre: "Respaldo 07 · 9 HH pintura hall.pdf", meta: "4 páginas · audio, foto, tarja" } },
          { h: "18:30", texto: "Adicional: Marcela y Nicolás tuvieron que lijar de nuevo las puertas del hall porque el mandante pidió otro color después de la primera mano. Son 9 HH; va el respaldo para notificarlo al mandante." },
          { h: "18:30", doc: { nombre: "Reporte diario 21-12 (borrador).pdf", meta: "3 páginas" } },
        ],
      },
    },
  },

  // The call, from src/contrato/ejemplos/calls.json (branch agente/diego/torre-control), call C-1.
  llamada: {
    a: "Jorge Muñoz", rol: "Capataz eléctrico", hora: "18:20", duracion: "1:10", segFin: 68,
    // Which caption lines ask and answer each falla, so the panel can show the answer during the call.
    preguntas: { oficina7: { pregunta: 1, respuesta: 2 }, focos: { pregunta: 3, respuesta: 4 } },
    lineas: [
      { who: "agente", seg: 1, text: "Hola Jorge, te habla la torre de control de la obra Clorinda. Esta llamada es automática y queda registrada." },
      { who: "agente", seg: 12, text: "Mañana a las 8 entra tabiquería a cerrar la oficina 7. ¿A qué hora queda lista la canalización?" },
      { who: "persona", seg: 27, text: "Compro las cajas a las 8 y a las 11 está lista." },
      { who: "agente", seg: 42, text: "Y los focos del hall del segundo piso, ¿quedaron listos hoy?" },
      { who: "persona", seg: 55, text: "Sí, los focos quedaron listos." },
    ],
    resumen: "Canalización de la oficina 7 lista mañana a las 11:00. Focos del hall terminados hoy.",
  },
};
