#!/usr/bin/env python3
"""Lance un serveur MCP en lui passant ses clés depuis le trousseau, sans fichier ni export dans le terminal.
Usage (.mcp.json) : keyrun.py MA_CLE [AUTRE_CLE...] -- commande-du-serveur (pour un futur connecteur local qui exige une clé)"""
import os, sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import vault
args = sys.argv[1:]
if "--" not in args: sys.exit("usage: keyrun.py CLE... -- commande args")
i = args.index("--"); names, cmd = args[:i], args[i + 1:]
missing = []
for n in names:
    if not os.environ.get(n):
        v = vault.get(n) if vault.available() else None
        if v: os.environ[n] = v
        else: missing.append(n)
if missing:
    print(f"video-toolbox : clé(s) manquante(s) {', '.join(missing)}. Ajoute-les avec /video-keys (page locale sécurisée).", file=sys.stderr)
os.execvp(cmd[0], cmd)
