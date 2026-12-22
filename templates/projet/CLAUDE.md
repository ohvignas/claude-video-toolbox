# Projet vidéo « {{NOM}} » (video-toolbox)

Lis `PROJET.md` d'abord, mets-le à jour à chaque décision, coût et livraison.

**Style guide obligatoire.** La ligne `style:` de `PROJET.md` dit lequel. S'il dit `aucun` : propose les styles existants (`style.py list`) ou crée-en un avec l'utilisateur (`/video-style`), puis `style.py apply <style>`. Applique `3-montage/style/` (style.css, style.js, logos, polices) à tout : couleurs, polices, mouvement, montage, sous-titres, voix, prompts IA. Un écart = noté dans « Écarts au style ».
Un logo, une police, une couleur ou un son de marque donné par l'utilisateur va dans le style (`style.py add <style> <fichier>`), pas dans `1-sources/`.

Prochaine étape : `circuit.py suite`. Les lignes `script`, `storyboard`, `qa` et `revue` de `PROJET.md` passent à `validé le <date>` au feu vert, jamais avant.

Où ranger :
- `1-sources/` fichiers fournis, jamais modifiés.
- `2-generes/` voix, musique, plans IA ; tracer prompt, modèle, coût dans `2-generes/log.jsonl`.
- `3-montage/` projet HyperFrames + `timing.json`, `edl.json`, `shotlist.json`.
- `4-controle/` rapports QA chiffrés.
- `5-exports/` fichiers finaux `{{SLUG}}_<plateforme>.mp4`.
- `6-publication/` titres, descriptions, liens.

Rien en dehors de ces dossiers. Pas de clé API ici. Fini = export + QA chiffrée OK + PROJET.md à jour.
