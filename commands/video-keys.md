---
description: Ouvrir la page locale sécurisée pour gérer tes clés (trousseau du système)
---
Lance en arrière-plan `${CLAUDE_PLUGIN_ROOT}/scripts/run keys_ui.py` et donne à l'utilisateur l'URL qu'il affiche (elle s'ouvre aussi dans son navigateur). Rappelle : les connecteurs ElevenLabs, HeyGen, OpenRouter et Higgsfield se branchent par compte via `/mcp`, sans clé ; la page sert seulement aux scripts optionnels. Ne demande jamais une clé dans le chat. Si le module keyring manque : `pip install keyring`.
