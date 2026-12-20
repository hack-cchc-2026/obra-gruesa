# Prototipo: agente de Last Planner

Esta es la v1. La v2, con el feedback del equipo del 19 de diciembre, está en
[`spec-v2.md`](spec-v2.md): Last Planner pasa a ser una vista opcional y el agente es la torre de
control de la oficina técnica. Los datos, el contrato y los casos de evaluación de aquí se reusan.

El equipo aprobó la propuesta D1.a para revisar los compromisos de mañana (D-001).
Esta carpeta incluye una maqueta con datos simulados y fotos reales de la obra.

## Cómo probar la maqueta

Desde la raíz del repositorio, ejecuta `python3 -m http.server 8000 --bind 127.0.0.1 --directory prototipo`.

- En el [presentador](http://127.0.0.1:8000/maqueta/), avanza con la flecha derecha.
  Los cinco pasos muestran cómo cambian el panel y el teléfono.
- En la [galería](http://127.0.0.1:8000/maqueta/componentes.html?d=D1#D1-a), las tarjetas
  son estáticas. Puedes ver el [recorte de D1.a](../docs/evidencia/pr-31/d1-a-recorte.webp)
  y la [segunda tarjeta con datos simulados](../docs/evidencia/pr-31/d1-a3-simulado.webp).

Para comprobar la dotación de K01 en los casos de V2, ejecuta
`python3 -B -m unittest prototipo/eval/test_v2.py`. Esta prueba revisa los datos de entrada.
La evaluación del motor sigue pendiente.

## La propuesta en corto

Last Planner ya se usa en las obras chilenas: programa, lookahead de 3 a 8 semanas con
restricciones, plan semanal de compromisos y cierre con PPC y causas de no cumplimiento. La parte
que se salta es liberar las restricciones y registrar las causas, porque depende de que alguien
persiga a otros y llene planillas (Lagos y Alarcón, IGLC 2021; Lagos et al. 2024).

Una restricción se identifica unos 10 días antes y se libera unos 16 días después; entre 50% y 65%
llegan tarde (Sabbatino, U. de Chile 2011; Bellaver et al., IGLC 2022). En la obra de
Felipe Beltrán el lookahead se compara a mano contra el programa.

El agente trabaja el lookahead todos los días:

1. Persigue cada restricción con su responsable por WhatsApp.
2. Revisa con las fotos del grupo de terreno que el frente esté listo de verdad.
3. El día antes avisa qué compromisos van a fallar y propone una acción.
4. Al cierre registra el cumplimiento y propone la causa de no cumplimiento.

El dueño es la oficina técnica. El jefe de obra aprueba lo que toca a terceros.

Es el primer ejemplo del Track 2 en las bases: "un agente que toma las restricciones de la reunión
semanal y les hace seguimiento hasta liberarlas".

## Dónde actúa el agente en el ciclo

| Momento | Qué hace hoy una persona | Qué hace el agente |
|---|---|---|
| Todos los días, al llegar fotos y mensajes | Mira el grupo, adivina qué partida es cada foto | Ubica cada foto en un frente y una partida; si duda, pregunta |
| Antes de la reunión semanal | Revisa a mano qué restricciones se liberaron | Llega con cada restricción perseguida: liberadas, pendientes, responsable y fecha |
| El día antes (17:00) | Compromete con lo que cree saber | Cruza el compromiso con restricciones, tarja y fotos; avisa solo lo que va a fallar |
| Al cierre del día | Llena la planilla de cumplimiento y la causa | Propone cumplido o no cumplido con evidencia y la causa; pregunta lo que falta |
| Fin de semana | Calcula el PPC | Calcula el PPC y el % de restricciones liberadas a tiempo (PCR) |

## Escenario: obra Clorinda

Una remodelación en terminaciones. Lo real y lo simulado:

- **Reales:** las fotos de `datos/fotos/` y los frentes de `datos/frentes.csv`. Son 12 cuadros de
  dos recorridos en video de la obra, con permiso de su dueño; los dormitorios van anonimizados.
- **Simulados:** el programa, las restricciones, el plan semanal, la tarja, los actores y los
  mensajes. Los archivos llevan `_simulado` en el nombre y la pantalla tiene que decirlo.

"Hoy" es el lunes 21 de diciembre de 2026 y "mañana" el martes 22.

### Lo que el agente debería encontrar

Para mañana hay 5 compromisos (K01 a K05) en `datos/plan_semanal_simulado.csv`:

- **K01, revestimiento de la escalera: en riesgo por mano de obra.** La restricción R03 dice que la
  cuadrilla de 3 está confirmada desde el 17. La tarja del 22 dice otra cosa: Hugo Castro con
  licencia (L) e Iván Torres trasladado de obra (TR). Llega 1 de 3. Es una restricción liberada en
  el papel que no se sostiene en terreno.
- **K02, tabiquería de la oficina 7: en riesgo por condiciones.** El protocolo de recepción de la
  canalización (R07) sigue pendiente, y a las 16:45 el capataz eléctrico escribió que no terminó la
  canalización porque faltaron cajas (M11). Si tabiquería cierra mañana, cierra sobre una
  instalación sin recibir.
- **K03, K04 y K05: sin aviso.** Hay evidencia de que están listos o no hay nada que los contradiga.

Antes de la reunión semanal: las partidas del lookahead tienen 11 restricciones, 9 liberadas y 2
pendientes. R07 venció hoy; R10, el piso flotante del dormitorio 3, vence el 24.

Al cierre de hoy:

- K06 (pintura de puertas) queda cumplido, con la foto M09 y el mensaje M12.
- K08 (canalización de la oficina 7) queda no cumplido, por materiales (M11).
- K07 (focos) no tiene evidencia: el agente tiene que preguntarle al capataz, no suponer.
- Si K07 se confirma, el PPC del día es 2 de 3 (67%).
- El PCR al 21 es 9 de 10 (90%), aunque K01 muestra que una de esas 9 no se sostiene.

## Qué validamos

| # | Pregunta | Se acepta si | Archivo |
|---|---|---|---|
| V1 | ¿Ubica una foto sin texto en el frente y la partida? | Acierta el frente en ≥8 de 12 y en las de dificultad alta dice que duda en vez de inventar | `eval/v1_fotos.csv` |
| V2 | ¿Detecta lo que va a fallar sin hacer ruido? | Los 15 casos: todos los riesgos encontrados y como máximo 1 falsa alarma | `eval/v2_casos_riesgo.csv` |
| V3 | ¿Entiende respuestas libres en chileno? | ≥18 de 20 intenciones correctas | `eval/v3_respuestas.csv` |
| V4 | ¿Cierra el ciclo: aprobar, que llegue al celular correcto, que vuelva la respuesta y actualice el riesgo? | 3 veces seguidas, cada mensaje en menos de 5 s | prueba manual con video |
| V5 | ¿Una persona externa entiende qué hacer con cada riesgo? | Un mentor lo entiende en menos de 30 s | control de avance del sábado |
| V6 | ¿El borrador del reporte diario cuadra? (opcional) | Las horas por actividad suman lo mismo que la tarja | por definir |
| V7 | ¿Propone bien la causa de no cumplimiento? | ≥10 de 12 correctas | `eval/v7_causas.csv` |

Cada prueba deja también lo que se aprendió: latencia y costo por llamada al modelo, qué
instrucción funcionó y qué se rompió.

## Las cinco preguntas

- **Quién es su dueño:** la oficina técnica, quien programa y controla. El jefe de obra aprueba lo
  que toca a terceros.
- **Cuándo actúa:** al llegar cada foto o mensaje, a las 17:00 para revisar mañana, antes de la
  reunión semanal y al cierre del día.
- **Hasta dónde llega sola:** lee, cruza, pregunta a quien es responsable de una restricción y
  registra. Avisar a terceros o reprogramar necesita la aprobación del dueño o del jefe de obra.
- **Cómo se corrige:** cada riesgo se aprueba, se rechaza o se edita. También se puede corregir la
  partida de una foto o la causa propuesta. Todo queda registrado.
- **Qué necesita en una empresa real:** el lookahead en Excel con restricciones y responsables, la
  tarja, el directorio de actores y el grupo de WhatsApp de terreno.

## Piezas y carpetas

Cada pieza tiene su carpeta, así que dos agentes no editan el mismo archivo. Todas leen
`datos/` y escriben con el formato de `contrato-de-datos.md`.

| Pieza | Carpeta | Valida |
|---|---|---|
| Lectura de fotos | `prototipo/vision/` | V1 |
| Motor de cruce, indicadores y evaluación | `prototipo/motor/` | V2, PPC, PCR |
| Lectura de respuestas y causas | `prototipo/lenguaje/` | V3, V7 |
| WhatsApp simulado y panel de la oficina técnica | `prototipo/app/` | V4, V5 |
| Reporte diario en Excel (opcional) | `prototipo/reporte/` | V6 |

Stack propuesto: Python 3.12 con `uv`, FastAPI con websockets, el SDK de Anthropic y openpyxl.
La clave de la API va en `ANTHROPIC_API_KEY`, nunca en el repo. El motor de cruce usa reglas
fijas, no el modelo, para que la demo dé siempre el mismo resultado y se pueda evaluar. El modelo
lee fotos y texto libre, y redacta mensajes.

El WhatsApp de la demo es una web nuestra que imita la interfaz de WhatsApp. Cada celular del
equipo abre el enlace de un actor. La pantalla dice que es una simulación. Hasta donde sabemos, la
API oficial de WhatsApp no lee grupos existentes (no verificado), y eso hay que contarlo en el
pitch.
