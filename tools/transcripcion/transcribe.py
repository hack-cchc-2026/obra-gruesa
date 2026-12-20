# /// script
# requires-python = "==3.12.*"
# dependencies = ["mlx-whisper==0.4.3", "mlx==0.33.0"]
# ///
"""Transcribe a Spanish recording with Whisper large-v3-turbo (MLX, Apple Silicon).

Usage: uv run tools/transcripcion/transcribe.py AUDIO OUT_PREFIX [--prompt "names and jargon"]
Writes OUT_PREFIX.json (segments with word timestamps) and OUT_PREFIX.txt ([mm:ss] lines).
"""
import argparse
import json

import mlx_whisper

MODEL = "mlx-community/whisper-large-v3-turbo"


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("audio")
    ap.add_argument("out_prefix")
    ap.add_argument("--prompt", default=None, help="names and jargon that help Whisper spell them")
    a = ap.parse_args()

    # condition_on_previous_text=False avoids Whisper repeating a phrase for minutes in long audio.
    r = mlx_whisper.transcribe(
        a.audio,
        path_or_hf_repo=MODEL,
        language="es",
        condition_on_previous_text=False,
        word_timestamps=True,
        initial_prompt=a.prompt,
    )
    segs = r["segments"]
    with open(a.out_prefix + ".json", "w") as f:
        json.dump(segs, f, ensure_ascii=False)
    with open(a.out_prefix + ".txt", "w") as f:
        for s in segs:
            m, sec = divmod(int(s["start"]), 60)
            f.write(f"[{m:02d}:{sec:02d}] {s['text'].strip()}\n")
    end = segs[-1]["end"] if segs else 0.0
    print(f"{len(segs)} segments, {end / 60:.1f} min")


if __name__ == "__main__":
    main()
