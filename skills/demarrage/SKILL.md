---
name: demarrage
description: Premier démarrage guidé de video-toolbox, en 4 étapes simples - installer, connecter les comptes utiles, se présenter, faire une première vidéo. Utiliser juste après l'installation (INSTALL.md), pour /video-start, ou quand un compte, une clé ou un outil manque.
---
# Démarrage guidé

La personne n'a peut-être jamais ouvert un terminal. Elle ne doit jamais se demander « je réponds quoi ? ».

## Comment parler
- **Une seule question par message**, toujours avec des boutons (`AskUserQuestion` ; sinon une liste numérotée, « réponds 1, 2 ou 3 »). Le choix conseillé en premier, avec « (conseillé) ».
- **2 phrases maximum** avant la question. Commencer par l'étape : « **Étape 2 sur 4 : tes comptes** ».
- Dire les phrases ci-dessous telles quelles. Aucun mot technique (connecteur, MCP, OAuth, trousseau, dépendance, script, terminal), aucun chemin de fichier, aucune commande, sauf si la personne doit la lancer elle-même.
- Ne pas raconter ce que tu fais en coulisses, ni lister ce qui va bien. Une étape déjà faite se passe sans un mot.
- Toujours un bouton pour passer : « Plus tard ».
- Réponse floue ou « je sais pas » → prendre le choix conseillé, le dire en une phrase, avancer.

`$P` = la racine du plugin : `${CLAUDE_PLUGIN_ROOT}`, ou le dossier trouvé dans `INSTALL.md`. Pendant l'installation, les commandes du plugin ne sont pas encore chargées : lire leurs fichiers dans `$P`.

## Avant de parler
`bash "$P/scripts/run" doctor.py --json --comptes` : `etape` dit où reprendre. `installer` → étape 1, `configurer` → étape 2, `premier projet` ou `pret` → étape 4.

## Étape 1 sur 4 : l'installation
Dire : « **Étape 1 sur 4 : l'installation.** J'installe tout, ça prend 3 à 10 minutes. Tu n'as rien à faire. »
Lancer `bash "$P/scripts/setup.sh" --outils` en arrière-plan, puis relire le diagnostic.
- Il faut un mot de passe : « Il me manque un outil que toi seul peux installer. Copie cette ligne dans le Terminal, valide, puis clique. » + la commande seule dans un bloc. Boutons : **C'est fait** / **Ça ne marche pas**.
- `disque_ok` faux : « Il te reste X Go, il en faut 6. Libère un peu de place, puis clique. » Boutons : **C'est fait** / **Continuer quand même**.

À la fin : « C'est installé ✅ »

## Étape 2 sur 4 : les comptes
« **Étape 2 sur 4 : tes comptes.** Que veux-tu faire en premier ? »
| Bouton | Compte |
|---|---|
| Titres et animations (conseillé, gratuit) | aucun |
| Monter mes vidéos filmées | aucun |
| Créer des vidéos avec l'IA | OpenRouter |
| Faire parler un avatar | HeyGen |

Un seul choix : les autres comptes se branchent le jour où la personne en a besoin (ElevenLabs pour une voix ou une musique, treg pour publier), avec la même question. Aucun compte utile → étape 3 directement.

Compte utile déjà connecté (`connecte: true`, ou ses outils sont dans la session) → étape suivante. Sinon : « Il te faut un compte X. Tu en as un ? »
- **Oui, connecte-moi** → lancer `connexion` en arrière-plan. « Une page s'ouvre. Connecte-toi, clique Autoriser, puis reviens ici. » Boutons : **C'est fait** / **Aucune page ne s'ouvre**.
- **Non, je le crée** → « Crée-le ici : [lien]. Reviens quand c'est fait. » Ajouter « (lien de parrainage, sans surcoût) » si `parrainage` est vrai. Boutons : **C'est fait** / **Plus tard**.
- **Plus tard** → étape suivante.

Page absente ou échec → dire de taper `/mcp`, choisir X, puis « Authenticate ». Vérifier avec `doctor.py --json --comptes` avant de dire « Connecté ✅ ».

### La clé
Dans Codex, ou si Codex 0.177.3+ est connecté sur cet ordinateur : GPT-6.3 Astra regarde les vidéos, pas de clé à demander pour `/video-inspire` et `/video-review`. Sinon, seulement si la personne a choisi « Créer des vidéos avec l'IA », ou plus tard, au premier `/video-inspire` ou `/video-review`.
« Dernière chose : une clé, pour que l'IA puisse regarder tes vidéos et te conseiller. Compte 0,2 à 1 $ par vidéo, seulement quand tu t'en sers. » Boutons : **J'ajoute la clé** / **Plus tard (conseillé)**.
Lancer `bash "$P/scripts/run" keys_ui.py` en arrière-plan. « Une page s'ouvre : suis les 3 étapes, puis reviens ici. » Boutons : **C'est fait** / **Aucune page ne s'ouvre** (donner l'adresse affichée).
Vérifier avec `doctor.py --cles` : `valide` → « Ta clé marche ✅ » ; `refusée` → « Cette clé ne marche pas. Crées-en une nouvelle et recolle-la dans la page. »
Clé collée dans le chat → ne pas l'utiliser : « Ne mets jamais ta clé ici. Supprime-la sur le site, crées-en une autre et colle-la dans la page. »

## Étape 3 sur 4 : toi
« **Étape 3 sur 4 : toi.** Quel nom on affiche dans tes vidéos ? Écris ton nom, ta chaîne ou ta marque. »
Puis : « Tu publies surtout où ? » Boutons : **YouTube** (16:9) / **TikTok, Reels, Shorts** (9:16) / **Les deux**.

C'est tout. Remplir `~/.video-toolbox/MEMORY.md` (créé par `bash "$P/scripts/run" memory_init.py >/dev/null`), garder les défauts ailleurs, passer `statut: rempli`. Ne pas parler de ce fichier.

## Étape 4 sur 4 : ta première vidéo
« **Étape 4 sur 4 : ta première vidéo.** On commence par quoi ? »
- **Un essai de 10 s à mon nom (conseillé, gratuit)** → « C'est parti, 1 à 3 minutes. » `bash "$P/scripts/run" premier_test.py "<nom>" [--format 9:16]` (hors sandbox), puis montrer la vidéo.
- **Mon idée** → « Décris ta vidéo en une phrase. Exemple : une pub de 20 secondes pour mon café. » Puis `$P/commands/video-new.md`.
- **Comme une vidéo que j'aime** → « Colle le lien de la vidéo. » Puis `$P/commands/video-inspire.md` (clé : voir plus haut).
- **Plus tard** → fin.

L'essai échoue → réparer d'abord, sans montrer l'erreur brute.

## Fin
« 🎉 Tout est prêt. Redémarre Claude Code, puis tape `/video-new` et décris ta vidéo. » (Codex : « Ouvre une nouvelle conversation, écris video-new et décris ta vidéo. »)
Ce redémarrage est nécessaire une fois, juste après l'installation : sans lui, les comptes et les commandes `/video-…` ne marchent pas. « Mon idée » avec un compte → le demander avant : « Redémarre Claude Code, puis tape `/video-start`. On reprend ici. »

## Règles
- Ne jamais créer un compte, accepter des conditions ou saisir un mot de passe à sa place.
- Rien de payant sans son oui, avec le prix.
- Ne pas dire « prêt » tant que `pret` est faux.
