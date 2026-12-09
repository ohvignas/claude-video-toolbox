#!/usr/bin/env python3
"""Sous-titres SRT + mots horodatés via faster-whisper."""
import argparse, json, os
from faster_whisper import WhisperModel
ap = argparse.ArgumentParser(); ap.add_argument("media"); ap.add_argument("--model", default="small")
ap.add_argument("--lang", default=None)
ap.add_argument("--mots", type=int, default=None, help="mots par carton (defaut : style du projet, sinon cartons de phrase)")
ap.add_argument("--glossary", default="", help="noms propres a reconnaitre, ex: \"Claude Code, HyperFrames\"")
a = ap.parse_args()
gf = os.path.join(os.environ.get("VIDEO_TOOLBOX_HOME", os.path.expanduser("~/.video-toolbox")), "glossary.txt")
terms = [t.strip() for t in a.glossary.split(",") if t.strip()]
import sys as _s; _s.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from projet import find as _find
_p = _find(a.media, fallback=False)
for f in [gf] + ([str(_p / "3-montage" / "glossaire.txt")] if _p else []):
    if os.path.exists(f): terms += [l.strip() for l in open(f, encoding="utf-8") if l.strip() and not l.startswith("#")]
prompt = ", ".join(dict.fromkeys(terms)) or None
segs, info = WhisperModel(a.model, compute_type="int8").transcribe(a.media, language=a.lang, word_timestamps=True, vad_filter=True, initial_prompt=prompt, hotwords=prompt)
ts = lambda s: f"{int(s//3600):02}:{int(s%3600//60):02}:{int(s%60):02},{int(s*1000%1000):03}"
import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from projet import outdir
base = os.path.join(str(outdir("3-montage", a.media)), os.path.splitext(os.path.basename(a.media))[0]); words = []
for s in segs:
    words += [{"w": w.word.strip(), "raw": w.word, "start": round(w.start, 3), "end": round(w.end, 3)} for w in (s.words or [])]
# Réglages du style du projet (3-montage/style/style.json) : mots_par_carton, casse
st = {}
if _p and (_p / "3-montage" / "style" / "style.json").exists():
    st = json.load(open(_p / "3-montage" / "style" / "style.json", encoding="utf-8")).get("sous_titres", {})
N = a.mots if a.mots is not None else int(st.get("mots_par_carton") or 0)
CASSE = (st.get("casse") or "phrase").lower()
# Cartons lisibles : <= 42 car. par ligne, 2 lignes, <= 6 s ; coupe aussi sur ponctuation forte et pause > 0.6 s
MAXC, MAXD = 84, 6.0; cues, cur = [], []
join = lambda ws: "".join(x["raw"] for x in ws).strip()
for i, w in enumerate(words):
    cur.append(w); txt = join(cur)
    nxt = words[i + 1] if i + 1 < len(words) else None
    if (nxt is None or w["w"][-1:] in ".?!" or len(txt + nxt["raw"]) > MAXC + (14 if nxt["w"][-1:] in ".?!" else 0)
            or nxt["end"] - cur[0]["start"] > MAXD or nxt["start"] - w["end"] > 0.6 or (N and len(cur) >= N)):
        cues.append(cur); cur = []
def lines(t):
    if len(t) <= 42: return t
    sp = [i for i, c in enumerate(t) if c == " "]; k = min(sp, key=lambda i: abs(i - len(t) / 2))
    return t[:k] + "\n" + t[k + 1:]
with open(base + ".srt", "w", encoding="utf-8") as srt:
    for i, c in enumerate(cues, 1):
        t = lines(join(c)); t = t.upper() if CASSE.startswith("maj") else t
        srt.write(f"{i}\n{ts(c[0]['start'])} --> {ts(c[-1]['end'])}\n{t}\n\n")
json.dump([{k: v for k, v in x.items() if k != "raw"} for x in words], open(base + ".words.json", "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(base + ".srt", base + ".words.json", f"lang={info.language}", f"cartons={len(cues)}", f"mots_par_carton={N or 'phrase'}")
