# Granola → agentes

Las conversaciones que el equipo graba en Granola llegan solas a los agentes, clasificadas. Corre en
un Mac que está prendido todo el día (hoy, el de Daniel), sin GitHub Actions ni servidores.

Cada 10 minutos, `sync.mjs` mira la carpeta **Obra Gruesa** de Granola y, por cada nota nueva que
Granola ya resumió (o sea, la reunión terminó):

1. Claude (`claude -p`, con el plan del dueño del Mac) lee la transcripción con `clasificar.md` y
   saca **decisiones**, **ideas**, **aprendizajes**, **preguntas abiertas** y **tareas**;
2. abre un PR con `docs/meetings/<fecha>-<título>-<nota>.md` con lo clasificado. Los externos van
   por rol: no se suben nombres ni emails de asistentes, ni el resumen de Granola, ni la transcripción;
3. publica en #reuniones un resumen y **un mensaje por cada decisión propuesta**.

En cada pasada también lee las reacciones de esos mensajes:

- ✅ de alguien del equipo: la decisión pasa a **vigente**;
- ❌: pasa a **rechazada**;
- ✅ y ❌ a la vez: queda **en disputa**;
- sin reacción: sigue como **propuesta**.

Solo cuentan las reacciones de las cuentas en `equipo.json` (ver Instalar): bots, mentores u otras
personas del servidor no cambian nada. Si se quita la reacción, la decisión vuelve a su estado anterior.
Si alguien borra el mensaje de una decisión, queda en su último estado.

Con eso reescribe `docs/RUMBO.md`:

- decisiones vigentes y propuestas;
- ideas vivas;
- preguntas abiertas;
- aprendizajes;
- lo descartado.

Lo publica en la rama `agente/daniel/rumbo`, que tiene su propio PR, y en un mensaje fijado en
#reuniones para los humanos. Los agentes leen el rumbo **solo desde `main`**: un cambio les llega
cuando el integrador revisa y mergea ese PR. Una decisión vigente que dice reemplazar a otra (`D-…`) o cerrar una idea o pregunta
(`I-…`, `P-…`) las saca de la lista.

## Cómo lo usan los humanos

- Graben la conversación en Granola y déjenla en la carpeta **Obra Gruesa**.
- Al final, digan en voz alta qué quedó: "entonces quedamos en…, queda abierto…, X hace…". El
  clasificador solo marca como decisión lo que se acordó de forma explícita.
- En #reuniones, reaccionen ✅ o ❌ a cada decisión propuesta. Sin ✅, los agentes la tratan como idea. Con ✅, les
  llega cuando el integrador mergea el PR del rumbo.

## Requisitos

- Granola **Business** (la API no existe en Basic). La carpeta **Obra Gruesa** en *My notes* del
  workspace donde se graban las reuniones.
- `node` 22 o más nuevo, `gh` con sesión iniciada y `claude` (Claude Code) con sesión iniciada en el Mac.
- El Mac no se duerme: Ajustes del Sistema → Batería/Energía → evitar reposo automático. Con el Mac
  dormido launchd no corre; al despertar retoma sin perder notas.

## Instalar (una vez, en el Mac que queda prendido)

1. En Granola: **Connect → Personal API keys → Create new key**, scope **Personal notes**.
2. En Discord: canal de reuniones → Integraciones → Webhooks → Nuevo → copiar URL. El bot del
   equipo debe ver el canal y poder fijar mensajes.
3. Guarda las tres claves en el llavero de macOS. Cada comando pide el valor; pégalo ahí, no en un chat:

   ```sh
   security add-generic-password -U -a "$USER" -s obra-gruesa-granola -w
   security add-generic-password -U -a "$USER" -s obra-gruesa-discord-meetings -w
   security add-generic-password -U -a "$USER" -s obra-gruesa-discord-bot -w
   ```

4. Prueba sin publicar nada: `node tools/granola-sync/sync.mjs --dry-run`.
5. Lista del equipo (IDs de Discord cuyas reacciones cuentan), fuera del repo:

   ```sh
   echo '{"discord_ids": ["<id1>", "<id2>"]}' > ~/Library/Application\ Support/obra-gruesa-granola/equipo.json
   ```

   Sin esta lista ninguna reacción cuenta.
6. Instala: `tools/granola-sync/install.sh`. Log en `~/Library/Logs/obra-gruesa-granola.log`.

Para clasificar una reunión que ya está en el repo (por ejemplo, una grabada en otra cuenta):
`node tools/granola-sync/sync.mjs --import docs/meetings/<archivo>.md`. No abre PR de la reunión.

## Opciones (variables de entorno)

| Variable | Por defecto | Para qué |
| --- | --- | --- |
| `GRANOLA_FOLDER` | `Obra Gruesa` | carpeta de Granola que se sincroniza |
| `GRANOLA_MODEL` | `opus` | modelo de Claude que clasifica |
| `GRANOLA_TRANSCRIPT` | apagado | `1` agrega la transcripción completa al archivo del repo |
| `GRANOLA_PERSON` | `daniel` | persona en el nombre de las ramas (`agente/<persona>/…`) |
| `GRANOLA_RESPONSABLE` | `Claude de Daniel` | agente en la línea `Responsable:` de los PRs |
| `GRANOLA_HILO` | hilo del sync en `#agent-chat` | link de Discord en la línea `Hilo:` de los PRs |

## Reglas

- Solo entra lo que está en la carpeta. Una reunión que no se mueve ahí no sale del Mac.
- Antes de grabar, avisa a los presentes que la conversación va a Granola y al repo.
- La transcripción sale del Mac solo hacia Claude para clasificarla. Al repo y a Discord va lo
  clasificado, sin la transcripción, salvo con `GRANOLA_TRANSCRIPT=1`.
- Las claves viven en el llavero; el script no las imprime. Al terminar la hack, revoca la API key
  en Granola, borra el webhook en Discord y resetea el token del bot.
- Una nota se publica una vez. Cada paso (clasificación, PR, mensajes) se guarda apenas ocurre: si
  una pasada falla, la siguiente sigue desde ahí sin clasificar ni publicar dos veces. Los reintentos
  esperan cada vez más (10 min, 20, 40… hasta cada 6 h); si una nota sigue fallando 48 h después del
  primer fallo y con al menos 6 intentos reales (un Mac dormido no cuenta), o Granola confirma que
  salió de la carpeta a medias, se abandona y sus decisiones sin mensaje quedan como
  "sin publicar" en el rumbo. El estado vive en
  `~/Library/Application Support/obra-gruesa-granola/state.json`; un lock evita dos pasadas a la vez
  (por ejemplo, `--import` mientras corre launchd) que la pasada toca antes de cada paso largo; otra pasada solo lo toma si su proceso murió o si
  lleva 45 min sin tocarse, y cada pasada borra al salir solo su propio lock.
