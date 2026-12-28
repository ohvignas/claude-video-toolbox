#!/usr/bin/env python3
"""Contrôle d'un fichier vidéo livré : spécifications, cadence, synchro, images éclair.

  fichier_check.py film.mp4 [--fps 30] [--taille 1920x1080] [--secondes 30] [--web] [--json]

  - cadence : intervalles d'horodatage irréguliers (images doublées ou perdues, saccade)
  - nombre d'images = durée × fps (une bonne durée ne prouve pas que toutes les images sont là)
  - début de l'audio décalé de plus d'une image par rapport à la première image
  - image éclair : une image isolée très différente de ses voisines, dans le cadre entier ou dans une
    zone (une dalle qui clignote une image). Peut être voulu : à regarder, pas à supprimer d'office
  - --web : H.264, yuv420p, Rec.709, entrelacement progressif, AAC 48 kHz stéréo
Complète `motion-qa` (figés, couture, loudness). Demande ffmpeg, ffprobe, numpy.
Adapté de review.py de Cinetic (Leon Lin, MIT).
"""
import argparse, json, pathlib, subprocess, sys
import numpy as np

SPEC_WEB_VIDEO = {"codec_name": "h264", "pix_fmt": "yuv420p", "field_order": "progressive", "color_range": "tv",
                  "color_primaries": "bt709", "color_space": "bt709", "color_transfer": "bt709"}
SPEC_WEB_AUDIO = {"codec_name": "aac", "channels": 2, "sample_rate": "48000"}


def sonde(film):
    j = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(film)],
                                  capture_output=True, text=True, check=True).stdout)
    v = next((s for s in j["streams"] if s["codec_type"] == "video"), None)
    a = next((s for s in j["streams"] if s["codec_type"] == "audio"), None)
    return v, a, j["format"]


def fraction(txt):
    n, _, d = (txt or "0/1").partition("/")
    return float(n) / float(d or 1) if float(d or 1) else 0.0


def horodatages(film):
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "packet=pts_time", "-of", "json", str(film)],
                       capture_output=True, text=True, check=True).stdout
    # l'ordre des paquets peut différer de l'ordre de présentation (images B) : trier
    return sorted(float(p["pts_time"]) for p in json.loads(r)["packets"] if "pts_time" in p)


def irregularites(pts, fps, tolerance=0.15):
    """Indices i où l'intervalle pts[i]-pts[i-1] s'écarte de plus de `tolerance` image de 1/fps."""
    return [i for i in range(1, len(pts)) if abs((pts[i] - pts[i - 1]) * fps - 1) > tolerance]


def ecarts_spec(flux, spec, nom):
    return [f"{nom} {k} = {flux.get(k, 'non précisé')}, attendu {v}" for k, v in spec.items() if flux.get(k) != v]


def cellules(film, larg=96, haut=54):
    """Moyenne de luminosité par image et par cellule (grille 16×9) : tableau (images, 9, 16)."""
    brut = subprocess.run(["ffmpeg", "-v", "error", "-i", str(film), "-vf", f"scale={larg}:{haut}", "-pix_fmt", "gray", "-f", "rawvideo", "-"],
                          capture_output=True, check=True).stdout
    n = len(brut) // (larg * haut)
    img = np.frombuffer(brut[:n * larg * haut], np.uint8).reshape(n, haut, larg).astype(np.float32)
    return img.reshape(n, 9, haut // 9, 16, larg // 16).mean(axis=(2, 4))


def eclairs(grille, seuil=40, retour=12):
    """Images isolées qui ressortent : (index, ligne, colonne). Les voisines se ressemblent, le milieu non."""
    if len(grille) < 3:
        return []
    a, b, c = grille[:-2], grille[1:-1], grille[2:]
    ressort = (np.abs(b - a) > seuil) & (np.abs(b - c) > seuil) & (np.abs(a - c) < retour)
    out = []
    for i, y, x in zip(*np.nonzero(ressort)):
        out.append((int(i) + 1, int(y), int(x)))
    return out


def main(argv):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("film"); ap.add_argument("--fps", type=float); ap.add_argument("--taille"); ap.add_argument("--secondes", type=float)
    ap.add_argument("--web", action="store_true"); ap.add_argument("--json", action="store_true")
    a = ap.parse_args(argv)
    v, au, fmt = sonde(a.film)
    if not v:
        print("aucune piste vidéo"); return 2
    fps = a.fps or fraction(v.get("avg_frame_rate")) or fraction(v.get("r_frame_rate"))
    duree = float(fmt.get("duration") or 0)
    checks = []
    def ck(nom, ok, val): checks.append({"nom": nom, "ok": bool(ok), "valeur": val})
    ck("cadence constante", fraction(v.get("r_frame_rate")) == fraction(v.get("avg_frame_rate")), f"r={v.get('r_frame_rate')} avg={v.get('avg_frame_rate')}")
    if a.taille: ck(f"taille {a.taille}", f"{v['width']}x{v['height']}" == a.taille, f"{v['width']}x{v['height']}")
    if a.secondes: ck(f"durée {a.secondes:g} s (±0,1)", abs(duree - a.secondes) <= .1, f"{duree:.3f} s")
    pts = horodatages(a.film)
    bad = irregularites(pts, fps)
    ck("horodatage régulier", not bad, "ok" if not bad else f"{len(bad)} intervalles irréguliers, le 1ᵉʳ à {pts[bad[0]]:.3f} s")
    ck("images = durée × fps (±1)", abs(len(pts) - round(duree * fps)) <= 1, f"{len(pts)} / {round(duree * fps)}")
    if au:
        dec = float(au.get("start_time") or 0) - float(v.get("start_time") or 0)
        ck("audio calé sur la 1ʳᵉ image (±1 image)", abs(dec) <= 1.05 / fps, f"{1000 * dec:+.1f} ms")
    if a.web:
        manques = ecarts_spec(v, SPEC_WEB_VIDEO, "vidéo") + (ecarts_spec(au, SPEC_WEB_AUDIO, "audio") if au else [])
        ck("spécification web (H.264, Rec.709, AAC 48 k)", not manques, "ok" if not manques else " ; ".join(manques))
    fl = eclairs(cellules(a.film))
    images = sorted({i for i, _, _ in fl})
    ck("aucune image éclair", not images, "aucune" if not images else
       f"{len(images)} image(s) : " + ", ".join(f"{i} ({i / fps:.2f} s)" for i in images[:5]) + " : à regarder, peut être voulu")
    if a.json:
        print(json.dumps({"fichier": pathlib.Path(a.film).name, "fps": fps, "duree_s": duree, "controles": checks}, ensure_ascii=False, indent=1))
    else:
        print(f"{pathlib.Path(a.film).name} : {v['width']}x{v['height']} {fps:g} i/s {duree:.2f} s")
        for c in checks: print(f"  {'PASS' if c['ok'] else 'ÉCHEC'}  {c['nom']} : {c['valeur']}")
    return 0 if all(c["ok"] for c in checks) else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
