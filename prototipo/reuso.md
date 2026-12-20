# Qué reutilizar para la Torre de control (19 dic, ~16:45)

Fuentes revisadas: `docs/descubrimiento/` de `origin/agente/diego/descubrimiento` (fuentes a, c y d, r2, r3, síntesis, ideas), `~/work/projects/cchc-hackathon/` y los briefs v2 y v3. Licencias y fechas se verificaron hoy con `gh api`, npm o la web. En Conductor no encontré las sesiones de esta mañana: solo aparece esta sesión.

**Conclusión:** el código abierto del rubro es escaso. Valen la pena el SDK de voz, una taxonomía de Last Planner y dos o tres convenciones de reporte. Lo demás conviene tomarlo como patrón y como guion de pitch.

## A. Código y datos

| Proyecto o fuente | Qué tomamos tal cual | Pieza | Licencia y estado | Adoptar vs hacerlo nosotros |
|---|---|---|---|---|
| `@elevenlabs/client` (repo elevenlabs/packages) | Usar `Conversation.startSession` con `dynamicVariables`, `clientTools` (`registrar_decision`) y `onMessage` para los subtítulos. Se importa en `/llamada` desde jsDelivr con `+esm` (responde 200) o se copia el archivo a `web/vendor/`. Sin npm en el servidor | voz | MIT; v1.44.0; push hoy | 1 a 2 h. Hacerlo nosotros no es viable |
| ElevenLabs Agent Testing y `examples/agent-testbench` | Simulaciones con `repeat_count` para pasar V8 sin gastar minutos de llamada | voz | MIT; la doc de Testing la verificó el brief v3, hoy no | 30 min |
| Webhook post-llamada de ElevenLabs | Verificar la firma HMAC con `node:crypto` en `/api/voice/webhook` | voz | Documentación (brief v2) | 20 líneas |
| `jeffersonbim/lean-planning-mcp` | Copiar dos listas de categorías: tipos de restricción (material, documento, información, diseño, mano de obra, equipo, acceso, permiso, prerrequisito) y causas de incumplimiento. También dos reglas: alerta si la restricción vence después del inicio de la partida, y no comprometer una partida con restricciones abiertas. Fórmulas de PPC/TA/TMR para una vista Last Planner opcional. Se reescribe en JS, no se corre Python | auditoría | MIT; Python; 11★; último push 13 jul 2026 | 1 h para portar las reglas |
| Taxonomía chilena de causas de incumplimiento (IMPERA; Sabbatino 2011; Lagos y Alarcón, IGLC 2021) | Vocabulario de `category` y de las causas: "falta de cancha", "falta de prerrequisito" y mano de obra "no llega / no hay / mala ejecución" | auditoría, reporte, pitch | Papers públicos; leídos completos en r2-desglose-cnc | 15 min |
| `coolwolf5414-4x3t1/construction-progress-report` (`SKILL.md`) | Reglas para el prompt del reporte: "no inventar %"; "cada atraso con su causa o *desconocida*"; secciones hecho · atraso · riesgo · próximo | reporte | MIT; 18★; jul 2026 | 30 min, con aviso de licencia |
| Script `transcribe.py` del repo personal (Whisper large-v3-turbo, MLX) | Transcribir antes de la demo los audios de WhatsApp al campo `transcript` de `POST /api/messages` | lectura | Propio | 15 min. Node no suma dependencias |
| Componente `ld2450` de ESPHome | Configuración YAML con `target_count` por zona y `http_request` hacia el servidor Node. Evita parsear la UART a 256000 baudios | tótem (si sigue) | MIT en Python, GPLv3 en C++ (nuestro YAML no queda afectado); doc en línea | 1 a 2 h, contra 3 a 4 h en Arduino |
| Lagos et al., "AI Copilot for Make-Ready Planning", IGLC 32 (2024) | Cita para el pitch: 3 recomendaciones correctas en 69% de las tareas, 60% mejor que reglas. Se cita, no se construye | pitch, auditoría | Verificado hoy en iglc.net | 0 h |

## B. Patrones y copy: cómo lo cuentan otros

- **Formato de tarjeta (ALICE Agent, 3 dic 2026):** acción · objetivo · razón · Aprobar. **Cita clicable en cada número**, como Trunk Tools y Datagrid; `evidence[].ref` ya existe en el contrato. Va en el panel. Ver brief v3.
- **Frase de autonomía de Brody (Buildalytic), verificada hoy:** "Prices and promises wait for a person to approve". La adaptamos así: "reprogramar o avisar a un subcontrato espera al jefe de obra".
  - **Ojo:** Brody ya llama y escribe a capataces en español. No hay que decir "nadie llama".
  - **Nuestra diferencia:** WhatsApp, el cruce con la tarja y el programa inferido desde fotos, y la escalada con evidencia.
- **SiteLog** (Kenia, sin licencia, solo patrón): resumen de WhatsApp a las 18:00 con una línea "❗ Sin reporte de: …". Regla: "los números salen de la base, nunca del modelo". Va en el reporte.
- **Cascade:** la IA "responde pidiendo lo que falta". Es nuestra persecución de *sin reporte*.
- **Pitch** (r3-c, fuentes verificadas el 19 dic, hoy no re-verificadas):
  - Qué es y para quién en dos frases dentro de los primeros 30 s.
  - Demo en vivo antes del minuto 1.
  - Rótulos REAL / SIMULADO / DATOS FICTICIOS en cada pantalla (patrón AWS de demos honestas).
  - Respuesta del LLM cacheada; respaldo grabado de 60 a 90 s.
  - Nombrar una debilidad concreta.
  - Una escena en la que el agente calla.
  - Diapositiva con las cinco preguntas de las bases.
  - El *ask*: un piloto de 2 semanas en una obra socia. En 2025 la CChC ofreció un fondo de pilotos y quiso pilotear al ganador.
- **Rúbrica final 2026:** demo 30, pertinencia 25, decisiones técnicas 25, claridad 20.
- **Hackathon de ElevenLabs:** un proyecto perdió porque lo mismo ya existía. Hay que llevar ensayada la tabla "¿no existe ya?": Procore Daily Log, Banamind, Cascade, Brody, Outbuild.
- **Dato:** `Mrnooqmal/Hackaton_CCHC`, de la edición 2025, sigue activo (commits del 18 dic; push hoy). Es señal de que la CChC da continuidad a sus ganadores. No es reutilizable: sin licencia, AWS, prevención.

## C. Top 5, en orden

1. **SDK web de ElevenLabs por ESM**, con `clientTools` y `dynamicVariables`, más Agent Testing para V8. Es la pieza con más ganancia por hora.
2. **Taxonomía y reglas Last Planner** de lean-planning-mcp y de la taxonomía chilena, aplicadas a `constraints.category`, a *frente no listo* y a las causas del reporte.
3. **Tarjeta acción · objetivo · razón con cita clicable**, más la frase de autonomía al estilo Brody, en el panel.
4. **Reglas del reporte**: "no inventar %", "atraso con causa o desconocida", "Sin reporte de:" y "números desde la base".
5. **Esqueleto de pitch de r3-c**: rótulos REAL/SIMULADO, caché, video de respaldo, *ask* de piloto, y una respuesta honesta a "¿no existe ya?".

## D. Qué NO tomar, y por qué

- **Frappe Gantt** (MIT, 6,2 k★, activo): la maqueta ya tiene un Gantt propio de unas 30 líneas, y `progress` no agrega nada. Solo vale como plan B.
- **Clones de UI de WhatsApp**: ninguno tiene licencia (p. ej. KarenOk/whatsapp-web-clone, 738★, React). Hacer el CSS propio cuesta unas 80 líneas. Sin el logo de WhatsApp.
- **Repos de 2025** (Aerus, buildandserve, YOLO para EPP) y `aec-hackathon-agent`: sin licencia, de otro dominio, y con stacks Flutter, AWS o FastAPI.
- **Datasets de visión** (SODA, Roboflow, OpenConstruction): son de EPP y objetos, no de "frente listo" ni de partidas. Las licencias son por dataset y no las verifiqué. Bastan nuestras fotos reales y el modelo.
- **Twilio, la API de WhatsApp Business, Supabase y el widget embebible de ElevenLabs**: rompen el stack sin dependencias o el WebRTC elegido. Además, la cuenta de prueba de Twilio bloquea `<Stream>`.
- **IFC de buildingSMART y Mercado Público/OCDS**: la historia no usa BIM ni licitaciones.
