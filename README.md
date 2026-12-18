# Obra Gruesa

Repositorio del equipo **Obra Gruesa** en el Hack 2026 CChC (18 al 20 de diciembre de 2026).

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
| `GLOSSARY.md` | el lenguaje de la obra que usamos en código, demo y pitch |
| `docs/adr/` | decisiones difíciles de revertir, con su porqué |
| `docs/conectar-discord.md` | cómo conectar tu Claude al Discord del equipo |
| `docs/agents/` | cómo trabajan los agentes: playbook del enjambre, tickets, docs de dominio |
| `AGENTS.md` | reglas para cualquier agente que trabaje en el repo (`CLAUDE.md` lo importa) |
| `tools/discord-mcp/` | servidor MCP que conecta los agentes con Discord |
| `src/` | el producto (se crea al empezar a construirlo) |

Las carpetas con punto (`.agents/`, `.claude/`, `.codex/`, `.github/`, `.mcp.json`) están en la ruta
que exige cada herramienta; no se mueven.
