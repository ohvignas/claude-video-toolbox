#!/usr/bin/env python3
"""Plan de réalisation : dit quelle technique utiliser pour chaque plan, puis refuse les défauts connus avant tout montage.

  plans.py outils                              ce que cet ordinateur sait faire (détourage, 3D, navigateur…)
  plans.py choisir                             tableau intention -> techniques, dans l'ordre de préférence
  plans.py verifier plans.json [--budget 2]    code 1 s'il reste une erreur ; format : skills/direction-premium/SKILL.md
Bibliothèque standard seulement.
"""
import argparse, importlib.util, json, pathlib, platform, re, shutil, sys

# Ce que le plan doit montrer -> types autorisés, le meilleur d'abord. Un autre type demande une « raison ».
CHOIX = {
    "personne":  (["video", "image"], "plan filmé généré, titre géant derrière la personne détourée"),
    "lieu":      (["video", "image"], "plan filmé généré, ou image en relief 2,5D"),
    "epoque":    (["video", "image"], "plan filmé d'époque, la date en titre géant dans la scène"),
    "geste":     (["video"], "plan filmé en gros plan, un seul geste, un accent de couleur dans la scène"),
    "objet":     (["3d", "video", "image"], "scène 3D pré-rendue, caméra autour de l'objet"),
    "mecanisme": (["3d", "video"], "scène 3D : on voit la cause puis l'effet, sur le mot"),
    "donnee":    (["2d", "3d"], "chiffre géant qui défile, courbe ou barres qui se dessinent"),
    "logiciel":  (["capture", "2d"], "vraie capture, zoom sur l'endroit cité, curseur"),
    "schema":    (["2d", "3d"], "éléments qui se relient dans l'ordre où la voix les cite"),
    "idee":      (["video", "image", "3d"], "métaphore filmée ou objet symbole, jamais un texte seul"),
    "consigne":  (["2d", "video"], "typographie cinétique : une phrase, un mot en accent"),
    "marque":    (["2d", "3d"], "logo animé du style, appel à l'action tenu 1,5 s"),
}
TYPES = {"video", "image", "3d", "2d", "capture"}
GESTES = {"coupe", "file", "plonge", "recule", "volet", "match", "fondu-noir", "fin"}
TECHNIQUES = {"titre-derriere", "relief", "camera-3d", "zoom-capture", "compteur", "trace", "match", "typo-cinetique", "accent-dans-la-scene",
              "personnage-detoure", "calques", "articule"}


def outils():
    navigateur = pathlib.Path.home() / ".cache/hyperframes/chrome"
    mac = platform.system() == "Darwin" and shutil.which("swiftc")
    blender = shutil.which("blender") or pathlib.Path("/Applications/Blender.app").exists()
    rb = importlib.util.find_spec("rembg") is not None
    return [("montage, encodage (ffmpeg)", bool(shutil.which("ffmpeg")), "/video-start"),
            ("contrôle sans rendu et 3D Three.js", navigateur.exists(), "lancer une fois scripts/hf check"),
            ("détourage de personnes", bool(mac or rb), "pip install rembg"),
            ("détourage d'objets (rembg)", rb, "pip install rembg"),
            ("3D Blender", bool(blender), "facultatif : Three.js suffit pour la plupart des plans")]


def verifier(d, budget=2.0):
    err, plans, faits, premium = [], d["plans"], d.get("faits", {}), d.get("niveau", "premium") == "premium"
    note = lambda p, m: err.append(f"plan {p.get('id', '?')} : {m}")
    fin_prec, entrees, gestes, suite2d, dernier_heros, d2 = 0.0, [], [], 0, 0.0, 0.0
    for p in plans:
        deb, fin, ty, it = p["debut"], p["fin"], p.get("type"), p.get("intention")
        el, voix = sorted(p.get("elements", []), key=lambda e: e["t"]), p.get("voix", "")
        if abs(deb - fin_prec) > 0.02: note(p, f"trou ou chevauchement avec le plan précédent ({fin_prec} puis {deb})")
        fin_prec = fin
        if ty not in TYPES: note(p, f"type inconnu : {ty} (choix : {', '.join(sorted(TYPES))})")
        if it not in CHOIX: note(p, f"intention inconnue : {it} (choix : {', '.join(CHOIX)})")
        elif ty in TYPES and ty not in CHOIX[it][0] and not p.get("raison"):
            note(p, f"« {it} » se montre en {' ou '.join(CHOIX[it][0])}, pas en {ty} : {CHOIX[it][1]}")
        if p.get("premier_visible", 1e9) - deb > 0.3: note(p, "premier élément visible plus de 0,3 s après le début : écran vide")
        if p.get("surface", 0) < 0.4: note(p, "sujet sous 40 % du cadre")
        r = p.get("raccord") or {}
        if r.get("geste") not in GESTES: note(p, f"raccord vers la suite non décrit (geste : {', '.join(sorted(GESTES))})")
        elif r["geste"] not in ("coupe", "fin") and not r.get("pourquoi"): note(p, "raccord sans « pourquoi » : ce qui relie les deux images")
        gestes.append((r.get("geste"), p))
        if not p.get("sons"): note(p, "aucun son prévu")
        if ty in ("video", "image") and p.get("source") != "existant" and not p.get("prompt"): note(p, "plan généré sans prompt")
        for x in set(p.get("techniques", [])) - TECHNIQUES: note(p, f"technique inconnue : {x}")
        t, seuil = [deb] + [e["t"] for e in el] + [fin], 1.5 if ty in ("2d", "capture") else 4.0
        for x, y in zip(t, t[1:]):
            if y - x > seuil + 1e-6: note(p, f"rien de nouveau de {x:.2f} à {y:.2f} s (maximum {seuil} s)")
        for e in el:
            if not deb - 0.001 <= e["t"] < fin: note(p, f"« {e['mot']} » hors du plan")
            if e.get("px", 99) < 36: note(p, f"« {e['mot']} » à {e['px']} px, sous 36")
            if voix and not e.get("hors_voix") and e["mot"].lower() not in voix.lower(): note(p, f"« {e['mot']} » n'est pas dit par la voix (sinon « hors_voix »)")
            entrees.append((e.get("entree"), p))
            textes = re.findall(r"«\s*(.+?)\s*»", e.get("quoi", ""))
            besoin = min(0.5 + 0.2 * max((len(x.split()) for x in textes), default=0), 1.7)
            if textes and e.get("jusqua", fin) - e["t"] < besoin - 1e-6:
                note(p, f"« {textes[0]} » lisible {e.get('jusqua', fin) - e['t']:.2f} s, il faut {besoin:.1f} s : l'avancer, allonger le plan ou le garder sur le suivant (« jusqua »)")
        for n in re.findall(r"(?<![A-Za-z])(?:\d[\d\u202f\u00a0 ]*\d|\d)(?![A-Za-z\d])", voix):
            if n not in faits: note(p, f"« {n} » sans source dans faits")
        if premium:
            suite2d = suite2d + 1 if ty == "2d" else 0
            if suite2d == 3: note(p, "3 plans 2D de suite : effet diaporama")
            if ty == "2d": d2 += fin - deb
            if ty in ("video", "3d"): dernier_heros = fin
            elif fin - dernier_heros > 45: note(p, "plus de 45 s sans plan filmé ni 3D"); dernier_heros = fin
    revient = {}
    for p in plans:
        if p.get("personnage") and p.get("source") != "existant": revient.setdefault(p["personnage"], []).append(p)
    for nom, ps in revient.items():
        if len(ps) > 1 and not d.get("personnages", {}).get(nom, {}).get("reference"):
            note(ps[1], f"« {nom} » revient sans image de référence : le visage changera d'un plan à l'autre")
    for i in range(3, len(entrees)):
        if entrees[i][0] and len({entrees[k][0] for k in range(i - 3, i + 1)}) == 1: note(entrees[i][1], f"entrée « {entrees[i][0]} » 4 fois de suite")
    for i in range(2, len(gestes)):
        if gestes[i][0] != "coupe" and len({gestes[k][0] for k in range(i - 2, i + 1)}) == 1: note(gestes[i][1], f"raccord « {gestes[i][0]} » 3 fois de suite")
    if abs(fin_prec - d["fin"]) > 0.02: err.append(f"le dernier plan finit à {fin_prec}, la vidéo à {d['fin']}")
    if premium:
        tech = {x for p in plans for x in p.get("techniques", [])}
        if not any(p.get("type") in ("video", "3d") for p in plans): err.append("aucun plan héros (filmé ou 3D)")
        if d2 > 0.4 * d["fin"]: err.append(f"2D pendant {100 * d2 / d['fin']:.0f} % du film (maximum 40 %)")
        if d["fin"] > 60 and len(tech) < 4: err.append(f"seulement {len(tech)} techniques différentes, 4 au moins (choix : {', '.join(sorted(TECHNIQUES))})")
        if any(p.get("intention") in ("personne", "epoque") and p.get("type") == "video" for p in plans) and "titre-derriere" not in tech:
            err.append("aucun titre derrière la personne : la détourer (scripts/detourer.sh)")
    cout = sum(p.get("cout", 0) for p in plans)
    if cout > budget: err.append(f"coût {cout:.2f} $ au-dessus de {budget:.2f} $")
    return err, cout


def main(argv=None):
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("action", choices=["outils", "choisir", "verifier"]); a.add_argument("fichier", nargs="?")
    a.add_argument("--budget", type=float, default=2.0); a = a.parse_args(argv)
    if a.action == "outils":
        for nom, ok, aide in outils(): print(f"{'OUI' if ok else 'NON'}  {nom}" + ("" if ok else f"  ({aide})"))
        return 0
    if a.action == "choisir":
        for k, (ty, quoi) in CHOIX.items(): print(f"{k:<10} {' > '.join(ty):<22} {quoi}")
        return 0
    if not a.fichier: print("verifier : donner plans.json"); return 2
    d = json.loads(pathlib.Path(a.fichier).read_text(encoding="utf-8")); err, cout = verifier(d, a.budget)
    print("\n".join(err) or f"OK : {len(d['plans'])} plans, coût {cout:.2f} $")
    return 1 if err else 0


if __name__ == "__main__":
    sys.exit(main())
