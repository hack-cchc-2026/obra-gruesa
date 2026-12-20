import argparse
import json
import math
from pathlib import Path
import subprocess

import cv2
import numpy as np


def extract(video, output, ranges, fps, min_sharpness):
    stream = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-select_streams", "v:0", "-show_streams", "-of", "json", str(video),
    ], text=True))["streams"][0]
    width, height = stream["width"], stream["height"]
    rotation = next((entry["rotation"] for entry in stream.get("side_data_list", []) if "rotation" in entry),
                    int(stream.get("tags", {}).get("rotate", 0)))
    if abs(rotation) % 180 == 90:
        width, height = height, width
    output.mkdir(parents=True, exist_ok=False)
    count = rejected = 0
    for start, end in ranges:
        command = [
            "ffmpeg", "-nostdin", "-v", "error", "-ss", str(start), "-t", str(end - start),
            "-i", str(video), "-vf", "fps=12", "-an",
            "-threads", "1", "-pix_fmt", "bgr24", "-f", "rawvideo", "-",
        ]
        with subprocess.Popen(command, stdout=subprocess.PIPE) as process:
            best = None
            previous = 0
            index = 0

            def save(candidate):
                nonlocal count, rejected
                if candidate is None:
                    return
                score, frame, stamp = candidate
                if score < min_sharpness:
                    rejected += 1
                    return
                if not cv2.imwrite(str(output / f"{stamp:010d}.jpg"), frame, [cv2.IMWRITE_JPEG_QUALITY, 95]):
                    raise OSError("No se pudo guardar un cuadro")
                count += 1

            try:
                while raw := process.stdout.read(width * height * 3):
                    frame = np.frombuffer(raw, dtype=np.uint8).reshape((height, width, 3))
                    slot = math.floor(index * fps / 12)
                    if slot != previous:
                        save(best)
                        best = None
                        previous = slot
                    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
                    score = cv2.Laplacian(gray, cv2.CV_64F).var()
                    if best is None or score > best[0]:
                        best = (score, frame, round(1000 * (start + index / 12)))
                    index += 1
            finally:
                process.stdout.close()
            if process.wait() != 0:
                raise subprocess.CalledProcessError(process.returncode, command)
            save(best)
    print(f"{count} cuadros guardados; {rejected} intervalos descartados por baja nitidez.")
    if not count:
        raise SystemExit("No quedaron cuadros para registrar.")


def main():
    parser = argparse.ArgumentParser(description="Extrae cuadros nítidos solo de los tramos públicos revisados.")
    parser.add_argument("video", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--keep", type=float, nargs=2, action="append", required=True, metavar=("INICIO", "FIN"))
    parser.add_argument("--fps", type=float, default=3)
    parser.add_argument("--min-sharpness", type=float, default=35)
    args = parser.parse_args()
    if not 0 < args.fps <= 12 or not math.isfinite(args.min_sharpness) or args.min_sharpness < 0:
        parser.error("--fps debe estar en (0, 12]; --min-sharpness debe ser un número no negativo.")
    for index, (start, end) in enumerate(args.keep):
        if not (math.isfinite(start) and math.isfinite(end) and 0 <= start < end) or (
            index and start < args.keep[index - 1][1]
        ):
            parser.error("--keep requiere tramos ordenados y no superpuestos, en segundos.")
    extract(args.video, args.output, args.keep, args.fps, args.min_sharpness)


if __name__ == "__main__":
    main()
