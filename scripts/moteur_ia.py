"""Qui regarde la vidéo entière avec le son : le moteur de /video-review et /video-inspire.

  codex   GPT-6.3 Astra par la CLI Codex : images et son natifs, compris dans l'abonnement ChatGPT, aucune clé.
  natif   on est déjà dans Codex : le script prépare le dossier, le modèle en cours regarde et écoute lui-même.
  gemini  Gemini par OpenRouter (clé OPENROUTER_API_KEY), payé à l'usage.
  auto    natif dans Codex, sinon codex s'il est prêt, sinon gemini si la clé existe.

Le MP4 n'entre pas tel quel dans la CLI Codex (0.177) : elle reçoit toutes les images (planches numérotées)
et la bande-son en extraits. Un son témoin (des bips à compter) prouve que le modèle a vraiment entendu.
"""
import glob, json, os, pathlib, random, re, shutil, subprocess, sys, tempfile, time

MODELE_CODEX = "gpt-6.3-astra"
MODELE_GEMINI = "google/gemini-4-neon"
EXTRAIT_S = 60          # 60 s à 48 kb/s ≈ 0,5 Mo en base64 : passe sans être tronqué par le shell de Codex
PLANCHES_JOINTES = 40   # au-delà, le modèle ouvre les planches suivantes lui-même (ligne de commande et message bornés)
MOTEURS = ["auto", "codex", "natif", "gemini"]


def dans_codex():
    return bool(os.environ.get("CODEX_THREAD_ID") or os.environ.get("CODEX_SANDBOX"))


def _codex_entend(exe):
    """Vrai si cette version de Codex accepte le son pour GPT-6.3 Astra (0.177.3 ou plus) et si un compte est connecté."""
    try:
        r = subprocess.run([exe, "debug", "models"], capture_output=True, text=True, encoding="utf-8", timeout=40)
        m = next((m for m in json.loads(r.stdout)["models"] if m.get("slug") == MODELE_CODEX), {})
        if "audio" not in m.get("input_modalities", []):
            return False
        return subprocess.run([exe, "login", "status"], capture_output=True, timeout=40).returncode == 0
    except (OSError, ValueError, KeyError, subprocess.SubprocessError):
        return False


def codex_bin():
    """Chemin d'un Codex capable d'écouter, ou None. CODEX_BIN force un exécutable."""
    if os.environ.get("CODEX_BIN"):
        cands = [os.environ["CODEX_BIN"]]
    else:
        cands = [shutil.which("codex"), os.path.expanduser("~/.local/bin/codex"),
                 "/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex"]
    for c in dict.fromkeys(c for c in cands if c and os.path.exists(c)):
        if _codex_entend(c):
            return c
    return None


def choisir(moteur, cle):
    """Rend (moteur, exécutable Codex ou None). Quitte avec une phrase claire si rien n'est prêt."""
    if moteur == "auto":
        if dans_codex():
            return "natif", None
        exe = codex_bin()
        if exe:
            return "codex", exe
        if cle():
            return "gemini", None
        sys.exit("Aucun moteur pour regarder la vidéo. Au choix : Codex 0.177.3 ou plus connecté à ChatGPT "
                 "(npm install -g @openai/codex@latest, puis codex login), ou une clé OpenRouter (/video-keys). "
                 "--sans-ia ou --dry-run pour s'en passer.")
    if moteur == "codex":
        exe = codex_bin()
        if not exe:
            sys.exit("Codex absent, trop ancien pour le son (il faut 0.177.3 ou plus) ou non connecté : "
                     "npm install -g @openai/codex@latest, puis codex login.")
        return "codex", exe
    if moteur == "gemini" and not cle():
        sys.exit("Clé OPENROUTER_API_KEY absente : lance /video-keys (trousseau), jamais dans le chat.")
    return moteur, None


def _ff(*args):
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", *args], check=True)


def preparer(video, sheets, prompt, schema, dossier, graine=None):
    """Écrit dans `dossier` tout ce qu'il faut pour regarder et écouter ; rend le nombre de bips témoins (None si muet)."""
    os.makedirs(os.path.join(dossier, "planches"), exist_ok=True)
    os.makedirs(os.path.join(dossier, "son"), exist_ok=True)
    for f in glob.glob(os.path.join(dossier, "planches", "*")) + glob.glob(os.path.join(dossier, "son", "*")):
        os.remove(f)
    for i, s in enumerate(sheets, 1):
        shutil.copyfile(s, os.path.join(dossier, "planches", f"planche_{i:03d}.jpg"))
    pr = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration:stream=codec_type", "-of", "json", video],
                                   capture_output=True, text=True, check=True).stdout)
    duree = float(pr["format"]["duration"]); bips, extraits = None, []
    if any(s["codec_type"] == "audio" for s in pr["streams"]):
        t = 0.0
        while t < duree - 0.05:
            nom = f"extrait_{int(t):05d}s.mp3"
            _ff("-ss", f"{t}", "-t", str(EXTRAIT_S), "-i", video, "-vn", "-ac", "1", "-ar", "24000", "-b:a", "48k", os.path.join(dossier, "son", nom))
            extraits.append((nom, t, min(duree, t + EXTRAIT_S))); t += EXTRAIT_S
        bips = random.Random(graine).randint(3, 7)
        _ff("-f", "lavfi", "-i", f"aevalsrc='0.5*sin(2*PI*880*t)*lt(mod(t,0.6),0.15)':s=24000:d={bips * 0.6}",
            "-b:a", "48k", os.path.join(dossier, "son", "temoin.mp3"))
    sch = {"type": "object", "additionalProperties": False, "required": ["bips_temoin", "resultat"],
           "properties": {"bips_temoin": {"type": "integer"}, "resultat": schema}}
    json.dump(sch, open(os.path.join(dossier, "schema.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    if extraits:
        son = ("La bande-son est découpée dans `son/` :\n"
               + "\n".join(f"- `son/{n}` : de {a:.0f} à {b:.1f} s du film (ajoute {a:.0f} s à tes repères)" for n, a, b in extraits)
               + "\n- `son/temoin.mp3` : son témoin, compte ses bips à l'oreille et mets le nombre dans `bips_temoin`.\n"
               "Écoute CHAQUE fichier nativement (GPT-6.3 Astra entend). Dans functions.exec :\n"
               "```js\nconst r = await tools.exec_command({cmd: \"base64 < son/temoin.mp3\", max_output_tokens: 900000});\n"
               "audio({type: \"audio\", data: r.output.replace(/\\s/g, \"\"), mimeType: \"audio/mpeg\"});\n```\n"
               "Pas de transcription ni de mesure à la place de l'écoute. Si tu n'entends rien, mets -1 dans `bips_temoin` et dis-le dans les preuves liées au son.")
    else:
        son = "Le film est muet : mets 0 dans `bips_temoin` et ne juge pas le son."
    consigne = (f"{prompt}\n\n# Comment regarder et écouter\nTu es seul relecteur : ne délègue pas, ne modifie rien, n'utilise pas le réseau.\n"
                f"Les {len(sheets)} planches de `planches/` contiennent TOUTES les images du film, dans l'ordre, avec n° et timecode. "
                f"Les {PLANCHES_JOINTES} premières sont peut-être jointes au message ; ouvre toutes les autres une par une, sans en sauter.\n" + son +
                "\nCroise le son et l'image : voix et texte, musique et coupes, bruitages et mouvements. "
                f"Pour un doute, réexamine 1 à 2 s du film à pleine cadence (`ffmpeg -ss … -i` sur `{os.path.abspath(video)}`).\n\n"
                "# Réponse\nUn seul JSON conforme à `schema.json` : `bips_temoin` et `resultat`. Rien d'autre.\n")
    open(os.path.join(dossier, "consigne.md"), "w", encoding="utf-8").write(consigne)
    json.dump({"bips": bips}, open(os.path.join(dossier, "temoin.json"), "w"))
    return bips


def lire_reponse(txt, bips):
    """JSON du modèle → (resultat, son_entendu). son_entendu : True, False, ou None pour un film muet."""
    d = json.loads(re.sub(r"^```(?:json)?|```$", "", txt.strip(), flags=re.M))
    return d["resultat"], (None if bips is None else d.get("bips_temoin") == bips)


def message_son(entendu):
    return {True: "son entendu (témoin exact)", None: "film muet"}.get(
        entendu, "ATTENTION : son témoin raté, les notes sur le son ne sont pas fiables")


def analyser_codex(exe, video, sheets, prompt, schema, effort="high", model=None, timeout=2400):
    """Un relecteur neuf dans Codex, sans la configuration ni les plugins de l'utilisateur. Rend (resultat, meta)."""
    with tempfile.TemporaryDirectory() as d:
        bips = preparer(video, sheets, prompt, schema, d)
        os.remove(os.path.join(d, "temoin.json"))  # la bonne réponse ne reste pas à lire
        rep = os.path.join(d, "reponse.json")
        cmd = [exe, "exec", "-m", model or MODELE_CODEX, "-c", f"model_reasoning_effort={effort}", "-s", "read-only",
               "--skip-git-repo-check", "--ephemeral", "--ignore-user-config", "--json", "-C", d,
               "--output-schema", "schema.json", "-o", "reponse.json"]
        for i in range(1, min(len(sheets), PLANCHES_JOINTES) + 1):
            cmd += ["-i", f"planches/planche_{i:03d}.jpg"]
        t0 = time.time()
        secours = " Relancer, ou choisir --moteur gemini (clé OpenRouter, payé à l'usage)."   # jamais de bascule payante sans accord
        try:
            r = subprocess.run(cmd + ["-"], input=open(os.path.join(d, "consigne.md"), encoding="utf-8").read(), cwd=d,
                               capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=timeout)
        except subprocess.TimeoutExpired:
            sys.exit(f"Codex n'a pas fini en {timeout // 60} min.{secours}")
        if r.returncode or not os.path.exists(rep) or not os.path.getsize(rep):
            err = [l for l in r.stdout.splitlines() if '"error"' in l or '"turn.failed"' in l]
            sys.exit(f"Codex n'a pas répondu (code {r.returncode}) : {(err or r.stderr.splitlines() or ['?'])[-1][:500]}.{secours}")
        res, entendu = lire_reponse(open(rep, encoding="utf-8").read(), bips)
        u = {}
        for l in r.stdout.splitlines():
            if '"turn.completed"' in l:
                u = json.loads(l).get("usage", {})
        return res, {"moteur": "codex", "model": model or MODELE_CODEX, "cout": "compris dans l'abonnement ChatGPT", "cout_usd": 0,
                     "tokens_entree": u.get("input_tokens"), "tokens_sortie": u.get("output_tokens"),
                     "duree_s": round(time.time() - t0, 1), "son_entendu": entendu}


def posix(p):
    """Chemin absolu avec des / : utilisable tel quel dans Git Bash sous Windows."""
    return pathlib.Path(p).resolve().as_posix()


def preparer_natif(video, sheets, prompt, schema, dossier, script, out):
    """Dans Codex : prépare et dit quoi faire ; le modèle en cours écrit resultat.json, puis `script --terminer` valide."""
    if os.path.exists(os.path.join(dossier, "resultat.json")):
        os.remove(os.path.join(dossier, "resultat.json"))
    preparer(video, sheets, prompt, schema, dossier)
    print(f"À toi de regarder et d'écouter (GPT-6.3 Astra, sans clé ni autre modèle) :\n"
          f"1. Sous-agent neuf, qui n'a pas construit la vidéo : lire \"{posix(dossier)}/consigne.md\" et la suivre, dans ce dossier. "
          "Sans sous-agent et si tu as construit la vidéo : nouvelle conversation.\n"
          f"2. Écrire la réponse JSON dans \"{posix(dossier)}/resultat.json\" (sans ouvrir temoin.json).\n"
          f"3. Valider : bash \"{posix(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'run'))}\" {script} --terminer \"{posix(out)}\"")


def finir_natif(dossier):
    f = os.path.join(dossier, "resultat.json")
    if not os.path.exists(f):
        sys.exit(f"{f} absent : suis d'abord {dossier}/consigne.md")
    bips = json.load(open(os.path.join(dossier, "temoin.json")))["bips"]
    res, entendu = lire_reponse(open(f, encoding="utf-8").read(), bips)
    return res, {"moteur": "natif", "model": "modèle de la session Codex (conseillé : GPT-6.3 Astra)", "cout": "compris dans la session Codex", "cout_usd": 0,
                 "son_entendu": entendu}


def analyser_gemini(msgs, schema, nom, cle, effort="high", model=None, timeout=1200):
    import requests
    t0 = time.time()
    r = requests.post("https://openrouter.ai/api/v1/chat/completions", timeout=timeout,
                      headers={"Authorization": "Bearer " + cle, "Content-Type": "application/json", "X-Title": "video-toolbox"},
                      json={"model": model or MODELE_GEMINI, "messages": msgs, "reasoning": {"effort": effort}, "usage": {"include": True},
                            "response_format": {"type": "json_schema", "json_schema": {"name": nom, "strict": True, "schema": schema}}})
    if r.status_code != 200:
        sys.exit(f"OpenRouter {r.status_code} : {r.text[:400]}")
    data = r.json(); u = data.get("usage", {}); c = round(u.get("cost", 0) or 0, 4)
    txt = re.sub(r"^```(?:json)?|```$", "", data["choices"][0]["message"]["content"].strip(), flags=re.M)
    return json.loads(txt), {"moteur": "gemini", "model": data.get("model", model or MODELE_GEMINI), "cout": f"{c} $", "cout_usd": c,
                             "tokens_entree": u.get("prompt_tokens"), "tokens_sortie": u.get("completion_tokens"),
                             "duree_s": round(time.time() - t0, 1)}


def texte(msgs):
    """Consigne seule (système + texte) des messages construits pour Gemini, sans les médias."""
    u = msgs[1]["content"]
    return msgs[0]["content"] + "\n\n" + u[0]["text"]
