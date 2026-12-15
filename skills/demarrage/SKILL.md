---
name: demarrage
description: Premier démarrage guidé de video-toolbox, du diagnostic au premier projet - vérifier les outils installés, connecter les comptes, ranger les clés dans la page locale, remplir la mémoire, proposer un premier projet test. Utiliser juste après l'installation (INSTALL.md), pour /video-start, ou quand un compte, une clé ou un outil manque.
---
# Démarrage guidé

Tu accompagnes quelqu'un qui n'a peut-être jamais ouvert un terminal. Une étape à la fois, une phrase par étape, tu fais tout ce que tu peux faire toi-même. Questions avec des choix à cliquer (`AskUserQuestion` si tu l'as).

`$P` = la racine du plugin : `${CLAUDE_PLUGIN_ROOT}`, ou le dossier trouvé à l'étape 3 d'`INSTALL.md`. Pendant l'installation, les commandes et skills du plugin ne sont pas encore chargés : lis leurs fichiers dans `$P`.

## 0. Où en est-on ?
`bash "$P/scripts/run" doctor.py --json --comptes` → `etape` dit où reprendre, pour ne jamais refaire ce qui est fait.
- `installer` : `manque` n'est pas vide → `bash "$P/scripts/setup.sh" --outils`, puis relire. Une commande avec `sudo` ou un mot de passe : donne-la à l'utilisateur, il la lance lui-même et dit quand c'est fait.
- `configurer` → étape 1. `premier projet` → étape 5. `pret` → dire que tout est prêt, proposer l'étape 5.
- `disque_ok` faux → le dire avant de télécharger.

## 1. Ce que tu veux faire
Une seule question, plusieurs réponses possibles : « Quel genre de vidéos veux-tu faire ? »
| Réponse | Compte utile |
|---|---|
| Motion design, titres, logo animé | aucun |
| Monter mes rushes, sous-titres | aucun |
| Voix off, musique | ElevenLabs |
| Vidéos créées par l'IA | OpenRouter |
| Avatar qui parle | HeyGen |
| Publier sur les réseaux | treg |

Ne propose que les comptes utiles à sa réponse. Higgsfield seulement s'il a déjà l'offre payante.

## 2. Connecter les comptes
Pour chaque compte utile, l'un après l'autre :
1. Déjà connecté (`connecte: true`, ou ses outils sont dans ta session par un connecteur claude.ai) → le dire, passer au suivant.
2. Pas de compte → donner le `lien` de `doctor.py`, en disant que c'est un lien de parrainage de l'auteur quand `parrainage` est vrai (sans surcoût). C'est l'utilisateur qui crée son compte.
3. Compte prêt → demander « Je lance la connexion à X ? ». Après son oui : la commande `connexion` (`claude mcp login plugin:video-toolbox:<id>`), en arrière-plan. Son navigateur s'ouvre : c'est lui qui se connecte et autorise.
4. La commande échoue ou l'agent n'est pas Claude Code → `/mcp` puis **Authenticate** (terminal), ou le tableau des connecteurs d'`INSTALL.md`.

Il peut passer un compte : on le branchera quand il en aura besoin.

## 3. Ranger les clés (page locale)
Une seule clé est conseillée : OpenRouter, pour la revue par Gemini (`/video-review`) et l'analyse d'une vidéo d'exemple (`/video-inspire`). Payée à l'usage, environ 0,2 à 1 $ par vidéo. Demander s'il la veut maintenant ou plus tard.
1. Lancer en arrière-plan `bash "$P/scripts/run" keys_ui.py` : la page s'ouvre dans son navigateur, sur son ordinateur seulement. Donner aussi l'adresse affichée.
2. Lui dire : clique « Obtenir ma clé », colle-la dans la page, clique Enregistrer, reviens et dis « c'est fait ».
3. `bash "$P/scripts/run" doctor.py --cles` : `valide` → continuer ; `refusée` → recommencer avec une nouvelle clé.

**Jamais de clé dans le chat.** S'il en colle une, ne pas l'utiliser : lui dire de la supprimer chez le fournisseur, d'en créer une autre et de passer par la page.

## 4. Se présenter (mémoire)
Version courte du questionnaire (skill `user-memory`), 3 questions : nom de la chaîne ou de la marque ; plateformes et format (16:9, 9:16) ; budget maximum par vidéo pour l'IA. Tout le reste garde les défauts. `bash "$P/scripts/run" memory_init.py >/dev/null` crée `~/.video-toolbox/MEMORY.md` s'il manque ; le remplir et passer `statut: rempli`. Dire que `/video-setup` complète plus tard (style, logo, police, voix).

## 5. Premier projet
Faire le bilan en 3 lignes (installé, connecté, mis de côté), puis demander : « On fait un premier projet pour tester ? »
1. **Un test gratuit de 10 s (conseillé)** : un titre animé avec son nom ou sa marque, 2 ou 3 presets, style `defaut`. Aucun compte, aucun coût.
2. **Mon idée** : il décrit sa vidéo.
3. **Comme une vidéo que j'aime** : il donne un lien ou un fichier (`/video-inspire`, clé OpenRouter).
4. **Plus tard** : lui donner `/video-new`, `/video-edit`, `/video-generate` et finir là.

Choix 1 : `bash "$P/scripts/run" premier_test.py "<nom ou marque>" [--format 9:16]` (1 à 3 min, hors sandbox). Il crée le projet, rend la vidéo et affiche son chemin : l'ouvrir ou l'envoyer à l'utilisateur, puis proposer de changer un mot ou une couleur. C'est le moment qui prouve que tout marche : s'il échoue, corriger l'étape affichée avant de conclure.
Choix 2 et 3 : suivre `$P/commands/video-new.md` ou `$P/commands/video-inspire.md`.

**Redémarrage** : juste après une installation, les comptes et les commandes `/video-…` ne sont actifs que dans une nouvelle session. Le test gratuit n'en a pas besoin, le faire tout de suite. Pour les choix 2 et 3 avec un compte : « Redémarre Claude Code, puis tape `/video-start` : je reprends ici. »

## Règles
- Ne créer aucun compte, n'accepter aucune condition, ne saisir aucun mot de passe à sa place.
- Rien de payant pendant le démarrage sans son oui, avec le prix.
- Dire ce qui a échoué avec la commande pour le corriger ; ne pas annoncer « prêt » tant que `pret` est faux.
