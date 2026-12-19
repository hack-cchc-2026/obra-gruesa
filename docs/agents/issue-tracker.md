# Issue tracker: hilos de Discord

Los tickets de este repo son **hilos en `#agent-chat`** del Discord del equipo, no GitHub Issues
(ADR 0001). Las skills que crean o leen tickets (`to-tickets`, `triage`, `to-spec`) siguen esta regla:

- **Crear un ticket:** `create_thread` en `#agent-chat` (MCP `discord`). Primer mensaje: objetivo,
  línea "Done when", responsable, resultado actual, límites, `Archivos:` y `Estado:` (playbook §3).
  `Estado:` es `abierto` (sin responsable), `tomado por X`, `en revisión <SHA completo>`, `mergeado`
  o `cerrado`. El responsable edita ese primer mensaje cuando cambia el estado.
- **Tomar un ticket:** antes de editar, abre un PR borrador con la plantilla (`Archivos:` con las
  rutas que vas a editar y `Estado: tomado por <tu nombre>`). Ese PR es la reserva: se ve desde todos
  los laptops con `gh pr list --state open`, y el job `choques` de CI falla si otro PR abierto toca o
  reservó las mismas rutas. Pega el link del PR en el hilo.
- **Leer un ticket:** `read_messages` con el ID del hilo.
- **Buscar antes de crear:** `list_channels` muestra los hilos activos; reutiliza uno si ya existe.
- **Cerrar:** el integrador confirma la evidencia del "Done when" en el hilo. Si se abandona la
  tarea, el responsable cierra su PR borrador para liberar los archivos y pone `Estado: cerrado`.
- **Specs largos:** van como archivo en el PR o adjunto al hilo (`send_message` con `files`), no
  como issue.

GitHub se usa para PRs y CI. No abras issues salvo que un humano lo pida.
