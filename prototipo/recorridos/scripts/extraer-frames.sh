#!/usr/bin/env bash
# Extracts one frame every 2 s (720 px wide, rotation applied) from a recorrido video.
# Usage: scripts/extraer-frames.sh <video.mp4> <out_dir>
# Frame tNNN.jpg is at second 2*(NNN-1).
set -euo pipefail
video="$1"; out="$2"
mkdir -p "$out"
ffmpeg -v error -y -i "$video" -vf "fps=1/2,scale=720:-2" -q:v 4 "$out/t%03d.jpg"
ls "$out" | wc -l
