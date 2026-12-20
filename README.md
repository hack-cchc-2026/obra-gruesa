# InSite | Obra Gruesa

InSite ayuda a la oficina técnica a cerrar el día y decidir qué trabajos pueden partir mañana.
Compara el video del recorrido con el anterior y cruza lo que se ve en terreno con el programa,
los mensajes del equipo, las fotos y los documentos de la obra. Para cada cambio muestra la
evidencia y recomienda qué hacer.

**¿Puede partir mañana el revestimiento de la escalera?** En la obra Clorinda, la orden de compra
indica cuándo debía llegar la madera. El video del recorrido muestra tablas junto al portón, pero
con esa imagen cuesta saber si llegó el pedido completo. InSite propone dejar la entrega por
revisar hasta que alguien en terreno confirme la cantidad.

## Probar la demo de Clorinda

Necesitas Node.js 22 o posterior y npm. En macOS o Linux, abre una terminal en la raíz del repositorio.

```sh
cd prototipo/recorridos
npm ci
LLM_MODE=cache node server.mjs
```

Abre [InSite en tu equipo](http://127.0.0.1:4320). El ejemplo usa lecturas guardadas y funciona
sin claves de API. Para detener el servidor, presiona Ctrl+C.

1. En **Programa**, ubica el revestimiento de la escalera en la carta Gantt.
2. En **Fuentes**, pulsa **Cargar fuentes de ejemplo**. Mientras se procesa el recorrido, abre
   **Agentes** para ver qué lee cada agente y cómo el orquestador cruza sus observaciones.
3. En **Revisiones pendientes**, busca "Madera para peldaños en obra". Compara el cuadro del
   video con la orden de compra y marca **Por revisar**. Sigue con las demás tarjetas o pulsa
   **Aplicar lo recomendado**. Puedes cambiar cada decisión antes de confirmar.
4. En **Resumen**, elige un frente en el plano para ver sus cambios. Revisa las decisiones y
   pulsa **Aceptar actualización del programa**.
5. En **Mañana**, revisa qué partidas pueden partir y qué las frena. Por ejemplo, antes de cerrar
   el tabique de la oficina 7 falta firmar el protocolo de recepción de la canalización eléctrica.

> **Por revisar** conserva el estado anterior de la partida. **Rechazar** excluye el cambio.
> Si dejas una tarjeta sin responder, al confirmar se incorpora la lectura del agente.

## Alcance de la demo

La oficina técnica es dueña del agente. InSite empieza a revisar cuando recibe las fuentes del
día. Puede aplicar sus recomendaciones a las tarjetas, pero solo la oficina técnica confirma
la actualización del programa.

Los mensajes y las fotos de ejemplo son simulados. El chat de la demo no envía ni recibe
mensajes por WhatsApp.

Para usar InSite en una obra real habría que conectar el programa y las fuentes de esa obra,
definir quién puede aprobar cambios y controlar el acceso a videos, mensajes y datos de trabajadores.
Las [instrucciones de Recorridos](prototipo/recorridos/README.md) explican cómo habilitar
lecturas nuevas con OpenAI y cuándo generan costos.

## Guía del repositorio

| Ruta | Qué encontrarás |
| --- | --- |
| [Recorridos](prototipo/recorridos/) | La demo de InSite, sus [fuentes](prototipo/recorridos/FUENTES.md) y sus [agentes](prototipo/recorridos/AGENTES.md). |
| [Torre de control](src/README.md) | Una demo independiente para revisar los compromisos de mañana, las restricciones y la tarja. |
| [Glosario](GLOSSARY.md) | Los términos que usa el equipo en obra. |
| [Descubrimiento](docs/descubrimiento/) y [decisiones](docs/adr/) | Entrevistas, problemas de obra y decisiones del equipo. |

Ejecuta `bash scripts/check.sh` desde la raíz para correr las pruebas con las lecturas en caché.

## Equipo Obra Gruesa

Desarrollamos InSite para el track 2, "Agentes para la obra", del Hack 2026 CChC
(18 al 20 de diciembre de 2026). Este es el repositorio de trabajo. La entrega oficial va a
[`hack-cchc-2026/obra-gruesa`](https://github.com/hack-cchc-2026/obra-gruesa).

Para colaborar, lee [las reglas del proyecto](AGENTS.md), sigue la [guía de conexión a
Discord](docs/conectar-discord.md) y ejecuta `/enjambre` en Claude Code o `$enjambre` en Codex.
