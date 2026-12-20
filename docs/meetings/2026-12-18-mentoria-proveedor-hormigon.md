# Mentoría sobre despacho de hormigón, avance real y BIM

- Fecha: 2026-12-18 18:00 (Chile, hora genérica para la importación)
- Asistentes: equipo Obra Gruesa y un proveedor de hormigón premezclado
- Fuente: transcripción de Granola grabada en otra cuenta (no se puede importar por API), con resumen anonimizado en el formato de Granola

Resumen generado a partir de la transcripción. Es contexto, no una decisión firmada: si algo se contradice con un ADR
o con lo que dijo un humano en Discord, gana eso.

## Resumen

### Mensaje del día (lo que pidió el mentor)
- Mostrar un agente que ejecute una acción, como actualizar el BIM.
- Elegir un problema acotado que se pueda abordar de inmediato.
- Identificar a quién afecta y medir el impacto.

### Dónde estaba el equipo
- Nadie del equipo es del rubro. Queremos algo **físico** (cámaras, sensores, inputs del mundo real), no solo software.
- 2 entrevistas hechas (una persona de obra y una prevencionista). Lo que más salió:
  - **Comunicación**: información u órdenes que no llegan entre especialidades, o entre oficina y terreno ("en la oficina piensan que está listo y no está").
  - **Trabajo apurado**: lo que debería tomar 3 días se pide para hoy, sale mal y atrasa más.
  - **Hormigonar muros "a lo loco"**: no se mide ni cubica bien.
  - **Calor**: se dice que se planifica en la semana, pero un maestro dijo que a las 12 con 40 °C se trabaja igual.
- Idea inicial: gemelo digital / BIM que detecte desviaciones al momento (un bloque 50 cm corrido) y no una semana después.

### El dolor del proveedor de hormigón
- El traslado consume gran parte del tiempo disponible para colocar el hormigón. La obra puede rechazar una carga que llega tarde.
- Si el frente no está listo, la descarga tarda más de lo previsto y se atrasan las entregas siguientes.
- En el caso descrito, anular un pedido no tiene costo para la obra, pero obliga al proveedor a reprogramar los despachos.
- Cuando la obra sobreestima su avance, puede anular una parte importante del volumen pedido. La proporción está por confirmar.
- Los pedidos tienden a concentrarse al final de la semana para cumplir los hitos de obra.
- Quién pide el hormigón depende del tamaño de la obra: el mismo trabajador, el administrador de obra o el bodeguero. No hay un rol estándar; lo que sí habría que estandarizar es **cómo se pide**.
- Conectar el BIM con el despacho permitiría programar fechas y volúmenes según el avance real.

### Avance real y planificación
- Los pagos asociados a hitos semanales pueden incentivar que la obra declare más avance del real.
- La lluvia, las ausencias o una tubería rota pueden obligar a acelerar el trabajo para cumplir el hito.
- El dolor del **avance real** existe con o sin BIM. Ya hay soluciones: cámaras en la grúa que miden avance (losas, moldajes, camiones), checklists y tablets en empresas grandes, sensores de madurez en el hormigón (resistencia por temperatura para desmoldar antes). Hay que diferenciarse de eso.
- BIM: la adopción es baja y lenta (la iniciativa BIM 2020 no despegó; la obra es muy análoga). Solo sirve si todas las especialidades trabajan en la última versión y los inputs son de calidad.

### Ideas que salieron
- **Cubicación rápida contra BIM**. Escanear el moldaje con LiDAR y comparar su volumen con el modelo antes de pedir hormigón.
- **Clima y hormigonado**: la lluvia cambia la relación agua-cemento y genera barro; el calor hace que el hormigón se fisure (hay que regarlo). Enfocarse en procesos que el clima afecta.
- Del equipo: casco con cámara en la "vuelta al perro" diaria del jefe de obra; inferir avance desde conversaciones de walkie-talkie o WhatsApp; un agente que, ante un descuadre de 50 cm, avise a un experto para que lo verifique en terreno.
- El ruido de la obra dificulta reconocer la voz. Hay que definir quién valida cada instrucción antes de actuar.
- Contexto de industria: el gran dolor es la **productividad** y la falta de mano de obra (viviendas industrializadas, galpones para construir aunque llueva).

### Próximos pasos
- Elegir **un** dolor con dueño claro y medir cuánto le duele (candidatos que salieron: pedido de hormigón según avance real, cubicación antes de hormigonar, avance real verificable).
- Buscar si ya existe una herramienta de cubicación rápida contra BIM.
- Preparar una demo que muestre al agente actuando sobre el problema elegido.
