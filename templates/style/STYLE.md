# Style guide : {{NOM}}

version: 1 · créé: {{DATE}} · client / marque: {{NOM}}
statut: brouillon   <!-- passe à "validé" quand l'utilisateur a approuvé l'image de style -->
Valeurs exactes (couleurs, tailles, easings) : `style.json`. Ce fichier dit le pourquoi et les règles.

## 1. Identité
- Qui, quoi, pour qui :
- 3 mots pour l'ambiance :
- Références (liens, vidéos, captures dans `references/`) :

## 2. Logo (`logos/`)
- Version principale / version sur fond sombre :
- Placement, taille, marge, quand il apparaît :
- Interdits (déformer, recolorer, ombre...) :

## 3. Couleurs
- Rôle de chaque couleur (primaire, accent, fond, texte) et proportions :
- Contraste texte/fond mesuré : (rempli par `style.py check`)

### Design (tokens)
- Les tokens CSS (`--bg`, `--accent`, `--font-title`...) sont dérivés des couleurs et polices ci-dessus. Pour en forcer un, l'écrire dans le bloc `design` de `style.json` (ex. `"accent-2": "#27E1C1"`).
- La table complète (token | valeur | source) s'affiche avec `style.py apply` ; le résultat est dans `3-montage/style/design.md`.

## 4. Typographie (`polices/`)
- Titres / texte / chiffres :
- Taille minimale à l'écran, casse, interlignage :

## 5. Mouvement
- Énergie (posée, dynamique, nerveuse) :
- Easings et amortissement (voir `style.json`) :
- Ce qui bouge, ce qui ne bouge jamais :

## 6. Montage
- Rythme (durée moyenne d'un plan), coupes, transitions autorisées :
- Intro / outro (`modeles/`) :
- Sous-titres (mots par carton, casse phrase ou majuscules, position dans la zone sûre, taille) :

## 7. Son (`sons/`)
- Voix (ElevenLabs voice_id, ton) :
- Musique (genre, tempo, volume sous la voix), jingle :
- Loudness cible :

## 8. Génération IA
- Look visé (lumière, grain, caméra, palette) :
- Suffixe ajouté à chaque prompt :
- À ne jamais générer :
- Modèles préférés :

## 9. Textes et ton
- Tutoiement / vouvoiement, longueur des phrases, emojis :
- Mots de la marque (aussi dans `glossaire.txt`) :
- Appel à l'action habituel :

## 10. Formats
- Plateformes et ratios, zones de sécurité (vertical : 250 px en haut et en bas) :
- Miniature (style, texte, visage) :

## 11. À faire / À éviter
- À faire :
- À éviter :

## 12. Légal et validation
- Mentions obligatoires, droits musique et images :
- Qui valide, à quelle étape :

## Historique
- {{DATE}} : création
