import argparse
import json
from pathlib import Path

import pycolmap

from reconstruir import map_global, prepare_global_features


def viewpoints(model, anchor=None):
    images = sorted((image for image in model.images.values() if image.has_pose), key=lambda image: image.name)
    parent = {image.image_id: image.image_id for image in images}

    def root(image_id):
        while parent[image_id] != image_id:
            parent[image_id] = parent[parent[image_id]]
            image_id = parent[image_id]
        return image_id

    for point in model.points3D.values():
        observers = (element.image_id for element in point.track.elements if element.image_id in parent)
        first = next(observers, None)
        if first is not None:
            for image_id in observers:
                parent[root(image_id)] = root(first)

    groups = {}
    for image in images:
        groups.setdefault(root(image.image_id), []).append(image)
    stops = max(groups.values(), key=len, default=[])
    if anchor is not None:
        stops = next((group for group in groups.values() if any(image.name == anchor for image in group)), [])
    for image in stops:
        camera_to_world = image.cam_from_world().inverse()
        rotation = camera_to_world.rotation.matrix()
        yield {
            "position": camera_to_world.translation.tolist(),
            "direction": rotation[:, 2].tolist(),
            "up": (-rotation[:, 1]).tolist(),
        }


def main():
    parser = argparse.ArgumentParser(description="Registra cuadros revisados y prepara la entrada de gsplat.")
    parser.add_argument("frames", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--mapper", choices=("global", "incremental"), default="global")
    parser.add_argument("--threads", type=int, default=4)
    parser.add_argument("--anchor")
    parser.add_argument("--vocab-tree", type=Path, help="Índice visual para detectar cierres de recorrido")
    args = parser.parse_args()
    frames, output = args.frames.resolve(), args.output.resolve()
    inputs = sum(p.is_file() and p.suffix.lower() in {".jpg", ".jpeg", ".png"} for p in frames.iterdir())
    if inputs < 3 or args.threads < 1:
        parser.error("Se necesitan al menos tres cuadros y un hilo.")
    if args.vocab_tree and not args.vocab_tree.is_file():
        parser.error("--vocab-tree requiere un índice visual existente.")
    output.mkdir(parents=True, exist_ok=False)
    sparse = output / "componentes"
    sparse.mkdir()
    db = output / "frames.db"
    prepare_global_features(frames, db, args.threads, args.vocab_tree)
    if args.mapper == "global":
        map_global(pycolmap, frames, db, sparse, args.threads)
    else:
        options = pycolmap.IncrementalPipelineOptions(num_threads=args.threads, min_model_size=3, random_seed=42)
        pycolmap.incremental_mapping(db, frames, sparse, options)
    candidates = []
    for directory in sorted(sparse.iterdir()):
        if not (directory / "images.bin").is_file():
            continue
        model = pycolmap.Reconstruction(directory)
        if args.anchor and not any(image.name == args.anchor and image.has_pose for image in model.images.values()):
            continue
        candidates.append((model.num_reg_images(), model, directory))
    if not candidates or max(row[0] for row in candidates) < 3:
        raise SystemExit("No se encontró un tramo conectado con al menos tres cuadros y el ancla solicitada.")
    count, model, directory = max(candidates, key=lambda row: row[0])
    dataset = output / "dataset"
    pycolmap.undistort_images(dataset, directory, frames, num_threads=args.threads)
    (dataset / "paradas.json").write_text(json.dumps(list(viewpoints(model, args.anchor))))
    print(f"Cuadros registrados: {count}/{inputs}; puntos: {model.num_points3D()}; "
          f"error de reproyección medio: {model.compute_mean_reprojection_error():.3f} px.")


if __name__ == "__main__":
    main()
