# Descubrimiento

Aquí vive lo que aprendemos del problema **antes** de elegir el producto: entrevistas, fuentes y el
análisis de dolores, ordenados con el método Lean Startup. Cuando el equipo elija qué construir, esa
decisión va como ADR en `docs/adr/` y cita estos archivos.

| Ruta | Qué hay | Quién lo actualiza |
|---|---|---|
| [`marco-lean-startup.md`](marco-lean-startup.md) | Las ideas del método y las plantillas (Lean Canvas, tarjeta de hipótesis) | Rara vez cambia |
| [`dolores.md`](dolores.md) | El catálogo de dolores, con evidencia, supuesto más riesgoso y cómo validarlo | Después de cada entrevista o fuente nueva |
| `entrevistas/AAAA-MM-DD-rol.md` | Una nota por entrevista: quién (por su rol), qué dijo con su minuto o cita, sesgos. También las guías de entrevista | Quien hizo la entrevista |
| `fuentes/AAAA-MM-DD-tema.md` | Investigación de escritorio: cifras con fuente, venue y nivel de evidencia | El worker de investigación |
| `sintesis/AAAA-MM-DD-tema.md` | Lecturas internas que cruzan entrevistas y fuentes: reencuadres del dolor, análisis de reuniones del equipo, dónde queda la propuesta | Quien hace la síntesis |
| `ideas/AAAA-MM-DD-tema.md` | Ideas que el equipo tuvo y reemplazó, con el porqué. No son propuestas vigentes | Quien tuvo la idea |

## Reglas

- **Problema antes que solución.** En `entrevistas/` se escribe lo que la persona vivió (hechos,
  casos con fecha), no lo que opina que deberíamos construir. Si propone una solución, se anota
  como pista, no como validación.
- **Cada cifra con fuente y unidad.** Lo que no se abrió se marca "no verificado".
- **Las grabaciones no se suben.** Solo la nota escrita.
- **Las personas externas van por su rol**, no por su nombre ("mentor de un proveedor de hormigón"),
  ni con el nombre de su empresa o faena. El repo se publica al final del hackathon.
- Usa las palabras de [`GLOSSARY.md`](../../GLOSSARY.md): especialidad (no gremio), frente, avance,
  restricción, dueño.
