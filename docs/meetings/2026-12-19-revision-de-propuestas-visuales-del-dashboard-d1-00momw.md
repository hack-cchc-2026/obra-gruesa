# Revisión de propuestas visuales del dashboard D1

- Fecha: 2026-12-19 18:03 (Chile)
- Asistentes: 1 (los nombres no se suben)
- Fuente: Granola, nota `not_zihxzwzc00momw`

Clasificado por Claude desde la transcripción. Es contexto, no una decisión firmada: una decisión
vale solo cuando alguien del equipo la confirma con ✅ en #reuniones (ver `docs/RUMBO.md`).

## Lo que salió

El equipo revisó en conjunto las propuestas de diseño para D1, el dolor de comprometer trabajo que no se puede cumplir. Aprobó D1.a: cruzar el programa con las restricciones y mostrar lo que fallaría mañana junto con una acción propuesta. Acordó que el diseño sea sencillo y muestre las fallas una por una, tipo Tinder. Se discutieron D1.b, con acciones como llamar o enviar un WhatsApp, y D1.c, con opciones y su costo, sin cerrarlas. Al final notaron que D1 supone que la información ya está centralizada, que es el dolor de D2.

### Decisiones propuestas

- **D-001** Se aprueba D1.a: un dashboard que cruza el programa y las restricciones para revisar mañana antes de comprometer, y muestra las fallas una por una, tipo Tinder, cada una con una acción propuesta.
  > Perfecto, entonces el A está aprobado.
- **D-002** El diseño visual del producto será sencillo, de lectura muy rápida, pero no minimalista.
  > Entonces, al final, que el diseño sea no minimalista, pero que sea sencillo.

### Ideas

- **I-011** Que cada falla tenga una acción ejecutable con un clic, como llamar al proveedor o al subcontrato o enviarle un WhatsApp, con un seguimiento posterior.
- **I-012** Ante una falla, presentar al jefe de obra opciones con su costo aproximado y una recomendada, dejando la decisión final en sus manos.
- **I-013** Mostrar las opciones como cartas simples con un pro y un contra cada una, más una tercera opción abierta para que el usuario indique qué hacer.
- **I-014** Que la acción en curso, como la llamada que hace el agente, se vea muy visual, con animaciones en three.js.
- **I-015** Diseñar las pantallas con un ciclo de revisión automática: capturar la imagen, evaluarla con Claude según principios de diseño (textos superpuestos, comodidad visual) e iterar.

### Aprendizajes

- (opinión) La propuesta de D1 supone que la información de obra ya está recopilada y centralizada, que es justamente el problema de D2. — equipo
  > todo esto presupone de que ya está toda la información recopilada
- (opinión) Afirmar cuánto costará en horas hombre extra cada opción es un compromiso que el software no puede garantizar, así que las cifras deben presentarse como aproximadas. — equipo
  > es un compromiso que ninguna plataforma puede hacer.

### Preguntas abiertas

- **P-010** ¿Qué término usar en lugar de "falla" para nombrar un descuadre detectado, de modo que no suene a diagnóstico negativo?
- **P-011** ¿Se entiende el concepto "torre de control" para alguien externo al equipo?
- **P-012** ¿Con qué fuente y nivel de certeza se puede estimar el costo y el atraso de cada opción sin prometer más de lo que el sistema sabe?
- **P-013** ¿Cómo se resuelve D2 (qué información no llega o llega parcial), si D1 depende de que esa información ya esté centralizada?

### Tareas

- Cambiar el ejemplo de la propuesta D1.a y quitarle texto. (equipo)
