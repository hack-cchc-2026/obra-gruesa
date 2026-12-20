# HH de un adicional: qué rendimientos con fuente sirven para el rango

Fecha: 20 dic 2026. Brief corto (research-first, nivel rápido) para el ticket D7: la hoja de
respaldo del adicional de pintura (puertas del hall, 2 personas × 4,5 h = 9 HH). Busqué y leí con
agent-reach (`web search` y `read`); un PDF de idoc.tips no cargó completo, lo marco abajo.

**Convenciones.** [V] = abrí la página en esta sesión. [NV] = no verificado.

## Contexto y suposiciones

- Tarea: estimar las HH de un adicional con un rango que tenga fuente, sin plata.
- Lo que cambia la respuesta: el adicional no trae cantidades (ni m² ni número de puertas). Un
  rendimiento por m² o por unidad no da HH sin cantidad.
- Datos de la escena: el programa, la tarja y los mensajes son simulados; frentes y fotos son
  reales (`src/datos/`).

## Requisitos

- Jornada ordinaria de 42 horas semanales desde el 26 abr 2026 (Ley 21.561). Dirección del
  Trabajo, "¿Qué cambios rigen desde el 26 de abril de 2026?": "La jornada ordinaria de trabajo se
  reduce de 44 a 42 horas desde el 26 de abril de 2026" [V]
  <https://dt.gob.cl/portal/1626/w3-article-129222.html>. La baja a 40 h es el 26 abr 2028 [V,
  minisitio 40 horas <https://dt.gob.cl/portal/1626/w3-propertyname-2556.html>]. Con turno 5x2
  (columna `turno` de la tarja) son 8,4 h por día. El reparto diario se acuerda en cada empresa, así
  que 8,4 h es un supuesto y va escrito como tal.

## Lo que encontré de rendimientos

- ONDAC, actividad "Pintura esmalte sintético (2 manos) sin emp." (KC_00611): la ficha es por m² y
  oculta las cantidades del pintor detrás de la versión pagada [V]
  <https://portal.ondac.com/601/w3-article-36969.html>. No sirve sin suscripción ni sin m².
- Manual de rendimientos que sirvió de base a los convenios de la construcción (CChC, copia de la
  UCN): es la tabla chilena de tratos, por unidad de obra. Leí solo las primeras secciones
  (moldajes, enfierradura); la de pinturas no cargó [NV para pinturas]
  <https://idoc.tips/download/rendimientos-de-actividades-de-construccion-1pdf-pdf-free.html>.
- Obrahub, hoja de rendimientos: "Esmalte sobre puertas/ventanas 5–10 unid/día" por pintor [V]
  <https://www.obrahub.app/recursos/cheat-sheets/rendimientos-partidas.html>. Es una app comercial,
  sin método ni fecha: opinión, no consenso. Además mide pintar, no lijar de nuevo.
- Insucons, APU "Pintura de puertas": 0,40 h de maestro + 0,40 h de ayudante por unidad [V]
  <https://www.insucons.com/analisis-precio-unitario/hh/pinturas/713/pintura-de-puertas>. Es de
  Bolivia (IVA 14,94 % e IT 3,09 % en la misma ficha) y la unidad no está clara. No aplica.

## Decisión para el código

Ningún rendimiento público aplica: no hay cantidades del adicional y las tablas que leí son
pagadas, de otro país o sin método. Por eso `estimarHH` usa solo datos de la propia obra.

- Base: personas × horas que dijo el capataz en el audio (9 HH).
- Rango: cruza esas personas con los presentes de la tarja de la cuadrilla ese día. Si coinciden,
  el rango es un punto (min = max = 9 HH) y no se inventa un ancho. Si no coinciden, va de la cifra
  menor a la mayor.
- Tope: presentes × 8,4 h (jornada de la Ley 21.561 en turno 5x2). Si las HH declaradas lo
  superan, se avisa para revisar horas extra.
- Programa como dato pasado: HH programadas de la partida = personas × días hábiles × 8,4 h
  (P03: 2 × 2 × 8,4 = 33,6 HH). Se muestra como comparación y se rotula simulado.

## Preguntas abiertas

- La sección de pinturas del manual de tratos de la CChC: con ella y el número de puertas del hall
  (el plano real tiene puertas a tres dormitorios, no contadas en `frentes.csv`) se podría dar un
  rango independiente del audio.
- Confianza: alta en la jornada (fuente primaria). El resto de las cifras sale de datos simulados
  de la escena.
