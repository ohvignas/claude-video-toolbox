#!/usr/bin/env python3
"""Codex n'a pas de commandes de plugin : chaque commands/video-*.md devient un petit skill dans codex-skills/.

  codex_skills.py     réécrit codex-skills/ (à relancer après l'ajout ou le changement de description d'une commande)
Claude Code n'utilise pas ce dossier (il lit commands/). Bibliothèque standard seulement.
"""
import json, pathlib, re, shutil
R = pathlib.Path(__file__).resolve().parent.parent


def skills():
    r = {}
    for c in sorted((R / "commands").glob("video-*.md")):
        d = re.search(r"^description: (.+)$", c.read_text(encoding="utf-8"), re.M).group(1)
        r[c.stem] = (f"---\nname: {c.stem}\ndescription: {json.dumps(d, ensure_ascii=False)}\n---\n"
                     f"<!-- Écrit par scripts/codex_skills.py : ne pas modifier à la main. -->\n"
                     "Racine du plugin (`$P`, et `${CLAUDE_PLUGIN_ROOT}` dans tous les textes) = le dossier deux niveaux au-dessus de ce `SKILL.md`, en chemin absolu.\n"
                     f"1. Lis `../../AGENTS.md`, section « Dans Codex », et `../../CLAUDE.md` si tu ne les as pas déjà lus.\n"
                     f"2. Lis `../../commands/{c.stem}.md` et suis-le. `$ARGUMENTS` = ce que l'utilisateur a écrit après le nom du skill.\n")
    return r


if __name__ == "__main__":
    out = R / "codex-skills"
    shutil.rmtree(out, ignore_errors=True)
    for nom, txt in skills().items():
        (out / nom).mkdir(parents=True); (out / nom / "SKILL.md").write_text(txt, encoding="utf-8")
    print(f"{len(skills())} skills -> {out}")
