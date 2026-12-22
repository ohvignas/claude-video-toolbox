#!/usr/bin/env python3
"""Rendu HyperFrames par profil : les bons flags, un fichier vérifié, rangé dans le projet.

  rendu.py brouillon                       film entier, qualité draft, flou de mouvement coupé
  rendu.py plan --start 12 --end 15        seulement une plage (vérifier un plan)
  rendu.py final                           livraison MP4 (qualité delivery, keyframe toutes les 2 s)
  rendu.py master                          MOV ProRes 422 HQ (montage, archive)
  rendu.py overlay                         WebM VP9 avec alpha (incrustation)
  rendu.py alpha-mov                       MOV ProRes 4444 avec alpha
  rendu.py 4k                              supersampling 4K, même mise en page
  rendu.py gif                             GIF en boucle
  rendu.py batch lignes.json               une vidéo par ligne de variables (colonne "name" = nom du fichier ;
                                           manifest.json écrit à côté des vidéos)
Options : --composition c.html  --out f  --fps 60  --net (PNG + 4:4:4, master très net)
          --sans-prevol (rendre malgré les défauts trouvés ; à dire dans PROJET.md)
          --sans-passages (rendre le film entier malgré des plans à corriger, si l'utilisateur le demande)
          --docker (reproductible)  --gpu (encodage matériel)  --dry (affiche la commande)
          après `--` : flags passés tels quels à `hf render`.
À lancer depuis 3-montage/ (ou n'importe où dans le projet). Les flags que la CLI installée
ne connaît pas sont retirés avec un avertissement (aide de `hf render --help` en cache).
Écrit une ligne dans 4-controle/rendus.jsonl : profil, durée de rendu, fichier, contrôles.
"""
import datetime, json, os, pathlib, re, shutil, subprocess, sys, time

R = pathlib.Path(__file__).resolve().parent
HF = R / "hf"
VT = pathlib.Path(os.environ.get("VIDEO_TOOLBOX_HOME", pathlib.Path.home() / ".video-toolbox"))

PROFILS = {
    "brouillon": {"fmt": "mp4", "args": ["--quality", "draft", "--page-motion-blur", "off"]},
    "plan":      {"fmt": "mp4", "args": ["--quality", "draft"]},
    "final":     {"fmt": "mp4", "args": ["--quality", "delivery", "--keyframe-interval", "2"]},
    "master":    {"fmt": "mov", "args": ["--format", "mov", "--prores-profile", "hq"]},
    "overlay":   {"fmt": "webm", "args": ["--format", "webm", "--quality", "delivery"]},
    "alpha-mov": {"fmt": "mov", "args": ["--format", "mov", "--prores-profile", "4444"]},
    "4k":        {"fmt": "mp4", "args": ["--quality", "delivery", "--resolution", "4k", "--keyframe-interval", "2"]},
    "gif":       {"fmt": "gif", "args": ["--format", "gif", "--gif-loop", "0"]},
    "batch":     {"fmt": "mp4", "args": ["--quality", "delivery"]},
}
# flags dont la valeur suit (pour retirer la paire si la CLI ne les connaît pas)
AVEC_VALEUR = {"--quality", "--page-motion-blur", "--keyframe-interval", "--format", "--prores-profile",
               "--resolution", "--gif-loop", "--start", "--end", "--composition", "--fps", "--output",
               "--video-frame-format", "--chroma-subsampling", "--batch", "--workers", "--variables-file"}


def flags_connus(texte):
    """Ensemble des --flags cités dans une aide de CLI (y compris --no-x)."""
    return set(re.findall(r"(?<![\w-])(--[a-z0-9][a-z0-9-]*)", texte))


def filtrer(args, connus):
    """Retire les flags inconnus (et leur valeur). Renvoie (args gardés, flags retirés)."""
    if not connus:
        return list(args), []
    out, retires, i = [], [], 0
    while i < len(args):
        a = args[i]
        if a.startswith("--") and a not in connus:
            retires.append(a)
            i += 2 if a in AVEC_VALEUR and i + 1 < len(args) else 1
            continue
        out.append(a); i += 1
    return out, retires


def construire(profil, o):
    """Liste d'arguments pour `hf render` (sans filtrage)."""
    p = PROFILS[profil]
    a = list(p["args"])
    if o.get("net"):
        a += ["--video-frame-format", "png"]
        if p["fmt"] == "mp4" and not o.get("gpu"):
            a += ["--chroma-subsampling", "444"]
    if o.get("start") is not None: a += ["--start", str(o["start"])]
    if o.get("end") is not None: a += ["--end", str(o["end"])]
    if o.get("composition"): a += ["--composition", o["composition"]]
    if o.get("fps"): a += ["--fps", str(o["fps"])]
    if o.get("docker"): a += ["--docker"]
    if o.get("gpu") and p["fmt"] in ("mp4", "mov"): a += ["--gpu"]
    if profil == "batch": a += ["--batch", o["lignes"], "--output", o["out"], "--strict-variables"]
    else: a += ["--output", o["out"]]
    return a + list(o.get("extra", []))


def montage_dir(cwd=None):
    """3-montage/ du projet courant, ou le dossier courant s'il contient index.html."""
    c = pathlib.Path(cwd or os.getcwd()).resolve()
    if (c / "index.html").exists():
        return c
    for d in [c, *c.parents]:
        if (d / "PROJET.md").exists() and (d / "3-montage" / "index.html").exists():
            return d / "3-montage"
    return c


def projet_de(d):
    for x in [d, *d.parents]:
        if (x / "PROJET.md").exists():
            return x
    return None


def images_attendues(duree, fps):
    return round(duree * fps)


def sonde(f):
    """Durée, taille, cadence et nombre d'images d'une vidéo (ffprobe)."""
    try:
        j = json.loads(subprocess.run(
            ["ffprobe", "-v", "error", "-select_streams", "v:0", "-count_packets", "-show_entries",
             "stream=width,height,r_frame_rate,nb_read_packets,codec_name,pix_fmt:format=duration:stream_tags=ALPHA_MODE",
             "-of", "json", str(f)], capture_output=True, text=True, timeout=300).stdout or "{}")
    except Exception:
        return {}
    s = (j.get("streams") or [{}])[0]
    n, d = (s.get("r_frame_rate") or "0/1").split("/")
    fps = float(n) / float(d or 1) if float(d or 1) else 0
    return {"largeur": s.get("width"), "hauteur": s.get("height"), "fps": round(fps, 3), "codec": s.get("codec_name"),
            "pix_fmt": s.get("pix_fmt"), "images": int(s.get("nb_read_packets") or 0),
            "duree": float((j.get("format") or {}).get("duration") or 0),
            "alpha": (s.get("tags") or {}).get("ALPHA_MODE") == "1"}


def controles(f, profil, info):
    c = []
    taille = f.stat().st_size if f.exists() else 0
    c.append(("fichier non vide", taille > 0, f"{taille / 1e6:.2f} Mo"))
    if profil == "gif" or not info:
        return c
    c.append(("durée > 0", info["duree"] > 0, f"{info['duree']:.3f} s"))
    if info["images"] and info["fps"] and profil not in ("overlay",):
        att = images_attendues(info["duree"], info["fps"])
        c.append(("images = durée × fps (±1)", abs(info["images"] - att) <= 1, f"{info['images']} / {att}"))
    if profil == "overlay":
        c.append(("alpha WebM (ALPHA_MODE=1)", info["alpha"], str(info["alpha"])))
    return c


def aide_render():
    """Texte de `hf render --help`, en cache par version (la CLI met parfois 1 min à démarrer)."""
    cache = VT / "cache"; cache.mkdir(parents=True, exist_ok=True)
    try:
        v = subprocess.run([str(HF), "--version"], capture_output=True, text=True, timeout=180).stdout.strip().splitlines()[-1]
    except Exception:
        return ""
    f = cache / f"hf-render-help-{re.sub(r'[^0-9A-Za-z.]', '', v)}.txt"
    if f.exists():
        return f.read_text(encoding="utf-8")
    try:
        t = subprocess.run([str(HF), "render", "--help"], capture_output=True, text=True, timeout=180)
        txt = t.stdout + t.stderr
    except Exception:
        return ""
    if "--output" in txt:
        f.write_text(txt, encoding="utf-8")
    return txt


def prevol(d, o):
    """Film décrit par plans.json : plan et montage contrôlés avant un rendu long. Renvoie False si le rendu est refusé."""
    if not (d / "plans.json").exists() or o.get("composition") or o.get("sans-prevol"):
        return True
    from plans import verifier
    err, _ = verifier(json.loads((d / "plans.json").read_text(encoding="utf-8")), float("inf"))
    if err:
        print("plans.json refusé :\n  " + "\n  ".join(err)); return False
    r = subprocess.run(["node", str(R / "prevol.mjs"), str(d)]).returncode
    if r: print("Rendu refusé par le pré-vol." if r == 1 else "Pré-vol en panne : le réparer, ou --sans-prevol.")
    return r == 0


def main(argv):
    if not argv or argv[0] in ("-h", "--help") or argv[0] not in PROFILS:
        print(__doc__); return 0 if argv and argv[0] in ("-h", "--help") else 2
    profil, reste = argv[0], argv[1:]
    extra = []
    if "--" in reste:
        i = reste.index("--"); extra, reste = reste[i + 1:], reste[:i]
    o = {"extra": extra}
    it = iter(reste)
    for a in it:
        if a in ("--start", "--end", "--composition", "--out", "--fps"): o[a[2:]] = next(it)
        elif a in ("--net", "--docker", "--gpu", "--dry", "--sans-prevol", "--sans-passages"): o[a[2:]] = True
        elif profil == "batch" and "lignes" not in o: o["lignes"] = str(pathlib.Path(a).resolve())
        else: print(f"argument inconnu : {a}"); return 2
    if profil == "plan" and (o.get("start") is None or o.get("end") is None):
        print("plan : --start et --end obligatoires (secondes)"); return 2
    if profil == "batch" and "lignes" not in o:
        print("batch : donner le fichier JSON des lignes de variables"); return 2

    md = montage_dir(); pr = projet_de(md)
    nom = (pr.name[11:] if pr and re.match(r"\d{4}-\d{2}-\d{2}-", pr.name) else (pr.name if pr else md.name)) or "video"
    entier = profil in ("brouillon", "final", "master", "4k") and not o.get("composition") and o.get("start") is None and o.get("end") is None
    if entier and not o.get("dry") and not o.get("sans-passages"):
        import passages
        non = passages.refus_rendu(pr, complet=profil in ("brouillon", "final"))
        if non: print(f"Rendu refusé : {non}"); return 1
    rendus = md / "renders"
    if not o.get("dry"): rendus.mkdir(exist_ok=True)
    date = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
    suffixe = f"_{o['start']}-{o['end']}s" if profil == "plan" else ""
    if "out" in o: o["out"] = str(pathlib.Path(o["out"]).resolve())
    elif profil == "batch": o["out"] = str(rendus / f"batch_{date}" / "{name}.mp4")   # {name} = colonne name de chaque ligne
    else: o["out"] = str(rendus / f"{nom}_{profil}{suffixe}_{date}.{PROFILS[profil]['fmt']}")

    args = construire(profil, o)
    aide = "" if o.get("dry") else aide_render()
    args, retires = filtrer(args, flags_connus(aide))
    if profil == "plan" and "--start" in retires:
        print("plan : la CLI HyperFrames installée ne sait pas rendre une plage (--start/--end). "
              "Mettre à jour (/video-update) ou vérifier le plan avec `scripts/hf snapshot --range DEBUT,FIN --frames 8`.", file=sys.stderr)
        return 2
    for r in retires:
        print(f"avertissement : la CLI HyperFrames installée ne connaît pas {r} (retiré ; /video-update pour la mettre à jour)", file=sys.stderr)
    cmd = [str(HF), "render", *args]
    print("$ " + " ".join(cmd[1:]).replace(str(HF), "hf"), file=sys.stderr)
    if o.get("dry"):
        return 0
    if profil in ("final", "master", "4k") and not prevol(md, o):
        return 1
    t0 = time.time()
    rc = subprocess.run(cmd, cwd=md).returncode
    dt = round(time.time() - t0, 1)
    res = {"date": date, "profil": profil, "code": rc, "secondes_de_rendu": dt, "args": args}
    ok = rc == 0
    if profil != "batch" and rc == 0:
        f = pathlib.Path(o["out"])
        info = sonde(f) if f.exists() else {}
        cs = controles(f, profil, info)
        res.update({"fichier": str(f), "sonde": info, "controles": [{"nom": n, "ok": b, "valeur": v} for n, b, v in cs]})
        print(f"\nRendu {profil} en {dt} s → {f}")
        for n, b, v in cs:
            print(f"  {'PASS' if b else 'ÉCHEC'}  {n} : {v}")
        if info.get("duree") and dt:
            print(f"  vitesse : {dt / info['duree']:.1f} s de rendu par seconde de film (attente du verrou de rendu comprise)")
        ok = all(b for _, b, _ in cs)
        if ok and entier and profil == "final":
            import passages; passages.marquer_rendu(pr)
    if pr:
        ctl = pr / "4-controle"; ctl.mkdir(exist_ok=True)
        with open(ctl / "rendus.jsonl", "a", encoding="utf-8") as fh:
            fh.write(json.dumps(res, ensure_ascii=False) + "\n")
    if rc != 0:
        print("\nRendu raté : `scripts/hf doctor --json` (renderReady), `scripts/hf lint`, `scripts/hf check --json`, "
              "puis relancer avec `-- --debug`. Tableau des erreurs : skills/render-export/references/hyperframes-rendu.md §6.", file=sys.stderr)
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
