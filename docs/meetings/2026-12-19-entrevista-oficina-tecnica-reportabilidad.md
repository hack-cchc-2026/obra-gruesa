# Entrevista a oficina técnica: reporte diario, programa y BIM en un montaje industrial

- Fecha: 2026-12-19 14:10 (Chile)
- Asistentes: equipo Obra Gruesa y un profesional de oficina técnica (programación y reportabilidad) de un proyecto de montaje industrial en una faena minera
- Fuente: transcripción de Granola grabada en otra cuenta (no se puede importar por API); resumen hecho por Claude de Daniel siguiendo el formato de Granola

Resumen generado a partir de la transcripción. Es contexto, no una decisión firmada: si algo se contradice con un ADR
o con lo que dijo un humano en Discord, gana eso.

## Resumen

### Quién es y dónde trabaja
- Trabaja en la oficina técnica de un proyecto de unas 300 personas, en el área de programación y reportabilidad. Lleva 2 meses; la obra partió en noviembre.
- Oficina técnica son unas 25 personas; programación y reportabilidad, 5. Tres hacen 4x3 (entre ellos su jefe) y dos hacen 14x14: él y su contraparte, que lo releva. El fin de semana queda solo.
- Hoy no estaba en terreno. De lo que pasa en la obra se entera solo por la aplicación de reportes y por WhatsApp.

### Cómo se programa
- La línea base (el programa maestro) se hace en Primavera, de Oracle. En montaje industrial siempre se usa.
- Last Planner es opcional pero se incentiva: junta a diseño, mandante y constructora en una reunión semanal que mira una ventana de 3 semanas contra el programa ("¿se puede hormigonar esta parte?").
- El programa se revisa más o menos cada mes. Hay muchos cambios: algunos los propone la constructora y el mandante no los aprueba, otros vienen de imprevistos (no se pudo hormigonar y se mueve todo).
- Cuando hay un desvío, la alerta sale de oficina técnica ("la torre de control"), pasa al administrador de contrato y de ahí al jefe de obra, que baja a capataces y supervisores. Oficializar el cambio con el mandante es otro trámite, en reuniones de contrato que él describe como larguísimas.

### Por dónde llega la información
- Con el mandante, todo oficial va por Aconex (también de Oracle). El reporte diario se manda por correo y, cuando lo aprueban, recién se sube a Aconex.
- Con terreno es informal. Hay un grupo de WhatsApp con los capataces y algunos maestros que ellos eligen. Mandan fotos durante el día, muchas sin texto, y él tiene que adivinar qué frente es cruzando la foto con el programa y el plano.
- El capataz llena en una aplicación interna de la empresa las personas de su cuadrilla y qué hizo cada una (traslado, coordinación, actividades). Le llega en Excel.
- Recursos humanos le manda la tarja: quién está registrado y si está presente según el turno. Muchas veces no calza con terreno: RR.HH. dice que alguien está en obra y está de descanso, o al revés.
- Los documentos de calidad se atrasan. Para trabajar hay que ingresar un ART (análisis de riesgo del trabajo) que se libera después de un tiempo, y pasa seguido que nadie avisa que se liberó o que se ingresó tarde.

### El dolor: el reporte diario
- Él arma el reporte diario para el mandante. El proceso ya lo tiene automatizado: una planilla con IA que cruza la guía, el plano y las fotos. Lo que falla es que la información no llega.
- La mitad del reporte queda vacía y tiene que salir a preguntar persona por persona qué hizo. Le toma unas 4 horas; con la información completa y estandarizada serían entre 5 y 10 minutos.
- Casi todos los maestros son mayores y muchos no usan WhatsApp; capacitarlos lo ve imposible. Hay capataces que reportan por un maestro que no sabe, y la cuadrilla aparece inflada bajo otro nombre.
- Los operadores de maquinaria (retroexcavadora, excavadora) deberían mandar cada día qué hizo la máquina y su horómetro (las horas encendida). Nunca lo mandan. Él propone capturarlo sin que el operador tenga que hacer nada.
- Quiere recibir la información en Excel, porque con Excel ya puede trabajar. En oficina técnica usan harto ChatGPT y Claude para automatizar tareas repetitivas.

### Para qué sirve esa información
- El reporte diario es el respaldo de lo que se hizo. Con él se separa lo contemplado en el contrato de lo que no, y se arma el cobro de adicionales.
- Ejemplo: el mandante no tenía espacio para sus contenedores y les pidió habilitar unos que estaban abandonados como sala de cambio. No estaba en el contrato. Ahora tienen que cuantificar las horas hombre (calculan unas 500 HH, algo como 10 personas durante 5 días) y están tanteando cuánto cobrar porque no quedó bien registrado.
- Si le sobraran esas 4 horas diarias, las usaría en estudiar el proyecto: restricciones, notas de cambio, avisos de clima y las bases del contrato, que son unas 300 páginas que casi nadie domina. Con eso se anticipan desviaciones; su ejemplo fue leer el plano a tiempo y darse cuenta de que una enfierradura iba al otro lado antes de instalarla.
- No supo poner cifra al costo de un retrabajo (recién empieza), pero dice que pasa siempre: demoler hormigón que quedó mal, o un georradar que encuentra una tubería encima de la que había que poner y "se nos cayó todo el plan".

### BIM
- Tienen un modelo en Navisworks, pero casi no se usa. Según él, mucha gente dice que tiene BIM y es solo un modelo en Revit.
- Solo oficina técnica lo ve. Un capataz no tiene computador en terreno y no sabría usar Navisworks.
- Para sacarle provecho habría que asignar a cada elemento su tiempo y fecha, cruzar el modelo con el programa para detectar interferencias (tuberías que atraviesan un muro de hormigón ya hecho porque cada especialidad mira solo su modelo) y sumarle costo.
- Coincidimos en que antes de meter BIM hay que ordenar la información que llega de terreno, para que la brecha entre lo digital y lo que pasa en la obra sea la menor posible.

### Cambio de turno
- En 14x14 cada uno trabaja a su manera durante sus 14 días. Al relevo le llega un PDF de 5 páginas densas con lo que se hizo, lo que falta y por qué. A él le tomó unos 3 días ponerse al día.
- Es otro lugar donde se pierde información, y él mismo lo ofreció como problema a atacar.

### Productividad
- La productividad no ha subido en décadas, pero él lo explica porque se cambió por seguridad y calidad: antes se trabajaba sin casco y sin permisos; hoy hay que reportar y revisar el andamio antes de subirse. En sus palabras, la productividad es víctima de la seguridad.

### Qué nos llevamos
- Calza con lo que veníamos pensando: juntar fuentes de terreno (WhatsApp, la aplicación del capataz, la tarja, las fotos) para armar el reporte diario. Pero el valor no está en redactar el reporte, que él ya automatizó, sino en que la información de terreno llegue completa y a tiempo sin pedirle más esfuerzo al maestro.
- Dolores concretos que salieron: horómetro y uso de maquinaria sin depender del operador; tarja de RR.HH. que no calza con terreno; horas hombre de trabajos no contemplados para cobrar adicionales; aviso cuando se libera un ART; traspaso de turno.
- Una cifra para el pitch: 4 horas diarias de reporte que podrían ser 10 minutos, en un equipo de 5 personas de programación para 300 trabajadores.

### Próximos pasos
- Mostrarle al entrevistado cómo avanzamos y pedirle comentarios.
