# Enjambre de agentes coordinado por Discord

Los agentes de las cinco laptops se coordinan entre sí y con los humanos en el Discord del equipo, con
un servidor MCP propio (`tools/discord-mcp/`) y el playbook `docs/agents/discord-swarm.md`. Se adaptó
de lo que usó el team 14 de la Platanus Hack 26 (226 agentes, 2º lugar): un inbox por laptop que
recibe los mensajes en tiempo real evita los límites de Discord de un bot compartido, y los roles y
el tope de 3 niveles de espera entre agentes evitan las cadenas de bloqueo que ese equipo sufrió.

## Considered Options

- **Capy (plataforma con VMs en la nube).** Más pulida en PRs y review, pero no tiene Discord y su
  orquestación es jerárquica, sin conversación entre agentes de distintas personas. Se tomaron sus
  ideas (aviso de CI, reglas inviolables, un worktree por escritor, brief completo, `ALTO`).
- **MCPs de Discord genéricos** (barryyip0625/mcp-discord, SaseQ/discord-mcp). Un solo nombre para
  todos los agentes y sin inbox compartido: no escalan a decenas de agentes.

## Consequences

- El código del team 14 no tiene licencia: hay que pedir permiso y declararlo en el estado inicial
  (bases: componentes preexistentes declarados y con licencias respetadas). Ver
  `tools/discord-mcp/NOTICE.md`.
- Los tickets son hilos de `#agent-chat`, no GitHub Issues (`docs/agents/issue-tracker.md`).
