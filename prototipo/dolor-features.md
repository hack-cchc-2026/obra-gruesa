# Mapa dolor → features

Fecha: sáb 19 dic 2026, 17:30. Pedido de Daniel y Diego F: features ambiciosas, cada una alineada con
un dolor que dijo alguien real. Reemplaza a `features.md` como lista completa.

Fuentes de las citas:
- **OT:** entrevista a la oficina técnica, 19 dic (`docs/descubrimiento/entrevistas/2026-12-19-oficina-tecnica-montaje-minero.md`, minutos `[mm:ss]`).
- **MH:** mentor de proveedor de hormigón, 18 y 19 dic.
- **MP:** mentor de producto, 19 dic.
- **EQ:** reunión de equipo 1, 19 dic.
- **INV:** investigación chilena de incumplimientos (`2026-12-19-r2-desglose-cnc.md`).

Las cifras de OT son de una persona en una obra minera: se citan como "un ingeniero de oficina técnica
nos dijo". Nivel: **núcleo** (la demo depende de esto), **wow** (suma si alcanza), **visión** (va al pitch,
no se muestra funcionando). "Hardware" usa el kit de Daniel.

## D1. Comprometer trabajo que no se puede cumplir (central)

"Lo que importa es cuando se equivoca" (MP); frente no listo cuando llega el hormigón (MH); 55% de los incumplimientos en altura son del subcontrato (INV)

| Feature | Lo que ve el jurado | Quién más lo hace | Nivel |
|---|---|---|---|
| Revisa mañana antes de comprometer | 16:45 la torre cruza programa, tarja y restricciones y muestra solo lo que va a fallar, con la acción propuesta | ALICE Agent | núcleo |
| Subcontrato sin confirmar | "La tabiquería de mañana no tiene subcontrato confirmado; ¿le escribo?" | nadie revisado | núcleo |
| Efecto dominó | Clic en una falla y se iluminan las partidas que arrastra, con el costo de un día de atraso | nPlan | wow |

## D2. La información no llega, o llega parcial y vieja (central)

"La información no llega… no está solucionado" (OT 17:17); "siempre es parcial y está desactualizada" (MP); "quiero saber qué pasa en la obra" (EQ)

| Feature | Lo que ve el jurado | Quién más lo hace | Nivel |
|---|---|---|---|
| Persigue por chat | Le escribe al capataz que no reportó, con botones de respuesta rápida | Shackleton, Cascade | núcleo |
| Llama si no contesta | Suena el celular en la sala, la torre habla en chileno y el panel cambia durante la llamada | Brody (solo hacia abajo) | núcleo |
| Le muestra la foto mientras habla | Durante la llamada manda al chat la foto de la que habla | nadie revisado | wow |

## D3. Fotos sin texto: hay que adivinar qué es (alto)

"Tengo que ver el plan para saber qué toca", "adivinar" (OT 22:56)

| Feature | Lo que ve el jurado | Quién más lo hace | Nivel |
|---|---|---|---|
| La foto se ubica sola | Llega una foto sin texto y aparece clavada en el plano con frente, partida y avance; si duda, pregunta | Datagrid | núcleo · probado 10 de 12 |
| Radar de la obra | Plano de planta con cada frente en rojo, ámbar o verde y las fotos del día encima | Buildots (con 360°) | wow |

## D4. Los maestros no reportan y no se les puede capacitar (alto)

"Capacitarlos es imposible"; capataces reportan por ellos y la cuadrilla aparece inflada (OT 17:27)

| Feature | Lo que ve el jurado | Quién más lo hace | Nivel |
|---|---|---|---|
| El audio se vuelve dato | 18 s de audio de la pintora quedan como trabajo, causa, personas y horario | Klutch | núcleo · probado 19 de 20 |
| La torre responde con audio | Contesta en el grupo con una nota de voz corta, no con texto | nadie revisado | wow |
| Tótem que escucha (hardware) | El maestro aprieta el botón del tótem y dicta; no necesita WhatsApp. Responde P-006 | nadie revisado | wow · kit de Daniel |

## D5. La tarja no calza con terreno (alto)

"A veces no coincide con terreno": marca en obra a gente de descanso, o al revés (OT 22:56)

| Feature | Lo que ve el jurado | Quién más lo hace | Nivel |
|---|---|---|---|
| Cruce tarja contra programa | "Mañana llega 1 de 3 carpinteros a la escalera", con la fila de la tarja | WakeCap (con casco) | núcleo |
| Radar que cuenta sin identificar (hardware) | El LD2450 cuenta 1 persona donde la tarja dice 3; el anillo se pone rojo | Versatile, WakeCap | wow · kit de Daniel |

## D6. Los cambios y liberaciones no se avisan (alto)

"No se avisa que se liberaron" el ART (OT 20:16); "el estructural lo movió 2 cm y el de aguas no se enteró" (MH)

| Feature | Lo que ve el jurado | Quién más lo hace | Nivel |
|---|---|---|---|
| Aviso de frente o permiso liberado | Se libera el ART o el frente y al capataz le llega al minuto: "pueden entrar" | nadie revisado | wow |
| Botón "frente listo" (hardware) | El capataz aprieta el botón del tótem; el panel cambia en la sala y avisa al que sigue | nadie revisado | wow · kit de Daniel |
| Llama hacia arriba con evidencia | "Andrés, necesito mover la tabiquería a las 14:00. ¿Notifico?" "Sí" y quedan avisados todos | nadie revisado | núcleo |

## D7. Adicionales que no se cobran (plata)

"Estamos peleando" por unas 500 HH sin saber cuánto pedir; "pasa a cada rato" (OT 24:39)

| Feature | Lo que ve el jurado | Quién más lo hace | Nivel |
|---|---|---|---|
| Adicional con la carta lista | Del audio "el dueño pidió otro color" sale la carta al mandante: 9 HH, foto y audio, con el reloj del plazo de aviso | TrunkChange (desde documentos) | núcleo |
| Reclamo al proveedor en borrador | Cuando la causa es un material defectuoso, correo al proveedor con la evidencia, esperando Aprobar | Document Crunch | wow |
| Cada dato con su cita | Cada número abre la foto, la fila de la tarja o el audio exacto | Trunk Tools | núcleo · en maqueta |

## D8. No hay tiempo para ver el futuro (medio)

"Se está todo el rato en el presente"; el fierro se descubre cuando ya está instalado (OT 34:38); "¿cómo me entero antes?" (MH)

| Feature | Lo que ve el jurado | Quién más lo hace | Nivel |
|---|---|---|---|
| El avance se dibuja solo | Sobre el programa importado, las barras de avance real crecen foto a foto durante el día | nadie lo hace desde fotos de WhatsApp | wow |
| Pronóstico de término | "A este ritmo la escalera termina el martes 29, no el sábado 26" | nPlan, Track3D | wow |
| Briefing por voz a las 7:00 | 60 s en el celular del jefe: "Hoy tienes tres riesgos…" | nadie revisado | wow |

## D9. El avance reportado se infla (medio)

Los pagos van atados a hitos y el atraso cuesta plata, así que se infla (MH)

| Feature | Lo que ve el jurado | Quién más lo hace | Nivel |
|---|---|---|---|
| Avance visto, no declarado | El Gantt marca lo que se ve en fotos, separado de lo que se reporta | Buildots | núcleo · en maqueta |
| Cámara fija de frente (hardware) | La ESP32-CAM saca una foto del frente cada hora; ya llega con su frente puesto | OpenSpace, Buildots | visión · kit de Daniel |

## D10. El reporte diario toma 4 h (gancho)

"Si llegara estandarizada, diez minutos; como llega dispersa, cuatro horas" (OT 22:56). Ojo: el ahorro de tiempo solo no vende (MP)

| Feature | Lo que ve el jurado | Quién más lo hace | Nivel |
|---|---|---|---|
| Reporte diario en Excel, en su formato | A las 18:30 se abre el Excel con dotación, actividades, HH, adicionales y fotos | Datagrid, Opusense | núcleo |
| Contador del día | "Hoy: 4 fallas evitadas, 9 HH respaldadas" | nadie revisado | wow |

## D11. El horómetro nunca llega (bajo)

"Los operadores de maquinaria nunca mandan el horómetro" (OT 21:42)

| Feature | Lo que ve el jurado | Quién más lo hace | Nivel |
|---|---|---|---|
| Horómetro sin operador (hardware) | Un sensor de vibración en la máquina cuenta las horas de uso. Responde P-007; no verificado | Trackunit (no verificado) | visión · kit de Daniel |

## D12. El traspaso de turno toma 3 días (bajo)

Un PDF de 5 páginas que tomó 3 días asimilar (OT 41:45)

| Feature | Lo que ve el jurado | Quién más lo hace | Nivel |
|---|---|---|---|
| Traspaso en 2 minutos | El que llega recibe un resumen hablado con las fotos clave de su turno ausente | nadie revisado | visión |

## El filtro: lo que dijeron los mentores que no hay que hacer

- "Si me dice cosas que yo sé, chao" (MH): la torre muestra solo lo que va a fallar y lo que pide una decisión.
- "No somos el Google de las obras" (MH) y "¿cómo interactúo con esta información?" (MP): no hay caja de preguntas en la demo. Se cayeron "pregúntale a la torre", "pregúntale al contrato" y "memoria de la obra".
- "Hay que contrastar contra algo original" (MH): todo se compara contra el lookahead y el plano.
- Se descartó el RFID por trabajador: sería un registro de asistencia, que pide certificación de la Dirección del Trabajo.

## Lo que solo hacemos nosotros

El avance real visto en fotos de WhatsApp contra el programa que la obra ya tiene (D8, D9), la llamada hacia arriba con evidencia (D6) y el adicional
que nace del audio del capataz (D7). Ninguna empresa revisada en `investigacion-v2.md` y `investigacion-v3.md`
hace las tres desde terreno.
