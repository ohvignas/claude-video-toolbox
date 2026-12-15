#!/usr/bin/env python3
"""Analyse pro d'une vidéo de référence pour s'en inspirer : mesures + image par image + IA avec le son.

  inspire.py <lien|fichier.mp4> [--objectif "ce qu'on veut faire"] [--out dossier]
             [--moteur auto|codex|natif|gemini] [--effort high] [--cookies-navigateur chrome] [--sans-ia]
  inspire.py --terminer dossier      (moteur natif, dans Codex : valide natif/resultat.json)
1. Récupère la vidéo (fetch_video.py : YouTube, Instagram, X, TikTok, Facebook… ou fichier).
2. Mesure : coupes et plans à l'image près (hf measure cuts), durée moyenne de plan, BPM et temps
   (librosa), loudness, palette (images clés), transcription horodatée (faster-whisper).
3. Image par image : toutes les images sur des planches numérotées (frames.py).
4. Le moteur (moteur_ia.py : GPT-6.3 Astra par Codex, ou Gemini) regarde la vidéo entière avec le son + toutes les planches + les mesures, avec le
   référentiel métier (skill metier-video) et le catalogue de presets, et rend une analyse de pro :
   structure, liste des plans, rythme, techniques de motion avec courbes et durées, typo, couleurs,
   son, sous-titres, leviers social, ce qui fait « pro », et la recette pour le refaire chez nous.
Sortie : inspiration.md (lisible), inspiration.json, mesures.json, planche-cles.jpg, frames/ (planches).
Coût : compris dans l'abonnement ChatGPT (Codex), ou ~0,2 à 1 $ (Gemini), affiché et écrit dans inspiration.json.
"""
import argparse, glob, json, os, re, subprocess, sys, tempfile, time
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
ROOT = os.path.dirname(HERE)
import fetch_video, gemini_review as gr, moteur_ia as ia

METIER = os.path.join(ROOT, "skills", "metier-video", "SKILL.md")
CATALOG = os.path.join(ROOT, "library", "CATALOG.md")
MAX_FRAMES = 2400  # au-delà, planches sur une copie à cadence réduite (2400 images ≈ 40 planches)

S = lambda **p: {"type": "string", **p}
N = {"type": "number"}
A = lambda items: {"type": "array", "items": items}
def O(**props):
    return {"type": "object", "additionalProperties": False, "required": list(props), "properties": props}

SCHEMA = O(
    resume=S(), genre=S(), public_vise=S(),
    structure=A(O(debut_s=N, fin_s=N, partie=S(), role=S())),
    plans=A(O(n={"type": "integer"}, debut_s=N, fin_s=N, cadrage=S(), contenu=S(), technique=S(),
              camera=S(), transition_entree=S(), transition_sortie=S(), texte=S(), son=S())),
    rythme=O(duree_moyenne_plan_s=N, coupes_sur_temps=S(), relances=S(), respirations=S(), commentaire=S()),
    motion=A(O(technique=S(), ou=S(), courbe=S(), duree_s=N, detail=S(), recette=S())),
    typo=O(polices=S(), tailles=S(), poids_casse=S(), animation=S(), hierarchie=S()),
    couleurs=O(palette=A(S()), etalonnage=S(), accent=S(), lumiere=S()),
    son=O(musique=S(), bpm=N, bruitages=A(S()), voix=S(), mix=S()),
    sous_titres=S(),
    social=O(accroche=S(), retention=S(), appel_action=S(), boucle=S()),
    ce_qui_fait_pro=A(S()),
    a_reprendre=A(O(quoi=S(), pourquoi=S(), comment_chez_nous=S(), priorite=S(enum=["haute", "moyenne", "basse"]))),
    a_eviter=A(S()), ne_pas_copier=A(S()), brief_suggere=S(),
)


def run(cmd, **kw):
    return subprocess.run(cmd, capture_output=True, text=True, **kw)


def probe(v):
    j = json.loads(run(["ffprobe", "-v", "error", "-show_entries", "format=duration:stream=codec_type,width,height,r_frame_rate",
                        "-of", "json", v]).stdout)
    vs = next(s for s in j["streams"] if s["codec_type"] == "video")
    a, b = vs["r_frame_rate"].split("/")
    return {"largeur": vs["width"], "hauteur": vs["height"], "fps": round(float(a) / float(b), 3),
            "duree_s": round(float(j["format"]["duration"]), 2), "son": any(s["codec_type"] == "audio" for s in j["streams"])}


def mesures(v, d, info):
    m = {"video": info}
    try:
        r = run(["bash", os.path.join(HERE, "hf"), "measure", "cuts", v], timeout=900)
        cuts = json.loads(r.stdout[r.stdout.index("{"):])
        shots = cuts.get("shots", [])
        m["plans"] = {"nombre": len(shots), "duree_moyenne_s": round(info["duree_s"] / max(1, len(shots)), 2),
                      "plus_court_s": min((s["seconds"] for s in shots), default=None),
                      "plus_long_s": max((s["seconds"] for s in shots), default=None),
                      "coupes_s": [c["t"] for c in cuts.get("cuts", [])], "pas_des_coupes": cuts.get("not_cuts", [])}
    except Exception as e:
        m["plans"] = {"erreur": f"hf measure cuts : {e}"}
    if info["son"]:
        wav = os.path.join(d, "son.wav")
        run(["ffmpeg", "-loglevel", "error", "-y", "-i", v, "-vn", "-ac", "1", "-ar", "22050", wav])
        try:
            import librosa, numpy as np
            y, sr = librosa.load(wav, sr=22050)
            tempo, beats = librosa.beat.beat_track(y=y, sr=sr)
            bt = librosa.frames_to_time(beats, sr=sr)
            bpm = float(tempo[0] if hasattr(tempo, "__len__") else tempo)
            cs = m.get("plans", {}).get("coupes_s", [])
            sur = sum(1 for c in cs if len(bt) and np.min(np.abs(bt - c)) <= 0.07)
            m["musique"] = {"bpm": round(bpm, 1), "temps": len(bt),
                            "coupes_sur_temps": f"{sur}/{len(cs)} à ±0,07 s" if cs else "n/a"}
        except Exception as e:
            m["musique"] = {"erreur": str(e)}
        r = run(["ffmpeg", "-hide_banner", "-i", wav, "-af", "ebur128=peak=true", "-f", "null", "-"])
        lu = re.findall(r"I:\s+(-?[\d.]+) LUFS", r.stderr)
        m["loudness_lufs"] = float(lu[-1]) if lu else None
        try:
            from faster_whisper import WhisperModel
            segs, inf = WhisperModel("small", compute_type="int8").transcribe(wav, vad_filter=True)
            m["transcription"] = {"langue": inf.language,
                                  "segments": [{"debut": round(s.start, 2), "fin": round(s.end, 2), "texte": s.text.strip()} for s in segs]}
            mots = sum(len(s["texte"].split()) for s in m["transcription"]["segments"])
            m["transcription"]["mots_par_s"] = round(mots / max(1, info["duree_s"]), 2)
        except Exception as e:
            m["transcription"] = {"erreur": str(e)}
        os.remove(wav)
    return m


def palette_et_cles(v, d, info, n=8):
    from PIL import Image
    tmp = tempfile.mkdtemp()
    ts = [info["duree_s"] * (i + 0.5) / n for i in range(n)]
    ims = []
    for i, t in enumerate(ts):
        f = os.path.join(tmp, f"k{i}.png")
        run(["ffmpeg", "-loglevel", "error", "-y", "-ss", f"{t:.2f}", "-i", v, "-frames:v", "1", "-vf", "scale=480:-2", f])
        if os.path.exists(f):
            ims.append(Image.open(f).convert("RGB"))
    if not ims:
        return []
    w, h = ims[0].size
    cols = 4 if w >= h else 8
    rows = (len(ims) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * w, rows * h), (17, 17, 17))
    for i, im in enumerate(ims):
        sheet.paste(im.resize((w, h)), ((i % cols) * w, (i // cols) * h))
    sheet.save(os.path.join(d, "planche-cles.jpg"), quality=88)
    big = Image.new("RGB", (w, h * len(ims)))
    for i, im in enumerate(ims):
        big.paste(im.resize((w, h)), (0, i * h))
    q = big.resize((w // 4, h * len(ims) // 4)).quantize(colors=8, method=Image.Quantize.MEDIANCUT)
    pal = q.getpalette()[:24]
    counts = sorted(q.getcolors(), reverse=True)
    tot = sum(c for c, _ in counts)
    return [{"hex": "#%02X%02X%02X" % tuple(pal[i * 3:i * 3 + 3]), "part": round(100 * c / tot, 1)} for c, i in counts]


def planches(v, d, info):
    fdir = os.path.join(d, "frames")
    if glob.glob(os.path.join(fdir, "sheets", "planche_*.jpg")):
        return fdir, None
    src, note = v, None
    total = info["duree_s"] * info["fps"]
    if total > MAX_FRAMES:
        fps = max(1, int(MAX_FRAMES / info["duree_s"]))
        src = os.path.join(d, f"cadence-{fps}.mp4")
        run(["ffmpeg", "-loglevel", "error", "-y", "-i", v, "-vf", f"fps={fps},scale=-2:540", "-an", src])
        note = f"vidéo longue : planches à {fps} i/s (une image sur {round(info['fps'] / fps, 1)})"
    subprocess.run([sys.executable, os.path.join(HERE, "frames.py"), src, "--out", fdir,
                    "--per-sheet", "60", "--cols", "10", "--tile", "200"], check=True)
    if src != v:
        os.remove(src)
    return fdir, note


def messages(v, sheets, m, objectif, note):
    metier = open(METIER, encoding="utf-8").read()
    catalog = open(CATALOG, encoding="utf-8").read() if os.path.exists(CATALOG) else ""
    sysmsg = ("Tu es une équipe d'agence (chef monteur, réalisateur / directeur artistique, motion designer senior, "
              "social media manager) qui décortique une vidéo de référence pour en reproduire la qualité. "
              "Tu regardes la vidéo ENTIÈRE avec le son, puis CHAQUE planche d'images numérotées (n° d'image + timecode). "
              "Tu emploies les termes exacts du référentiel métier et tu donnes des valeurs : s, px, courbes GSAP, couleurs hex. "
              "Les mesures fournies (coupes, BPM, loudness, palette, transcription) priment sur l'estimation à l'œil. "
              "Pour chaque chose à reprendre, donne la recette dans nos outils : preset du catalogue (id exact) ou réglages "
              "HyperFrames / GSAP. Rien de ce qui appartient à l'auteur (logo, musique, plans, personnages) n'est à copier : "
              "on reprend des techniques, pas des contenus. Réponds en français, en JSON seulement.")
    txt = [f"# Référentiel métier\n{metier}",
           f"# Catalogue de nos presets (library/)\n{catalog[:30000]}",
           "# Mesures de la vidéo\n" + json.dumps(m, ensure_ascii=False)[:30000]]
    if objectif:
        txt.append(f"# Ce que nous voulons faire en nous en inspirant\n{objectif}")
    if note:
        txt.append(f"# Note\n{note}")
    txt.append(f"# À faire\n1. Regarde la vidéo entière avec le son.\n2. Parcours les {len(sheets)} planches dans l'ordre.\n"
               "3. Liste TOUS les plans (s'appuyer sur les coupes mesurées), avec cadrage, technique, caméra, transitions, texte, son.\n"
               "4. Décris le rythme, chaque technique de motion (où, courbe, durée), la typo, les couleurs, le son, les sous-titres, les leviers social.\n"
               "5. Dis ce qui fait « pro », ce qu'on reprend (recette chez nous), ce qu'on évite, ce qu'on ne copie pas.\n"
               "6. Écris un brief suggéré, chiffré, pour notre vidéo.")
    if v is None:
        return [{"role": "system", "content": sysmsg}, {"role": "user", "content": [{"type": "text", "text": "\n\n".join(txt)}]}]
    content = [{"type": "text", "text": "\n\n".join(txt)},
               {"type": "video_url", "video_url": {"url": gr.b64(v, "video/mp4")}}]
    for i, s in enumerate(sheets, 1):
        content += [{"type": "text", "text": f"Planche {i:03d}"}, {"type": "image_url", "image_url": {"url": gr.b64(s, "image/jpeg")}}]
    return [{"role": "system", "content": sysmsg}, {"role": "user", "content": content}]


def rapport(a, m, meta, info):
    L = [f"# Analyse de référence : {info.get('titre')}", "",
         f"Source : {info.get('source')} · {info.get('plateforme')} · {info.get('auteur') or ''}  ",
         f"Modèle : `{meta['model']}` · coût {meta['cout']} · {meta['date']}" + (f" · {ia.message_son(meta['son_entendu'])}" if "son_entendu" in meta else ""), "",
         f"> {a['resume']}", "", f"Genre : {a['genre']} · public : {a['public_vise']}", "", "## Mesures", "",
         f"- Format : {m['video']['largeur']}x{m['video']['hauteur']}, {m['video']['fps']} i/s, {m['video']['duree_s']} s"]
    p = m.get("plans", {})
    if "nombre" in p:
        L.append(f"- Plans : {p['nombre']}, durée moyenne {p['duree_moyenne_s']} s (de {p['plus_court_s']} à {p['plus_long_s']} s)")
    mu = m.get("musique", {})
    if "bpm" in mu:
        L.append(f"- Musique : {mu['bpm']} BPM, coupes sur les temps {mu['coupes_sur_temps']}")
    if m.get("loudness_lufs") is not None:
        L.append(f"- Loudness : {m['loudness_lufs']} LUFS")
    tr = m.get("transcription", {})
    if "mots_par_s" in tr:
        L.append(f"- Voix : {tr['langue']}, {tr['mots_par_s']} mots/s")
    if m.get("palette"):
        L.append("- Palette mesurée : " + ", ".join(f"`{c['hex']}` {c['part']} %" for c in m["palette"]))
    L += ["", "![Images clés](planche-cles.jpg)", "", "## Structure", "", "| Temps | Partie | Rôle |", "|---|---|---|"]
    L += [f"| {s['debut_s']}-{s['fin_s']} s | {s['partie']} | {s['role']} |" for s in a["structure"]]
    L += ["", "## Plans", "", "| # | Temps | Cadrage | Contenu | Technique | Caméra | Entrée → sortie | Texte | Son |", "|---|---|---|---|---|---|---|---|---|"]
    L += [f"| {x['n']} | {x['debut_s']}-{x['fin_s']} | {x['cadrage']} | {x['contenu']} | {x['technique']} | {x['camera']} | "
          f"{x['transition_entree']} → {x['transition_sortie']} | {x['texte']} | {x['son']} |" for x in a["plans"]]
    r = a["rythme"]
    L += ["", "## Rythme", "", f"- Durée moyenne de plan : {r['duree_moyenne_plan_s']} s", f"- Coupes sur les temps : {r['coupes_sur_temps']}",
          f"- Relances : {r['relances']}", f"- Respirations : {r['respirations']}", f"- {r['commentaire']}",
          "", "## Motion design", "", "| Technique | Où | Courbe | Durée | Détail | Recette chez nous |", "|---|---|---|---|---|---|"]
    L += [f"| {x['technique']} | {x['ou']} | {x['courbe']} | {x['duree_s']} s | {x['detail']} | {x['recette']} |" for x in a["motion"]]
    t, c, s, so = a["typo"], a["couleurs"], a["son"], a["social"]
    L += ["", "## Typographie", "", f"- Polices : {t['polices']}", f"- Tailles : {t['tailles']}", f"- Poids et casse : {t['poids_casse']}",
          f"- Animation : {t['animation']}", f"- Hiérarchie : {t['hierarchie']}",
          "", "## Couleurs", "", "- Palette : " + ", ".join(f"`{h}`" for h in c["palette"]), f"- Étalonnage : {c['etalonnage']}",
          f"- Accent : {c['accent']}", f"- Lumière : {c['lumiere']}",
          "", "## Son", "", f"- Musique : {s['musique']} ({s['bpm']} BPM)", f"- Voix : {s['voix']}", f"- Mix : {s['mix']}",
          "- Bruitages : " + "; ".join(s["bruitages"]), "", "## Sous-titres", "", a["sous_titres"],
          "", "## Leviers social", "", f"- Accroche : {so['accroche']}", f"- Rétention : {so['retention']}",
          f"- Appel à l'action : {so['appel_action']}", f"- Boucle : {so['boucle']}",
          "", "## Ce qui fait pro", ""] + [f"- {x}" for x in a["ce_qui_fait_pro"]]
    L += ["", "## À reprendre", "", "| Priorité | Quoi | Pourquoi | Comment chez nous |", "|---|---|---|---|"]
    ordre = {"haute": 0, "moyenne": 1, "basse": 2}
    L += [f"| {x['priorite']} | {x['quoi']} | {x['pourquoi']} | {x['comment_chez_nous']} |" for x in sorted(a["a_reprendre"], key=lambda x: ordre[x["priorite"]])]
    L += ["", "## À éviter", ""] + [f"- {x}" for x in a["a_eviter"]]
    L += ["", "## Ne pas copier (droits de l'auteur)", ""] + [f"- {x}" for x in a["ne_pas_copier"]]
    L += ["", "## Brief suggéré", "", a["brief_suggere"], ""]
    return "\n".join(L)


def ecrire(an, meta, d, m, info):
    meta = {"date": time.strftime("%Y-%m-%d %H:%M"), **meta}
    an["meta"] = meta; an["source"] = info
    json.dump(an, open(os.path.join(d, "inspiration.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    open(os.path.join(d, "inspiration.md"), "w", encoding="utf-8").write(rapport(an, m, meta, info))
    print(f"4/4 analyse {meta['moteur']} : {len(an['plans'])} plans décrits, {len(an['motion'])} techniques, "
          f"{len(an['a_reprendre'])} choses à reprendre · {meta['cout']}"
          + (f" · {ia.message_son(meta['son_entendu'])}" if "son_entendu" in meta else "") + f"\n-> {d}/inspiration.md")


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("source", nargs="?")
    ap.add_argument("--objectif", default=""); ap.add_argument("--out")
    ap.add_argument("--moteur", choices=ia.MOTEURS, default="auto")
    ap.add_argument("--model", help="défaut : le modèle du moteur"); ap.add_argument("--effort", default="high")
    ap.add_argument("--cookies-navigateur", dest="cookies"); ap.add_argument("--sans-ia", action="store_true")
    ap.add_argument("--terminer", metavar="DOSSIER", help="moteur natif : valide natif/resultat.json et écrit l'analyse")
    a = ap.parse_args()
    if a.terminer:
        an, meta = ia.finir_natif(os.path.join(a.terminer, "natif"))
        lire = lambda f: json.load(open(os.path.join(a.terminer, f), encoding="utf-8"))
        p = lire("natif/parametres.json")
        ecrire(an, {**meta, "planches": p["planches"]}, a.terminer, lire("mesures.json"), p["info"]); return
    if not a.source:
        ap.error("donne un lien ou un fichier")

    d, v, info = fetch_video.fetch(a.source, a.out, a.cookies)
    print(f"1/4 vidéo : {v}")
    pv = probe(v); info.update(pv)
    m = mesures(v, d, pv)
    m["palette"] = palette_et_cles(v, d, pv)
    json.dump(m, open(os.path.join(d, "mesures.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    p = m.get("plans", {})
    print(f"2/4 mesures : {p.get('nombre', '?')} plans, {p.get('duree_moyenne_s', '?')} s/plan, "
          f"{m.get('musique', {}).get('bpm', '?')} BPM, {m.get('loudness_lufs')} LUFS")
    fdir, note = planches(v, d, pv)
    sheets = sorted(glob.glob(os.path.join(fdir, "sheets", "planche_*.jpg")))
    print(f"3/4 planches : {len(sheets)}" + (f" ({note})" if note else ""), flush=True)
    if a.sans_ia:
        print(f"--sans-ia : mesures et planches dans {d}"); return
    moteur, exe = ia.choisir(a.moteur, gr.cle)
    if moteur == "gemini":
        with tempfile.TemporaryDirectory() as tmp:
            msgs = messages(gr.proxy(v, tmp), sheets, m, a.objectif, note)
    else:   # Codex lit les fichiers : le texte suffit
        msgs = messages(None, sheets, m, a.objectif, note)
    if moteur == "natif":
        natif = os.path.join(os.path.abspath(str(d)), "natif"); os.makedirs(natif, exist_ok=True)
        json.dump({"planches": len(sheets), "info": info}, open(os.path.join(natif, "parametres.json"), "w", encoding="utf-8"), ensure_ascii=False, default=str)
        ia.preparer_natif(v, sheets, ia.texte(msgs), SCHEMA, natif, "inspire.py", d); return
    if moteur == "codex":
        an, meta = ia.analyser_codex(exe, v, sheets, ia.texte(msgs), SCHEMA, a.effort, a.model)
    else:
        an, meta = ia.analyser_gemini(msgs, SCHEMA, "analyse", gr.cle(), a.effort, a.model)
    ecrire(an, {**meta, "planches": len(sheets)}, d, m, info)


if __name__ == "__main__":
    main()
