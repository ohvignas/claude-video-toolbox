#!/usr/bin/env python3
"""Le circuit d'une vidéo : qui fait quoi, dans quel ordre, avec quel feu vert. Source unique, recopiée dans CLAUDE.md (tests/test_coherence.py le vérifie).

  circuit.py                    le tableau
  circuit.py suite [projet]     où en est le projet : étape, commande, rôle et skills à appeler maintenant
Bibliothèque standard seulement.
"""
import pathlib, re, sys

# étape, commande, rôle (agent du plugin, ou « constructeur » = la session principale), skills, ce qui sort, feu vert pour passer
ETAPES = [
    ("Cadrer", "/video-new", "video-director", "video-toolbox, style-guide, metier-video", "PROJET.md (brief), 3-montage/style/", "brief chiffré"),
    ("Écrire et dire", "/video-new", "video-director", "elevenlabs, faster-whisper", "3-montage/timing.json", "script : oui de l'utilisateur"),
    ("Décider", "/video-plan", "video-director", "direction-premium, motion-presets", "3-montage/plans.json", "plans.py verifier : OK"),
    ("Noter le plan", "/video-plan", "video-persona, video-scorer", "persona-review", "4-controle/revue-storyboard/", "8/10, puis storyboard et prix : oui de l'utilisateur"),
    ("Fabriquer les plans", "/video-generate", "constructeur", "rush-gen, model-selection, rembg, blender-3d", "2-generes/", "chaque clip regardé en planche"),
    ("Monter", "/video-new", "constructeur", "hyperframes:hyperframes, motion-film, gsap-*", "3-montage/index.html", "prevol.mjs : rendu autorisé"),
    ("Rendre", "/video-render", "constructeur", "render-export", "3-montage/renders/", "contrôles PASS"),
    ("Mesurer", "/video-qa", "video-reviewer", "motion-qa, eyes", "4-controle/", "tout PASS"),
    ("Juger", "/video-review", "video-critic, video-scorer", "persona-review", "4-controle/revue-persona/", "8/10 partout, prix justifié"),
    ("Livrer", "/video-export", "constructeur", "render-export, ffmpeg", "5-exports/", "fichier mesuré"),
    ("Publier", "/video-publish", "constructeur", "publish", "6-publication/", "un oui par plateforme"),
]
AUTRES = {"/video-start": "installer, brancher les comptes", "/video-setup": "mémoire", "/video-style": "charte d'une marque", "/video-inspire": "analyser une référence, avant Cadrer",
          "/video-edit": "rushes filmés : couper d'abord, puis reprendre à Décider", "/video-models": "modèles et prix", "/video-keys": "clés", "/video-update": "tout mettre à jour"}


def tableau():
    l = ["| | Étape | Commande | Qui | Skills | Sortie | Feu vert |", "|---|---|---|---|---|---|---|"]
    return "\n".join(l + [f"| {i} | {e} | `{c}` | {q} | {s} | `{o}` | {f} |" for i, (e, c, q, s, o, f) in enumerate(ETAPES, 1)])


def _plein(d):
    return d.is_dir() and any(p.is_file() and not p.name.startswith(".") for p in d.rglob("*"))


def _fiche(txt, cle):
    m = re.search(rf"^{cle}\s*:\s*(.+)$", txt, re.M)
    return bool(m and m.group(1).strip().lower().startswith("valid"))


def suite(p):
    """Index de la première étape pas finie, d'après les fichiers du projet ; len(ETAPES) si tout est fait."""
    p = pathlib.Path(p); f = p / "PROJET.md"; txt = f.read_text(encoding="utf-8") if f.exists() else ""; m, c = p / "3-montage", p / "4-controle"
    brief = re.search(r"## Brief\s*(.*?)(?=^## |\Z)", re.sub(r"<!--.*?-->", "", txt, flags=re.S), re.S | re.M)
    plan = m / "plans.json"
    def plan_ok():
        import json
        from plans import verifier
        try: return not verifier(json.loads(plan.read_text(encoding="utf-8")), float("inf"))[0]
        except (OSError, ValueError, KeyError, TypeError): return False
    def generes():
        import json
        return all(x.get("fichier") and (p / x["fichier"]).exists() for x in json.loads(plan.read_text(encoding="utf-8"))["plans"] if x.get("source") == "a-generer" or x.get("type") == "3d")
    rendus = [x for x in (m / "renders").glob("*_final_*.mp4") if not x.name.startswith("._")] if (m / "renders").exists() else []
    faits = [lambda: bool(brief and brief.group(1).strip()) and (m / "style").exists(), lambda: (m / "timing.json").exists() and _fiche(txt, "script"), plan_ok,
             lambda: _plein(c / "revue-storyboard") and _fiche(txt, "storyboard"), generes,
             lambda: (c / "prevol/prevol.md").exists() and "RENDU AUTORISÉ" in (c / "prevol/prevol.md").read_text(encoding="utf-8"),
             lambda: bool(rendus), lambda: _fiche(txt, "qa"), lambda: _fiche(txt, "revue"), lambda: _plein(p / "5-exports"), lambda: _plein(p / "6-publication")]
    return next((i for i, ok in enumerate(faits) if not ok()), len(ETAPES))


if __name__ == "__main__":
    if sys.argv[1:2] == ["suite"]:
        import projet
        p = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else projet.find()
        if not p or not (p / "PROJET.md").exists(): print("Aucun projet : /video-new"); sys.exit(1)
        i = suite(p)
        if i == len(ETAPES): print(f"{p.name} : tout est fait")
        else:
            e, c, q, s, o, f = ETAPES[i]
            print(f"{p.name} : étape {i + 1} sur {len(ETAPES)}, {e}\n  commande : {c}\n  qui : {q}\n  skills : {s}\n  sortie : {o}\n  feu vert : {f}")
    else: print(tableau() + "\n\nÀ tout moment : " + " · ".join(f"`{k}` {v}" for k, v in AUTRES.items()))
