#!/usr/bin/env python3
"""Dossier projet video-toolbox : un dossier par vidéo, toujours la même structure.

  projet.py new "Pub café 20 s" [--format 16:9] [--type creation|montage|generation] [--style cafe-lumiere]
  projet.py current [chemin]   -> dossier du projet courant (remonte jusqu'à PROJET.md, sinon le dernier créé)
  projet.py list               -> projets récents
  projet.py root               -> dossier qui contient tous les projets

Bibliothèque standard seulement (marche avant même l'installation).
"""
import datetime, os, pathlib, re, sys, unicodedata

VT = pathlib.Path(os.environ.get("VIDEO_TOOLBOX_HOME", pathlib.Path.home() / ".video-toolbox"))
TPL = pathlib.Path(__file__).resolve().parent.parent / "templates" / "projet"
DIRS = {
    "1-sources": "Fichiers fournis : rushes, sons, images, logos. Jamais modifiés.",
    "2-generes": "Tout ce qui est généré : voix, musique, plans IA, images. log.jsonl = prompt, modèle, coût.",
    "3-montage": "Le montage : projet HyperFrames, timing.json (horloge), edl.json, shotlist.json.",
    "4-controle": "Contrôle qualité : rapports chiffrés, planches, graphes de mouvement.",
    "5-exports": "Fichiers finaux, un par plateforme.",
    "6-publication": "Titres, descriptions, liens publiés.",
}


def root():
    env = os.environ.get("VIDEO_TOOLBOX_PROJECTS")
    if env:
        return pathlib.Path(env).expanduser()
    mem = VT / "MEMORY.md"
    if mem.exists():
        m = re.search(r"^dossier_projets:\s*(\S.*)$", mem.read_text(encoding="utf-8"), re.M)
        if m and m.group(1).strip() not in ("", "-", "défaut"):
            return pathlib.Path(m.group(1).strip()).expanduser()
    home = pathlib.Path.home()
    base = home / "Movies" if (home / "Movies").exists() else home / "Videos"
    return base / "Projets video"


def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:48] or "video"


def find(start=None, fallback=True):
    p = pathlib.Path(start or os.getcwd()).resolve()
    if p.is_file():
        p = p.parent
    for d in [p, *p.parents]:
        if (d / "PROJET.md").exists():
            return d
    if not fallback:
        return None
    idx = VT / "projects" / "index.md"
    if idx.exists():
        for line in reversed(idx.read_text(encoding="utf-8").splitlines()):
            m = re.search(r"\| (/.+?) \|", line) or re.search(r"\| ([A-Za-z]:\\.+?) \|", line)
            if m and pathlib.Path(m.group(1), "PROJET.md").exists():
                return pathlib.Path(m.group(1))
    return None


def outdir(sub, near=None):
    """Sous-dossier du projet qui contient `near` (ou le dossier courant) ; sinon le dossier courant."""
    r = find(near, fallback=False) or find(None, fallback=False)
    d = (r / sub) if r else pathlib.Path(os.getcwd())
    d.mkdir(parents=True, exist_ok=True)
    return d


def new(name, fmt="16:9", kind="creation"):
    today = datetime.date.today().isoformat()
    d = root() / f"{today}-{slug(name)}"
    n = 2
    while d.exists():
        d = root() / f"{today}-{slug(name)}-{n}"; n += 1
    d.mkdir(parents=True)
    for sub, why in DIRS.items():
        (d / sub).mkdir()
        if sub != "3-montage":  # hyperframes init exige un dossier vide
            (d / sub / "LISEZMOI.txt").write_text(why + "\n", encoding="utf-8")
    vals = {"{{NOM}}": name, "{{DATE}}": today, "{{FORMAT}}": fmt, "{{TYPE}}": kind, "{{SLUG}}": slug(name)}
    for t in TPL.glob("*.md"):
        txt = t.read_text(encoding="utf-8")
        for k, v in vals.items():
            txt = txt.replace(k, v)
        (d / t.name).write_text(txt, encoding="utf-8")
    (VT / "projects").mkdir(parents=True, exist_ok=True)
    idx = VT / "projects" / "index.md"
    if not idx.exists():
        idx.write_text("# Projets\n\n| date | nom | dossier | type |\n|---|---|---|---|\n", encoding="utf-8")
    with idx.open("a", encoding="utf-8") as f:
        f.write(f"| {today} | {name} | {d} | {kind} |\n")
    init_montage(d, fmt)
    return d


def init_montage(d, fmt):
    """Crée le projet HyperFrames dans 3-montage (si node/npx présents)."""
    import shutil, subprocess
    m = d / "3-montage"
    if (m / "index.html").exists() or not shutil.which("npx"):
        return False
    res = {"16:9": "landscape", "9:16": "portrait", "1:1": "square"}.get(fmt, "landscape")
    if any(m.iterdir()):
        return False
    m.rmdir()
    env = dict(os.environ, HYPERFRAMES_NO_TELEMETRY="1", DO_NOT_TRACK="1")
    try:
        r = subprocess.run([str(pathlib.Path(__file__).with_name("hf")), "init", "3-montage", "--non-interactive",
                            "--skip-skills", f"--resolution={res}"], cwd=d, env=env,
                           capture_output=True, text=True, timeout=300)
        ok = r.returncode == 0 and (m / "index.html").exists()
    except Exception:
        ok = False
    m.mkdir(exist_ok=True)
    if not ok:
        print("note: HyperFrames pas initialisé ; lancer dans le projet : scripts/hf init 3-montage --non-interactive", file=sys.stderr)
    return ok


if __name__ == "__main__":
    a = sys.argv[1:]
    cmd = a[0] if a else "current"
    if cmd == "new":
        import argparse
        ap = argparse.ArgumentParser(); ap.add_argument("cmd"); ap.add_argument("name")
        ap.add_argument("--format", default="16:9"); ap.add_argument("--type", default="creation")
        ap.add_argument("--style", default=None, help="style guide à appliquer (style.py list)")
        o = ap.parse_args(a); d = new(o.name, o.format, o.type); print(d)
        if o.style:
            import style; style.apply(o.style, d); print(f"style : {o.style}")
        else:
            print("ATTENTION : aucun style lié. Choisis-en un (style.py list) ou crée-le (/video-style), puis style.py apply <style>")
    elif cmd == "current":
        p = find(a[1] if len(a) > 1 else None)
        print(p if p else "aucun projet : projet.py new \"nom\""); sys.exit(0 if p else 1)
    elif cmd == "list":
        idx = VT / "projects" / "index.md"
        print(idx.read_text(encoding="utf-8") if idx.exists() else "aucun projet")
    elif cmd == "out":  # projet.py out 5-exports [fichier]
        print(outdir(a[1], a[2] if len(a) > 2 else None))
    elif cmd == "root":
        print(root())
    else:
        print(__doc__); sys.exit(1)
