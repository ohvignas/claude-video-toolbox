#!/usr/bin/env python3
"""Sons et musiques libres : choisir, récupérer avec la licence, caler sur le tempo, mesurer le mix.

  sons.py liste [--role clic|tic|touche|papier|impact|whoosh|declencheur]
  sons.py musique [--pour "dev tool"] [--ambiance calm] [--energie 1-5] [--bpm 90-130] [--cc0]
  sons.py prendre <id> [<id>…]          télécharge dans 2-generes/sons/, écrit credits.md et log.jsonl
  sons.py grille <bpm> [--fps 30] [--depart 0.0]   images par temps et par mesure, grille des temps
  sons.py mesure film.mp4 [--muet]      loudness, crête, ouverture calme, fin muette (--muet : film sans son voulu)

Catalogue : skills/sound-design/references/sons-libres.json (adapté de Cinetic, MIT : liens seulement,
jamais l'audio). Règles de placement et de niveau : skill `sound-design`.
Bibliothèque standard + ffmpeg. Jamais de clé.
"""
import argparse, json, math, pathlib, re, subprocess, sys, time, urllib.request

R = pathlib.Path(__file__).resolve().parent.parent
CAT = R / "skills" / "sound-design" / "references" / "sons-libres.json"
ROLES = {"clic": {"click.soft", "click.hard"}, "tic": {"tick"}, "touche": {"key", "typing"}, "papier": {"paper"},
         "impact": {"impact"}, "whoosh": {"whoosh.short"}, "declencheur": {"shutter"}}


def catalogue():
    return json.loads(CAT.read_text(encoding="utf-8"))


def telechargeable(s):
    return bool(s.get("file_url"))


def filtrer_sons(cat, role=None):
    out = cat["sons"]
    if role:
        voulus = ROLES.get(role, {role})
        out = [s for s in out if s["role"] in voulus]
    return out


def filtrer_musique(cat, pour=None, ambiance=None, energie=None, bpm=None, cc0=False):
    out = cat["musique"]
    if pour:
        out = [t for t in out if any(pour.lower() in g.lower() for g in t.get("good_for") or [])]
    if ambiance:
        out = [t for t in out if any(ambiance.lower() in m.lower() for m in t.get("mood") or [])]
    if energie:
        a, _, b = str(energie).partition("-")
        lo, hi = int(a), int(b or a)
        out = [t for t in out if lo <= (t.get("energy") or 0) <= hi]
    if bpm:
        a, _, b = str(bpm).partition("-")
        lo, hi = float(a), float(b or a)
        out = [t for t in out if t.get("bpm_measured") and lo <= t["bpm_measured"] <= hi]
    if cc0:
        out = [t for t in out if (t.get("credit") in (None, ""))]
    return out


def grille(bpm, fps=30.0, depart=0.0, mesures=4):
    """Images par temps et par mesure (4/4) et instants des premiers temps. Arrondi par temps, jamais cumulé."""
    if bpm <= 0 or fps <= 0:
        raise ValueError("bpm et fps doivent être positifs")
    par_temps = fps * 60.0 / bpm
    return {"bpm": bpm, "fps": fps, "images_par_temps": round(par_temps, 3), "images_par_mesure": round(4 * par_temps, 3),
            "temps_s": [round(depart + i * 60.0 / bpm, 4) for i in range(mesures * 4)],
            "images": [round((depart + i * 60.0 / bpm) * fps) for i in range(mesures * 4)]}


def ligne_credit(piste, licences):
    """Ligne de crédit : celle du catalogue si la licence l'exige, sinon la source et la licence."""
    l = licences.get(piste["licence"], {})
    if piste.get("credit"):
        return piste["credit"]
    return f"« {piste.get('title')} » : {l.get('name') or piste['licence']} ({piste.get('page') or piste.get('page_url')})"


def nom_fichier(item):
    ext = pathlib.Path(item["file_url"].split("?")[0]).suffix or ".wav"
    return f"{item['id']}{ext}"


def dossier_sortie():
    sys.path.insert(0, str(R / "scripts"))
    import projet
    return projet.outdir("2-generes") / "sons"


def telecharger(item, licences, dossier):
    if not telechargeable(item):
        return None, f"{item['id']} : pack à télécharger à la main ({item.get('page')}), licence {item['licence']}"
    dossier.mkdir(parents=True, exist_ok=True)
    dest = dossier / nom_fichier(item)
    if not dest.exists():
        req = urllib.request.Request(item["file_url"], headers={"User-Agent": "video-toolbox"})
        with urllib.request.urlopen(req, timeout=60) as r:
            dest.write_bytes(r.read())
    with open(dossier / "credits.md", "a", encoding="utf-8") as f:
        f.write(f"- `{dest.name}` : {ligne_credit(item, licences)} (licence : {licences.get(item['licence'], {}).get('name', item['licence'])})\n")
    with open(dossier.parent / "log.jsonl", "a", encoding="utf-8") as f:
        f.write(json.dumps({"date": time.strftime("%F %T"), "outil": "sons.py", "id": item["id"], "fichier": str(dest),
                            "licence": item["licence"], "cout": 0}, ensure_ascii=False) + "\n")
    return dest, None


def ffmpeg_niveaux(film, debut, duree):
    """Niveau moyen (dB) d'une fenêtre : volumedetect."""
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-ss", str(debut), "-t", str(duree), "-i", str(film),
                        "-vn", "-af", "volumedetect", "-f", "null", "-"], capture_output=True, text=True)
    m = re.search(r"mean_volume: (-?[\d.]+|-inf) dB", r.stderr)
    return None if not m or m.group(1) == "-inf" else float(m.group(1))


def duree(film):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(film)],
                       capture_output=True, text=True)
    return float(r.stdout.strip() or 0)


def mesure(film):
    d = duree(film)
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(film), "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"],
                       capture_output=True, text=True)
    lufs = re.findall(r"\bI:\s+(-?[\d.]+) LUFS", r.stderr)
    crete = re.findall(r"Peak:\s+(-?[\d.]+|-inf) dBFS", r.stderr)
    res = {"duree_s": round(d, 2), "lufs": float(lufs[-1]) if lufs else None, "crete_vraie_dbtp": float(crete[-1]) if crete and crete[-1] != "-inf" else None}
    moy = ffmpeg_niveaux(film, 0, d)
    fin = ffmpeg_niveaux(film, max(0, d - 0.5), 0.5)
    debut = ffmpeg_niveaux(film, 0, 1.0)
    res.update(niveau_moyen_db=moy, derniere_demi_seconde_db=fin, premiere_seconde_db=debut)
    return res, verdicts(res)


def verdicts(res):
    v = []
    if res["lufs"] is None:
        return [("son présent", False, "aucune piste audio mesurée (film muet voulu ? sinon le son s'est perdu au montage)")]
    v.append(("loudness −19 à −14 LUFS", -19.5 <= res["lufs"] <= -13.5, f"{res['lufs']:.1f} LUFS"))
    if res["crete_vraie_dbtp"] is not None:
        v.append(("crête vraie ≤ −1 dBTP", res["crete_vraie_dbtp"] <= -0.95, f"{res['crete_vraie_dbtp']:.1f} dBTP"))
    if res["niveau_moyen_db"] is not None and res["derniere_demi_seconde_db"] is not None:
        ecart = res["niveau_moyen_db"] - res["derniere_demi_seconde_db"]
        v.append(("fin : musique seule, plus basse que la moyenne (≥ 3 dB)", ecart >= 3, f"{ecart:.1f} dB sous la moyenne"))
    if res["niveau_moyen_db"] is not None and res["premiere_seconde_db"] is not None:
        ecart = res["niveau_moyen_db"] - res["premiere_seconde_db"]
        v.append(("ouverture calme (≥ 0 dB sous la moyenne)", ecart >= 0, f"{ecart:.1f} dB sous la moyenne"))
    return v


def main(argv):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest="cmd", required=True)
    a = sp.add_parser("liste"); a.add_argument("--role")
    m = sp.add_parser("musique"); m.add_argument("--pour"); m.add_argument("--ambiance"); m.add_argument("--energie"); m.add_argument("--bpm"); m.add_argument("--cc0", action="store_true")
    p = sp.add_parser("prendre"); p.add_argument("ids", nargs="+")
    g = sp.add_parser("grille"); g.add_argument("bpm", type=float); g.add_argument("--fps", type=float, default=30); g.add_argument("--depart", type=float, default=0.0)
    me = sp.add_parser("mesure"); me.add_argument("film"); me.add_argument("--muet", action="store_true")
    args = ap.parse_args(argv)
    cat = catalogue()
    if args.cmd == "liste":
        for s in filtrer_sons(cat, args.role):
            print(f"{s['id']:<34} {s['role']:<13} {s['dur_s'] or 0:>5.2f}s  avance {s['lead_ms'] or 0:>4.1f} ms  {cat['licences'][s['licence']]['name']:<10} {'' if telechargeable(s) else '(pack à la main)'}  {s['title']}")
        print(f"\n{len(cat['rejetes'])} sons rejetés (cloches, verre, pièces, risers, whooshs d'air…) : références, jamais à utiliser.")
    elif args.cmd == "musique":
        for t in filtrer_musique(cat, args.pour, args.ambiance, args.energie, args.bpm, args.cc0):
            cred = "CRÉDIT OBLIGATOIRE" if t.get("credit") else "sans crédit"
            print(f"{t['id']:<40} énergie {t['energy']}  {t.get('bpm_measured') or '?':>6} bpm  1er temps {t.get('first_beat_s')} s  {cred}  {t['title']} ({t['artist']})  {','.join(t.get('mood') or [])}")
        print("\nÉcouter avant de verrouiller : les ambiances sont déduites des étiquettes, pas de l'écoute.")
    elif args.cmd == "prendre":
        tous = {s["id"]: s for s in cat["sons"]} | {t["id"]: t for t in cat["musique"]}
        sortie = dossier_sortie()
        for i in args.ids:
            if i not in tous:
                print(f"{i} : inconnu (voir `sons.py liste` / `musique`)"); continue
            item = dict(tous[i]); item.setdefault("page", item.get("page_url"))
            dest, msg = telecharger(item, cat["licences"], sortie)
            print(f"OK {dest}" if dest else msg)
        print(f"Crédits : {sortie / 'credits.md'} (à mettre dans la description ou le générique).")
    elif args.cmd == "grille":
        g = grille(args.bpm, args.fps, args.depart)
        print(f"{g['bpm']:g} bpm à {g['fps']:g} i/s : {g['images_par_temps']} images par temps, {g['images_par_mesure']} par mesure")
        print("temps (s)  :", " ".join(f"{t:.2f}" for t in g["temps_s"][:8]), "…")
        print("images     :", " ".join(str(i) for i in g["images"][:8]), "…")
        print("Poser le coup principal sur le 1er temps d'une mesure ; kick 2-3 images après une coupe portée.")
    elif args.cmd == "mesure":
        res, vs = mesure(args.film)
        if args.muet and res["lufs"] is None:
            vs = [("film muet voulu", True, "aucune piste audio, comme prévu")]
        print(json.dumps(res, ensure_ascii=False))
        for nom, ok, val in vs:
            print(f"  {'PASS' if ok else 'ÉCHEC'}  {nom} : {val}")
        return 0 if all(ok for _, ok, _ in vs) else 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
