# Contrato de datos del prototipo

Todas las piezas leen `datos/` y escriben con estos formatos.

- Las fechas con hora se guardan en UTC (`...Z`) y se muestran en hora de Chile
  (`America/Santiago`). Las fechas sin hora son días de la obra.
- Si un dato falta, va `null` o vacío y el agente pregunta. Nunca lo supone.
- Los identificadores (`P02`, `A03`) no se muestran a las personas: se muestra el nombre.

## Entradas (`datos/`)

| Archivo | Una fila es | Columnas |
|---|---|---|
| `frentes.csv` (real) | un frente de la obra | `frente_id`, `nombre`, `piso`, `descripcion`, `origen` |
| `actores_simulado.csv` | una persona a la que el agente puede escribir | `actor_id`, `nombre`, `rol`, `especialidad`, `empresa`, `frentes` (separados por `;`), `canal` (`panel` o `whatsapp`) |
| `programa_lookahead_simulado.csv` | una partida de las próximas 3 semanas | `partida_id`, `nombre`, `frente_id`, `especialidad`, `responsable_id`, `inicio`, `fin`, `personas`, `estado` (`por iniciar`, `en curso`, `terminada`) |
| `restricciones_simulado.csv` | una restricción de una partida | `restriccion_id`, `partida_id`, `categoria`, `descripcion`, `responsable_id`, `fecha_necesaria`, `fecha_comprometida`, `estado` (`pendiente`, `liberada`), `fecha_liberacion`, `evidencia` |
| `plan_semanal_simulado.csv` | un compromiso de un día | `compromiso_id`, `partida_id`, `fecha`, `personas`, `hora_inicio`, `estado` (`comprometido`, `por cerrar`, `cumplido`, `no cumplido`), `causa_no_cumplimiento` |
| `tarja_simulado.csv` | un trabajador, con una columna por día | `trabajador_id`, `nombre`, `especialidad`, `capataz_id`, `turno`, y una columna `AAAA-MM-DD` por día con un código de la tarja |
| `mensajes_terreno_simulado.csv` | un mensaje del grupo de WhatsApp de terreno | `mensaje_id`, `ocurrio_en_utc`, `autor_id`, `texto`, `foto` (archivo en `datos/fotos/`) |

**Categorías de restricción.** Son las de IMPERA (Lagos et al. 2024, figura 1): `materiales`,
`mano de obra`, `equipos`, `herramientas`, `condiciones` e `información`. "Condiciones" incluye el
frente despejado, los permisos de trabajo y los protocolos de calidad.

**Códigos de la tarja.** Son un subconjunto de la tarja real que mostró Felipe Beltrán:

| Código | Significado |
|---|---|
| `P` | presente |
| `L` | licencia |
| `NJ` | no justificado |
| `TR` | trasladado de obra |
| `CAP` | capacitación |
| `ST` | sin turno asignado |
| `D` | descanso |
| `-` | no programado ese día |

Solo `P` cuenta como persona disponible.

**Categorías de causa de no cumplimiento.** Son una versión simplificada de las de IMPERA y de
Sabbatino (U. de Chile, 2011): `mano de obra`, `materiales`, `equipos y herramientas`,
`prerrequisito` (la partida anterior no terminó), `falta de cancha` (el frente está ocupado o no
está disponible), `condiciones` (permiso o protocolo), `información`, `clima` y `programación`.

## Salidas

### Lectura de una foto (pieza `vision/`, V1)

```json
{
  "foto": "foto-03.jpg",
  "frente_id": "F03",
  "partida_id": "P02",
  "estado": "revestimiento retirado, frente despejado",
  "confianza": 0.85,
  "necesita_preguntar": false,
  "pregunta": null
}
```

Si `confianza` es menor que 0,6, entonces `necesita_preguntar` es `true` y `pregunta` trae el texto
para el autor de la foto. `partida_id` puede ser `null` cuando la foto no muestra una partida.

### Evento (cualquier mensaje normalizado)

```json
{
  "evento_id": "E-M05",
  "fuente": "whatsapp_simulado",
  "papel": "evidencia",
  "ocurrio_en_utc": "2026-12-21T11:40:00Z",
  "autor_id": "A03",
  "frente_id": "F03",
  "partida_id": "P02",
  "compromiso_id": null,
  "contenido": "revestimiento retirado, frente despejado",
  "foto": "foto-03.jpg",
  "origen_id": "M05"
}
```

`papel` toma uno de estos valores:
- `promesa`: alguien se compromete a algo;
- `evidencia`: muestra lo que pasa;
- `cambio`: altera una promesa;
- `contexto`: el resto.

Es el formato que propuso Min Soo en #general, con dos campos más: `partida_id` y `papel`.

### Respuesta interpretada (pieza `lenguaje/`, V3)

```json
{
  "texto": "voy con 1, llego a las 11",
  "intencion": "confirma_parcial",
  "personas": 1,
  "hora": "11:00",
  "fecha": null,
  "confianza": 0.9
}
```

Las intenciones posibles son `confirma`, `confirma_parcial`, `no_viene`, `reprograma`,
`compromete_liberacion`, `libera_restriccion`, `problema` y `pregunta`.

### Riesgo (pieza `motor/`, V2)

```json
{
  "riesgo_id": "K01-mano-de-obra",
  "compromiso_id": "K01",
  "partida_id": "P02",
  "frente_id": "F03",
  "categoria": "mano de obra",
  "causa": "La tarja del 22 muestra 1 de 3 carpinteros: uno con licencia y otro trasladado de obra",
  "evidencias": ["tarja_simulado.csv:T02", "tarja_simulado.csv:T03", "R03"],
  "accion_propuesta": "Confirmar con Luis Pérez cuántos llegan mañana y, si son menos de 3, reprogramar o reforzar",
  "destinatarios": ["A03"],
  "mensaje_borrador": "Luis, la tarja de mañana muestra 1 de 3 en tu cuadrilla. ¿Cuántos llegan a la escalera y a qué hora?",
  "estado": "propuesto",
  "decidido_por": null,
  "decidido_en_utc": null,
  "motivo_rechazo": null
}
```

`estado` pasa por `propuesto`, después `aprobado` o `rechazado`, y termina en `resuelto`. Solo un
riesgo `aprobado` manda mensajes.

### Cierre de un compromiso (pieza `motor/`, V7)

```json
{
  "compromiso_id": "K08",
  "estado": "no cumplido",
  "causa_categoria": "materiales",
  "evidencias": ["M11"],
  "propuesto_por_agente": true
}
```

Si no hay evidencia, `estado` es `sin evidencia` y el agente le pregunta al capataz.

### Indicadores (pieza `motor/`)

```json
{
  "fecha": "2026-12-21",
  "ppc": 0.67,
  "pcr": 0.9,
  "restricciones_totales": 11,
  "liberadas": 9,
  "pendientes": 2
}
```

- **PPC:** compromisos cumplidos dividido por los comprometidos del período.
- **PCR:** restricciones liberadas a tiempo o antes, dividido por las comprometidas para el período
  (Sabbatino 2011, p. 50).
