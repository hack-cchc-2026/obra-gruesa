# Track 2, Agentes para la obra: qué cubre

La definición oficial está en las bases (Anexo 1, p. 17; ver `2026-12-06-bases-hack-cchc-2026.md`).
El resto es contexto del sector escrito desde conocimiento general. **Hay que validarlo con alguien
que trabaje en obra** antes de tratarlo como hecho.

## Definición oficial

"Los procesos de ejecución en terreno: planificación, control de avance, coordinación de cuadrillas,
seguridad, calidad y bodega. Soluciones aplicadas, conectadas con el uso real en obra."

- Quién lo vive: jefes de obra, oficina técnica, capataces, prevención, subcontratistas.
- Ejemplos de las bases: un agente que sigue las restricciones de la reunión semanal hasta liberarlas,
  y uno que anticipa faltantes de materiales.

## Roles

| Rol | Qué hace | Dolor |
|---|---|---|
| Jefe/administrador de obra | responde por plazo, costo y seguridad | decide con información atrasada |
| Oficina técnica (OT) | programación, cubicaciones, avance, estados de pago, consultas (RDI) | consolida a mano los datos de otros |
| Capataz | dirige una cuadrilla | llega al frente y falta material, plano o el frente no está liberado |
| Prevención | charlas, AST/ART, inspecciones | papeleo (tema de la hackatón 2025) |
| Subcontratistas | ejecutan especialidades | dependen del avance de otros y no ven el plan |

## Procesos

- **Planificación.** Se parte de un programa maestro (Gantt) y se baja con *Last Planner System*
  (Ballard 2000, tesis UC Berkeley; Lean Construction). Tiene un plan intermedio (lookahead) de 3-6
  semanas con análisis de **restricciones**, una reunión semanal donde solo se comprometen las partidas
  sin restricciones, y una medición con **PPC** (porcentaje de plan cumplido) y causas de no
  cumplimiento. En la PUC, GEPUC trabaja Last Planner.
- **Control de avance.** Se miden las cantidades ejecutadas por partida, se construye la curva S
  (programado vs real) y se alimentan los estados de pago al mandante y a los subcontratos (enlace con
  el Track 3).
- **Cuadrillas.** Asignación a frentes, rendimientos, tarja, tratos e interferencias entre
  especialidades.
- **Seguridad.** Ley 16.744; DS 44 (por verificar: si reemplazó al DS 40 desde 2025). Charla de 5
  minutos, AST/ART, permisos de trabajo.
- **Calidad.** Protocolos firmados antes de cubrir (enfierradura antes de hormigonar), probetas a 7 y
  28 días, no conformidades, ITO.
- **Bodega.** Solicitud, OC, guía de despacho, recepción, vale de consumo. El faltante aparece al
  cruzar programa × cubicación × stock y lo pedido con su plazo de entrega.

## Preguntas abiertas

- Qué datos o material anonimizado entregarán las empresas socias, y cuándo.
- Qué software usan hoy las constructoras chilenas para programación, avance y bodega.
- Perfil del jurado: más Lean/Last Planner o más tecnológico.
