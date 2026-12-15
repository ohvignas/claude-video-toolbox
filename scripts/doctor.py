#!/usr/bin/env python3
"""État de video-toolbox : ce qui est installé, ce qui manque, et la commande pour chaque système.

  doctor.py              tableau lisible
  doctor.py --json       pour l'agent (pret, manque, comptes, cles, memoire, etape)
  doctor.py --comptes    interroge aussi les connecteurs (claude mcp list, ~20 s)
  doctor.py --cles       teste chaque clé enregistrée auprès de son service (jamais affichée)
  doctor.py --md         écrit PREREQUIS.md sur la sortie standard
Liste des prérequis : dependances.json. Bibliothèque standard seulement : marche avant l'installation.
"""
import importlib.util, json, os, pathlib, platform, re, shutil, subprocess, sys
HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
DEP = json.loads((HERE.parent / "dependances.json").read_text(encoding="utf-8"))
HOME = pathlib.Path(os.environ.get("VIDEO_TOOLBOX_HOME", pathlib.Path.home() / ".video-toolbox"))


def systeme():
    return {"Darwin": "mac", "Windows": "windows"}.get(platform.system(), "linux")


def sortie(cmd, timeout=20):
    exe = shutil.which(cmd[0])
    if not exe:
        return ""
    try:
        r = subprocess.run([exe] + cmd[1:], capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=timeout)
        return (r.stdout + r.stderr).strip()
    except (OSError, subprocess.TimeoutExpired):
        return ""


def num(v):
    return tuple(int(x) for x in re.findall(r"\d+", v)[:3])


def blender():
    """Blender installé depuis le site officiel n'est pas dans le PATH : même recherche que le lanceur des skills Blender."""
    try:
        f = HERE.parent / "skills" / "blender-core" / "scripts" / "run_in_blender.py"
        spec = importlib.util.spec_from_file_location("run_in_blender", f)
        m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
        return m.find_blender()
    except Exception:
        return None


def outil(o, s):
    absents = [b for b in [o["id"], *o.get("aussi", [])] if not shutil.which(b)]
    trouve = blender() if absents == ["blender"] else None
    if trouve:
        absents = []
    ok, detail = not absents, ("absent : " + ", ".join(absents) if absents else trouve or "")
    if ok and o.get("min"):
        m = re.search(r"\d+\.\d+\.\d+", sortie([o["id"], "--version"]))
        ok = bool(m) and num(m.group()) >= num(o["min"])
        detail = (m.group() if m else "version illisible") + ("" if ok else f" : il faut {o['min']} ou plus")
    return {"id": o["id"], "pour": o["pour"], "ok": ok, "obligatoire": o["obligatoire"], "detail": detail, "installer": o[s]}


def navigateur():
    c = pathlib.Path.home() / ".cache" / "hyperframes" / "chrome"
    return c.exists() and any(c.iterdir())


def plugin_hyperframes():
    codex = pathlib.Path(os.environ.get("CODEX_HOME", pathlib.Path.home() / ".codex"))
    ps = [b / "plugins/cache/hyperframes/hyperframes" for b in (pathlib.Path.home() / ".claude", codex)]
    return any(p.exists() and any(p.iterdir()) for p in ps)


def dans_codex():
    return bool(os.environ.get("CODEX_THREAD_ID") or os.environ.get("CODEX_SANDBOX"))


def comptes_codex():
    try:
        l = {s["name"]: s.get("auth_status") for s in json.loads(sortie(["codex", "mcp", "list", "--json"], timeout=60))}
    except (ValueError, KeyError, TypeError):
        l = {}
    return [{**c, "connecte": l.get(c["id"]) in ("o_auth", "bearer_token"), "connexion": f"codex mcp login {c['id']}"} for c in DEP["comptes"]]


def comptes():
    """Connecteurs vus par la CLI. Ceux du compte claude.ai peuvent ne pas y figurer : l'agent regarde aussi ses outils."""
    if dans_codex():
        return comptes_codex()
    txt = sortie(["claude", "mcp", "list"], timeout=90)
    r = []
    for c in DEP["comptes"]:
        lignes = [l for l in txt.splitlines() if re.match(rf"(.*[: ])?{c['id']}( mcp)?\s*:", l.split(" - ")[0], re.I) or re.match(rf"[^ ]*{c['id']}: ", l, re.I)]
        r.append({**c, "connecte": any("Connected" in l for l in lignes), "connexion": f"claude mcp login plugin:video-toolbox:{c['id']}"})
    return r


TESTS = {"OPENROUTER_API_KEY": ("https://openrouter.ai/api/v1/key", lambda k: {"Authorization": "Bearer " + k}),
         "ELEVENLABS_API_KEY": ("https://api.elevenlabs.io/v1/models", lambda k: {"xi-api-key": k})}


def tester(env, cle):
    """valide / refusée / non testée. La clé ne part que chez son propre service et n'est jamais affichée."""
    if env not in TESTS:
        return "non testée"
    import urllib.error, urllib.request
    url, h = TESTS[env]
    try:
        urllib.request.urlopen(urllib.request.Request(url, headers={**h(cle), "User-Agent": "video-toolbox"}), timeout=15)
        return "valide"
    except urllib.error.HTTPError as e:
        return "refusée" if e.code in (401, 403) else f"non testée (HTTP {e.code})"
    except OSError:
        return "non testée (réseau)"


def cles(test=False):
    try:
        import vault
    except Exception:
        vault = None
    r = []
    for c in DEP["cles"]:
        trousseau = None
        try:
            trousseau = vault.get(c["env"]) if vault else None
        except Exception:
            pass
        val = trousseau or os.environ.get(c["env"])
        d = {**c, "presente": bool(val), "source": "trousseau" if trousseau else ("environnement" if val else None)}
        if test and val:
            d["test"] = tester(c["env"], val)
        r.append(d)
    return r


def memoire_remplie():
    m = HOME / "MEMORY.md"
    return m.exists() and "statut: rempli" in m.read_text(encoding="utf-8")


def premier_projet():
    try:
        import projet
        return any(p.parent.name != "Styles" for p in projet.root().glob("*/PROJET.md"))
    except (Exception, SystemExit):
        return False


def etat(avec_comptes=False, test=False):
    s = systeme()
    libre = round(shutil.disk_usage(pathlib.Path.home()).free / 1e9, 1)
    outils = [outil(o, s) for o in DEP["outils"]]
    py = [{"id": p["module"], "pour": p["pour"], "ok": bool(shutil.which(p["module"]) if p.get("commande") else importlib.util.find_spec(p["module"])),
           "obligatoire": p.get("obligatoire", True)} for p in DEP["python"]]
    hf = [{"id": "plugin hyperframes", "pour": "création et rendu", "ok": plugin_hyperframes(), "obligatoire": bool(shutil.which("claude") or dans_codex())},
          {"id": "navigateur de rendu", "pour": "rendu HyperFrames", "ok": navigateur(), "obligatoire": True}]
    manque = [x["id"] for x in outils + py + hf if x["obligatoire"] and not x["ok"]]
    e = {"systeme": s, "disque_libre_go": libre, "disque_ok": libre >= DEP["disque_go"], "outils": outils, "python": py, "hyperframes": hf,
         "manque": manque, "pret": not manque, "cles": cles(test), "memoire": memoire_remplie(), "premier_projet": premier_projet()}
    if avec_comptes:
        e["comptes"] = comptes()
    e["etape"] = ("installer" if manque else "configurer" if not e["memoire"] else "premier projet" if not e["premier_projet"] else "pret")
    return e


def md():
    S = DEP["systemes"]
    L = ["# Prérequis de video-toolbox", "",
         "> Fichier tiré de `dependances.json` par `scripts/doctor.py --md` : ne pas le modifier à la main.", "",
         "Le prompt de départ du [README](README.md) installe tout ça. Cette page sert à vérifier ou à le faire toi-même. "
         f"Prévois {DEP['disque_go']} Go libres et une connexion internet.", "", "## Outils à installer", "",
         "| Outil | À quoi ça sert | Obligatoire |", "|---|---|---|"]
    L += [f"| {o['id']}{' ' + o['min'] + '+' if o.get('min') else ''} | {o['pour']} | {'oui' if o['obligatoire'] else 'option'} |" for o in DEP["outils"]]
    for s, nom in S.items():
        L += ["", f"### {nom}", ""] + [f"- {x}" for x in DEP["systeme_en_plus"][s]] + ["", "| Outil | Commande |", "|---|---|"]
        L += [f"| {o['id']} | " + (o[s] if o[s].startswith("http") else "`" + o[s].replace("|", "\\|") + "`") + " |" for o in DEP["outils"]]
    L += ["", "## Installé tout seul par `scripts/setup.sh`", "",
          "- Le plugin officiel HyperFrames et son navigateur de rendu.",
          "- Un Python isolé dans `~/.video-toolbox/venv` (ton Python n'est pas touché), avec :", "",
          "| Module | À quoi ça sert |", "|---|---|"] + [f"| {p['module']} | {p['pour']} |" for p in DEP["python"]]
    L += ["", "Téléchargé seulement à la première utilisation :", ""] + [f"- {x}" for x in DEP["a_la_premiere_utilisation"]]
    L += ["", "## Comptes (selon ce que tu veux faire)", "", "Aucun compte n'est nécessaire pour le motion design. Connexion par compte, sans clé.", "",
          "| Compte | À quoi ça sert | Utile pour |", "|---|---|---|"]
    L += [f"| [{c['nom']}]({c['lien']}){' *' if c.get('parrainage') else ''} | {c['pour']} | {c['quand']} |" for c in DEP["comptes"]]
    L += ["", "<sub>* Lien de parrainage de l'auteur, sans surcoût pour toi.</sub>", "", "## Clés (page locale, `/video-keys`)", "",
          "Rangées dans le trousseau du système, jamais dans un fichier ni dans le chat.", "", "| Clé | À quoi ça sert | Conseillée |", "|---|---|---|"]
    L += [f"| `{c['env']}` | {c['pour']} | {'oui' if c['recommandee'] else 'option'} |" for c in DEP["cles"]]
    return "\n".join(L) + "\n\n## Vérifier\n\n```bash\nscripts/run doctor.py\n```\n"


def main():
    for f in (sys.stdout, sys.stderr):
        if hasattr(f, "reconfigure"):
            f.reconfigure(encoding="utf-8")
    if "--md" in sys.argv:
        sys.stdout.write(md()); return 0
    e = etat("--comptes" in sys.argv, "--cles" in sys.argv)
    if "--json" in sys.argv:
        print(json.dumps(e, ensure_ascii=False, indent=1)); return 0
    def ligne(x):
        print(("OK  " if x["ok"] else "--  ") + f"{x['id']} : {x['pour']}" + ("" if x["obligatoire"] else " (option)") + (f" [{x['detail']}]" if x.get("detail") else ""))
        if not x["ok"] and x.get("installer"):
            print("      " + x["installer"])
    print(f"== {DEP['systemes'][e['systeme']]}, {e['disque_libre_go']} Go libres" + ("" if e["disque_ok"] else f" (conseillé : {DEP['disque_go']} Go)"))
    for titre, k in (("Outils", "outils"), ("Python isolé", "python"), ("HyperFrames", "hyperframes")):
        print(f"== {titre}")
        for x in e[k]:
            ligne(x)
    if "comptes" in e:
        print("== Comptes")
        for c in e["comptes"]:
            print(("OK  " if c["connecte"] else "--  ") + f"{c['nom']} : {c['pour']}" + ("" if c["connecte"] else f"\n      {c['connexion']}"))
    print("== Clés")
    for c in e["cles"]:
        print(("OK  " if c["presente"] else "--  ") + f"{c['env']} : {c['pour']}" + (f" [{c['source']}{', ' + c['test'] if c.get('test') else ''}]" if c["presente"] else ""))
    print("== Mémoire\n" + ("OK  remplie" if e["memoire"] else "--  à remplir : /video-start"))
    print("\n" + {"installer": "Il manque : " + ", ".join(e["manque"]) + ". Lance : bash scripts/setup.sh --outils",
                  "configurer": "Installation complète. Suite : /video-start (comptes, clés, mémoire).",
                  "premier projet": "Tout est configuré. Suite : /video-start (premier projet).", "pret": "Tout est prêt."}[e["etape"]])
    return 0


if __name__ == "__main__":
    sys.exit(main())
