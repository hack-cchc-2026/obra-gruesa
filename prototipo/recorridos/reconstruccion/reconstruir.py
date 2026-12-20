import argparse
import os
from pathlib import Path
import shutil
import subprocess
import tempfile


def run(*args, cwd=None):
    print("+", *args, flush=True)
    try:
        subprocess.run(args, check=True, cwd=cwd)
    except subprocess.CalledProcessError as error:
        raise SystemExit(f"Falló {args[0]} (código {error.returncode}). Revisa la salida anterior.") from None


def registered(images):
    lines = (line for line in images.read_text().splitlines() if not line.startswith("#"))
    return [line.split(maxsplit=9)[9] for index, line in enumerate(lines) if index % 2 == 0]


def publish_model(source, destination):
    with tempfile.TemporaryDirectory(prefix=".recorridos-", dir=destination.parent) as staging:
        pending = Path(staging) / destination.name
        shutil.copyfile(source, pending)
        pending.replace(destination)


def prepare_global_features(images, db, threads, vocab_tree=None):
    try:
        import pycolmap
    except ImportError:
        raise SystemExit("El modo --global requiere pycolmap 4.2.1. Consulta README.md.") from None

    extraction = pycolmap.FeatureExtractionOptions(num_threads=threads)
    extraction.sift.peak_threshold = .003
    pycolmap.extract_features(db, images, camera_mode=pycolmap.CameraMode.SINGLE,
                              extraction_options=extraction, device=pycolmap.Device.cpu)
    pairing = pycolmap.SequentialPairingOptions(overlap=14, num_threads=threads)
    if vocab_tree is not None:
        pairing.loop_detection = True
        pairing.vocab_tree_path = vocab_tree
    pycolmap.match_sequential(db, pycolmap.FeatureMatchingOptions(num_threads=threads, guided_matching=True),
                             pairing, device=pycolmap.Device.cpu)
    return pycolmap


def global_models(images, db, sparse, threads):
    pycolmap = prepare_global_features(images, db, threads)
    map_global(pycolmap, images, db, sparse, threads)


def map_global(pycolmap, images, db, sparse, threads):
    mapping = pycolmap.GlobalPipelineOptions(num_threads=threads, random_seed=42)
    mapping.mapper.global_positioning.use_gpu = False
    mapping.mapper.bundle_adjustment.ceres.use_gpu = False
    mapping.mapper.min_tri_angle_deg = .75
    mapping.mapper.retriangulation.min_angle = .75
    pycolmap.global_mapping(db, images, sparse, mapping)


def incremental_models(images, db, sparse, inputs, threads):
    run("colmap", "feature_extractor", "--database_path", db, "--image_path", images,
        "--ImageReader.single_camera", "1", "--SiftExtraction.use_gpu", "0",
        "--SiftExtraction.num_threads", threads)
    matcher = "exhaustive_matcher" if inputs <= 100 else "sequential_matcher"
    run("colmap", matcher, "--database_path", db, "--SiftMatching.use_gpu", "0",
        "--SiftMatching.num_threads", threads)
    run("colmap", "mapper", "--database_path", db, "--image_path", images,
        "--output_path", sparse, "--Mapper.num_threads", threads, "--Mapper.min_model_size", "3")


def reconstruct(args, work):
    images = args.input.resolve()
    if not images.is_dir():
        video = images
        images = work / "frames"
        images.mkdir()
        filters = f"fps={args.fps}"
        if not args.full:
            filters += ",scale=1280:1280:force_original_aspect_ratio=decrease"
        run("ffmpeg", "-nostdin", "-v", "error", "-i", video, "-vf", filters, images / "%06d.jpg")
    inputs = sum(p.is_file() and p.suffix.lower() in {".jpg", ".jpeg", ".png"} for p in images.iterdir())
    if inputs < 3:
        raise SystemExit("Se necesitan al menos tres cuadros de la misma cámara, con traslape.")

    db = work / "frames.db"
    sparse = work / "sparse"
    sparse.mkdir()
    if args.global_mapper:
        global_models(images, db, sparse, int(args.threads))
    else:
        incremental_models(images, db, sparse, inputs, args.threads)
    models = []
    for model in sorted(sparse.iterdir()):
        if not (model / "images.bin").is_file():
            continue
        text = work / f"sparse-{model.name}"
        text.mkdir()
        run("colmap", "model_converter", "--input_path", model, "--output_path", text, "--output_type", "TXT")
        names = registered(text / "images.txt")
        if args.anchor is None or args.anchor in names:
            models.append((len(names), model, text, names))
    if not models or max(item[0] for item in models) < 3:
        raise SystemExit("COLMAP no encontró un tramo conectado con al menos tres cuadros.")
    count, model, text, names = max(models, key=lambda item: item[0])
    print(f"Cuadros registrados en el tramo elegido: {count}/{inputs}: {', '.join(sorted(names))}", flush=True)

    dense = work / "dense"
    run("colmap", "image_undistorter", "--image_path", images,
        "--input_path", model, "--output_path", dense, "--max_image_size", "-1" if args.full else "1280")
    run("InterfaceCOLMAP", "-i", dense, "-o", "scene.mvs", cwd=dense)
    threads = ("--max-threads", args.threads)
    quality = ("--resolution-level", "0", "--max-resolution", str(2**31 - 1)) if args.full else (
        "--resolution-level", "2", "--min-resolution", "320", "--number-views", "4",
        "--iters", "2", "--geometric-iters", "0")
    run("DensifyPointCloud", "scene.mvs", "-o", "dense.mvs", *quality,
        "--number-views-fuse", "2", *threads, cwd=dense)
    run("ReconstructMesh", "dense.mvs", "-o", "mesh.mvs", *threads, cwd=dense)
    run("TextureMesh", "dense.mvs", "-m", "mesh.ply", "-o", "textured.mvs", "--export-type", "obj",
        "--max-texture-size", "2048", "--global-seam-leveling", "0", "--local-seam-leveling", "0",
        "--outlier-threshold", "0", "--empty-color", "8355711", *threads, cwd=dense)
    script = Path(__file__).with_name("exportar.py").resolve()
    output = work / "modelo.glb"
    run("blender", "-b", "--factory-startup", "--python-use-system-env", "-t", args.threads, "--python-exit-code", "1",
        "-P", script, "--", dense / "textured.obj", text / "images.txt", output,
        str(args.max_faces), *map(str, args.align or ()), cwd=dense)
    if not output.is_file():
        raise SystemExit("Blender no generó el GLB.")
    publish_model(output, args.output)
    print(f"Modelo generado: {args.output} ({args.output.stat().st_size:,} bytes)")


def main():
    parser = argparse.ArgumentParser(description="Reconstruye un tramo de video como malla GLB texturizada.")
    parser.add_argument("input", type=Path, help="Video o carpeta de cuadros revisados")
    parser.add_argument("output", type=Path, help="Destino del GLB")
    parser.add_argument("--fps", type=float, default=3, help="Cuadros por segundo al extraer video (por defecto: 3)")
    parser.add_argument("--threads", default=str(min(os.cpu_count() or 1, 4)))
    parser.add_argument("--anchor", help="Nombre de un cuadro que deba pertenecer al tramo reconstruido")
    parser.add_argument("--max-faces", type=int, default=55000)
    parser.add_argument("--full", action="store_true", help="Usa la resolución completa para la malla densa; tarda más en CPU")
    parser.add_argument("--global", dest="global_mapper", action="store_true",
                        help="Usa el mapeador global de PyCOLMAP en CPU")
    parser.add_argument("--align", nargs=5, type=float, metavar=("ESCALA", "GIRO", "X", "Y", "Z"),
                        help="Escala, giro en grados y traslación XYZ de glTF para un piso calibrado")
    args = parser.parse_args()
    if not args.input.exists() or not args.output.parent.is_dir() or args.output.suffix != ".glb":
        parser.error("Indica un insumo existente y un destino .glb con carpeta existente.")
    if not (args.fps > 0 and args.threads.isdecimal() and int(args.threads) > 0 and args.max_faces >= 3):
        parser.error("FPS, hilos y límite de caras deben ser positivos.")
    if args.align and args.align[0] <= 0:
        parser.error("La escala calibrada debe ser positiva.")
    for tool in ("colmap", "InterfaceCOLMAP", "DensifyPointCloud", "ReconstructMesh", "TextureMesh", "blender",
                 *(("ffmpeg",) if args.input.is_file() else ())):
        if not shutil.which(tool):
            parser.error(f"No se encontró {tool} en PATH. Consulta README.md.")
    with tempfile.TemporaryDirectory(prefix="recorridos-3d-") as work:
        reconstruct(args, Path(work))


if __name__ == "__main__":
    main()
