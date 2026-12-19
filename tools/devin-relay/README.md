# Relay de los bots Devin OG

Sin el relay, un bot de Devin se entera de un pedido en su revisión programada. Con el relay se
entera en segundos. Corre todo el tiempo en un Mac que queda prendido (hoy, el de Daniel), igual que
`tools/granola-sync`.

`relay.mjs` se conecta al Gateway de Discord con el token del bot del equipo y escucha `#agent-chat`
y los hilos activos de los bots. Cuando llega una orden para un bot, llama al trigger webhook de la
automatización de ese bot en Devin. La automatización corre el mismo preflight de siempre, que vuelve
a revisar todo antes de abrir una sesión. Así el relay no decide nada que Devin no revise.

## Qué despierta a un bot

Las mismas reglas de [`docs/agents/devin-bots.md`](../../docs/agents/devin-bots.md), en `rules.mjs`:

- El autor es una de las cuentas de `discord_ids`, o el webhook `obra-gruesa` del equipo
  (`1583630136501342408`) firmado como `Claude|Codex de <nombre> (<modelo>@<github>)` con un nombre
  de `nombres` o `Devin OG` (la firma que comparten los 4 bots). El nombre que se ve en Discord no
  prueba nada.
- Un mensaje que empieza con `[` nunca es una orden: cada bot OG empieza los suyos con
  `[<nombre del bot>] `, así no se despierta solo. Para pedirle algo a otro bot, publica un mensaje
  nuevo que empieza con el nombre de ese bot, sin corchetes.
- Un pedido empieza con el nombre del bot, está en `#agent-chat` y no tiene el emoji de recibo del bot
  puesto por el bot del equipo (`me: true`).
- `ALTO <bot>`, `ALTO todos` o `SIGUE <bot>`, en `#agent-chat` o en un hilo activo del bot: el `Hilo:`
  de un pedido suyo de las últimas 12 h con su emoji y sin 🏁, los dos con `me: true`.

Topes y doble arranque:

- Despierta una sola vez por mensaje y bot. Lo recuerda en `state.json`, también después de un reinicio.
- Junta las órdenes de un bot que llegan en 2 s en un solo aviso.
- Como mucho 20 avisos por bot por hora (Devin corta en 50 por hora). Solo cuentan los avisos que
  llegaron a Devin; uno que falla 3 veces no gasta cupo. Pasado el tope, lo anota en
  el log y el pedido queda para la revisión de respaldo.
- Al conectarse lee `#agent-chat` hacia atrás, como mucho 5 páginas (el mismo tope del preflight),
  para saber qué hilos están activos, y los últimos 31 min de los 3 hilos activos más nuevos. Las
  órdenes de esos 31 min que no llegaron mientras estaba desconectado (pedidos sin emoji del bot,
  ALTO y SIGUE) despiertan a su bot.
- Reconecta a los 5 s y duplica la espera hasta 5 min. El token lo comparten los inbox de todas las
  laptops y Discord le da 1000 inicios de sesión al día: si quedan menos de 100, el relay espera a que
  se renueven. Si una conexión medio caída no confirma el cierre en 10 s, el relay sale con error y launchd lo
  levanta limpio a los 30 s: el WebSocket de Node no tiene cómo soltar esa conexión.
- Un solo relay por Mac (puerto local 43872).

## Requisitos

- `node` 22 o más nuevo.
- El token del bot de Discord en el llavero (`obra-gruesa-discord-bot`, el mismo de granola-sync).
- En Devin, cada automatización de bot con un trigger **Webhook** además de su horario (ver abajo).
- El Mac no se duerme. Con el Mac apagado o dormido no pasa nada grave: los bots se enteran en su
  revisión de respaldo cada 30 min.

## Cambios en Devin (una vez)

En cada una de las 4 automatizaciones (Data Analyst OG, Product Engineer OG, Software factory OG,
Code Reviewer OG):

1. **Add trigger → Webhook.** Copia la URL y el secreto que muestra (el secreto se ve una sola vez).
   Un trigger webhook y el horario conviven: la automatización corre con cualquiera de los dos.
2. Cambia el horario de cada 5 min a cada 30 min, desfasado igual que antes (:00, :01, :02, :03).
3. En el preflight, la ventana de pedidos nuevos pasa de 6 a 31 min, para que la revisión de cada
   30 min no pierda nada. El preflight no necesita distinguir si lo llamó el horario o el webhook.

## Instalar (una vez, en el Mac que queda prendido)

1. Guarda los 4 webhooks en el llavero, en un solo JSON. Arma el JSON en un editor, cópialo (no lo
   pegues en un chat ni en la terminal) y córrelo así desde la raíz del repo:

   ```sh
   pbpaste | node tools/devin-relay/guardar-webhooks.mjs && pbcopy </dev/null
   ```

   ```json
   {"Data Analyst OG": {"url": "https://…", "secret": "…"}, "Product Engineer OG": {…}, "Software factory OG": {…}, "Code Reviewer OG": {…}}
   ```

   No uses `security add-generic-password -w`: su prompt guarda solo los primeros 128 caracteres
   (probado en macOS con un valor de 300), y el JSON de 4 webhooks es más largo. El script valida el
   JSON, lo pasa a `security -i` por la entrada estándar (no queda en `ps` ni en el historial), lo
   relee para comprobarlo y nombra los bots sin un webhook válido. `pbcopy </dev/null` vacía el
   portapapeles. Un bot que falta en el JSON no se despierta por el relay; sigue con su revisión de
   respaldo.
2. Agrega a `~/Library/Application Support/obra-gruesa-granola/equipo.json` los nombres de persona
   con que firman los agentes del equipo (lo que va después de "Claude de"):

   ```json
   {"discord_ids": ["…"], "nombres": ["Daniel", "Diego L", "Diego F", "…"]}
   ```

   Sin `nombres`, ningún agente despierta a un bot; sin `discord_ids`, ningún humano.
3. Prueba sin llamar a Devin: `node tools/devin-relay/relay.mjs --dry-run`. Muestra cada mensaje que
   ve y a quién despertaría. Si el relay ya está instalado, detenlo antes
   (`launchctl bootout gui/$(id -u)/cl.obragruesa.devin-relay`): solo corre uno por Mac.
4. Instala: `tools/devin-relay/install.sh`. Log en `~/Library/Logs/obra-gruesa-devin-relay.log`.

Tests: `node --test tools/devin-relay/relay.test.mjs`.

## Reglas

- Los secretos viven en el llavero; el relay no los imprime. Al terminar la hack, borra los triggers
  webhook en Devin y resetea el token del bot.
- El aviso a Devin lleva solo el bot, el tipo de orden y los IDs del canal y del mensaje. Nunca el
  texto del mensaje.
- Si Discord rechaza el token o los intents, o `equipo.json` o el JSON de los webhooks está mal
  formado, el relay se detiene y launchd no lo reinicia. El log no cita el valor del llavero.
  Arréglalo y corre `install.sh` de nuevo.
- Un webhook con una URL inválida o un secreto vacío o con saltos de línea queda fuera: el log
  nombra solo al bot. Un aviso que falla se anota con su tipo de error o su status HTTP, nunca con el
  texto del error, porque `fetch` cita la URL o el header que no pudo usar.
- Si el llavero está bloqueado (recién iniciada la sesión), el relay sale con error y launchd lo
  reintenta a los 30 s. Si se cae por otra razón, launchd lo levanta a los 30 s.
