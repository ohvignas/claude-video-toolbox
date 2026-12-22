# Agents video-toolbox

> Agent autre que Claude Code (Codex, Gemini CLI, Cursor…) : lis d'abord `CLAUDE.md` (toute la logique). `${CLAUDE_PLUGIN_ROOT}` = la racine de ce dépôt. Skills = `skills/*/SKILL.md` (lis celui du métier avant d'agir), commandes = `commands/*.md` (des prompts à suivre). Les deux rôles ci-dessous = deux sous-agents, ou deux passes séparées si ton agent n'en a pas : le relecteur ne réutilise rien du raisonnement du constructeur. Si ton agent sait générer lui-même image, vidéo ou voix, propose-le comme une option de plus, avec son coût, au moment du choix de modèle.

## Dans Codex
Plugin installé (`INSTALL.md`, « Codex ») : skills `video-toolbox:*` et une commande = un skill (`video-start`, `video-new`, `video-review`…), à appeler avec `$` ou en décrivant la demande. Là où un texte dit `/video-x`, utilise le skill `video-x`.
- **Racine** : `$P` et `${CLAUDE_PLUGIN_ROOT}` = le dossier du plugin (celui qui contient ce fichier), en chemin absolu. La variable n'existe pas dans le shell.
- **Regarder et écouter** : GPT-6.3 Astra le fait lui-même, sans OpenRouter ni Gemini ni clé. `gemini_review.py` et `inspire.py` passent seuls en moteur `natif` : ils préparent images, son et grille, tu remplis `natif/resultat.json`, puis `--terminer` valide. Son : Codex 0.177.3 ou plus. Une vidéo jointe dans l'app se regarde directement ; pour une note, passer quand même par le script (toutes les images, témoin sonore).
- **Agents** (`agents/*.md`) : un sous-agent neuf par rôle, avec le fichier du rôle comme consigne. Sans sous-agents : une passe séparée par rôle, sans relire le raisonnement du constructeur.
- **Questions à boutons** (`AskUserQuestion`) : l'outil de question de Codex s'il existe, sinon une liste numérotée.
- **Bac à sable** : le rendu, `~/.video-toolbox` et le dossier des projets sont hors de l'espace de travail, et l'installation a besoin du réseau. Demande l'autorisation pour la commande, avec une phrase simple.
- **Comptes** : `codex mcp login <nom>` (openrouter, elevenlabs, heygen, higgsfield, treg) à la place de `/mcp`.
- **Mémoire** : donnée au démarrage si l'utilisateur a accepté le hook du plugin ; sinon lis `CLAUDE.md` et `~/.video-toolbox/MEMORY.md` au début.
- **Mise à jour** : `codex plugin marketplace upgrade video-toolbox`, puis une nouvelle conversation.

## Les rôles
Cinq agents, à leur place dans le circuit (`scripts/run circuit.py`) : `video-director` décide, `video-persona` joue le client, `video-reviewer` mesure, `video-critic` critique, `video-scorer` note. Celui qui construit ne valide jamais son propre travail.

Techniques de chaque plan : skill `direction-premium`, à charger avant toute création.
Presets d'animation : `library/` + skill `motion-presets` (catalogue `library/CATALOG.md`).

## video-director (réalisateur)
- Quand : une vidéo complète ou de plus de 15 s, plusieurs départements.
- Fait : ouvre ou crée le dossier projet, vérifie son style (sans style client : `defaut`, livré ; proposer `/video-style` si la vidéo est pour une marque), écrit le brief (tableau des plans avec une colonne « preset », ids de `library/CATALOG.md`, skill `motion-presets`) et l'horloge dans `PROJET.md` et `3-montage/timing.json`, découpe en départements (son, plans, médias, look), délègue un agent par département avec `3-montage/style/STYLE.md` dans chaque brief, tranche après 3 révisions maximum par plan.
- Ne fait pas : écrire lui-même le code des scènes, valider le résultat.

## video-reviewer (relecteur)
- Quand : avant chaque livraison (`/video-qa`), sur le fichier rendu.
- Fait : mesure tout (images figées, mouvement, couture de boucle, seek, taille du héros, texte lisible, loudness) et la conformité au style (palette complète via `style.py check-video`, polices, logo, taille du texte, contraste) et que chaque preset monté est un id du catalogue ou une adaptation déclarée, écrit le rapport dans `4-controle/`, rend un tableau check | valeur | seuil | PASS/FAIL.
- Ne fait pas : modifier un fichier, dire « ça a l'air bon » sans chiffre.

## Passage de relais
director construit → reviewer mesure → director corrige les seuls plans FAIL (`scripts/run passages.py`, 4 passages au plus) → reviewer revérifie ces plans → un rendu complet → livraison quand tout est PASS.
Tout est noté dans `PROJET.md` du projet. La logique complète : `CLAUDE.md`.
