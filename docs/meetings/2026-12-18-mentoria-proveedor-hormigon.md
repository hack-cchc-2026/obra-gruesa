# Mentoría con proveedor de hormigón (Melón): planificación, avance real y BIM

- Fecha: 2026-12-18 20:12 (Chile)
- Asistentes: equipo Obra Gruesa y mentor (trabaja en Melón, proveedor de hormigón)
- Fuente: transcripción de Granola grabada en otra cuenta (no se puede importar por API); resumen hecho por Claude de Daniel siguiendo el formato de Granola

Resumen generado a partir de la transcripción. Es contexto, no una decisión firmada: si algo se contradice con un ADR
o con lo que dijo un humano en Discord, gana eso.

## Resumen

### Mensaje del día (lo que pidió el mentor)
- **"Un agente que accione, no que solo dé información."** Ojalá que modifique el BIM o dispare una acción, no un dashboard.
- **Algo que se pueda implementar el lunes.** No abarcar mucho, enfocarse en un solo dolor.
- Para cualquier solución: **a quién le duele y cuánto le duele**. Hay dolores menores y dolores "sangre total".
- Vuelve mañana (19-12) a otra sesión y espera vernos más enfocados.

### Dónde estaba el equipo
- Nadie del equipo es del rubro. Queremos algo **físico** (cámaras, sensores, inputs del mundo real), no solo software.
- 2 entrevistas hechas (una persona de obra y una prevencionista). Lo que más salió:
  - **Comunicación**: información u órdenes que no llegan entre especialidades, o entre oficina y terreno ("en la oficina piensan que está listo y no está").
  - **Trabajo apurado**: lo que debería tomar 3 días se pide para hoy, sale mal y atrasa más.
  - **Hormigonar muros "a lo loco"**: no se mide ni cubica bien.
  - **Calor**: se dice que se planifica en la semana, pero un maestro dijo que a las 12 con 40 °C se trabaja igual.
- Idea inicial: gemelo digital / BIM que detecte desviaciones al momento (un bloque 50 cm corrido) y no una semana después.

### El dolor del proveedor de hormigón
- El hormigón dura **~2 horas** desde que se produce; ~1,5 h se van en el traslado. Es "una pizza caliente": si llega fría, no la reciben.
- En obra hacen esperar al camión o descargan lento (carretillas, capachos, sin bomba). Planifican **6 min/m³** (~1 h por camión), pero a veces son 1,5–2 h y el atraso se vuelve bola de nieve para las entregas siguientes.
- Ejemplo: 49 m³ = 7 camiones de 7 m³, con frecuencias de 30 min a 1 h.
- **Nadie pide el lunes, todos piden el viernes** (se deja todo para el final del hito).
- Les anulan **~40 % del volumen** (~20 % diario) porque la obra es optimista con su avance. Para la obra anular no cuesta nada.
- Quién pide el hormigón depende del tamaño de la obra: el mismo trabajador, el administrador de obra o el bodeguero. No hay un rol estándar; lo que sí habría que estandarizar es **cómo se pide**.
- Su sueño: **un BIM con el avance real que programe solo los pedidos** (días y volumen correctos), "que hable con mi computadora" y nadie llame. Quien cree ese estándar primero puede dominar el mercado.

### Avance real y planificación
- El avance que se reporta **no es confiable**: los pagos van atados a hitos semanales y el atraso es plata, entonces se infla el avance.
- La planificación se rompe con lluvia, un trabajador enfermo, una tubería rota; al final "se trabaja como chino" para cumplir el hito.
- El dolor del **avance real** existe con o sin BIM. Ya hay soluciones: cámaras en la grúa que miden avance (losas, moldajes, camiones), checklists y tablets en empresas grandes, sensores de madurez en el hormigón (resistencia por temperatura para desmoldar antes). Hay que diferenciarse de eso.
- BIM: la adopción es baja y lenta (la iniciativa BIM 2020 no despegó; la obra es muy análoga). Solo sirve si todas las especialidades trabajan en la última versión y los inputs son de calidad.

### Ideas que salieron
- **Cubicación rápida contra BIM** (propuesta del mentor, "búsquenlo"): escanear un muro o moldaje con el LiDAR del iPhone y contrastarlo con el BIM. Ejemplo: piden 7,5 m³ porque el BIM dice eso, pero el moldaje "engorda" y se necesitaban 7,8 m³.
- **Clima y hormigonado**: la lluvia cambia la relación agua-cemento y genera barro; el calor hace que el hormigón se fisure (hay que regarlo). Enfocarse en procesos que el clima afecta.
- Del equipo: casco con cámara en la "vuelta al perro" diaria del jefe de obra; inferir avance desde conversaciones de walkie-talkie o WhatsApp; un agente que, ante un descuadre de 50 cm, avise a un experto para que lo verifique en terreno.
- Reparos del mentor a la voz: obra ruidosa, 80 personas gritando, camiones retrocediendo, "los chilenos hablamos mal"; además hay que definir quién valida antes de actuar.
- Contexto de industria: el gran dolor es la **productividad** y la falta de mano de obra (viviendas industrializadas, galpones para construir aunque llueva).

### Próximos pasos
- Elegir **un** dolor con dueño claro y medir cuánto le duele (candidatos que salieron: pedido de hormigón según avance real, cubicación antes de hormigonar, avance real verificable).
- Buscar si ya existe una herramienta de cubicación rápida contra BIM.
- Llegar a la sesión de mañana con el foco definido y un agente que accione y se pueda mostrar en la demo.
