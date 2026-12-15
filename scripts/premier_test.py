#!/usr/bin/env python3
"""Premier projet test : une vidéo de 10 s à ton nom, gratuite, sans compte. Prouve que toute l'installation marche.

  premier_test.py "Nom ou marque" [--format 16:9|9:16]
Crée le projet « premier-test », pose 3 presets de library/ avec le style `defaut`, vérifie, rend et range
la vidéo dans 5-exports/premier-test.mp4. S'arrête avec le message de l'outil en cause si une étape échoue.
"""
import argparse, html, os, pathlib, re, shutil, subprocess, sys
HERE = pathlib.Path(__file__).resolve().parent
LIB = HERE.parent / "library"
sys.path.insert(0, str(HERE))


def composition(nom, fmt="16:9"):
    """Le modèle de la bibliothèque, sans la 3D, avec 3 plans : accroche, promesse, signature."""
    n = html.escape(" ".join(nom.replace("*", "").split())[:40], quote=True)
    s = (LIB / "composition.template.html").read_text(encoding="utf-8")
    s = re.sub(r"<!-- Modèle de composition.*?-->\n", "", s, count=1, flags=re.S)
    s = re.sub(r"<!-- Three\.js.*?-->\n<script type=\"importmap\">.*?</script>\n", "", s, count=1, flags=re.S)
    s = re.sub(r"// ── 3D.*?// ── fin 3D\n", "", s, count=1, flags=re.S)
    def plan(i, deb, dur, piste, attrs):
        return (f'  <div id="{i}" class="clip scene" data-start="{deb}" data-duration="{dur}" data-track-index="{piste}" '
                f'data-track-kind="graphics"><div class="ref" {attrs}></div></div>\n')
    plans = (plan("fond", 0, 10, 0, 'data-preset="fond-aurore"')
             + plan("accroche", 0, 3, 1, 'data-preset="mot-par-mot" data-texte="Ma première vidéo avec *Claude*"')
             + plan("promesse", 3, 3.5, 1, 'data-preset="carte-progression" data-label="Montage" data-nombre="10" data-unite="secondes" '
                    'data-debut="Idée" data-fin="Vidéo" data-phrase="et c\'est *prêt*."')
             + plan("signature", 6.5, 3.5, 1, f'data-preset="titre-faisceau" data-intro="Bienvenue" data-titre="*{n}*"'))
    a = s.index(">", s.index('<div id="main"')) + 1
    b = s.index("</div>\n\n<script src=\"assets/motion-lib.js\">")
    s = s[:a].replace('data-duration="12"', 'data-duration="10"') + "\n" + plans + s[b:]
    if fmt == "9:16":
        s = (s.replace("width=1920, height=1080", "width=1080, height=1920").replace("width:1920px;height:1080px", "width:1080px;height:1920px")
             .replace('data-width="1920" data-height="1080"', 'data-width="1080" data-height="1920"').replace("width:480px;height:270px", "width:270px;height:480px"))
    return s


def lancer(etape, cmd, **kw):
    print(f"{etape}...", flush=True)
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace", **kw)
    if r.returncode:
        sys.exit(f"Échec : {etape}\n{(r.stdout + r.stderr)[-2500:]}")
    return r


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("nom"); ap.add_argument("--format", default="16:9", choices=["16:9", "9:16"])
    a = ap.parse_args()
    import projet
    avant = set(projet.root().glob("*premier-test*")) if projet.root().exists() else set()
    lancer("1/4 dossier projet", [sys.executable, str(HERE / "projet.py"), "new", "premier-test", "--format", a.format, "--type", "creation", "--style", "defaut"])
    tous = [p for p in projet.root().glob("*premier-test*") if p.is_dir()]
    nouveaux = [p for p in tous if p not in avant]
    if not nouveaux:
        sys.exit(f"Échec : le projet existe déjà ({tous[0] if tous else projet.root()}). Renomme-le, puis relance.")
    p = nouveaux[0]; m = p / "3-montage"
    shutil.copytree(LIB / "assets", m / "assets", dirs_exist_ok=True)
    for f in (LIB / "dist" / "motion-lib.js", LIB / "motion.css"):
        shutil.copy2(f, m / "assets" / f.name)
    (m / "index.html").write_text(composition(a.nom, a.format), encoding="utf-8")
    bash = shutil.which("bash") or "bash"
    lancer("2/4 contrôle", [bash, str(HERE / "hf"), "check"], cwd=m)
    out = p / "5-exports" / "premier-test.mp4"
    lancer("3/4 rendu (1 à 3 min)", [bash, str(HERE / "hf"), "render", "-o", str(out), "--workers", "1"], cwd=m)
    d = lancer("4/4 vérification", ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(out)]).stdout.strip()
    if not 9.5 <= float(d) <= 10.5:
        sys.exit(f"Échec : la vidéo dure {d} s au lieu de 10 s ({out})")
    print(f"OK : {out}\nModifier le texte ou les plans : {m / 'index.html'}")


if __name__ == "__main__":
    main()
