# Del recorrido a una malla 3D con Blender

La reconstrucción se ejecuta fuera del servidor. COLMAP registra las cámaras y sus
puntos comunes; OpenMVS densifica los puntos, construye la malla y hornea las
texturas; Blender sin interfaz orienta, centra, reduce las caras y exporta un GLB
autocontenido. No es un BIM ni una medición: recupera las superficies visibles
en varios cuadros con traslape y paralaje. No se rellenan ni se unen artificialmente
los tramos desconectados: se exporta el mayor; `--anchor cuadro.jpg` elige el
tramo que contiene ese cuadro.

## Instalar (Ubuntu 22.04, sin GPU)

Versiones de referencia: Python 3.10+, FFmpeg 4.4.2, COLMAP 3.7, OpenMVS 2.4.0
(compilación CPU) y Blender 3.0.1. Con [micromamba](https://mamba.readthedocs.io/en/latest/installation/micromamba-installation.html)
en el `PATH`:

```sh
sudo apt-get install ffmpeg=7:4.4.2-0ubuntu0.22.04.1 colmap=3.7-2 blender=3.0.1+dfsg-7 python3-numpy=1:1.21.5-1ubuntu22.04.1
micromamba create -y -n recorridos-openmvs -c conda-forge 'openmvs=2.4.0=cpu*'
```

## Generar y abrir

Desde `prototipo/recorridos`, para el recorrido de ejemplo (`r2`):

```sh
mkdir -p data/modelos/r2 && micromamba run -n recorridos-openmvs python3 reconstruccion/reconstruir.py /ruta/cuadros-revisados data/modelos/r2/modelo.glb
```

Puedes pasar un video revisado en lugar de una carpeta de JPG/PNG. De ese video
se extraen 3 cuadros por segundo por defecto (`--fps 4` para mayor densidad).
Usa `--full` para densificar a resolución completa; el modo por defecto
prioriza el tiempo de cálculo en CPU. Usa una sola cámara y resolución.
Recorre despacio, con luz estable y sin girar en
el lugar: un mismo muro, puerta o escalón debe verse desde varias posiciones.
Para cubrir toda la casa hacen falta tomas solapadas que conecten piezas y
pisos. Revisa los insumos **y** las texturas antes de servirlos; excluye los
dormitorios amoblados y cualquier otro contenido privado. No publiques los
videos ni las mallas por defecto.

Si el mapeador incremental no conecta un tramo, prueba el mapeador global
de [COLMAP/PyCOLMAP](https://github.com/colmap/colmap), sucesor de GLOMAP.
Con los ejecutables anteriores en PATH, instala `pycolmap==4.2.1` en un
entorno Python y usa `--global` con esa misma versión de Python:

```sh
python -m pip install pycolmap==4.2.1
python reconstruccion/reconstruir.py --global /ruta/cuadros-revisados /ruta/modelo.glb
```

Este modo usa SIFT y emparejamiento secuencial en CPU; no calibra la malla
al plano ni garantiza que los cuadros registrados produzcan una buena textura.

Ejecuta `node server.mjs`, carga el recorrido y abre **Leer → Vista 3D**.
Para un video subido, usa el ID que devuelve la carga en vez de `r2`.
`RECONSTRUCTIONS_DIR` permite guardar los modelos fuera del repositorio
sin cambiar esa estructura. El botón **Ver esquema** vuelve a los frentes.
**Ubicar** se puede arrastrar sobre el plano o la Vista 3D; en pantalla táctil,
toca el botón y luego el punto de entrada. Desde el plano 2D se entra al
esquema, no a una malla que aún no comparte sus coordenadas. Sobre la malla,
pulsa el suelo para avanzar a una posición registrada cercana o usa las
flechas para seguir el recorrido. Arrastra para mirar; WASD y E/Q siguen
disponibles. La malla no simula colisiones ni pisos que no se filmaron.

Para mostrar los frentes sobre la malla, verifica puntos de control de un solo
piso, calibra la malla con `--align ESCALA GIRO X Y Z` y guárdala como
`piso-0.glb` (1er piso), `piso-2.glb` (2º piso) o `piso-1.glb` (oficinas).
La escala se aplica tras enderezar la malla; el giro es en grados alrededor del
eje vertical. X, Z siguen el dibujo del plano; Y es la altura. El plano
original es esquemático: solo publica un piso calibrado si verificaste que los
frentes corresponden a la geometría. La app no asigna frentes automáticamente.
Los GLB generados no se versionan.

## Splats en la Vista 3D

Instala Spark con `npm ci` desde `prototipo/recorridos`. El servidor usa la misma cámara
de Three.js para el esquema, la malla y los splats. Busca `modelo.spz` o `modelo.ply`
en la carpeta de cada recorrido. Si no están, usa el GLB como antes.

Antes de extraer cuadros, revisa todo el video localmente. Excluye los dormitorios
amoblados y cualquier contenido privado, también al pasar por la puerta o si aparece
en un reflejo. Deja un margen en cada corte. No alimentes el entrenamiento con
esos cuadros, aunque no vayas a publicar el video. Revisa los cuadros y el splat
desde distintos ángulos antes de servirlo. Guarda los videos, cuadros, poses y
modelos fuera del repositorio.

Con FFmpeg, OpenCV y PyCOLMAP 4.2.1 en un entorno Python, usa un directorio nuevo
por corrida. INICIO y FIN están en segundos y se pueden repetir con otro `--keep`.
El extractor elige el cuadro más nítido de cada intervalo (3 por segundo por
defecto) y descarta los intervalos por debajo de `--min-sharpness`.

```sh
python reconstruccion/extraer-splats.py "$VIDEO" "$CORRIDA/cuadros" --keep "$INICIO" "$FIN" && python reconstruccion/poses-splats.py "$CORRIDA/cuadros" "$CORRIDA/sfm"
```

Prueba también `--mapper incremental` en un directorio distinto si el global
deja tramos sueltos. Compara continuidad del tramo, cuadros registrados y error
de reproyección. `--anchor` elige un componente que incluya un cuadro concreto.
Se escribe el tramo conectado en `sfm/dataset`, con imágenes sin distorsión,
modelo disperso y `paradas.json`, en orden de captura.

Entrena con el ejemplo `simple_trainer.py` de [gsplat](https://github.com/nerfstudio-project/gsplat/tree/v1.5.3/examples)
en su propio entorno (esa versión del ejemplo usa un lector PyCOLMAP distinto).
Con CUDA y las dependencias del ejemplo ya instaladas, este es el punto de
partida para una T4; ni la memoria máxima ni la calidad están medidas aquí:

```sh
python simple_trainer.py mcmc --data-dir "$CORRIDA/sfm/dataset" --data-factor 1 --result-dir "$CORRIDA/entrenamiento" --disable-viewer --disable-video --no-normalize-world-space --max-steps 15000 --eval-steps 7000 15000 --save-ply --ply-steps 15000 --strategy.cap-max 500000
```

Guarda PSNR de las vistas reservadas, iteraciones, duración y número de splats.
Exporta el PLY revisado a SPZ con `ply_to_spz entrada.ply modelo.spz` del
[conversor de Niantic](https://github.com/nianticlabs/spz). Conserva el mismo
sistema de coordenadas que las poses de COLMAP (sin normalizar en el
entrenamiento). Copia el modelo aprobado y su `paradas.json` a
`$RECONSTRUCTIONS_DIR/r1/` para Antes o `$RECONSTRUCTIONS_DIR/r2/` para Después.
**Caminar** usa esas paradas para avanzar o retroceder. No simula colisiones
ni vincula posiciones entre dos reconstrucciones no calibradas.

## Material de Clorinda

Con los MP4 originales autorizados, reconstruye tramos con traslape y sin
contenido privado. No uses los JPEG de ejemplo cada dos segundos: no
registraron un tramo útil en COLMAP. Para comparar el acceso y la escalera
en el recorrido de ejemplo, guarda las dos reconstrucciones aprobadas
como `r1/modelo.glb` (Antes) y `r2/modelo.glb` (Después) bajo
`RECONSTRUCTIONS_DIR`. El selector cambia solo la captura 3D: los estados
y la evidencia siguen correspondiendo al recorrido leído. Las mallas
no calibradas se muestran por separado; no se supone que estén alineadas.

## Por qué estas herramientas

- [COLMAP](https://colmap.github.io/cli.html) permite ejecutar SfM sin GPU.
  Su estéreo denso necesita CUDA; se usa la [ruta CPU de OpenMVS](https://github.com/cdcseacave/openMVS)
  para obtener una malla texturizada que se puede editar con
  [Blender en modo background](https://docs.blender.org/manual/en/4.2/advanced/command_line/arguments.html).
- [Meshroom/AliceVision](https://github.com/alicevision/Meshroom) es una
  alternativa visual; su flujo de profundidad habitual depende de CUDA.
  [Nerfstudio](https://docs.nerf.studio/quickstart/installation.html) y Gaussian
  Splatting apuntan a vistas fotorrealistas y usan GPU en el flujo habitual;
  un splat no reemplaza la malla editable del demo. Una GPU permitiría probar
  estéreo denso CUDA o entrenar splats y procesar más vistas, pero no recuperaría
  zonas que nunca se filmaron.
