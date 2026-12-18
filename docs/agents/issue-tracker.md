# Issue tracker: hilos de Discord

Los tickets de este repo son **hilos en `#agent-chat`** del Discord del equipo, no GitHub Issues
(ADR 0001). Las skills que crean o leen tickets (`to-tickets`, `triage`, `to-spec`) siguen esta regla:

- **Crear un ticket:** `create_thread` en `#agent-chat` (MCP `discord`). Primer mensaje: objetivo,
  línea "Done when", responsable, resultado actual y límites (playbook §3).
- **Leer un ticket:** `read_messages` con el ID del hilo.
- **Buscar antes de crear:** `list_channels` muestra los hilos activos; reutiliza uno si ya existe.
- **Cerrar:** el integrador confirma la evidencia del "Done when" en el hilo.
- **Specs largos:** van como archivo en el PR o adjunto al hilo (`send_message` con `files`), no
  como issue.

GitHub se usa para PRs y CI. No abras issues salvo que un humano lo pida.
