# /// script
# requires-python = "==3.12.*"
# dependencies = ["pyannote.audio==4.2.0", "torch==2.16.0", "torchaudio==2.11.1", "numpy==2.5.5"]
# ///
"""Split a recording by speaker with pyannote speaker-diarization-3.1 (MPS on Apple Silicon).

Usage: uv run tools/transcripcion/diarize.py WAV OUT_PREFIX
WAV must be 16 kHz mono: ffmpeg -i in.m4a -ac 1 -ar 16000 out.wav
Needs a Hugging Face token in HF_TOKEN with the model's terms accepted.
Writes OUT_PREFIX.json with both annotations as [start, end, speaker] lists.
"""
import argparse
import json
import os
from collections import Counter

import torch
from pyannote.audio import Pipeline

PIPELINE = "pyannote/speaker-diarization-3.1"


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("wav")
    ap.add_argument("out_prefix")
    a = ap.parse_args()
    if not os.environ.get("HF_TOKEN") and not os.path.exists(os.path.expanduser("~/.cache/huggingface/token")):
        raise SystemExit("Set HF_TOKEN (or run `hf auth login`) with the terms of "
                         "pyannote/speaker-diarization-3.1 accepted on Hugging Face.")

    device = torch.device("mps" if torch.backends.mps.is_available() else "cpu")
    out = Pipeline.from_pretrained(PIPELINE).to(device)(a.wav)

    # speaker_diarization keeps overlaps; exclusive_speaker_diarization gives one speaker per instant,
    # which is what align.py needs to label each word.
    res = {}
    for name in ("speaker_diarization", "exclusive_speaker_diarization"):
        ann = getattr(out, name, None)
        if ann is not None:
            res[name] = [(t.start, t.end, spk) for t, _, spk in ann.itertracks(yield_label=True)]
    if not res:
        raise SystemExit("pyannote returned no annotation")
    with open(a.out_prefix + ".json", "w") as f:
        json.dump(res, f)

    for name, turns in res.items():
        c = Counter()
        for s, e, spk in turns:
            c[spk] += e - s
        print(name, {k: round(v / 60, 1) for k, v in c.most_common()}, "min")


if __name__ == "__main__":
    main()
