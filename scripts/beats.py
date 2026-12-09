#!/usr/bin/env python3
"""Détecte BPM et beats -> timing.json (secondes + frames)."""
import sys, json, argparse, librosa
ap = argparse.ArgumentParser(); ap.add_argument("audio"); ap.add_argument("--fps", type=int, default=60)
ap.add_argument("--out", default=None); a = ap.parse_args()
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from projet import outdir
a.out = a.out or os.path.join(str(outdir("3-montage", a.audio)), "beats.json")
y, sr = librosa.load(a.audio)
tempo, bf = librosa.beat.beat_track(y=y, sr=sr)
bt = librosa.frames_to_time(bf, sr=sr).tolist()
on = librosa.frames_to_time(librosa.onset.onset_detect(y=y, sr=sr), sr=sr).tolist()
bpm = float(tempo[0] if hasattr(tempo, "__len__") else tempo)
d = {"fps": a.fps, "bpm": round(bpm, 2), "frames_per_beat": round(a.fps * 60 / bpm, 3),
     "duration_s": round(len(y) / sr, 3),
     "beats": [{"t": round(t, 4), "frame": round(t * a.fps)} for t in bt],
     "onsets": [{"t": round(t, 4), "frame": round(t * a.fps)} for t in on]}
json.dump(d, open(a.out, "w"), indent=1); print(f"{a.out}: bpm={d['bpm']} beats={len(bt)}")
