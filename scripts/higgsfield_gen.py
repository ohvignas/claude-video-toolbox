#!/usr/bin/env python3
"""Génère via Higgsfield (SDK officiel) et télécharge les résultats."""
import argparse, json, os, pathlib, urllib.request
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
try:
    import vault
    if not os.environ.get("HF_KEY") and vault.get("HF_KEY"): os.environ["HF_KEY"] = vault.get("HF_KEY")
except Exception: pass
import higgsfield_client as hf
ap = argparse.ArgumentParser(); ap.add_argument("model"); ap.add_argument("--prompt")
ap.add_argument("--image", action="append", default=[]); ap.add_argument("--video")
ap.add_argument("--arg", action="append", default=[], help="clé=valeur JSON en plus")
ap.add_argument("--out", default=None); a = ap.parse_args()
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from projet import outdir
a.out = a.out or str(outdir("2-generes"))
args = {}
if a.prompt: args["prompt"] = a.prompt
up = lambda p: p if p.startswith("http") else hf.upload_file(p)
if a.image: args["image_urls"] = [up(p) for p in a.image]
if a.video: args["video_url"] = up(a.video)
for kv in a.arg:
    k, v = kv.split("=", 1)
    try: args[k] = json.loads(v)
    except ValueError: args[k] = v
r = hf.subscribe(a.model, arguments=args)
out = pathlib.Path(a.out); out.mkdir(parents=True, exist_ok=True)
(out / "last_result.json").write_text(json.dumps(r, indent=1))
urls = [x["url"] for k in ("images", "videos") for x in r.get(k, []) if isinstance(x, dict) and "url" in x]
if isinstance(r.get("video"), dict) and "url" in r["video"]: urls.append(r["video"]["url"])
for i, u in enumerate(urls):
    ext = os.path.splitext(u.split("?")[0])[1] or ".bin"; f = out / f"hf_{i:02d}{ext}"
    urllib.request.urlretrieve(u, f); print(f)
if not urls: print(json.dumps(r, indent=1))
