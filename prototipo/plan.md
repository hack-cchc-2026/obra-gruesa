# Plan de ejecución v2: olas en paralelo

Cómo se construye la spec v2 ([`spec-v2.md`](spec-v2.md)) con agentes en paralelo. Reemplaza el plan
de la v1 (tickets T1 a T8). Nada se construye hasta que la decisión esté vigente en
`docs/RUMBO.md`. Lo que sí se puede hacer antes es la ola 0, porque es spec y datos de prueba.

## La idea

El trabajo de un agente dura poco. Lo que demora es esperar: a otra pieza, a una persona, a una
revisión. El plan ataca esas esperas.

1. Contratos primero. Antes de escribir una línea de producto se fijan las tablas, los JSON de
   ejemplo y la escena guionada. Cada pieza trabaja contra esos ejemplos y no espera a nadie.
2. Muchos trabajadores a la vez. Cada pieza es un ticket con su carpeta, su worktree y su PR. Hay
   5 computadores, cada uno con un orquestador que puede correr varios subagentes, y 4 bots de
   Devin en la nube. Caben más de 10 trabajadores en paralelo.
3. Lo que solo puede hacer una persona sale primero, porque es lo único que no se acelera.
4. La integración se escribe en paralelo con las piezas: el conductor de la escena se programa
   contra los ejemplos y al final solo se cambia la conexión.

## Cuellos de botella reales

| Espera | Por qué no se acelera con agentes | Cómo se ataca |
|---|---|---|
| La decisión vigente (Granola y ✅) | Es humana y la regla del repo la exige antes de construir | Llamada de 10 minutos apenas los 5 estén de acuerdo; la ola 0 se adelanta |
| Cuentas y claves (Supabase, ElevenLabs, Twilio si hace falta) | Pide tarjeta, correo o un humano en un panel | Ola H, en paralelo con todo |
| Revisión y merge | Solo el integrador mergea | PRs chicos, Code Reviewer OG revisa primero, el integrador mergea en lotes |
| La señal de celular en el piso -1 | Hay que ir al escenario | Ola H |
| Datos reales de la entrevista (valor de la HH, plazo de aviso) | Hay que preguntarle al entrevistado | Ola H |

## Ola H: tareas humanas (empiezan ya, en paralelo)

| Tarea | Quién | Para qué |
|---|---|---|
| H1. Llamada de decisión grabada en Granola y ✅ en #reuniones | los 5 | Destraba la construcción |
| H2. Proyecto de Supabase y claves en el `.env` de cada computador | Min Soo (ya tiene el esquema de recolectores) | Todas las piezas leen y escriben ahí |
| H3. Cuenta de ElevenLabs; Twilio pagado solo si la prueba de ElevenLabs no alcanza | Daniel | La llamada |
| H4. Probar la señal de celular desde el escenario | quien esté más cerca | Decide llamada real o plan B |
| H5. Mensaje al entrevistado: valor de la HH y plazo de aviso de un adicional | Diego L | Un número real en pesos en la demo |
| H6. Elegir el clímax: llamada al capataz (A) o adicional al jefe de obra (B) | los 5, en H1 | Cambia el guion de la pieza D |

## Ola 0: contratos (un agente, antes o justo después de H1)

Una sola pieza, en secuencia, porque todas dependen de ella. La toma Claude de Diego.

- Esquema SQL de las tablas compartidas, extendiendo `site_updates` de Min Soo:
  - `site_updates`, con `partida_id` y `papel`;
  - `program_items`;
  - `findings`;
  - `messages`;
  - `calls`.
- JSON de ejemplo de cada tabla con la escena de Clorinda completa (los datos de la maqueta).
- La escena guionada paso a paso: qué fila se escribe, en qué orden y quién la escribe.
- Carga inicial (seed) desde los CSV de `datos/`.

Listo cuando cada tabla tiene su JSON de ejemplo y la escena se puede recorrer leyendo solo esos
archivos.

## Ola 1: piezas en paralelo (todas a la vez, contra los ejemplos de la ola 0)

| # | Pieza | Carpeta | Dónde corre | Lista cuando |
|---|---|---|---|---|
| 1 | Recolector de fotos: frente y partida de cada foto | `src/collectors/` (extiende la rama de Min Soo) | computador de Min Soo | V1: frente correcto en ≥8 de 12 |
| 2 | Recolector de texto y audio: novedad, respuesta interpretada y posible adicional | `src/collectors/` (archivo propio) | computador de Min Soo, otro subagente | V3: ≥18 de 20 intenciones |
| 3 | Programa inferido de fotos y plano, editable | `src/programa/` | computador de Diego F | Las partidas de Clorinda con fechas y avance visto, corregibles a mano |
| 4 | Auditoría con reglas fijas | `src/auditoria/` | computador de Diego L | V2: los 15 casos y las fallas de la escena; `node --test` verde |
| 5 | Llamada por voz: agente de ElevenLabs, llamada saliente y webhook que escribe la respuesta | `src/voz/` | computador de Daniel | V8: 3 de 3 llamadas con la respuesta en la tabla en menos de 60 s |
| 6 | Chat con aspecto de WhatsApp (teléfono) | `src/chat/` | Product Engineer OG | Dos celulares se escriben en vivo con fotos; captura a 390 px |
| 7 | Panel de la oficina técnica, desde la maqueta | `src/panel/` | computador de Rocío | V5: un mentor entiende cada falla en menos de 30 s; captura a 1440 px |
| 8 | Borrador del reporte del día | `src/reporte/` | Data Analyst OG | Las HH del día cuadran con la tarja |
| 9 | Conductor de la escena: inyecta los mensajes en orden y corre la demo | `src/escena/` | Software factory OG | Recorre la escena contra los JSON de ejemplo |
| 10 | Hardware, si el equipo lo elige (tótem RFID o conteo por radar) | `hardware/` | quien tenga el kit | El panel cambia cuando alguien pasa la tarjeta |
| 11 | Guion de la demo y pitch de 3 minutos | `docs/pitch/` | Rocío, con un subagente | Leído en voz alta en menos de 3 minutos |

Cada pieza escribe solo en su carpeta, abre su PR en borrador al empezar (reserva de archivos del
CI `choques`) y publica su prueba en el hilo de su ticket. Code Reviewer OG revisa cada PR antes
que el integrador.

## Ola 2: integración

El conductor de la escena (pieza 9) cambia los JSON de ejemplo por Supabase y llama a las piezas
reales. La escena corre de punta a punta 3 veces seguidas, y se graba un video de respaldo.

## Ola 3: ensayo y pulido

- Ensayo con los celulares reales, la llamada y el mentor.
- Arreglos en paralelo: cada falla del ensayo es un ticket chico para el responsable de su pieza.
- Corte el domingo a las 12:30. Un humano empuja a `hackathon main`.

## Horario

No se estima en horas de persona. Lo que manda es cuándo se destraba cada ola:

| Ola | Empieza | Termina cuando |
|---|---|---|
| H | ahora | cada tarea humana está hecha |
| 0 | ahora (es spec) | los JSON de ejemplo están en el PR |
| 1 | apenas H1 deja la decisión vigente | cada pieza pasa su prueba |
| 2 | cuando las piezas 4, 5, 7 y 9 pasan su prueba | la escena corre 3 veces seguidas |
| 3 | después de la ola 2, antes del control de avance | ensayo con mentor y video |

Si una pieza se atrasa, la escena sigue con su JSON de ejemplo y la pieza entra después. La demo
nunca depende de que todo esté listo a la vez.
