---
name: heygen
description: Avatars vidéo parlants, traduction/doublage vidéo, HyperFrames, via le MCP HeyGen.
---

# heygen

> Connecteur : celui du plugin OU celui du compte claude.ai (« Openrouter MCP », « ElevenLabs », « Heygen MCP ») : chercher ses outils par nom avant de conclure qu'il manque. Une connexion `/mcp` ne s'applique qu'aux sessions ouvertes après.

MCP déclaré (HTTP `https://mcp.heygen.com/mcp/v1/`, authentification OAuth via `/mcp`). Skills officiels : fournis par le plugin HyperFrames de HeyGen (`hyperframes:*`, installé par setup.sh). HyperFrames appelle lui-même HeyGen pour les avatars via `hyperframes:media-use`. Générations payantes : confirmer avant.
