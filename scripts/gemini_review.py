#!/usr/bin/env python3
"""Revue IA de la vidéo entière par un panel pro (client, chef monteur, réalisateur, social media).

Le moteur (moteur_ia.py : GPT-6.3 Astra par Codex, ou Gemini par OpenRouter) regarde le film complet
AVEC le son, puis chaque planche de frames.py (toutes les images numérotées), et note chaque ligne de
skills/persona-review/grille-pro.md /10 avec preuve (timecode, n° d'image). Sortie JSON validée + rapport markdown.

  gemini_review.py film.mp4 [--persona persona.md] [--contexte PROJET.md STYLE.md]
                   [--prix 10000] [--cible 8] [--moteur auto|codex|natif|gemini] [--model id] [--effort high]
                   [--frames dossier_frames.py] [--out dossier] [--dry-run]
  gemini_review.py --terminer dossier      (moteur natif, dans Codex : valide resultat.json)
Codex : compris dans l'abonnement ChatGPT, sans clé. Gemini : OPENROUTER_API_KEY (trousseau via /video-keys),
coût affiché après l'appel et écrit dans review.json.
"""
import argparse, base64, glob, json, os, subprocess, sys, tempfile, time
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
ROOT = os.path.dirname(HERE)
import moteur_ia as ia
GRILLE = os.path.join(ROOT, "skills", "persona-review", "grille-pro.md")
METIER = os.path.join(ROOT, "skills", "metier-video", "SKILL.md")

EXPERTS = {
    "client": ["C1", "C2", "C3"],
    "monteur": ["M1", "M2", "M3", "M4"],
    "realisateur": ["R1", "R2", "R3", "R4", "R5"],
    "social": ["S1", "S2", "S3", "S4", "S5"],
}
CRITERES = [c for v in EXPERTS.values() for c in v]

SCHEMA = {
    "type": "object", "additionalProperties": False,
    "required": ["notes", "constats", "plans", "verdict_prix", "points_forts"],
    "properties": {
        "notes": {"type": "array", "items": {
            "type": "object", "additionalProperties": False,
            "required": ["id", "note", "preuve"],
            "properties": {"id": {"type": "string", "enum": CRITERES},
                           "note": {"type": "integer", "minimum": 0, "maximum": 10},
                           "preuve": {"type": "string"}}}},
        "constats": {"type": "array", "items": {
            "type": "object", "additionalProperties": False,
            "required": ["id", "expert", "critere", "gravite", "debut_s", "fin_s", "images", "constat", "correction"],
            "properties": {"id": {"type": "string"},
                           "expert": {"type": "string", "enum": list(EXPERTS)},
                           "critere": {"type": "string", "enum": CRITERES},
                           "gravite": {"type": "string", "enum": ["bloquant", "majeur", "mineur"]},
                           "debut_s": {"type": "number"}, "fin_s": {"type": "number"},
                           "images": {"type": "string"},
                           "constat": {"type": "string"}, "correction": {"type": "string"}}}},
        "plans": {"type": "object", "additionalProperties": False,
                  "required": ["nombre", "duree_moyenne_s", "plus_long_s", "plus_long_debut_s"],
                  "properties": {"nombre": {"type": "integer"}, "duree_moyenne_s": {"type": "number"},
                                 "plus_long_s": {"type": "number"}, "plus_long_debut_s": {"type": "number"}}},
        "verdict_prix": {"type": "object", "additionalProperties": False,
                         "required": ["paie", "raison"],
                         "properties": {"paie": {"type": "boolean"}, "raison": {"type": "string"}}},
        "points_forts": {"type": "array", "items": {"type": "string"}},
    },
}


def proxy(video, out_dir):
    """Copie légère pour l'envoi : 720 px de petit côté max, H.264, son AAC. Garde toutes les images."""
    dst = os.path.join(out_dir, "proxy.mp4")
    vf = "scale='if(gt(iw,ih),-2,min(720,iw))':'if(gt(iw,ih),min(720,ih),-2)'"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", video, "-vf", vf, "-c:v", "libx264",
                    "-preset", "veryfast", "-crf", "27", "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", dst],
                   check=True)
    return dst


def b64(path, mime):
    with open(path, "rb") as f:
        return f"data:{mime};base64," + base64.b64encode(f.read()).decode()


def build_messages(video_proxy, sheets, frames_index, grille, persona, contexte, prix, cible):
    sysmsg = (
        "Tu es un panel de quatre professionnels qui relisent une vidéo avant livraison : le client qui paie "
        f"{prix} €, un chef monteur, un réalisateur / directeur artistique, un social media manager. "
        "Vous êtes exigeants et justes. Vous regardez d'abord la vidéo ENTIÈRE avec le son, puis CHAQUE planche "
        "d'images numérotées dans l'ordre (chaque vignette porte son n° d'image et son timecode). "
        "Chaque note suit les ancres de la grille et cite une preuve vérifiable (timecode en s ou n° d'image). "
        "Une note de 8 ou plus exige que rien dans la ligne ne se voie au premier visionnage. "
        "Chaque constat nomme la technique avec le terme exact du référentiel métier et donne une correction chiffrée (s, px, courbe GSAP, couleur, image). Réponds en français, en JSON seulement."
    )
    metier = open(METIER, encoding="utf-8").read() if os.path.exists(METIER) else ""
    txt = [f"# Référentiel métier (termes et repères chiffrés à employer)\n{metier}", f"# Grille\n{grille}", f"# Prix visé : {prix} €. Cible : {cible}/10 sur chaque ligne."]
    if persona:
        txt.append(f"# Persona (client et spectateur)\n{persona}")
    for name, body in contexte:
        txt.append(f"# {name}\n{body}")
    if frames_index:
        idx = {k: frames_index.get(k) for k in ("fps", "frames", "duree_s", "transitions", "spikes")}
        txt.append("# Index des images (frames.py)\n" + json.dumps(idx, ensure_ascii=False)[:20000])
    txt.append(f"# À faire\n1. Regarde la vidéo entière avec le son.\n2. Parcours les {len(sheets)} planches dans l'ordre.\n"
               "3. Compte les plans (coupes franches) et mesure leur durée.\n4. Note les "
               f"{len(CRITERES)} lignes ({', '.join(CRITERES)}), une fois chacune.\n5. Liste tous les constats.\n"
               "6. Verdict prix : le client paie-t-il, oui ou non, et pourquoi.")
    if video_proxy is None:
        return [{"role": "system", "content": sysmsg}, {"role": "user", "content": [{"type": "text", "text": "\n\n".join(txt)}]}]
    content = [{"type": "text", "text": "\n\n".join(txt)},
               {"type": "video_url", "video_url": {"url": b64(video_proxy, "video/mp4")}}]
    for i, s in enumerate(sheets, 1):
        content.append({"type": "text", "text": f"Planche {i:03d} ({os.path.basename(s)})"})
        content.append({"type": "image_url", "image_url": {"url": b64(s, "image/jpeg")}})
    return [{"role": "system", "content": sysmsg}, {"role": "user", "content": content}]


def check(review):
    """Valide le retour du modèle et calcule les notes par expert et la globale."""
    notes = {n["id"]: n for n in review.get("notes", [])}
    manquants = [c for c in CRITERES if c not in notes]
    if manquants:
        raise ValueError("lignes non notées : " + ", ".join(manquants))
    par_expert = {e: min(notes[c]["note"] for c in cs) for e, cs in EXPERTS.items()}
    globale = min(par_expert.values())
    moyenne = round(sum(n["note"] for n in notes.values() if n["id"] in CRITERES) / len(CRITERES), 1)
    return notes, par_expert, globale, moyenne


def rapport(review, notes, par_expert, globale, moyenne, cible, prix, meta):
    noms = {"client": "Client", "monteur": "Chef monteur", "realisateur": "Réalisateur / DA", "social": "Social media"}
    L = [f"# Revue panel pro : {meta['video']}", "",
         f"Modèle : `{meta['model']}` · coût : {meta.get('cout', '?')} · {meta['date']}" + (f" · {ia.message_son(meta['son_entendu'])}" if "son_entendu" in meta else ""), "",
         f"**Globale : {globale}/10** (moyenne {moyenne}) · cible {cible} · "
         f"verdict {prix} € : **{'OUI' if review['verdict_prix']['paie'] else 'NON'}** : {review['verdict_prix']['raison']}", "",
         "| Expert | Note |", "|---|---|"] + [f"| {noms[e]} | {n} |" for e, n in par_expert.items()]
    p = review["plans"]
    L += ["", f"Plans : {p['nombre']}, durée moyenne {p['duree_moyenne_s']} s, plus long {p['plus_long_s']} s à {p['plus_long_debut_s']} s.",
          "", "| Ligne | Note | Preuve |", "|---|---|---|"]
    L += [f"| {c} | {notes[c]['note']} | {notes[c]['preuve']} |" for c in CRITERES]
    ordre = {"bloquant": 0, "majeur": 1, "mineur": 2}
    L += ["", "## Constats", "", "| Id | Gravité | Expert | Ligne | Temps | Images | Constat | Correction |", "|---|---|---|---|---|---|---|---|"]
    for c in sorted(review["constats"], key=lambda c: (ordre[c["gravite"]], c["debut_s"])):
        L.append(f"| {c['id']} | {c['gravite']} | {noms[c['expert']]} | {c['critere']} | {c['debut_s']}-{c['fin_s']} s | {c['images']} | {c['constat']} | {c['correction']} |")
    L += ["", "## Points forts", ""] + [f"- {x}" for x in review["points_forts"]]
    return "\n".join(L) + "\n"


def cle():
    """Trousseau d'abord : une vieille clé restée dans l'environnement ne doit pas masquer la bonne."""
    try:
        import vault
        k = vault.get("OPENROUTER_API_KEY")
    except Exception:
        k = None
    return k or os.environ.get("OPENROUTER_API_KEY")


def ecrire(review, meta, out, cible, prix):
    notes, par_expert, globale, moyenne = check(review)
    meta = {"date": time.strftime("%Y-%m-%d %H:%M"), "prix": prix, "cible": cible, **meta}
    review["meta"] = meta
    review["resultat"] = {"par_expert": par_expert, "globale": globale, "moyenne": moyenne,
                          "cible_atteinte": globale >= cible and review["verdict_prix"]["paie"]}
    json.dump(review, open(os.path.join(out, "review.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    open(os.path.join(out, "review.md"), "w", encoding="utf-8").write(
        rapport(review, notes, par_expert, globale, moyenne, cible, prix, meta))
    n = {g: sum(c["gravite"] == g for c in review["constats"]) for g in ("bloquant", "majeur", "mineur")}
    print(f"globale {globale}/10 (moy. {moyenne}) · " + " · ".join(f"{e} {v}" for e, v in par_expert.items())
          + f" · constats {n['bloquant']}/{n['majeur']}/{n['mineur']} · prix {'OUI' if review['verdict_prix']['paie'] else 'NON'}"
          + f" · {meta['cout']}" + (f" · {ia.message_son(meta['son_entendu'])}" if "son_entendu" in meta else "") + f"\n-> {out}/review.md")


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("video", nargs="?")
    ap.add_argument("--persona"); ap.add_argument("--contexte", nargs="*", default=[])
    ap.add_argument("--prix", type=int, default=10000); ap.add_argument("--cible", type=int, default=8)
    ap.add_argument("--moteur", choices=ia.MOTEURS, default="auto")
    ap.add_argument("--model", help="défaut : le modèle du moteur"); ap.add_argument("--effort", default="high")
    ap.add_argument("--frames", help="dossier de sortie de frames.py (planches) ; lancé s'il manque")
    ap.add_argument("--out"); ap.add_argument("--dry-run", action="store_true", help="prépare tout, n'appelle pas le modèle")
    ap.add_argument("--terminer", metavar="DOSSIER", help="moteur natif : valide natif/resultat.json et écrit le rapport")
    a = ap.parse_args()
    if a.terminer:
        natif = os.path.join(a.terminer, "natif")
        review, meta = ia.finir_natif(natif)
        p = json.load(open(os.path.join(natif, "parametres.json"), encoding="utf-8"))
        ecrire(review, {**meta, "video": p["video"], "planches": p["planches"]}, a.terminer, p["cible"], p["prix"]); return
    if not a.video:
        ap.error("donne une vidéo")
    moteur, exe = ("gemini", None) if a.dry_run else ia.choisir(a.moteur, cle)

    film = os.path.splitext(os.path.basename(a.video))[0]
    if a.out:
        out = a.out
    else:
        from projet import outdir
        out = os.path.join(str(outdir("4-controle", a.video)), "revue-ia", film)
    os.makedirs(out, exist_ok=True)

    fdir = a.frames or os.path.join(out, "frames")
    if not glob.glob(os.path.join(fdir, "sheets", "planche_*.jpg")):
        subprocess.run([sys.executable, os.path.join(HERE, "frames.py"), a.video, "--out", fdir,
                        "--per-sheet", "60", "--cols", "10", "--tile", "200"], check=True)
    sheets = sorted(glob.glob(os.path.join(fdir, "sheets", "planche_*.jpg")))
    idx = json.load(open(os.path.join(fdir, "frames.json"))) if os.path.exists(os.path.join(fdir, "frames.json")) else {}
    grille = open(GRILLE, encoding="utf-8").read()
    persona = open(a.persona, encoding="utf-8").read() if a.persona else ""
    contexte = [(os.path.basename(p), open(p, encoding="utf-8").read()[:12000]) for p in a.contexte]

    if moteur == "gemini":
        with tempfile.TemporaryDirectory() as tmp:
            msgs = build_messages(proxy(a.video, tmp), sheets, idx, grille, persona, contexte, a.prix, a.cible)
    else:   # Codex lit les fichiers : le texte suffit
        msgs = build_messages(None, sheets, idx, grille, persona, contexte, a.prix, a.cible)
    if a.dry_run:
        print(f"{len(sheets)} planches, proxy + planches : {len(json.dumps(msgs)) / 1e6:.1f} Mo\ndry-run : rien envoyé"); return
    print(f"{len(sheets)} planches, moteur {moteur}", flush=True)
    if moteur == "natif":
        natif = os.path.join(os.path.abspath(out), "natif"); os.makedirs(natif, exist_ok=True)
        json.dump({"video": os.path.basename(a.video), "planches": len(sheets), "cible": a.cible, "prix": a.prix},
                  open(os.path.join(natif, "parametres.json"), "w", encoding="utf-8"))
        ia.preparer_natif(a.video, sheets, ia.texte(msgs), SCHEMA, natif, "gemini_review.py", out); return
    if moteur == "codex":
        review, meta = ia.analyser_codex(exe, a.video, sheets, ia.texte(msgs), SCHEMA, a.effort, a.model)
    else:
        review, meta = ia.analyser_gemini(msgs, SCHEMA, "revue", cle(), a.effort, a.model)
    ecrire(review, {**meta, "video": os.path.basename(a.video), "planches": len(sheets)}, out, a.cible, a.prix)


if __name__ == "__main__":
    main()
