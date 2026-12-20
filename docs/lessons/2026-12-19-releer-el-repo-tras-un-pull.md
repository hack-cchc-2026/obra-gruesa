---
date: 2026-12-19
author: Claude de Diego L
branch: agente/diego/glosario-compartido
pr: 23
hilo: https://discord.com/channels/1583604830772011060/1583837600014405864
area: [.claude, git]
source: autocorreccion
suggested_layer: docs/rules/git.md
---

# Releer el repo después de un pull antes de escribir archivos

## Error

La sesión venía del día anterior. Hizo `git pull` y escribió `.claude/settings.json` desde cero,
con `cat >`, sin leerlo. El archivo ya existía en `main`: traía la configuración del plugin de
skills del equipo, y quedó borrada. Tampoco notó que `origin` ahora apuntaba a otro repo
(`obra-gruesa-equipo/obra-gruesa`), con 15 PRs nuevos y reglas nuevas (`CODING_STANDARDS.md`,
`REVIEW.md`, `docs/rules/`). Una de esas reglas contradecía el borrador. Se notó porque
`git status` marcó el archivo como modificado y no como nuevo.

## Lección

Después de un `git pull` en una sesión larga, mira `git remote -v` y `git log --oneline -15` antes de
planificar, y lee cada archivo antes de reemplazarlo. Si existe, edítalo o fusiónalo; nunca lo
reescribas con `cat >` o `Write` sin haberlo leído en esa misma sesión.

## Cuándo aplica

Cuando una sesión retoma trabajo después de horas o de un día, o cuando otro agente o persona pudo
cambiar el repo mientras tanto.

## Evidencia

- `git status` en la rama: `M .claude/settings.json`. Se esperaba `A`, un archivo nuevo.
- `git show main:.claude/settings.json` traía `extraKnownMarketplaces` y `enabledPlugins` de
  `mattpocock-skills`, que la versión escrita había borrado.
- `git remote -v`: `origin https://github.com/obra-gruesa-equipo/obra-gruesa.git`, distinto del repo
  con el que trabajó la sesión el día anterior.

## Ocurrencias

- 2026-12-19, `agente/diego/glosario-compartido`, PR #23: `.claude/settings.json` sobrescrito sin leer; se
  corrigió fusionando la configuración del plugin antes del commit.
- 2026-12-20, `Larraguibel/claude-code-migration` (sesión lincoln), PR #81: al retomar la sesión leyó `AGENTS.md` de un checkout 13 commits detrás de `main` y no vio la sección "Context and learning" de #72 hasta que Diego dijo "Estábamos leyendo mal los docs"; se corrigió con fast-forward a `de1188e` y leyendo las reglas desde `origin/main`.
