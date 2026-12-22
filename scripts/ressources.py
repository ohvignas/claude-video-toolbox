#!/usr/bin/env python3
"""Les ressources livrées avec une vidéo de formation : sous-titres, transcription, fiche à imprimer.

  ressources.py transcription <film.srt> "<titre>" <chapitres.json>   écrit transcription.html à côté des sous-titres copiés ; chapitres : [{"t": secondes, "titre": "…"}]
  ressources.py pdf <page.html> …                                     un PDF A4 par page, avec Chrome
  ressources.py verifier                                              liste ce qui manque avant de livrer
Dossier : 5-exports/ressources/ du projet (--projet <dossier>). La fiche (fiche.html) s'écrit à la main : l'essentiel, puis l'exercice à remplir. Bibliothèque standard seulement.
"""
import html, os, pathlib, re, shutil, subprocess, sys, tempfile

ATTENDU = {"sous-titres.srt": "sous-titres", "sous-titres.vtt": "sous-titres web", "transcription.pdf": "transcription", "fiche.pdf": "fiche à imprimer", "lecon.md": "texte de la leçon : objectif, essentiel, exercice"}
CSS = "@page{size:A4;margin:18mm}body{font:11pt/1.55 Poppins,Helvetica,Arial,sans-serif;color:#1b1424}h1{font-size:22pt;line-height:1.15;margin:0 0 8mm}h2{font-size:13pt;margin:7mm 0 1mm;break-after:avoid}p{margin:0}small{color:#6b6375;font-weight:400}"


def lire_srt(txt):
    """[(début en s, texte)] pour chaque sous-titre."""
    r = []
    for b in re.split(r"\n\s*\n", txt.replace("\r", "").strip()):
        l = b.split("\n"); i = next((k for k, x in enumerate(l) if "-->" in x), None)
        if i is None: continue
        h, m, s = re.split(":", l[i].split("-->")[0].strip().replace(",", ".")); r.append((int(h) * 3600 + int(m) * 60 + float(s), " ".join(l[i + 1:]).strip()))
    return r


def transcription(srt, titre, chapitres):
    lignes, ch = lire_srt(srt), sorted(chapitres, key=lambda c: c["t"])
    if not lignes or not ch: raise ValueError("sous-titres ou chapitres vides")
    if lignes[0][0] < ch[0]["t"]: raise ValueError("le premier chapitre commence après le premier mot")
    corps = ""
    for i, c in enumerate(ch):
        fin = ch[i + 1]["t"] if i + 1 < len(ch) else float("inf"); t = " ".join(x for d, x in lignes if c["t"] <= d < fin)
        t = re.sub(r" ([?!:;»])", "\u00a0\\1", html.escape(t, quote=False))   # pas de signe seul en début de ligne
        corps += f"<h2>{html.escape(c['titre'])} <small>{int(c['t']) // 60}:{int(c['t']) % 60:02d}</small></h2><p>{t}</p>\n"
    return f"<!DOCTYPE html><html lang=fr><meta charset=utf-8><title>{html.escape(titre)}</title><style>{CSS}</style><h1>{html.escape(titre)}</h1>\n{corps}</html>"


def chrome():
    c = [os.environ.get("CHROME_PATH", ""), "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", *(shutil.which(n) or "" for n in ("google-chrome", "chromium", "chrome", "msedge"))]
    return next((x for x in c if x and pathlib.Path(x).exists()), None)


def pdf(page):
    page = pathlib.Path(page).resolve(); out = page.with_suffix(".pdf"); c = chrome()
    if not c: raise OSError("Chrome introuvable (CHROME_PATH)")
    d = tempfile.mkdtemp(); tmp = pathlib.Path(d) / "p.pdf"
    try:
        p = subprocess.Popen([c, "--headless=new", f"--user-data-dir={d}/profil", "--no-first-run", "--no-pdf-header-footer", f"--print-to-pdf={tmp}", page.as_uri()], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        try: p.wait(40)
        except subprocess.TimeoutExpired: p.kill(); p.wait()   # Chrome écrit le PDF puis reste parfois ouvert
        if not tmp.exists() or b"%%EOF" not in tmp.read_bytes()[-64:]: raise OSError(f"PDF non créé : {page.name}")
        shutil.copyfile(tmp, out)
    finally: shutil.rmtree(d, ignore_errors=True)
    return out


def manquants(d): return [f"{n} ({q})" for n, q in ATTENDU.items() if not (pathlib.Path(d) / n).is_file() or not (pathlib.Path(d) / n).stat().st_size]


def main(a):
    import json
    from passages import projet_de
    p = None
    if "--projet" in a: i = a.index("--projet"); p = pathlib.Path(a[i + 1]); a = a[:i] + a[i + 2:]
    p = p or projet_de()
    if not a or a[0] not in ("transcription", "pdf", "verifier"): print(__doc__); return 2
    try:
        if a[0] == "pdf": print("\n".join(str(pdf(x)) for x in a[1:])); return 0
        if not p: print("projet introuvable (PROJET.md) : --projet <dossier>"); return 1
        d = pathlib.Path(p) / "5-exports/ressources"; d.mkdir(parents=True, exist_ok=True)
        if a[0] == "transcription":
            s = pathlib.Path(a[1]); page = transcription(s.read_text(encoding="utf-8"), a[2], json.loads(pathlib.Path(a[3]).read_text(encoding="utf-8")))
            (d / "transcription.html").write_text(page, encoding="utf-8"); shutil.copyfile(s, d / "sous-titres.srt")
            if s.with_suffix(".vtt").exists(): shutil.copyfile(s.with_suffix(".vtt"), d / "sous-titres.vtt")
            print(d / "transcription.html"); return 0
        m = manquants(d); print("Ressources complètes." if not m else "Il manque : " + ", ".join(m)); return bool(m)
    except IndexError: print(__doc__); return 2
    except (OSError, ValueError, KeyError) as x: print(f"REFUSÉ : {x}"); return 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
