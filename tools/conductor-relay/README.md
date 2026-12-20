# Pedidos de Discord para Tilly

El watcher imprime avisos y el hook de Claude Code los lee después de usar una herramienta.
Si el chat está inactivo nadie recoge el pedido. La CLI instalada administra sesiones de
Conductor Cloud (`conductor --help`). El enlace `conductor://workspace` abre el chat.
En el MCP local, `WhoAmI` identifica a Tilly como Conductor y `GetSessions` devuelve su
identificador en `missingIds`. `SendSessionMessage` necesita una sesión. El socket
SingletonSocket de la app no ofrece una interfaz documentada de mensajería.
[La guía de MCP](https://www.conductor.build/docs/reference/mcp) explica cómo conectar
herramientas a un agente. No encontré una entrada pública para despertar a Tilly desde launchd.

Por eso guardamos cada pedido en el Mac. Tilly puede encargarle a una sesión local que
espere el próximo lote y se lo entregue con `ReportToConductor`. Sin esa sesión los pedidos
quedan pendientes.
