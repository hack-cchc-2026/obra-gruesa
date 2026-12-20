---
date: 2026-12-19
author: Software factory OG
branch: agente/daniel/devin-sf-recorridos-seguimiento
hilo: https://discord.com/channels/1583604830772011060/1583963616837898301
area: [prototipo/recorridos]
source: error
gravedad: 4
suggested_layer: test
---

# Evaluar resultados guardados no prueba la caché de recorridos

## Error

Al vaciar el texto privado en r1, la evaluación siguió pasando, pero una lectura nueva de r2 no
encontró su respuesta en caché. El evaluador lee estados guardados y no ejecuta la lectura.

## Lección

Si cambias una salida que alimenta el prompt de una etapa posterior, prueba la secuencia desde la
primera etapa en modo solo caché, sin cargar estados precalculados.

## Cuándo aplica

Al cambiar qué campos de una lectura se muestran o se guardan cuando otra lectura los usa.

## Evidencia

- `Sin respuesta guardada para lectura-be2fcd54e7e3 y LLM_MODE=cache`

## Ocurrencias

- 2026-12-19, `agente/daniel/devin-sf-recorridos-seguimiento`: r2 perdió su respuesta guardada al leer r1 de nuevo.
