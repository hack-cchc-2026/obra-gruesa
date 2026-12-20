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
en la carpeta de cada recorrido. Si faltan o no se pueden abrir, prueba la malla GLB
antes de volver al esquema.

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
En `sfm/dataset` se guardan las imágenes sin distorsión y el modelo disperso.
`paradas.json` conserva el grupo más grande unido por puntos 3D compartidos,
o el grupo del ancla si se indicó una, en orden de captura.

Entrena con el ejemplo `simple_trainer.py` de [gsplat](https://github.com/nerfstudio-project/gsplat/tree/v1.5.3/examples)
en su propio entorno. Usa NumPy 1.x y el lector PyCOLMAP indicado en
`examples/requirements.txt`; no reemplaces PyCOLMAP 4.2.1 en el entorno de SfM.
En la T4 se usaron Torch 2.7.1+cu126 y CUDA Toolkit 12.6 en el directorio del
usuario. Activa el entorno Python para que Ninja quede en `PATH`. Si el toolkit
se instaló con micromamba, apunta `CUDA_HOME` a ese directorio y agrega
`$CUDA_HOME/targets/x86_64-linux/include` a `CPATH`. Comprueba primero
`python -c 'from gsplat.cuda._backend import _C; assert _C is not None'`
en un solo proceso para evitar que dos compilaciones se borren entre sí.

```sh
TORCH_CUDA_ARCH_LIST=7.5 MAX_JOBS=4 python simple_trainer.py mcmc --data-dir "$CORRIDA/sfm/dataset" --data-factor 1 --result-dir "$CORRIDA/entrenamiento" --disable-viewer --disable-video --no-normalize-world-space --max-steps 30000 --eval-steps 30000 --save-ply --ply-steps 30000 --strategy.cap-max 300000 --strategy.refine-stop-iter 30000
```

Guarda PSNR, SSIM y LPIPS de las vistas reservadas, iteraciones, duración y número de splats.
Exporta el PLY revisado a SPZ con `ply_to_spz entrada.ply modelo.spz` del
[conversor de Niantic](https://github.com/nianticlabs/spz). Conserva el mismo
sistema de coordenadas que las poses de COLMAP (sin normalizar en el
entrenamiento). Copia el modelo aprobado y su `paradas.json` a
`$RECONSTRUCTIONS_DIR/r1/` para Antes o `$RECONSTRUCTIONS_DIR/r2/` para Después.
Las paradas nuevas incluyen la vertical de cada cámara. El visor endereza
modelo y paradas con la vertical promedio, igual que el exportador GLB.
**Caminar** usa esas paradas para avanzar o retroceder. No simula colisiones
ni vincula posiciones entre dos reconstrucciones no calibradas.

### Prueba con los dos videos

Para probar cierres de recorrido con PyCOLMAP 4.2.1, usa el
[índice SIFT FAISS de COLMAP](https://github.com/colmap/colmap/releases/download/3.11.1/vocab_tree_faiss_flickr100K_words256K.bin)
con `poses-splats.py --vocab-tree "$VOCAB"`. Sin esa opción se conserva
el emparejamiento secuencial original.

Después de revisar los cuadros, se conservaron los siguientes tramos. Lo
demás quedó fuera, con margen alrededor de dormitorios amoblados y de otras
vistas privadas. Se extrajo con `--fps 4 --min-sharpness 28`.

| Captura | Intervalos conservados (s) | Global | Incremental |
| --- | --- | --- | --- |
| Antes | 0–11.5; 15.5–44; 56.5–68.5; 71–77.5 | 24/120; 1.031 px | 24/120; 1.189 px |
| Después | 0–7.5; 15.8–52.5; 100–101.4 | 56/146; 0.957 px | 47/146; 1.099 px |

Se eligió global en ambas por el menor error de reproyección y, en Después,
por el mayor número de cuadros. Antes solo registró un tramo de 24.7 a 30.8 s.
Después registró el patio y el acceso, no la subida que sí registró incremental.
Se reservó uno de cada ocho cuadros registrados para evaluar el color. Las
poses y la nube dispersa de partida se estimaron con todos los cuadros del tramo.

| Captura | Vistas reservadas | PSNR | SSIM | Iteraciones | Tiempo total | Splats |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Antes | 3 | 29.675 dB | 0.9333 | 7.000 | 516.65 s | 44.236 |
| Después | 7 | 20.996 dB | 0.7503 | 7.000 | 146.49 s | 156.109 |

La primera corrida incluye 343.54 s de compilación CUDA. En Después se ven
zonas borrosas y huecos; el resultado no es un recorrido fotorrealista de la
casa completa. Los modelos y las capturas de la prueba quedan fuera de Git.

### Segunda prueba de poses

Con los mismos cortes, `--fps 4 --min-sharpness 16` retuvo 160 cuadros de
Antes y 158 de Después. Probamos secuencial con cierres y mapeo global, y
VGGT-1B como fuente de poses. VGGT corrió en FP16 a 518 px, en bloques de
12 cuadros con seis en común. Refinamos sus poses con puntos triangulados
desde las correspondencias de COLMAP y descartamos vistas con menos de
diez puntos observados después del ajuste.

| Método | Antes: vistas / error | Después: vistas / error |
| --- | --- | --- |
| Global original | 24/120 · 1.031 px | 56/146 · 0.957 px |
| Secuencial con cierres + global | 48/160 · 1.240 px | 57/158 · 1.078 px |
| VGGT + triangulación y ajuste | 110/160 · 0.873 px | 118/158 · 0.886 px |

El conteo de VGGT suma vistas de varios tramos: su mayor grupo unido por
puntos compartidos tiene 44 vistas en Antes y 46 en Después. En el ensayo
con cierres, los mayores grupos tienen 45 y 48, frente a 24 y 56 del
original. Un total mayor no implica un paseo continuo ni menor error de
renderizado. Los errores se calculan sobre las observaciones de cada
reconstrucción, no sobre un conjunto común.

A 7.000 iteraciones, VGGT obtuvo 7.023 dB / 0.0136 SSIM / 1.009 LPIPS en
Antes y 16.568 dB / 0.7015 SSIM / 0.692 LPIPS en Después. No se conservaron
esas poses: el mayor conteo no dio una mejora en las vistas reservadas. Con
cierres, Después dio 18.616 dB / 0.7243 SSIM / 0.472 LPIPS a 7.000 pasos.
La prueba reservó uno de cada ocho cuadros ordenados en cada modelo; las
vistas reservadas no son las mismas entre métodos.

| Captura y poses | Vistas reservadas | PSNR | SSIM | LPIPS | Iteraciones | Entrenamiento | Tiempo total |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Antes, global original | 3 | 31.512 dB | 0.9482 | 0.105 | 30.000 | 2.871,84 s | 2.884,13 s |
| Antes, global con cierres | 6 | 23.359 dB | 0.8311 | 0.241 | 30.000 | 2.477,61 s | 2.489,42 s |
| Después, global original | 7 | 22.832 dB | 0.7804 | 0.222 | 30.000 | 2.488,76 s | 2.507,63 s |

Conservamos las poses globales originales y los splats de 30.000 pasos en
ambas capturas. Con las mismas vistas reservadas, mejoraron frente a sus
versiones de 7.000. Cada modelo llegó al tope de 300.000 splats. Los tiempos
incluyen la carga de otras corridas concurrentes; no se repitió la
compilación CUDA de 343,54 s. La vertical promedio corrigió una inclinación
de 42,4° en Después, pero siguen visibles zonas borrosas y huecos. No aumentó
la cobertura del paseo que se conserva.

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
