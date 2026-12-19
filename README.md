# Obra Gruesa

Repositorio de trabajo del equipo **Obra Gruesa** en el Hack 2026 CChC (18 al 20 de diciembre de 2026).
El repo oficial del hackathon es `hack-cchc-2026/obra-gruesa`; aquí trabajamos y llevamos allá lo que se entrega.

> **¿Primera vez?** Conecta tu Claude al Discord del equipo con
> [`docs/conectar-discord.md`](docs/conectar-discord.md) y después escribe
> `/enjambre`.

**Track 2: Agentes para la obra.** Agentes de IA que ejecutan una parte real del trabajo en terreno
(planificación, control de avance, cuadrillas, seguridad, calidad, bodega), con un dueño definido y
reglas claras sobre cuándo actúan y hasta dónde llegan solos.

## El producto

_Pendiente: se completa cuando el equipo elija la idea (ver `docs/adr/`)._ Debe responder las cinco
preguntas de las bases: quién es su dueño, cuándo actúa, hasta dónde llega solo, cómo se corrige y
qué necesita para funcionar en una empresa real.

## Mapa del repo

| Ruta | Qué hay |
| --- | --- |
| `GLOSSARY.md` | el lenguaje de la obra para todo lo que ve una persona: demo, Discord y pitch (el código va en inglés) |
| `docs/adr/` | decisiones difíciles de revertir, con su porqué |
| `docs/descubrimiento/` | entrevistas, fuentes, síntesis y dolores de la obra, con el método Lean Startup |
| `docs/conectar-discord.md` | cómo conectar tu Claude al Discord del equipo |
| `docs/agents/` | cómo trabajan los agentes: playbook del enjambre, tickets, docs de dominio |
| `AGENTS.md` | reglas para cualquier agente que trabaje en el repo (`CLAUDE.md` lo importa) |
| `.claude/settings.json` | activa las skills de Matt Pocock (`mattpocock/skills`), entrega la lista de términos del glosario al iniciar sesión, activa `.githooks/` y le niega a Claude Code el push a `main` |
| `tools/discord-mcp/` | servidor MCP que conecta los agentes con Discord |
| `tools/transcripcion/` | pipeline local que transcribe una grabación y separa los hablantes |
| `src/` | el producto (se crea al empezar a construirlo) |

Las carpetas con punto (`.agents/`, `.claude/`, `.codex/`, `.github/`, `.mcp.json`) están en la ruta
que exige cada herramienta; no se mueven.

## Skills

- **Enjambre:** `/enjambre` (Codex: `$enjambre`), en `.agents/skills/enjambre/`.
- **Research first:** `research-first`, en `.agents/skills/research-first/` (MIT, de BipBop Labs).
  Investiga normativa, datos reales y código abierto antes de construir.
- **Lecciones:** `lessons-learned` (el agente la corre solo al terminar una tarea y deja tarjetas
  en `docs/lessons/`) y `lessons-to-config` (cuando alguien del equipo lo pide, propone qué
  tarjetas pasan a regla). Ver `docs/lessons/README.md`.
- **Reglas:** `CODING_STANDARDS.md`, `REVIEW.md` (lista para revisar PRs) y `docs/rules/` (git, ui
  y estilo de escritura), con su índice en `AGENTS.md`.
- **Internet:** los agentes buscan y leen con agent-reach; instálalo una vez por laptop siguiendo
  `docs/agents/agent-reach.md`.
- **Matt Pocock (`mattpocock/skills`):** al abrir Claude Code en el repo y confiar en la carpeta, pide
  instalar el plugin `mattpocock-skills`; acéptalo. Trae `domain-modeling`, `tdd`, `diagnosing-bugs`,
  `code-review`, `pr`, `grilling`, `prototype`, `research`, entre otras. Si no aparece:
  `/plugin marketplace add mattpocock/skills` y luego `/plugin install mattpocock-skills@mattpocock`.
