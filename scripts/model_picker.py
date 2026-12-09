#!/usr/bin/env python3
"""Liste en direct les modèles OpenRouter (vidéo ou image) avec prix, filtrés par besoin.
Sortie : tableau trié par prix + JSON (2-generes/models_<kind>.json du projet) que Claude croise avec le classement.

  model_picker.py video --res 1080p --secs 8 --aspect 9:16 [--audio] [--image-input]
  model_picker.py image
"""
import argparse, json, os, pathlib, sys, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
try:
    import vault; os.environ.setdefault("OPENROUTER_API_KEY", vault.get("OPENROUTER_API_KEY") or "")
except Exception: pass
ap = argparse.ArgumentParser(); ap.add_argument("kind", choices=["video", "image"])
ap.add_argument("--res", default="1080p"); ap.add_argument("--secs", type=float, default=8)
ap.add_argument("--aspect"); ap.add_argument("--audio", action="store_true", help="exige audio généré")
ap.add_argument("--image-input", action="store_true", help="exige image de départ (image-to-video)")
ap.add_argument("--out", default=None); a = ap.parse_args()
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from projet import outdir
a.out = a.out or str(outdir("2-generes"))
H = {"User-Agent": "video-toolbox"}
if os.environ.get("OPENROUTER_API_KEY"): H["Authorization"] = "Bearer " + os.environ["OPENROUTER_API_KEY"]
get = lambda p: json.load(urllib.request.urlopen(urllib.request.Request("https://openrouter.ai/api/v1" + p, headers=H), timeout=30))
RES = {"480p": (854, 480), "720p": (1280, 720), "1080p": (1920, 1080), "2K": (2560, 1440), "4K": (3840, 2160)}
def per_second(sk, res, audio):
    """Normalise les formats de prix OpenRouter en $/seconde. Renvoie (prix, note)."""
    sk = {k: float(v) for k, v in sk.items() if v not in (None, "")}
    r = res.lower(); aud = "with_audio" if audio else "without_audio"
    for k in (f"duration_seconds_{r}", f"duration_seconds_{aud}_{r}", f"duration_seconds_{aud}", "duration_seconds_with_audio", "duration_seconds"):
        if k in sk: return sk[k], ""
    for k in (f"cents_per_second_output_{r}", f"cents_per_video_output_second_{r}", "cents_per_second_output"):
        if k in sk: return sk[k] / 100, ""
    for k in (f"video_tokens_{r}", "video_tokens"):
        if k in sk:  # estimation : (largeur x hauteur x 24 fps) / 1024 tokens par seconde
            w, h = RES.get(res, (1920, 1080)); return sk[k] * w * h * 24 / 1024, "~estimé (prix au token)"
    any_ds = [v for k, v in sk.items() if k.startswith("duration_seconds")]
    return (max(any_ds), "résolution non listée") if any_ds else (None, "voir la page du modèle")
rows = []
for m in get(f"/{a.kind}s/models").get("data", []):
    r = {"id": m["id"], "name": m.get("name", ""), "created": m.get("created")}
    if a.kind == "video":
        sk = m.get("pricing_skus") or {}
        if a.aspect and m.get("supported_aspect_ratios") and a.aspect not in m["supported_aspect_ratios"]: continue
        if a.audio and not m.get("generate_audio"): continue
        if a.image_input and not m.get("supported_frame_images"): continue
        durs = m.get("supported_durations") or []
        price, note = per_second(sk, a.res, a.audio)
        r["price_note"] = note
        r.update(per_sec=float(price) if price else None, audio=bool(m.get("generate_audio")),
                 max_secs=max(durs) if durs else None, res=m.get("supported_resolutions"),
                 img2vid=bool(m.get("supported_frame_images")), tasks=m.get("supported_tasks"))
        r["cost"] = round(r["per_sec"] * a.secs, 2) if r["per_sec"] else None
    rows.append(r)
rows.sort(key=lambda r: (r.get("cost") is None, r.get("cost") or 0))
pathlib.Path(a.out).mkdir(parents=True, exist_ok=True)
f = pathlib.Path(a.out) / f"models_{a.kind}.json"; f.write_text(json.dumps(rows, indent=1, ensure_ascii=False))
if a.kind == "video":
    print(f"{'modèle':44} {'$/s':>6} {f'$ {a.secs:g}s':>8} {'audio':>5} {'img→vid':>7} {'max s':>5}")
    for r in rows:
        ps = f"{r['per_sec']:.3f}" if r["per_sec"] else "?"; c = f"{r['cost']:.2f}" if r["cost"] is not None else "?"
        print(f"{r['id'][:44]:44} {ps:>6} {c:>8} {'oui' if r['audio'] else '-':>5} {'oui' if r['img2vid'] else '-':>7} {str(r['max_secs'] or '?'):>5}  {r['price_note']}")
else:
    for r in rows: print(r["id"], "-", r["name"])
print(f"\n{len(rows)} modèles -> {f}  (prix live OpenRouter, résolution {a.res})")
