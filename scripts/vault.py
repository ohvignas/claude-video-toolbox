#!/usr/bin/env python3
"""Coffre de clés video-toolbox : trousseau du système (Keychain macOS, Credential Manager Windows, Secret Service Linux).
Aucune clé n'est jamais écrite dans un fichier du plugin ni dans la mémoire."""
import json, os, pathlib, sys
REG = json.loads((pathlib.Path(__file__).resolve().parent / "keys_registry.json").read_text())
SERVICE = os.environ.get("VIDEO_TOOLBOX_KEYRING_SERVICE", REG["service_name"])
try:
    import keyring
except ImportError:
    keyring = None

def available():
    return keyring is not None

def get(name):
    return keyring.get_password(SERVICE, name) if keyring else None

def put(name, value):
    if not keyring: raise RuntimeError("module keyring absent : bash scripts/setup.sh")
    keyring.set_password(SERVICE, name, value)

def delete(name):
    if keyring and keyring.get_password(SERVICE, name) is not None:
        keyring.delete_password(SERVICE, name)

def status():
    return {k["env"]: bool(os.environ.get(k["env"]) or get(k["env"])) for k in REG["keys"]}

if __name__ == "__main__":  # vault.py status
    if not available(): print("keyring absent : bash scripts/setup.sh"); sys.exit(1)
    for k, ok in status().items(): print(("OK " if ok else "-- ") + k)
