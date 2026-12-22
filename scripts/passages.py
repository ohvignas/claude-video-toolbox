#!/usr/bin/env python3
"""Corriger un film déjà jugé, sans boucle sans fin : 4 passages au plus, seulement les plans qui bloquent, puis UN rendu complet.

  passages.py defauts <liste.json>      ce que les juges ont trouvé : [{"id","plan","gravite","defaut","correction"}] (gravite : bloquant | majeur | mineur)
  passages.py ouvrir                    ouvre le passage suivant et donne les seuls plans à corriger ; refusé après le 4e, ou si le dernier n'a rien amélioré
  passages.py planches                  images des seuls plans du passage, sans rendu : 4-controle/passages/N/plan-<id>.jpg
  passages.py clore <validation.json>   avis d'un agent neuf qui a regardé les planches : {"resultats":[{"id","resolu","preuve"}],"nouveaux":[défauts]}
  passages.py accepter <id> "<raison>"  l'utilisateur garde ce défaut
  passages.py etat                      où on en est
Option : --projet <dossier>. État : 4-controle/passages/etat.json. `rendu.py` lit ce fichier et refuse un rendu complet tant qu'un plan bloque.
Un passage est utile s'il reste moins de bloquants, ou autant de bloquants et moins de majeurs. Bibliothèque standard seulement.
"""
import concurrent.futures as cf, json, os, pathlib, subprocess, sys, time

MAX = 4
GRAVITES = ("bloquant", "majeur", "mineur")
R = pathlib.Path(__file__).resolve().parent


class Refus(Exception):
    """L'action demandée ferait un passage inutile ou de trop."""


def projet_de(d=None):
    d = pathlib.Path(d or os.getcwd()).resolve()
    return next((x for x in (d, *d.parents) if (x / "PROJET.md").exists()), None)


def fichier(p): return pathlib.Path(p) / "4-controle/passages/etat.json"


def lire(p):
    f = fichier(p)
    return json.loads(f.read_text(encoding="utf-8")) if f.exists() else None


def ecrire(p, e):
    f = fichier(p); f.parent.mkdir(parents=True, exist_ok=True); tmp = f.with_suffix(".tmp")
    tmp.write_text(json.dumps(e, ensure_ascii=False, indent=1), encoding="utf-8"); tmp.replace(f)


def plans(p):
    return {str(x["id"]): x for x in json.loads((pathlib.Path(p) / "3-montage/plans.json").read_text(encoding="utf-8"))["plans"]}


def restants(e, *g):
    return [d for d in e["defauts"] if d["etat"] == "ouvert" and d["gravite"] in (g or GRAVITES[:2])]


def score(e): return [len(restants(e, "bloquant")), len(restants(e, "majeur"))]


def en_cours(e): return e["passages"][-1] if e["passages"] and e["passages"][-1]["utile"] is None else None


def fini(e):
    """Raison d'arrêter les corrections, ou None."""
    if en_cours(e): return None
    if not restants(e): return "plus aucun plan ne bloque"
    if len(e["passages"]) >= MAX: return f"{MAX} passages faits, c'est le maximum"
    if e["passages"] and not e["passages"][-1]["utile"]: return "le dernier passage n'a rien amélioré"
    return None


def _ajouter(p, e, liste):
    connus, ids = plans(p), {d["id"] for d in e["defauts"]}
    for d in liste:
        manque = [k for k in ("id", "plan", "gravite", "defaut", "correction") if not str(d.get(k, "")).strip()]
        if manque: raise Refus(f"défaut incomplet {d.get('id', '?')} : {', '.join(manque)}")
        if d["gravite"] not in GRAVITES: raise Refus(f"{d['id']} : gravité inconnue « {d['gravite']} »")
        if str(d["plan"]) not in connus: raise Refus(f"{d['id']} : le plan {d['plan']} n'est pas dans plans.json")
        if d["id"] in ids: raise Refus(f"{d['id']} : identifiant déjà utilisé")
        ids.add(d["id"]); e["defauts"].append({**{k: d[k] for k in ("id", "gravite", "defaut", "correction")}, "plan": str(d["plan"]), "etat": "ouvert"})


def defauts(p, liste):
    e = lire(p) or {"defauts": [], "passages": [], "rendu_apres": None}
    if en_cours(e): raise Refus("un passage est ouvert : le clore d'abord")
    _ajouter(p, e, liste); ecrire(p, e); return e


def ouvrir(p):
    e = lire(p)
    if not e: raise Refus("aucun défaut enregistré : passages.py defauts <liste.json>")
    if en_cours(e): raise Refus(f"le passage {len(e['passages'])} est déjà ouvert")
    if fini(e): raise Refus(f"pas de nouveau passage : {fini(e)}")
    l = restants(e); ordre = list(plans(p))
    e["passages"].append({"n": len(e["passages"]) + 1, "plans": sorted({d["plan"] for d in l}, key=ordre.index), "defauts": [d["id"] for d in l],
                          "avant": score(e), "apres": None, "utile": None, "ouvert": time.time()})
    ecrire(p, e); return e


def instants(plan, n=9):
    """n instants répartis dans le plan ; un plan court en a moins (0,3 s au moins entre deux)."""
    a, b = plan["debut"] + .15, plan["fin"] - .1; k = max(2, min(n, int((b - a) / .3) + 1))
    return [round(a + (b - a) * i / (k - 1), 2) for i in range(k)]


def planche(p, n, i): return fichier(p).parent / str(n) / f"plan-{i}.jpg"


def planches(p):
    e = lire(p); c = e and en_cours(e)
    if not c: raise Refus("aucun passage ouvert")
    P = plans(p); m = pathlib.Path(p) / "3-montage"; planche(p, c["n"], "x").parent.mkdir(parents=True, exist_ok=True)
    def une(i):
        f = planche(p, c["n"], i)
        r = subprocess.run(["node", str(R / "planche.mjs"), str(m), str(f), ",".join(map(str, instants(P[i])))], capture_output=True, text=True, timeout=180)
        if r.returncode or "ERREUR" in r.stdout: raise Refus(f"plan {i} : {(r.stderr or r.stdout)[-400:]}")
        return f
    with cf.ThreadPoolExecutor(2) as x: return list(x.map(une, c["plans"]))


def clore(p, v):
    e = lire(p); c = e and en_cours(e)
    if not c: raise Refus("aucun passage ouvert")
    page = (pathlib.Path(p) / "3-montage/index.html").stat().st_mtime
    vieux = [i for i in c["plans"] if not planche(p, c["n"], i).exists() or planche(p, c["n"], i).stat().st_mtime < page]
    if vieux: raise Refus(f"planches absentes ou plus vieilles que le montage : plans {', '.join(vieux)}. Relancer passages.py planches")
    avis = {r["id"]: r for r in v.get("resultats", [])}
    sans = [i for i in c["defauts"] if i not in avis or not isinstance(avis[i].get("resolu"), bool) or not str(avis[i].get("preuve", "")).strip()]
    sans = [i for i in sans if next(d for d in e["defauts"] if d["id"] == i)["etat"] == "ouvert"]
    if sans: raise Refus(f"avis ou preuve manquants : {', '.join(sans)}")
    for d in e["defauts"]:
        if d["id"] in c["defauts"] and d["etat"] == "ouvert" and avis[d["id"]]["resolu"]: d.update(etat="resolu", preuve=avis[d["id"]]["preuve"], passage=c["n"])
    _ajouter(p, e, v.get("nouveaux", []))
    c["apres"] = score(e); c["utile"] = c["apres"] < c["avant"]; ecrire(p, e); return e


def accepter(p, i, raison):
    e = lire(p); d = next((d for d in (e or {"defauts": []})["defauts"] if d["id"] == i), None)
    if not d or not raison.strip(): raise Refus(f"{i} : défaut inconnu, ou raison vide")
    d.update(etat="accepte", preuve=raison); ecrire(p, e); return e


def refus_rendu(p, complet=True):
    """Pourquoi refuser un rendu du film entier, ou None. complet=False : autre format d'un film déjà validé."""
    e = lire(p) if p else None
    if not e: return None
    if en_cours(e): return f"passage {en_cours(e)['n']} ouvert : valider les plans {', '.join(en_cours(e)['plans'])} avant de rendre le film"
    if not fini(e): return f"plans à corriger d'abord : {', '.join(sorted({d['plan'] for d in restants(e)}))} (passages.py ouvrir)"
    if complet and e["rendu_apres"] == len(e["passages"]) and e["passages"]: return "film déjà rendu depuis le dernier passage"
    return None


def marquer_rendu(p):
    e = lire(p) if p else None
    if e: e["rendu_apres"] = len(e["passages"]); ecrire(p, e)


def texte(e):
    if not e: return "Aucun défaut enregistré."
    l = [f"Passage {c['n']}/{MAX} · plans {', '.join(c['plans'])} · bloquants, majeurs : {c['avant']} → {c['apres'] or '…'} · {'en cours' if c['utile'] is None else 'utile' if c['utile'] else 'INUTILE'}" for c in e["passages"]]
    l += [f"  {d['gravite']} {d['id']} · plan {d['plan']} : {d['defaut']} → {d['correction']}" for d in restants(e)]
    f = fini(e)
    if en_cours(e): l.append("Suite : corriger ces plans, `passages.py planches`, avis d'un agent neuf, `passages.py clore`.")
    elif f: l.append(f"Corrections finies : {f}. Rendu complet autorisé." + (" Dire à l'utilisateur ce qui reste ci-dessus." if restants(e) else ""))
    else: l.append(f"Suite : `passages.py ouvrir` ({MAX - len(e['passages'])} passage(s) possible(s)).")
    return "\n".join(l)


def main(a):
    p = None
    if "--projet" in a: i = a.index("--projet"); p = pathlib.Path(a[i + 1]).resolve(); a = a[:i] + a[i + 2:]
    p = p or projet_de(); js = lambda f: json.loads(pathlib.Path(f).read_text(encoding="utf-8"))
    try:
        if not a or a[0] in ("-h", "--help"): print(__doc__); return 0 if a else 2
        if not p: raise Refus("projet introuvable (PROJET.md) : --projet <dossier>")
        if a[0] == "defauts": e = defauts(p, js(a[1]))
        elif a[0] == "ouvrir": e = ouvrir(p)
        elif a[0] == "planches": print("\n".join(map(str, planches(p)))); return 0
        elif a[0] == "clore": e = clore(p, js(a[1]))
        elif a[0] == "accepter": e = accepter(p, a[1], a[2])
        elif a[0] == "etat": e = lire(p)
        else: print(__doc__); return 2
        print(texte(e)); return 0
    except IndexError: print(__doc__); return 2
    except (Refus, OSError, ValueError) as x: print(f"REFUSÉ : {x}"); return 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
