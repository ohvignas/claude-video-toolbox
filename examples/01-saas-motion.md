# Démo 1 — Présentation SaaS IA en motion design (20 s, 16:9)

**Ce que ça montre :** une vidéo 100 % motion design, sans tournage. Style guide, horloge, scènes HyperFrames, voix off, musique, QA chiffrée et export, en un seul prompt.
**Coût typique :** 0 € si tu choisis la voix système et pas de musique ; environ 0,10 à 0,50 € avec une voix et une musique IA (le prix exact est affiché avant chaque achat).
**Durée :** 15 à 30 min.

> Remplace ce qui est entre crochets par ton produit, ou garde l'exemple fictif « Orbit ».

## Le prompt (à copier tel quel)

```text
Si video-toolbox n'est pas encore installé, installe-le d'abord en suivant https://raw.githubusercontent.com/ohvignas/claude-video-toolbox/main/INSTALL.md (Claude Code, Codex, Gemini CLI ou autre agent), puis :

Fais une vidéo de présentation de mon SaaS d'IA en motion design, avec le plugin video-toolbox, du début à la fin, en montrant chaque étape.

LE PRODUIT
- Nom : [Orbit]
- Ce que ça fait, en une phrase : [Orbit lit tes réunions et écrit les comptes rendus et les tâches à ta place.]
- 3 bénéfices chiffrés : [1. 5 h gagnées par semaine  2. comptes rendus en 30 s  3. 40 langues]
- Appel à l'action final : [Essai gratuit sur orbit.example]
- Logo : [chemin/vers/logo.png, ou « crée un logotype texte simple »]
- Couleurs : [#0B1020 fond nuit, #7C5CFF violet, #27E1C1 menthe, #F5F7FF texte] — ou « déduis-les du logo »
- Police : [Inter, ou une Google Font proche]

LA VIDÉO
- 20 s, 16:9, 1920x1080, 30 i/s. Courte, rythmée, impactante.
- 5 temps : accroche (0-3 s, une question choc en gros) → problème (3-7 s) → le produit en action, interface animée stylisée (7-13 s) → les 3 bénéfices chiffrés, un par un (13-17 s) → logo + appel à l'action (17-20 s).
- Mouvement : entrées 0,4 s en ressort amortissement 0.8, sorties 0,25 s, décalage 0,06 s entre éléments, une caméra qui pousse doucement en continu. Texte du héros ≥ 8 % de la hauteur de l'image.
- Voix off française, ton énergique et clair, calée sur l'horloge. Musique électronique légère, 118-124 BPM, coupes calées sur les temps forts. Son final à -14 LUFS.

AVANT TOUTE GÉNÉRATION, DEMANDE-MOI (une seule question groupée) :
1. Quels abonnements j'ai déjà : ElevenLabs, HeyGen, Higgsfield, OpenRouter (crédits), autre ?
2. Pour la voix et la musique, je préfère : mon abonnement existant / OpenRouter à l'usage / gratuit (voix du système, pas de musique) / l'outil intégré de ton agent s'il en a un ?
Ensuite, pour chaque génération payante, montre 2-3 modèles avec prix et classement et laisse-moi choisir. Ne paie rien sans mon choix.

DÉROULÉ ATTENDU (annonce chaque étape par une ligne « ÉTAPE n/10 — … ») :
1. Mémoire : lis ma mémoire video-toolbox ; si elle est vide, pose-moi les 5 questions de /video-setup.
2. Style guide : crée le style « [orbit] » à partir des infos ci-dessus (logo rangé dans le style, contrastes vérifiés), montre-moi une image de style et attends mon OK.
3. Projet : crée le dossier projet 16:9 lié au style.
4. Brief chiffré + horloge timing.json (chaque plan, chaque mot de la voix, chaque temps fort de la musique).
5. Voix off et musique selon mon choix ; tout est noté dans 2-generes/log.jsonl avec modèle et coût.
6. Scènes HyperFrames (couleurs, polices, logo lus dans style/, rien en dur).
7. Captures de 5 images clés → un tour de correction → hyperframes check.
8. Rendu brouillon → QA par le relecteur indépendant (mouvement, images figées, texte lisible, loudness, conformité au style) : tableau chiffré PASS/FAIL. Corrige ce qui est FAIL.
9. Rendu final + export YouTube et X.
10. Dossier démo : écris 4-controle/DEMO.md avec la liste des étapes, le temps passé, les coûts réels, les chiffres QA, une planche de 6 images (contact sheet) et un GIF de 6 s en 720p, prêts à mettre sur GitHub.

Ne publie rien. À la fin, donne-moi les chemins de l'export, du GIF et de DEMO.md.
```

## Ce qu'on voit à l'écran (pour filmer la démo)
| Étape | À montrer |
|---|---|
| 2 | l'image de style et le dossier `Styles/orbit/` qui se remplit |
| 4 | `timing.json` : la vidéo écrite en chiffres avant d'être animée |
| 5 | le tableau des modèles avec prix et classement, puis ton choix |
| 7 | les 5 captures avant et après correction |
| 8 | le tableau QA du relecteur, avec au moins un FAIL corrigé |
| 10 | le GIF final |

## Rendu
<!-- Après le test : déposer examples/rendus/01-saas-motion.gif et le lien vers la vidéo -->
_À venir._
