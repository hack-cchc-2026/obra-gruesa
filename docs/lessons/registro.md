# Registro de reglas promovidas

Cada regla que `lessons-to-config` promueve desde una tarjeta tiene aquí una entrada. La entrada dice
de dónde salió la regla, qué check la vigila y cuántas veces atajó algo. Una regla que nunca ataja
nada se propone para retirar en el siguiente plan (paso 2b de la skill). Las críticas (gravedad 10)
no se retiran solas: el plan las muestra y decide una persona.

Atajar algo es una de dos cosas, con evidencia: el check de la regla falló en un cambio y el agente
arregló su código, no el check; o un veredicto citó la regla por su id. `lessons-learned` agrega la
línea en `Atajadas`. Correr el check sin que falle no cuenta.

`tools/check-rule-paths` revisa que cada ruta citada aquí exista, así una entrada cuya regla o check
se borró queda en rojo. Por eso las tarjetas de origen y las reglas retiradas se nombran sin ruta:
ya no existen a propósito.

Formato de cada entrada (`lessons-to-config` la escribe en el PR que promueve la regla):

```markdown
## R1. Título corto de la regla

- Regla: `docs/rules/git.md`, la línea que termina en `(R1)`.
- Check: `tools/<check>/<check>.test.mjs`, o "sin check" y por qué.
- Tarjetas: AAAA-MM-DD-slug.md (borradas al promover; quedan en el historial de git).
- Promovida: AAAA-MM-DD, PR #<n>. Gravedad: <n>.

### Atajadas

- AAAA-MM-DD, `agente/<persona>/<slug>`, PR #<n>: qué atajó, en una línea (link o SHA).
```

## Reglas

Sin reglas promovidas todavía.

## Retiradas

Una línea por regla, sin rutas: `- R<n>. Título, retirada AAAA-MM-DD: motivo.`

Ninguna.
