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

Ejecuta `node server.mjs`, carga el recorrido y abre **Leer → Vista 3D**.
Para un video subido, usa el ID que devuelve la carga en vez de `r2`.
`RECONSTRUCTIONS_DIR` permite guardar los modelos fuera del repositorio
sin cambiar esa estructura. El botón **Ver esquema** vuelve a los frentes.
La malla sin calibrar permite orbitar y moverse desde una cámara registrada,
a la altura de esa toma; no simula pisos donde falta geometría.

Para mostrar los frentes sobre la malla, verifica puntos de control de un solo
piso, calibra la malla con `--align ESCALA GIRO X Y Z` y guárdala como
`piso-0.glb` (1er piso), `piso-2.glb` (2º piso) o `piso-1.glb` (oficinas).
La escala se aplica tras enderezar la malla; el giro es en grados alrededor del
eje vertical. X, Z siguen el dibujo del plano; Y es la altura. El plano
original es esquemático: solo publica un piso calibrado si verificaste que los
frentes corresponden a la geometría. La app no asigna frentes automáticamente.
Los GLB generados no se versionan.

## Material de Clorinda

El repositorio contiene JPEG cada dos segundos de ambos recorridos, no los
MP4 originales. Las pruebas con esos JPEG no registraron un tramo conectado
utilizable en COLMAP, por lo que no se incluye una malla de Clorinda. Para
reintentar, usa el video original con permiso, recorta el contenido privado
antes de reconstruir y extrae cuadros a mayor frecuencia. La app conserva
el esquema mientras no exista una malla del recorrido.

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
