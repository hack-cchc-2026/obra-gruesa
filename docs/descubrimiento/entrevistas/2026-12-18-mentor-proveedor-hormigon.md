# Entrevista 1: mentor de un proveedor de hormigón y áridos

- **Fecha:** 2026-12-18, durante el Hack CChC 2026.
- **Quién:** mentor del Hack CChC 2026. Trabaja en un proveedor de hormigón, cemento y áridos. Él mismo
  aclara que ve la obra **desde el despacho**, no desde dentro.
- **Registro:** audio de 29:52, transcrito localmente con Whisper large-v3-turbo. El audio no está en
  el repo. Las citas son aproximadas (hay ruido y varias voces). **[dudoso]** marca lo que el audio no
  deja asegurar.
- **Objetivo de la conversación:** entender el problema, no la solución.

## Antes: lo que el equipo traía

Dos entrevistas previas, a un ITO [dudoso: en el audio se oye "un hito"] y a una prevencionista:
- Información que no llega de un lado de la obra a otro: "en la oficina creen que está listo y no lo
  está" (01:39).
- Calor y clima en la obra.

## Lo que dijo (hechos y opiniones, con su minuto)

| # | Tema | Lo que dijo | Tipo |
|---|---|---|---|
| 1 | Hormigón que espera | El hormigón vive ~2 h desde la carga y el viaje toma ~1,5 h. Planifican **6 min por m³** de descarga (~1 h por camión); a veces la descarga demora 1,5-2 h porque el frente no está listo: sin bomba, con carretillas o capachos, "espera que estoy preparando" (02:51-03:47) | Hecho, desde su experiencia |
| 2 | Bola de nieve | 50 m³ son ~7 camiones con frecuencia fija. Si uno se atrasa, se atrasan los siguientes y los otros ~300 clientes del día (03:51-04:18) | Hecho |
| 3 | "Pizza caliente" | "Entrego una pizza caliente; si llega fría no me la pagan" (04:18) | Metáfora |
| 4 | Avance inflado | "El atraso es plata", entonces las obras reportan más avance del real a la central; si aparece un problema, después no lo recuperan (05:57-06:12). "El problema es la mentira" (13:22) | Opinión fuerte; incentivo |
| 5 | Pedidos a última hora | Los lunes nadie pide; al final de la semana todos piden a la vez (06:16-06:23) | Hecho |
| 6 | Pedidos que se anulan | ~40 % de lo pedido se anula o no se concreta, porque las obras son optimistas sobre cuándo estarán listas (11:34-11:49) | **[dudoso]** |
| 7 | Su sueño | Programar los despachos con el **programa** y el **avance real** de la obra, no con lo contratado. "Que yo no hable con nadie, no me llames: habla con mi computadora" (12:12-14:16). No lo ha visto funcionar | Deseo |
| 8 | BIM y cambios | Cuando alguien mueve un pilar o una tubería "dos centímetros" y no avisa, la otra especialidad se encuentra con una pared (05:02-05:18). Para que BIM sirva: la obra trabaja en BIM, mete información correcta y cada especialidad usa la última versión (16:42-17:07). La adopción real es baja y gran parte de las obras trabaja en papel (07:31) | Hecho + opinión |
| 9 | Cota que no cuadra | "El BIM dice 7,5", se ejecuta 7,5, "pero en verdad era 7,8" (23:21-23:38). Lo ejecutado no se contrasta con el modelo | Anécdota |
| 10 | Al ojo y a la rápida | La prevencionista dijo que el hormigonado de muros se hace "al ojo"; moldajes con 10 cm de diferencia (21:57-22:36). Un trabajo de 3 días se exige en 1, sale mal y termina tomando 4 (24:14-24:19) | Hecho (de la entrevista anterior) |
| 11 | Calor | Un maestro contradijo a la prevencionista y al ITO: a 40 °C a las 12 se trabaja igual, con gorro y bloqueador (25:08-25:25). La lluvia y el calor también dañan el hormigón (barro, agua agregada) (25:29-26:10) | Contradicción |
| 12 | Ya hay competencia | Existen soluciones de cámaras que miden el avance (cuentan camiones, siguen la losa, ven qué sube la grúa); las constructoras grandes tienen pilotos (08:54-09:11, 20:08-20:42) | Hecho |
| 13 | Qué pidió | "Que accione", no que solo informe (17:51-18:03). "No abarquen mucho; algo implementable" (28:18-28:32). El dolor de fondo es la productividad: falta mano de obra (27:24-27:52) | Consejo |

## Lectura rápida

Casi todo apunta a lo mismo: **nadie conoce el avance real de un frente en el momento de decidir.**
Lo nuevo frente a los informes de la industria:
1. **El sesgo es incentivado.** El avance se infla a propósito; un sistema que depende de que alguien
   lo declare hereda el sesgo.
2. **El hormigón es el caso más agudo:** perecible (~2 h), con costo inmediato y medible, en la
   frontera entre dos empresas.
3. **Lo que el proveedor necesita es corto:** "¿el frente está listo para recibir?" con horas de
   anticipación, no el avance semanal.

El análisis completo, dentro del marco Lean Startup, está en [`../dolores.md`](../dolores.md).

## Sesgos de esta entrevista

- Es **una** persona, del lado del proveedor. Toda la culpa del atraso cae en la obra; falta la
  versión del jefe de obra.
- Varias cosas que dijo son **ideas de solución** (BIM conectado, contrastar cotas). Según The Mom Test,
  valen como pista de dónde duele, no como validación.
