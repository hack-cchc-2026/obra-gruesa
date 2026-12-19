# Features de la torre de control

Fecha: sáb 19 dic 2026, 16:50. Traduce la vanguardia (`investigacion-v3.md`) a features, una por
dolor. Cada dolor viene de la entrevista a la oficina técnica del 19 dic
(`docs/descubrimiento/entrevistas/2026-12-19-oficina-tecnica-montaje-minero.md`, minutos `[mm:ss]`).
Las cifras son de esa persona, de una obra: se citan como "un ingeniero de oficina técnica nos dijo".

Estado: **probado** (hay evaluación con resultado), **en maqueta** (se ve, sin lógica real) o
**por construir** (ola 1).

## Núcleo de la demo

| # | Feature | Qué hace | Dolor que apaga | Impacto | Quién más lo hace | Estado |
|---|---|---|---|---|---|---|
| 1 | Lee la foto sin texto | Dice de qué frente y partida es una foto del grupo; si duda, pregunta en vez de afirmar | "Tengo que ver el plan para saber qué toca", "adivinar" [22:56-34:25] | Cero fotos sin clasificar | Datagrid (reporte diario desde fotos) | Probado: frente 10 de 12, partida 11 de 12 |
| 2 | Entiende el audio del capataz | Transcribe el audio y saca personas, hora, causa y fecha | Los maestros no escriben y capacitarlos "es imposible" [17:27-19:41] | El capataz sigue hablando como siempre, sin app | Klutch, Datagrid | Probado: 19 de 20 respuestas |
| 3 | Avance visto en fotos | Importa el programa de la obra y marca en el Gantt el avance que se ve en las fotos del día, editable | El lookahead se compara "a mano" con el programa maestro [09:34-13:49] | El avance real queda al día, sin que nadie lo tipee | Nadie lo hace desde fotos (Karmen, desde documentos) | En maqueta |
| 4 | Cruce con la tarja | Compara quién está en la tarja con lo que se ve en terreno: "cuadrilla 1 de 3" | La tarja de RR.HH. "a veces no coincide con terreno" [22:56-34:25] | La falla aparece antes de comprometer la partida | WakeCap (con casco y hardware caro) | En maqueta |
| 5 | Persigue lo que falta por chat | Le escribe al capataz que no reportó o no liberó un frente, en su WhatsApp | "La información no llega", "no está solucionado" [17:17]; sale a preguntar persona por persona | La oficina técnica deja de perseguir | Shackleton, Cascade (por SMS) | En maqueta |
| 6 | Llama si no contesta | Llamada de voz dentro de la app, con la evidencia en la mano, y anota la respuesta | El mismo; en terreno nadie escribe | Respuesta en minutos y no al día siguiente | Brody llama, pero hacia abajo y sin evidencia | Por construir |
| 7 | Escala al jefe con una tarjeta | Tarjeta con acción, objetivo y razón, más Aprobar, Editar y Rechazar | La alerta sale de la oficina técnica pero baja por 4 niveles [14:46-16:03] | El jefe decide en un toque desde el celular | ALICE Agent ("redacta y el usuario aprueba") | En maqueta |
| 8 | Cada dato con su cita | Cada número abre la foto, la fila de la tarja o el audio exacto | Para cobrar o reclamar hay que tener respaldo | Hechos en vez de discusiones | Trunk Tools, Datagrid | En maqueta |
| 9 | Detecta el adicional | Del audio "el barniz venía malo" sale un evento de cambio con HH, pesos y reloj del plazo de aviso | Peleando por cobrar unas 500 HH sin saber cuánto pedir; "pasa a cada rato" [24:39-27:46] | Plata que hoy no se cobra | TrunkChange, Document Crunch (desde documentos, no desde terreno) | Por construir |
| 10 | Reporte diario en Excel solo | Arma el reporte del día con lo recogido, en el formato de la oficina técnica | Cuatro horas al día con la información dispersa, diez minutos si llegara ordenada [22:56-34:25] | Unas 4 h diarias de vuelta para "ver el futuro" | Datagrid, Opusense | Por construir |

## Si queda tiempo

| # | Feature | Qué hace | Dolor que apaga | Impacto | Quién más lo hace | Estado |
|---|---|---|---|---|---|---|
| 11 | Pronóstico de término | "A este ritmo la escalera termina el 29", en la partida atrasada | "No hay mucho tiempo para ver el futuro" [34:38-36:29] | Pedir cosas antes | nPlan, Track3D | Por construir |
| 12 | Frente o permiso no liberado | Avisa antes del compromiso si el frente o el permiso de trabajo (ART) no está liberado | "No se avisa que se liberaron" [20:16-21:20] | Nadie llega a un frente cerrado | Nadie revisado | Por construir (regla frente no listo) |
| 13 | Tótem de frente | Radar que cuenta personas sin identificar y anillo LED que cambia cuando se resuelve | La tarja no calza; "hechos, no discusiones" | Una fuente física que nadie tipea | Versatile, WakeCap | Por construir, depende del kit |
| 14 | Pregúntale a la torre | "¿Qué pasó en la oficina 7 esta semana?", con respuesta citada | El traspaso de turno es un PDF de 5 páginas que tomó 3 días asimilar [41:45-46:29] | El que llega se pone al día en minutos | TrunkText, ALICE Insights | Por construir |
| 15 | Last Planner | Compromisos semanales, PPC y causa de no cumplimiento propuesta | Last Planner se usa cada vez más, a mano [09:34-13:49] | Vista opcional sobre los mismos datos | Outbuild, IMPERA | Causa probada: 12 de 12 |

## Lo que solo tenemos nosotros

Las features 3, 6 y 9 juntas: el avance real visto en las fotos de WhatsApp contra el programa que la
obra ya tiene, la llamada hacia
arriba con evidencia y el adicional que nace del audio del capataz. Ninguna de las empresas revisadas
en `investigacion-v2.md` y `investigacion-v3.md` hace estas tres desde terreno.
