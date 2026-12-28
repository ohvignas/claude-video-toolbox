---
name: style-guide
description: Style guides vidéo par client ou par marque (couleurs, polices, logo, mouvement, montage, sous-titres, voix, musique, prompts IA, ton, formats, interdits). Utiliser dès qu'une vidéo commence, dès que l'utilisateur parle de charte, de style, de couleurs, de logo, de police, de marque, de client, ou donne un fichier de marque. Chaque projet doit avoir un style ; s'il n'y en a pas, en choisir ou en créer un.
---
# Style guides

Marque sans univers visuel fort : proposer un des 15 mondes de `references/mondes-graphiques.md` (règles de palette, lumière, fonds, typographie), puis le traduire en `style.json`.

Un style guide = la charte d'un client ou d'une marque, réutilisée sur tous ses projets. Tout ce qui se voit ou s'entend en dépend.
Dossier : `<Projets video>/Styles/<nom>/` (`style.py path <nom>`).

```
Styles/cafe-lumiere/
  STYLE.md        la charte lisible : 12 sections + historique
  style.json      les valeurs exactes (hex, px, easings, voix, suffixe de prompt)
  glossaire.txt   noms propres pour les sous-titres
  logos/  polices/  sons/  references/  modeles/
```
Outil : `${CLAUDE_PLUGIN_ROOT}/scripts/run style.py <commande>` (`list`, `new`, `add`, `palette`, `check`, `apply`, `current`, `check-video`).

## Au début de chaque vidéo (obligatoire)
1. `style.py current` : le projet a-t-il un style ?
2. Si non : pas de style lié → `defaut` (livré) ; si la vidéo est pour une marque ou un client, `style.py list` puis demande lequel (un mot suffit), ou propose d'en créer un (`new "X" --from Y` pour partir d'un proche).
   - Aucun style client → « On en crée un en 3 minutes ? Comment on l'appelle (nom du client ou de la marque) ? »
   - L'utilisateur est pressé → style `rapide` à partir de 3 réponses (couleurs, police, ambiance), marqué brouillon, à compléter plus tard.
3. `style.py apply <style>` : copie le style dans `3-montage/style/` et note `style:` dans `PROJET.md`.

## Créer un style (avec l'utilisateur, 3 questions à la fois au plus)
Sources, de la plus rapide à la plus longue ; utilise ce que l'utilisateur a :
- **Fichiers** (logo, police, brand book PDF, jingle) → `style.py add <style> <fichiers>` range tout ; un logo donne la palette (`palette`) à **proposer**, jamais écrire sans accord.
- **Site web** → lire couleurs et polices dans sa page et sa CSS (outil web), proposer.
- **Figma** → skill `hyperframes:figma` (tokens, logo).
- **Vidéo de référence** → captures (`ffmpeg -vf fps=1/3`), `palette` sur 3 images, décrire rythme et transitions observés.
- **Rien** → questions : 3 mots d'ambiance · 2 couleurs · une marque qu'il aime → propose 2 pistes (palette + police + énergie), il choisit.
Ensuite, remplir les 12 sections de `STYLE.md` et `style.json` avec des **chiffres** (hex, px, s, dB), lancer `style.py check`, corriger les FAIL de contraste.
**Police** : toujours le fichier (`.ttf`, `.otf`, `.woff2`) dans `polices/`, sauf Inter. Sans fichier, le rendu remplace la police en silence ; `style.py check` le signale.

**Image de style** : une image fixe au format principal du style (1920×1080 ou 1080×1920 : titre, sous-titre, logo, couleurs), faite dans le premier projet qui utilise le style (après `apply`, une capture `hf snapshot`), ou en page HTML simple rendue par le navigateur de rendu. La montrer. Seulement après son accord : `statut: validé`.

## Fichiers donnés en cours de route
Logo, police, couleur, jingle, voix, capture de référence = **style**, pas projet : `style.py add <style> <fichier>` (puis `apply` pour mettre à jour le projet). Rushes et images propres à une vidéo = `1-sources/`.
Couleur ou règle dite à l'oral (« jamais de rouge », « toujours tutoyer ») → l'écrire dans `STYLE.md` (À éviter / Textes) et `style.json` si chiffrable, ajouter une ligne à l'historique.

## Appliquer le style partout
- HyperFrames : `<link rel="stylesheet" href="style/style.css">` et `<script src="style/style.js">` ; couleurs `var(--couleur-*)`, polices `var(--police-titre)`, easings `STYLE.mouvement.ease_entree`, amortissement `STYLE.mouvement.amortissement`. Aucune couleur ni police en dur. Un ease signature déclaré par un preset (`signature: { ease, raison }`, voir `motion-presets`) n'est pas un écart au style ; tout le reste du mouvement vient de `STYLE.mouvement` via `M`.
- Logo : `STYLE.logo` (fichier, position, largeur, marge, apparition).
- Sous-titres : `STYLE.sous_titres` ; noms propres : `3-montage/glossaire.txt` (`captions.py --glossary`).
- Voix et musique : `STYLE.son` (voice_id ElevenLabs, musique, volume, LUFS).
- Génération IA : ajouter `STYLE.generation.suffixe_prompt`, respecter `negatif` et `ratio`, préférer `modeles_preferes`.
- Textes à l'écran et descriptions : section 9 (ton, mots, appel à l'action).

## Faire évoluer
Changement durable → modifier le style, `version` +1, ligne d'historique, puis `apply` sur les projets en cours. Changement pour un seul projet → « Écarts au style » de `PROJET.md`, pas dans le style.
Le projet garde une copie figée du style (`3-montage/style/`) : rouvrir un vieux projet redonne son look d'origine.

## Contrôle
`style.py check-video <film.mp4>` : part de l'image hors palette et couleurs fautives (PASS si < 3 % sur la pire image ; footage réel : juger au cas par cas). Le relecteur vérifie aussi : polices du style, logo présent et à la bonne place, taille du texte ≥ `texte_min_px`, contraste ≥ 4.5:1.

À penser quand on crée un style : variante fond sombre du logo, zones de sécurité du vertical, miniature, intro/outro, mentions légales et droits de la musique, licence des polices, qui valide côté client.
