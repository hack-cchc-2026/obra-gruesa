# Granola → agentes

Las reuniones del equipo que graba Granola llegan solas a los agentes. Corre en un Mac que está
prendido todo el día (hoy, el de Daniel), sin GitHub Actions ni servidores.

Cada 10 minutos, `sync.mjs` mira la carpeta **Obra Gruesa** de Granola y, por cada nota nueva:

1. abre un PR con `docs/meetings/<fecha>-<título>.md` (resumen, asistentes, fecha en hora de Chile);
2. publica en Discord, en el canal del webhook, el título, el resumen y el link al PR.

Los agentes toman el contexto leyendo ese canal o `docs/meetings/` después del merge. Solo el
integrador mergea, como cualquier PR.

## Requisitos

- Granola **Business** (la API no existe en Basic). La carpeta **Obra Gruesa** en *My notes* del
  workspace donde se graban las reuniones.
- `node` 22 o más nuevo y `gh` con sesión iniciada en el Mac.
- El Mac no se duerme: Ajustes del Sistema → Batería/Energía → evitar reposo automático. Con el Mac
  dormido launchd no corre; al despertar retoma sin perder notas.

## Instalar (una vez, en el Mac que queda prendido)

1. En Granola: **Connect → Personal API keys → Create new key**, scope **Personal notes**.
2. En Discord: canal de reuniones → Integraciones → Webhooks → Nuevo → copiar URL.
3. Guarda ambos en el llavero de macOS. Cada comando pide el valor; pégalo ahí, no en un chat:

   ```sh
   security add-generic-password -U -a "$USER" -s obra-gruesa-granola -w
   security add-generic-password -U -a "$USER" -s obra-gruesa-discord-meetings -w
   ```

4. Prueba sin publicar nada: `node tools/granola-sync/sync.mjs --dry-run`.
5. Instala: `tools/granola-sync/install.sh`. Log en `~/Library/Logs/obra-gruesa-granola.log`.

## Opciones (variables de entorno)

| Variable | Por defecto | Para qué |
| --- | --- | --- |
| `GRANOLA_FOLDER` | `Obra Gruesa` | carpeta de Granola que se sincroniza |
| `GRANOLA_TRANSCRIPT` | apagado | `1` agrega la transcripción completa al archivo del repo |
| `GRANOLA_PERSON` | `daniel` | persona en el nombre de la rama (`agente/<persona>/reunion-…`) |

## Reglas

- Solo entra lo que está en la carpeta. Una reunión que no se mueve ahí no sale del Mac.
- Antes de grabar, avisa a los presentes que la reunión va a Granola y al repo.
- Las claves viven en el llavero; el script no las imprime. Al terminar la hack, revoca la API key
  en Granola y borra el webhook en Discord.
- Una nota se publica una vez (estado en `~/Library/Application Support/obra-gruesa-granola/`).
  Si Granola edita el resumen después, no se vuelve a publicar.
