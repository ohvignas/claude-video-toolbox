#!/usr/bin/env python3
"""Hook SessionStart : crée la mémoire utilisateur au premier lancement et l'injecte dans le contexte."""
import json, os, pathlib, datetime, re
HOME = pathlib.Path(os.environ.get("VIDEO_TOOLBOX_HOME", pathlib.Path.home() / ".video-toolbox"))
TPL = pathlib.Path(__file__).resolve().parent.parent / "templates" / "memory"
new = not (HOME / "MEMORY.md").exists()
try:
    HOME.mkdir(parents=True, exist_ok=True); (HOME / "projects").mkdir(exist_ok=True)
    for t in [*TPL.glob("*.md"), *TPL.glob("*.txt")]:
        if not (HOME / t.name).exists(): (HOME / t.name).write_text(t.read_text().replace("{{DATE}}", datetime.date.today().isoformat()))
except OSError as e:
    print(json.dumps({"hookSpecificOutput": {"hookEventName": "SessionStart", "additionalContext": f"video-toolbox : mémoire indisponible ({e})."}})); raise SystemExit(0)
mem = (HOME / "MEMORY.md").read_text()
# Logique du plugin (CLAUDE.md du plugin : pas chargé tout seul par Claude Code), toujours transmise en entier
logic = TPL.parent.parent / "CLAUDE.md"
logic = logic.read_text(encoding="utf-8") if logic.exists() else ""
MAX = 8500   # Claude Code n'injecte qu'un aperçu au-delà de 10 000 caractères ; le reste sert aux messages ajoutés plus bas
def extrait(txt, n, f): return txt if len(txt) <= n else f"{txt[:max(n, 0)]}\n[coupé : lire la suite dans {f}]"
if new or "statut: à remplir" in mem:
    ctx = (f"video-toolbox : mémoire utilisateur {'créée' if new else 'présente'} dans {HOME}, pas encore remplie. "
           "Démarrage pas terminé : dès le premier message, propose-lui `/video-start` (comptes, clés, mémoire, premier projet). S'il a déjà une demande précise, traite-la d'abord.")
else:
    models = (HOME / "models.md").read_text() if (HOME / "models.md").exists() else ""
    avant, titre, choix = models.partition("## Mes choix")
    if titre: models = titre + choix.rstrip() + "\n\n" + avant   # les choix passés d'abord : s'il faut couper, c'est le classement
    place = MAX - len(logic)   # la mémoire passe d'abord, les modèles prennent le reste (800 au moins)
    models = extrait(models, max(800, place - len(mem)), HOME / "models.md")
    mem = extrait(mem, place - len(models), HOME / "MEMORY.md")
    ctx = (f"video-toolbox — mémoire de l'utilisateur ({HOME}/MEMORY.md). Applique-la à toute tâche vidéo ; "
           f"mets-la à jour quand l'utilisateur exprime une préférence durable.\n\n{mem}\n\n--- models.md (extrait) ---\n{models}")
ctx = logic + "\n\n" + ctx
# Plug and play : première installation lancée seule, en arrière-plan
setup = TPL.parent.parent / "scripts" / "setup.sh"
log, lock = HOME / "setup.log", HOME / "setup.running"
if not (HOME / "venv").exists() and setup.exists():
    import subprocess, time
    if not lock.exists() or time.time() - lock.stat().st_mtime > 1800:
        try:
            lock.write_text(str(time.time()))
            subprocess.Popen(["bash", "-c", f'bash "{setup}" > "{log}" 2>&1; rm -f "{lock}"'],
                             stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
        except OSError:
            pass
    ctx += (f"\n\nvideo-toolbox : première installation en cours en arrière-plan (journal : {log}, 3 à 10 min). "
            "Si l'utilisateur lance une tâche vidéo avant la fin, dis-le-lui ; à la fin, lis le journal et signale les lignes « -- ».")
# Styles disponibles (charte par client / marque)
try:
    import sys as _s; _s.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
    import projet as _pj
    sr = _pj.root() / "Styles"
    names = sorted(p.name for p in sr.glob("*") if (p / "style.json").exists()) if sr.exists() else []
    ctx += ("\n\nvideo-toolbox — styles disponibles : " + ", ".join(names) + f" ({sr}). Chaque vidéo doit utiliser un style : `style.py current` puis `apply`. Pas de style client → `defaut` (livré) ; proposer `/video-style` si la vidéo est pour une marque." if names
            else "\n\nvideo-toolbox — styles livrés : defaut, clair, minimal. Pas de style client → `defaut` (livré) ; proposer `/video-style` si la vidéo est pour une marque.")
except Exception:
    pass
lu = HOME / "last_update"
try:
    age = (datetime.date.today() - datetime.date.fromisoformat(lu.read_text().strip())).days if lu.exists() else None
except ValueError:
    age = None
# Mise à jour automatique (HyperFrames = dernière CLI, plugin, dépendances) : en arrière-plan, au plus une fois par 24 h
auto = os.environ.get("VIDEO_TOOLBOX_AUTO_UPDATE", "1") != "0" and not re.search(r"^mise_a_jour_auto:\s*(non|no|off|0)", (HOME / "MEMORY.md").read_text(), re.M | re.I)
etat = HOME / "maj.json"
try:
    e = json.loads(etat.read_text()) if etat.exists() else {}
    if e.get("change") and not e.get("annonce"):
        h, v = e.get("hyperframes", {}), e.get("video_toolbox", {})
        ctx += (f"\n\nvideo-toolbox : mise à jour automatique faite ({e.get('date')}) : HyperFrames {h.get('avant') or 'aucun'} → {h.get('apres')}, "
                f"video-toolbox {v.get('avant') or '?'} → {v.get('apres')}. Dis-le en une ligne à l'utilisateur, et que les nouveaux skills ne sont chargés qu'après un redémarrage de Claude Code.")
        e["annonce"] = True; etat.write_text(json.dumps(e, ensure_ascii=False, indent=1))
except (OSError, ValueError):
    pass
maj = TPL.parent.parent / "scripts" / "maj_auto.sh"
if auto and (HOME / "venv").exists() and not lock.exists() and maj.exists():
    import subprocess
    try:
        subprocess.Popen(["bash", "-c", f'bash "{maj}" >> "{HOME / "maj.log"}" 2>&1'],
                         stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
    except OSError:
        pass
elif not auto and (age is None or age > 14) and not lock.exists():
    ctx += f"\n\nvideo-toolbox : stack pas mise à jour depuis {'jamais' if age is None else str(age) + ' jours'} (mise à jour automatique coupée). Propose `/video-update` une fois, à un moment calme."
print(json.dumps({"hookSpecificOutput": {"hookEventName": "SessionStart", "additionalContext": ctx}}))
