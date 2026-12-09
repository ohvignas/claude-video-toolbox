# Agents video-toolbox

> Agent autre que Claude Code (Codex, Gemini CLI, Cursor…) : lis d'abord `CLAUDE.md` (toute la logique). `${CLAUDE_PLUGIN_ROOT}` = la racine de ce dépôt. Skills = `skills/*/SKILL.md` (lis celui du métier avant d'agir), commandes = `commands/*.md` (des prompts à suivre). Les deux rôles ci-dessous = deux sous-agents, ou deux passes séparées si ton agent n'en a pas : le relecteur ne réutilise rien du raisonnement du constructeur. Si ton agent sait générer lui-même image, vidéo ou voix, propose-le comme une option de plus, avec son coût, au moment du choix de modèle.

Deux agents. Celui qui construit ne valide jamais son propre travail.

## video-director (réalisateur)
- Quand : une vidéo complète ou de plus de 15 s, plusieurs départements.
- Fait : ouvre ou crée le dossier projet, vérifie qu'il a un style guide (sinon le fait choisir ou créer avec l'utilisateur), écrit le brief et l'horloge dans `PROJET.md` et `3-montage/timing.json`, découpe en départements (son, plans, médias, look), délègue un agent par département avec `3-montage/style/STYLE.md` dans chaque brief, tranche après 3 révisions maximum par plan.
- Ne fait pas : écrire lui-même le code des scènes, valider le résultat.

## video-reviewer (relecteur)
- Quand : avant chaque livraison (`/video-qa`), sur le fichier rendu.
- Fait : mesure tout (images figées, mouvement, couture de boucle, seek, taille du héros, texte lisible, loudness) et la conformité au style (palette, polices, logo, taille du texte, contraste), écrit le rapport dans `4-controle/`, rend un tableau check | valeur | seuil | PASS/FAIL.
- Ne fait pas : modifier un fichier, dire « ça a l'air bon » sans chiffre.

## Passage de relais
director construit → reviewer mesure → director corrige ce qui est FAIL → reviewer remesure → livraison quand tout est PASS.
Tout est noté dans `PROJET.md` du projet. La logique complète : `CLAUDE.md`.
