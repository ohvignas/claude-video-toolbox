#!/usr/bin/env python3
"""La page du storyboard à montrer à l'utilisateur : UNE page, la planche de tous les visuels en haut, puis chaque scène avec son explication dessous.

  storyboard.py <3-montage> "<titre>" [--note "8/10"] [--budget 2]
Lit plans.json et une image 16:9, 9:16 ou 1:1 par plan : storyboard/img/p<id>.jpg (ou .png). Refuse s'il manque une image ou si deux plans ont la même.
Écrit storyboard/index.html, images comprises : un seul fichier à publier. Bibliothèque standard seulement.
"""
import argparse, base64, hashlib, html, json, pathlib, sys

GENRE = {"video": "plan filmé", "image": "image animée", "3d": "scène 3D", "2d": "motion design", "capture": "vraie capture"}
CSS = """:root{color-scheme:dark}*{box-sizing:border-box}body{margin:0 auto;max-width:1280px;padding:24px 16px 64px;background:#141217;color:#f3f0f6;font:16px/1.5 system-ui,sans-serif}
h1{font-size:28px;line-height:1.2;margin:0 0 6px}h2{font-size:21px;margin:44px 0 14px}p{margin:0}.g{color:#b9b1c3}img{display:block;width:100%;height:auto;border-radius:8px}
.pl{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px;margin-top:20px}.pl a{color:inherit;text-decoration:none;font-size:14px}.pl b{display:block;margin-top:4px}a:focus-visible{outline:3px solid #fff;outline-offset:3px}
.sc{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,520px),1fr));gap:36px 24px}.sc h3{font-size:18px;margin:10px 0 4px}.sc p+p{margin-top:6px}"""


def mmss(t): return f"{int(t) // 60}:{int(t) % 60:02d}"


def images(m, plans):
    """{id: chemin} ; lève ValueError s'il manque une image ou si elle sert deux fois."""
    r, vues, manque = {}, {}, []
    for p in plans:
        f = next((x for e in ("jpg", "png") if (x := m / f"storyboard/img/p{p['id']}.{e}").is_file() and x.stat().st_size), None)
        if not f: manque.append(str(p["id"])); continue
        h = hashlib.md5(f.read_bytes()).hexdigest()
        if h in vues: raise ValueError(f"même image pour les plans {vues[h]} et {p['id']}")
        vues[h] = p["id"]; r[str(p["id"])] = f
    if manque: raise ValueError(f"{len(manque)} scène(s) sans visuel : {', '.join(manque)}. Une image par scène, sinon l'utilisateur ne peut pas juger.")
    return r


def page(d, imgs, titre, note=None, budget=None):
    E = lambda x: html.escape(str(x), quote=True); P = d["plans"]; total = sum(p.get("cout") or 0 for p in P)
    src = lambda i: f"data:image/{'png' if imgs[i].suffix == '.png' else 'jpeg'};base64," + base64.b64encode(imgs[i].read_bytes()).decode()
    prix = lambda p: f" · {p['cout']:.2f} $".replace(".", ",") if p.get("cout") else ""
    css = "".join(f'.i{n}{{content:url({src(str(p["id"]))})}}' for n, p in enumerate(P))   # chaque image une seule fois dans le fichier
    pl = "".join(f'<a href="#s{E(p["id"])}"><img class="i{n}" alt="Scène {E(p["id"])}"><b>{E(p["id"])} · {mmss(p["debut"])}</b></a>' for n, p in enumerate(P))
    sc = "".join(f'<section id="s{E(p["id"])}"><img class="i{n}" alt="Scène {E(p["id"])} : {E(p["sujet"])}"><h3>Scène {E(p["id"])} · {mmss(p["debut"])} à {mmss(p["fin"])}</h3><p>{E(p["sujet"])}</p>'
                 f'<p class="g">Voix : « {E(p["voix"])} »</p><p class="g">{GENRE.get(p["type"], E(p["type"]))}{prix(p)}</p></section>' for n, p in enumerate(P))
    infos = [f"{len(P)} scènes", mmss(d["fin"]), f"prix : {total:.2f} $".replace(".", ",") + (f" sur {budget:.2f} $".replace(".", ",") if budget else "")] + ([f"note : {note}"] if note else [])
    infos = E(" · ".join(infos))
    return f'<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{E(titre)}</title><style>{CSS}{css}</style></head><body><h1>{E(titre)}</h1><p class="g">{infos}. Visuels provisoires : les plans filmés sont générés après votre accord.</p><div class="pl">{pl}</div><h2>Scène par scène</h2><main class="sc">{sc}</main></body></html>'


def main(a):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); ap.add_argument("montage"); ap.add_argument("titre"); ap.add_argument("--note"); ap.add_argument("--budget", type=float)
    o = ap.parse_args(a); m = pathlib.Path(o.montage)
    try: d = json.loads((m / "plans.json").read_text(encoding="utf-8")); t = page(d, images(m, d["plans"]), o.titre, o.note, o.budget)
    except (OSError, ValueError, KeyError) as x: print(f"REFUSÉ : {x}"); return 1
    f = m / "storyboard/index.html"; f.write_text(t, encoding="utf-8"); print(f"{f} · {len(d['plans'])} scènes · {f.stat().st_size / 1e6:.1f} Mo"); return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
