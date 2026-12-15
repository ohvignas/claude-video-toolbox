---
name: publish
description: Publier une vidéo finie sur YouTube, TikTok, Instagram (Reels), Facebook ou LinkedIn via le connecteur treg - titre, description, tags, miniature, confidentialité. Utiliser après /video-export quand l'utilisateur veut mettre en ligne.
---

# Publier (treg)

Connecteur distant `https://treg.to/mcp/`, déclaré par le plugin. Première fois : `/mcp` → treg → Authenticate, puis relier les comptes de chaque plateforme dans treg. Les appels de publication sont gratuits ; ils utilisent les comptes de l'utilisateur.

## Règle absolue
Publier est public et difficile à annuler. **Toujours** montrer le récapitulatif (plateforme, compte, fichier, titre, description, tags, confidentialité, date) et attendre un « oui » explicite de l'utilisateur pour chaque plateforme. Par défaut : **privé / brouillon** (`private`, `SELF_ONLY`), passage en public seulement si l'utilisateur le demande.

## Étapes
0. Droits : la section « Médias et droits » de `PROJET.md` couvre chaque musique, plan, image, voix et police du film. Une ligne sans source ou sans licence pour cette plateforme → le dire et demander avant de publier ; mettre les mentions exigées dans la description.
1. Fichier : sortie de `/video-export` au bon format (YouTube 16:9 ; TikTok / Reels / Shorts 9:16, ≤ 60 s pour Shorts). Vérifier taille et durée avec `ffprobe`.
2. Textes : titre, description, tags, chapitres depuis la transcription ; ton et mots-clés de `~/.video-toolbox/MEMORY.md`. Les faire valider.
3. Trouver l'endpoint : `catalog_search` (« upload video youtube », « publish tiktok », « instagram reel », « facebook page video », « linkedin video ») puis `catalog_get` pour les paramètres exacts. Ne jamais deviner un paramètre.
4. Appeler (`call`) avec le modèle de l'endpoint :
   | Plateforme | Endpoints treg |
   |---|---|
   | YouTube | `youtube.youtube.video.upload` (resumable) |
   | TikTok | `tiktok.tiktok.video.publish.init` puis `tiktok.tiktok.publish.status` |
   | Instagram | `instagram.instagram.media.container.create` puis `instagram.instagram.post.publish` |
   | Facebook | `facebook.facebook.page.video.create` |
   | LinkedIn | `linkedin.linkedin.video.upload.init` → `.finalize` → `linkedin.linkedin.user.post.create` |
5. Vérifier le statut et donner le lien. Noter dans `PROJET.md` du projet et `6-publication/` : plateforme, lien, date, confidentialité.

X (Twitter) : pas d'endpoint de publication dans treg pour l'instant ; livrer le fichier `/video-export … x` à mettre en ligne à la main.

## Style
Titres et descriptions suivent la section 9 de `STYLE.md` (ton, mots de la marque, appel à l'action) ; miniature selon la section 10.
