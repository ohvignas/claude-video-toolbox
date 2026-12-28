#!/usr/bin/env python3
"""Rythme d'un film : où il ne se passe rien, où il se passe trop, quels passages regarder.

  tempo.py brouillon.mp4 [autre.mp4] [--out tempo.json] [--queue 1.2] [--fenetre 1.4]

Compare des images espacées de 200 ms, 10 fois par seconde, sur un aperçu de 192 px de large. Un pixel
compte s'il change de plus de 16 niveaux sur un canal. Mesure la part de l'image qui change (`zone`),
celle du centre (`centre`) et celle des bords (`bords`).
Sortie : creux (passages calmes d'au moins 0,9 s), 3 fenêtres à regarder (les plus calmes, non
superposées) et la fenêtre la plus active à comparer. Un chiffre dit où regarder, pas si un plan est bon :
un travelling lent peut afficher une grande zone partout. `--queue` exclut la tenue finale (marque).
Adapté de tempo.py de Cinetic (Leon Lin, MIT). Demande ffmpeg, ffprobe, numpy (`scripts/run tempo.py`).
"""
import argparse, json, math, pathlib, subprocess, sys
import numpy as np

SEUIL_PIXEL = 16
CALME_ZONE, CALME_CENTRE, CALME_PLEIN = .035, .085, .065
MIN_CREUX = 9        # échantillons (0,9 s)


def mesurer(un, deux):
    """(zone, centre, bords) : part des pixels qui changent entre deux images RGB uint8."""
    change = np.max(np.abs(un.astype(np.int16) - deux.astype(np.int16)), axis=-1) > SEUIL_PIXEL
    h, w = change.shape
    dedans = change[h // 4:h - h // 4, w // 4:w - w // 4]
    bords = (change.sum() - dedans.sum()) / max(1, change.size - dedans.size)
    return [round(float(x), 5) for x in (change.mean(), dedans.mean(), bords)]


def lignes(images, pas=0.1):
    """images : liste d'images RGB à 10 par seconde ; une ligne par image à partir de la 3ᵉ (écart de 200 ms)."""
    out = []
    for i in range(2, len(images)):
        zone, centre, bords = mesurer(images[i - 2], images[i])
        out.append(dict(t=round(i * pas, 1), zone=zone, centre=centre, bords=bords))
    return out


def resume(rows, duree, queue=1.2, fenetre=1.4):
    if not (math.isfinite(duree) and duree > 0 and 0 <= queue < duree and .4 <= fenetre <= 30):
        raise ValueError("Il faut 0 <= queue < durée et une fenêtre de 0,4 à 30 s.")
    corps = [r for r in rows if r["t"] < duree - queue - 1e-8]
    if not corps:
        raise ValueError("Pas assez d'images après retrait de la queue.")
    zone = np.array([r["zone"] for r in corps]); centre = np.array([r["centre"] for r in corps])
    bords = np.array([r["bords"] for r in corps]); n = len(zone)

    def passage(lo, hi):
        return dict(debut=round(corps[lo]["t"] - .2, 1), fin=corps[hi - 1]["t"],
                    zone_moyenne=round(float(zone[lo:hi].mean()), 5), zone_max=round(float(zone[lo:hi].max()), 5))

    calme = (zone < CALME_ZONE) & (centre < CALME_CENTRE)
    if n > 2:   # un seul creux isolé dans un passage calme ne le coupe pas
        calme[1:-1] |= calme[:-2] & calme[2:] & (zone[1:-1] < CALME_PLEIN)
    bornes = np.flatnonzero(np.diff(np.r_[False, calme, False]))
    creux = [passage(a, b) for a, b in sorted(bornes.reshape(-1, 2), key=lambda x: x[0] - x[1]) if b - a >= MIN_CREUX]
    largeur = min(n, max(1, round(10 * fenetre) - 1))
    cout = np.convolve(.72 * zone + .28 * centre, np.ones(largeur) / largeur, "valid")
    choix = []
    for j in np.argsort(cout, kind="stable"):
        if all(abs(j - k) >= largeur + 1 for k in choix):
            choix.append(j)
        if len(choix) == 3:
            break
    fort = int(cout.argmax())
    med = lambda x: round(float(np.median(x)), 5)
    return dict(corps_s=round(duree - queue, 3), queue_ignoree=queue, zone_mediane=med(zone), centre_median=med(centre),
                bords_median=med(bords), part_localisee=round(float(np.mean(zone < .01)), 5),
                part_large=round(float(np.mean(zone >= .08)), 5), creux=creux,
                a_regarder=[passage(i, i + largeur) for i in choix], le_plus_actif=passage(fort, fort + largeur))


def lire(film, largeur=192):
    sonde = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:format=duration",
                            "-of", "json", str(film)], capture_output=True, text=True, check=True).stdout
    j = json.loads(sonde); w, h = j["streams"][0]["width"], j["streams"][0]["height"]
    duree = float(j["format"]["duration"])
    lw = largeur; lh = max(2, round(h * largeur / w / 2) * 2)
    brut = subprocess.run(["ffmpeg", "-v", "error", "-i", str(film), "-vf", f"fps=10,scale={lw}:{lh}", "-pix_fmt", "rgb24", "-f", "rawvideo", "-"],
                          capture_output=True, check=True).stdout
    taille = lw * lh * 3
    imgs = [np.frombuffer(brut[i:i + taille], np.uint8).reshape(lh, lw, 3) for i in range(0, len(brut) - taille + 1, taille)]
    return imgs, duree


def analyser(film, queue=1.2, fenetre=1.4):
    imgs, duree = lire(film)
    rows = lignes(imgs)
    return dict(fichier=pathlib.Path(film).name, duree_s=round(duree, 3), **resume(rows, duree, queue, fenetre), echantillons=rows)


def main(argv):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("films", nargs="+"); ap.add_argument("--out"); ap.add_argument("--queue", type=float, default=1.2)
    ap.add_argument("--fenetre", type=float, default=1.4)
    a = ap.parse_args(argv)
    res = []
    for f in a.films:
        r = analyser(f, a.queue, a.fenetre); res.append(r)
        print(f"{r['fichier']}  {r['duree_s']:.2f} s  (dernières {a.queue:g} s exclues)")
        print(f"  zone médiane {r['zone_mediane']:.1%}  sous 1 % dans {r['part_localisee']:.1%} des mesures  ≥ 8 % dans {r['part_large']:.1%}")
        for nom, lst in (("creux", r["creux"][:3]), ("à voir", r["a_regarder"][:2]), ("actif", [r["le_plus_actif"]])):
            for p in lst:
                print(f"  {nom:<7}{p['debut']:5.1f}-{p['fin']:5.1f} s   moyenne {p['zone_moyenne']:.1%}")
    if a.out:
        pathlib.Path(a.out).write_text(json.dumps(res, indent=1, ensure_ascii=False), encoding="utf-8")
    print("Regarder les passages signalés, muets, à côté du plus actif. Un creux gardé exprès (une lecture, un souffle) n'est pas un défaut.")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
