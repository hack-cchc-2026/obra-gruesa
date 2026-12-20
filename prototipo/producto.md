# El producto: torre de control

Qué es el prototipo, quién lo usa, cómo se ve y qué necesita. Parte de la spec v2
([`spec-v2.md`](spec-v2.md)) y del feedback del equipo del 19 de diciembre. La maqueta navegable
está en [`maqueta/`](maqueta/).

## El problema en una escena

Son las 17:00 en la oficina técnica. Hoy llegaron 40 fotos sin texto al grupo de WhatsApp, dos
capataces no reportaron, y mañana entra un subcontrato a un frente que nadie sabe si está listo. El
profesional de oficina técnica que entrevistamos tarda unas 4 horas en armar el reporte del día,
porque la mitad de los datos falta y tiene que preguntar persona por persona. Con todo a mano le
tomaría entre 5 y 10 minutos. Se construyó solo un panel que le marca con ✗ lo que falta, pero
nadie va a buscarlo, y lo que va a fallar mañana lo descubre mañana.

## Quién lo usa y dónde

El producto tiene tres caras, una por persona. Ninguna pide instalar nada en terreno.

| Persona | Dónde lo ve | Qué hace con él | Esfuerzo nuevo |
|---|---|---|---|
| Capataz o maestro | El mismo grupo de WhatsApp de siempre | Manda fotos y audios como hoy. A veces el agente le hace una pregunta corta, con botones | Responder una pregunta al día, como mucho |
| Jefe de obra | Su teléfono: una llamada o un mensaje | Decide lo que toca a terceros, con la evidencia por delante | Una llamada de un minuto cuando algo no puede esperar |
| Oficina técnica (dueño del agente) | El panel en el computador | Revisa lo que el agente encontró, aprueba, corrige y cierra el día | Menos que hoy: deja de perseguir |

## Cómo piensa el agente

1. Todo lo que llega de terreno se vuelve una novedad con su frente y su partida. Si no está seguro,
   pregunta en vez de adivinar.
2. Las fallas las deciden reglas fijas, no el modelo: cuadrilla incompleta, frente no listo, partida
   sin reporte, atraso y trabajo no programado (posible adicional). Así la demo da siempre lo mismo
   y cada aviso se puede explicar.
3. Avisa poco. Solo lo que va a fallar o lo que cuesta plata. Si una partida va bien, no dice nada.
4. Persigue con la escalera más corta: primero el chat, después la llamada, y al jefe de obra solo
   si hay que decidir.
5. Nada que toque a terceros sale sin aprobación. Preguntar a la propia obra, sí; reprogramar o
   avisar a un subcontrato o al mandante, no.

## El día con la torre de control

| Momento | Qué pasa | Dónde se ve |
|---|---|---|
| Al partir la obra (una vez) | Se cargan las fotos y el plano. El agente propone frentes y partidas, y arma el programa. La oficina técnica lo corrige | Panel, pestaña "Programa" |
| Durante el día | Llegan fotos y audios al grupo. Cada uno aparece en el panel con su frente y su partida, y el avance visto se pinta en el Gantt | Chat y panel |
| 17:00 | El agente revisa mañana: cruza el programa con la tarja, las restricciones y lo que llegó hoy. Encuentra las fallas y empieza a perseguir | Panel, "Para decidir hoy" |
| 17:05 a 17:30 | Pregunta por chat; llama si es urgente; las respuestas vuelven solas al panel | Chat, teléfono y panel |
| Cierre | La oficina técnica aprueba o rechaza cada propuesta. El borrador del reporte del día queda listo con lo que llegó y lo que el agente completó | Panel |

## Cómo se ve

### Panel de la oficina técnica (computador, 1440 × 900)

Una sola pantalla, sin menús, pensada para mirarla a las 17:00.

- Arriba: la obra, la fecha y la hora, cuándo revisó el agente por última vez y la etiqueta
  "Simulación" mientras los datos sean simulados. Debajo, cuatro números grandes: reporte del día
  (% completo), fallas abiertas, capataces que reportaron (4 de 6) y HH adicionales sin respaldo.
- A la izquierda, "Para decidir hoy": una tarjeta por falla, ordenadas por urgencia. Cada tarjeta
  dice qué pasa en una línea ("Mañana llega 1 de 3 carpinteros a la escalera"), muestra la
  evidencia (la foto, la fila de la tarja o el mensaje), lo que el agente ya hizo ("Llamé a Jorge
  Muñoz a las 17:12") y su propuesta, con Aprobar, Editar y Rechazar. Un color por estado: rojo si
  espera una decisión, ámbar si el agente está persiguiendo y verde si se resolvió.
- Al centro, el programa de la semana como Gantt: la barra planificada en gris claro, el avance
  visto en las fotos en color, la línea de hoy y una marca en las partidas con una falla. Arriba dice
  "Programa inferido de 12 fotos, editable".
- A la derecha, "Lo que llegó hoy": las novedades en orden, con la miniatura de la foto, el frente y
  la partida que el agente le asignó, y un signo de pregunta si preguntó.

### El chat (teléfono, 390 × 844)

Se ve como WhatsApp: verde, burbujas, doble check y fondo con dibujo. Una franja dice "Simulación
de WhatsApp para la demo". El agente es un contacto más, "Torre de control", y escribe como una
persona de la obra: corto, sin tecnicismos, con botones cuando la respuesta es sí o no.

### La llamada (teléfono)

La pantalla de llamada entrante de "Torre de control". Durante la llamada se ven los subtítulos de
lo que dice cada uno, para que el jurado lo siga aunque no escuche bien. Al cortar, el panel cambia
solo.

## Qué necesita para funcionar en una empresa real

- Las fotos del grupo de WhatsApp de terreno (o reenviadas a un número).
- La tarja del día, aunque sea el Excel de RR. HH.
- El directorio de capataces y el jefe de obra, con su teléfono.
- El programa, si existe. Si no, el agente lo propone desde las fotos y el plano y la oficina técnica
  lo corrige.

## Qué no es

No reemplaza a Primavera ni a Aconex, no es BIM, no es un gemelo digital y no cuenta personas en las
fotos. Tampoco es una app para el capataz: el capataz sigue en WhatsApp.

## Preguntas que la maqueta tiene que responder

1. ¿Un mentor entiende en menos de 30 segundos qué hacer con cada tarjeta?
2. ¿Se nota la diferencia con el panel que el entrevistado ya tiene? Debería notarse en la columna
   "lo que el agente ya hizo".
3. ¿El Gantt inferido de las fotos se ve creíble o se ve inventado?
4. ¿Cabe la escena en 3 minutos pasando por las tres caras?
