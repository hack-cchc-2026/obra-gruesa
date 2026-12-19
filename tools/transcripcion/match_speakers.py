# /// script
# requires-python = "==3.12.*"
# dependencies = ["pyannote.audio==4.2.0", "torch==2.16.0", "torchaudio==2.11.1", "numpy==2.5.5"]
# ///
"""Compare speakers across recordings with WeSpeaker embeddings (cosine similarity).

Usage: uv run tools/transcripcion/match_speakers.py TAG=WAV:DIAR_JSON [TAG=WAV:DIAR_JSON ...]
Each speaker gets the mean embedding of up to 25 of its longest turns (>= 2 s, cropped to 10 s);
speakers with less than 15 s of such turns are skipped. Prints the cosine matrix. Values above ~0.7
usually mean the same voice; check by listening before you name anyone.
"""
import argparse
import json
from collections import defaultdict

import numpy as np
import torch
from pyannote.audio import Audio, Inference, Model
from pyannote.core import Segment

MODEL = "pyannote/wespeaker-voxceleb-resnet34-LM"


def load_turns(path: str) -> list:
    with open(path) as f:
        d = json.load(f)
    if isinstance(d, list):  # older runs saved a plain list of turns
        return d
    return d.get("exclusive_speaker_diarization") or d["speaker_diarization"]


def centroids(inf: Inference, wav: str, turns: list, tag: str) -> dict:
    dur = Audio().get_duration(wav)  # diarization can end a hair after the WAV does
    by = defaultdict(list)
    for s, e, k in turns:
        if e - s >= 2.0:
            by[k].append((s, e))
    out = {}
    for k, segs in by.items():
        segs = sorted(segs, key=lambda x: x[0] - x[1])[:25]  # longest first
        if sum(e - s for s, e in segs) < 15:
            continue
        vs = [inf.crop(wav, Segment(s, min(e, s + 10, dur))) for s, e in segs]
        v = np.mean([x / np.linalg.norm(x) for x in vs], axis=0)
        out[f"{tag}:S{k[-2:]}"] = v / np.linalg.norm(v)
    return out


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("recordings", nargs="+", help="TAG=WAV:DIAR_JSON")
    a = ap.parse_args()

    device = torch.device("mps" if torch.backends.mps.is_available() else "cpu")
    inf = Inference(Model.from_pretrained(MODEL), window="whole", device=device)
    C = {}
    for spec in a.recordings:
        tag, rest = spec.split("=", 1)
        wav, diar = rest.rsplit(":", 1)
        C.update(centroids(inf, wav, load_turns(diar), tag))

    keys = list(C)
    if not keys:
        raise SystemExit("no speaker has 15 s of turns of 2 s or more; nothing to compare")
    M = np.array([C[k] for k in keys])
    S = M @ M.T
    w = max(len(k) for k in keys)
    print(" " * w + " " + " ".join(f"{k:>{w}}" for k in keys))
    for i, k in enumerate(keys):
        print(f"{k:>{w}} " + " ".join(f"{S[i, j]:{w}.2f}" for j in range(len(keys))))


if __name__ == "__main__":
    main()
