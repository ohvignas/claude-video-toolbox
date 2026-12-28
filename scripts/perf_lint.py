#!/usr/bin/env python3
"""Lint de vitesse et de déterminisme d'un projet HyperFrames, avant de rendre.

  perf_lint.py [dossier]     défaut : 3-montage/ du projet courant ou le dossier courant
  perf_lint.py --json

Ce que `hf lint` ne dit pas (ou pas avant le rendu) : ce qui rend le rendu lent ou instable.
Seuils (guides/performance et determinism de HyperFrames, seuils chiffrés du plugin) :
  backdrop-filter > 3, flou CSS > 20 px, image > 2× la taille du cadre (ou > 4000 px),
  @font-face en double, data-no-timeline manquant sans timeline, Date.now / rAF / timers,
  repeat: -1, animation de top/left/width/height, <video> piloté par play()/currentTime.
Code de sortie 1 s'il y a une ERREUR, 0 sinon (les AVERTISSEMENTS ne bloquent pas).
"""
import json, pathlib, re, sys

SEUIL_BACKDROP = 3
SEUIL_FLOU_PX = 20
SEUIL_IMAGE_PX = 4000
EXT_IMG = {".png", ".jpg", ".jpeg", ".webp"}


FOURNIS = {"motion-lib.js", "motion.css", "premium.js", "premium.css", "core.js"}   # copiés du plugin : pas le code de l'utilisateur


def textes(d):
    out = {}
    for f in d.rglob("*"):
        if f.suffix.lower() in (".html", ".css", ".js", ".mjs") and f.is_file() and f.name not in FOURNIS \
                and not any(p in f.parts for p in ("node_modules", "renders", ".hyperframes", "style")):
            try:
                out[f] = f.read_text(encoding="utf-8", errors="ignore")
            except OSError:
                pass
    return out


def dims_cadre(html):
    w = re.search(r'data-width="(\d+)"', html); h = re.search(r'data-height="(\d+)"', html)
    return (int(w.group(1)), int(h.group(1))) if w and h else (1920, 1080)


def analyser_textes(t, cadre=(1920, 1080)):
    """Constats sur un dict {chemin: texte}. Pur : testable sans fichiers d'image."""
    c = []
    def add(niv, code, f, msg): c.append({"niveau": niv, "code": code, "fichier": str(f), "message": msg})
    nb_backdrop = 0; polices = {}
    tout = "\n".join(t.values())
    for f, s in t.items():
        sans_comm = re.sub(r"/\*.*?\*/", "", s, flags=re.S)
        nb_backdrop += len(re.findall(r"backdrop-filter\s*:", sans_comm))
        for m in re.finditer(r"blur\(\s*(\d+(?:\.\d+)?)px", sans_comm):
            if float(m.group(1)) > SEUIL_FLOU_PX:
                add("AVERTISSEMENT", "flou_lourd", f, f"blur({m.group(1)}px) > {SEUIL_FLOU_PX} px : coût par image proportionnel au rayon et à la surface ; image pré-rendue si statique")
        for bloc in re.findall(r"@font-face\s*{([^}]*)}", sans_comm):
            g = lambda prop: (re.search(prop + r"\s*:\s*['\"]?([^;'\"]+)", bloc) or [None, ""])[1].strip().lower()
            polices.setdefault((str(f), g("font-family"), g("font-weight") or "400", g("font-style") or "normal"), []).append(f)
        if re.search(r"\bDate\.now\(\)|new Date\(\)", sans_comm):
            add("ERREUR", "horloge_murale", f, "Date.now()/new Date() : le rendu doit dépendre du temps du film seulement")
        if re.search(r"requestAnimationFrame\s*\(", sans_comm):
            add("ERREUR", "raf", f, "requestAnimationFrame : piloter par la timeline GSAP en pause")
        if re.search(r"\bset(?:Timeout|Interval)\s*\(", sans_comm):
            add("AVERTISSEMENT", "timer", f, "setTimeout/setInterval : à éviter dans une composition (lint timer_in_composition)")
        if re.search(r"repeat\s*:\s*-1", sans_comm):
            add("ERREUR", "repeat_infini", f, "repeat: -1 : mettre un nombre fini (lint gsap_infinite_repeat)")
        if re.search(r"Math\.random\(\)", sans_comm):
            add("AVERTISSEMENT", "aleatoire", f, "Math.random() : préférer un générateur graîné calculé une fois à l'init")
        for m in re.finditer(r"\.(?:to|from|fromTo|set)\([^;]*?\{[^}]*\b(top|left|width|height)\s*:", sans_comm):
            add("AVERTISSEMENT", "layout_anime", f, f"anime `{m.group(1)}` : saccade au rendu, animer x/y/scale")
        if re.search(r"\b\w*vid\w*\.(?:play|pause)\(\)|\b\w*vid\w*\.currentTime\s*=", sans_comm, re.I) and "<video" in tout:
            add("ERREUR", "video_pilotee", f, "<video> piloté par play()/pause()/currentTime : HyperFrames le cale seul sur le temps du film")
    if nb_backdrop > SEUIL_BACKDROP:
        add("AVERTISSEMENT", "backdrop_multiples", "*", f"{nb_backdrop} backdrop-filter (> {SEUIL_BACKDROP}) : cause n°1 des rendus lents")
    for (_, fam, w, st), fs in polices.items():   # doublon dans un même fichier (chaque racine peut déclarer les siennes)
        if len(fs) > 1:
            add("AVERTISSEMENT", "police_double", fs[0], f"@font-face « {fam} » {w} {st} déclaré {len(fs)} fois : une seule fois, à la racine")
    a_timeline = re.search(r"__timelines", tout) is not None
    if not a_timeline and not re.search(r"data-no-timeline", tout):
        add("ERREUR", "sans_timeline", "index.html", "ni window.__timelines ni data-no-timeline : chaque rendu attend ~45 s le player")
    return c


def analyser_images(d, cadre):
    c = []
    try:
        from PIL import Image
    except ImportError:
        return c
    lim = max(SEUIL_IMAGE_PX, 2 * max(cadre))
    for f in d.rglob("*"):
        if f.suffix.lower() in EXT_IMG and not any(p in f.parts for p in ("renders", ".hyperframes", "node_modules")):
            try:
                w, h = Image.open(f).size
            except Exception:
                continue
            if max(w, h) > lim:
                c.append({"niveau": "AVERTISSEMENT", "code": "image_lourde", "fichier": str(f),
                          "message": f"{w}×{h} px > {lim} px : réduire (3840 px suffit en 1080p), sinon pause à son apparition"})
    return c


def dossier(arg):
    d = pathlib.Path(arg or ".").resolve()
    if (d / "index.html").exists():
        return d
    for x in [d, *d.parents]:
        if (x / "3-montage" / "index.html").exists():
            return x / "3-montage"
    return d


def main(argv):
    js = "--json" in argv
    args = [a for a in argv if a != "--json"]
    d = dossier(args[0] if args else None)
    t = textes(d)
    if not t:
        print(f"aucun HTML/CSS/JS dans {d}"); return 2
    idx = d / "index.html"
    cadre = dims_cadre(idx.read_text(encoding="utf-8", errors="ignore")) if idx.exists() else (1920, 1080)
    cs = analyser_textes(t, cadre) + analyser_images(d, cadre)
    if js:
        print(json.dumps({"dossier": str(d), "constats": cs}, ensure_ascii=False, indent=1))
    else:
        print(f"perf_lint {d} : {len(cs)} constat(s)")
        for x in cs:
            print(f"  {x['niveau']:<13} {x['code']:<18} {pathlib.Path(x['fichier']).name} : {x['message']}")
        if not cs:
            print("  PASS : rien de lent ni d'instable détecté")
    return 1 if any(x["niveau"] == "ERREUR" for x in cs) else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
