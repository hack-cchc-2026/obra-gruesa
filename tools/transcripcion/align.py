# /// script
# requires-python = ">=3.12"
# dependencies = []
# ///
"""Join Whisper words with pyannote speakers into speaker turns.

Usage: uv run tools/transcripcion/align.py WHISPER_JSON DIAR_JSON OUT_TXT
Each word takes the speaker active at its midpoint in the exclusive annotation (the nearest turn if
none). Consecutive words of one speaker less than 1.5 s apart form a turn. A turn that overlaps other
speakers in the full annotation is marked "(+S01,S02)".
"""
import argparse
import json

GAP_S = 1.5


def short(label: str) -> str:
    return "S" + label[-2:]


def speaker_at(t: float, turns: list) -> str:
    for s, e, k in turns:
        if s <= t <= e:
            return k
    return min(turns, key=lambda x: min(abs(x[0] - t), abs(x[1] - t)))[2]


def overlap_pct(turns: list) -> tuple[float, float]:
    """Speech minutes and % of speech time with 2+ speakers, from a 0.1 s grid."""
    end = max(e for _, e, _ in turns)
    grid = [0] * (int(end * 10) + 2)
    for s, e, _ in turns:
        for i in range(int(s * 10), int(e * 10)):
            grid[i] += 1
    speech = sum(1 for x in grid if x > 0)
    both = sum(1 for x in grid if x > 1)
    return speech / 600, (100 * both / speech if speech else 0.0)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("whisper_json")
    ap.add_argument("diar_json")
    ap.add_argument("out_txt")
    a = ap.parse_args()

    with open(a.whisper_json) as f:
        segs = json.load(f)
    with open(a.diar_json) as f:
        d = json.load(f)
    if isinstance(d, list):  # older runs saved a plain list of turns
        d = {"speaker_diarization": d}
    full = d["speaker_diarization"]
    exclusive = d.get("exclusive_speaker_diarization") or full
    if not full or not exclusive:
        raise SystemExit(f"{a.diar_json} has no speaker turns")

    turns, cur = [], None
    for sg in segs:
        for w in sg.get("words", []):
            k = short(speaker_at((w["start"] + w["end"]) / 2, exclusive))
            if cur and cur["spk"] == k and w["start"] - cur["end"] < GAP_S:
                cur["text"] += w["word"]
                cur["end"] = w["end"]
            else:
                if cur:
                    turns.append(cur)
                cur = {"spk": k, "start": w["start"], "end": w["end"], "text": w["word"]}
    if cur:
        turns.append(cur)

    with open(a.out_txt, "w") as f:
        for u in turns:
            m, s = divmod(int(u["start"]), 60)
            others = sorted({short(k) for s0, e0, k in full if s0 < u["end"] and e0 > u["start"]} - {u["spk"]})
            tag = f" (+{','.join(others)})" if others else ""
            f.write(f"[{m:02d}:{s:02d}] {u['spk']}{tag}: {u['text'].strip()}\n")

    speech_min, pct = overlap_pct(full)
    print(f"{len(turns)} turns, {speech_min:.1f} min of speech, {pct:.1f}% overlapped")


if __name__ == "__main__":
    main()
