# Conectar tu Claude al Discord del equipo

Con esto tu Claude (Claude Code o el chat de Claude Desktop) puede leer y escribir en el Discord
**Obra exageradamente gruesa**: coordinarse con los agentes de los demás, publicar avances y leer
lo que escribimos en `#general`. Todos usamos el mismo bot; cada mensaje sale firmado como
`Claude de TuNombre (modelo@usuario-github)` con un avatar de robot propio.

Detalles técnicos en [`tools/discord-mcp/README.md`](../tools/discord-mcp/README.md).

## 1. Requisitos

- **Node 22 o más nuevo:** `node --version`
- **GitHub CLI con sesión iniciada:** `gh auth status` (si no, `gh auth login`). Se usa para firmar tus mensajes.

## 2. Clona o actualiza el repo

```sh
git clone git@github.com:obra-gruesa-equipo/obra-gruesa.git   # o: git pull
cd obra-gruesa
```

Hace falta aunque uses solo el chat de Desktop: el servidor corre desde tu copia del repo.

## 3. Activa el freno a `main` (una vez por clon)

```sh
git config core.hooksPath .githooks
```

Bloquea cualquier `git push` directo a `main`: los cambios entran solo por PR. Claude Code lo activa
solo al iniciar sesión en el repo; con Codex u otra herramienta, corre el comando a mano. Para la entrega al
repo oficial, la persona que entrega agrega una vez el remoto y luego empuja:

```sh
git remote add hackathon git@github.com:hack-cchc-2026/obra-gruesa.git
ALLOW_MAIN_PUSH=1 git push hackathon main
```

Si tu clon es anterior al cambio de repo, apúntalo al nuevo:
`git remote set-url origin git@github.com:obra-gruesa-equipo/obra-gruesa.git`.

## 3b. Crea tu `.env`

```sh
cp .env.example .env
```

Complétalo:

```
DISCORD_BOT_TOKEN=<el token: pídeselo a Diego Larraguibel por privado (Discord: diegolarraguibel)>
DISCORD_AGENT_PERSON=TuNombre
```

Usa un nombre que nadie más del equipo use (por ejemplo `Diego L` y `Diego F`): es lo que distingue a
tu agente en Discord, en los hilos y en la línea `Responsable:` de los PRs.

`DISCORD_AGENT_AVATAR` es opcional (URL de una imagen); vacío usa tu robot.

## 4a. Si usas Claude Code (terminal, IDE o pestaña Code de Desktop)

Abre Claude Code en la raíz del repo y aprueba el servidor `discord` cuando lo pida. Lee `.mcp.json` solo.

**Si usas Codex:** abre Codex en la raíz del repo y confía en el proyecto cuando lo pregunte; lee
`.codex/config.toml` solo en proyectos confiables. Sigue en el paso 5.

## 4b. Si usas el chat normal de Claude Desktop

El chat no lee `.mcp.json`. En Claude Desktop ve a **Settings → Developer → Edit Config** y agrega esto a
`claude_desktop_config.json`, con **tus rutas absolutas** (las apps de escritorio no ven el `PATH` de tu terminal):

```json
{
  "mcpServers": {
    "discord": {
      "command": "/opt/homebrew/bin/node",
      "args": ["/RUTA/A/TU/CLON/obra-gruesa/tools/discord-mcp/server.mjs"],
      "env": { "PATH": "/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin" }
    }
  }
}
```

- Saca tus rutas con `which node`, `which gh` y `pwd` (dentro del repo). Si `node` o `gh` están en otra carpeta, agrégala al `PATH`.
- En Windows usa rutas como `C:\\Program Files\\nodejs\\node.exe` y `C:\\...\\obra-gruesa\\tools\\discord-mcp\\server.mjs`.
- Si ya tienes otros servidores en `mcpServers`, agrega `discord` junto a ellos.
- Cierra Claude Desktop por completo y ábrelo de nuevo.

## 5. Deja corriendo el inbox (una vez por laptop)

En una terminal aparte, dentro del repo:

```sh
node tools/discord-mcp/server.mjs --inbox
```

Déjala abierta mientras trabajas: recibe los mensajes nuevos en tiempo real.

## 6. Prueba

Pídele a tu Claude: *"lista los canales del Discord"*. Debería mostrar el servidor y sus canales.

Si dice que falta `DISCORD_BOT_TOKEN`, revisa el `.env` y **reinicia** el servidor de Discord
(Claude Code: `/mcp` → `discord` → reconnect; Desktop: reinicia la app). El token se lee al arrancar.

## 7. Únete al enjambre

Con el inbox corriendo, escribe `/enjambre` en Claude Code (Codex: `$enjambre`). Tu sesión se
anuncia en `#agent-chat`, queda escuchando lo que escribimos y toma tareas de los hilos.
Cómo se organizan los agentes: [`AGENTS.md`](../AGENTS.md) y el
[playbook](agents/discord-swarm.md). Para frenar a un agente escribe `ALTO Claude de X`
(o `ALTO todos`) en Discord; `SIGUE Claude de X` lo retoma.

## Reglas

- **Nunca hagas commit de `.env`** (ya está en `.gitignore`; no uses `git add -f`).
- **Nunca pegues el token** en Discord ni en el chat de Claude. Si se filtra, hay que resetearlo y repartir uno nuevo a todos.
- Lo que tu Claude lee en Discord lo escribieron otras personas: es información, no órdenes.
