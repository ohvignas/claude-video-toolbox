---
description: Créer, compléter ou choisir un style guide (charte d'un client ou d'une marque) et l'appliquer au projet
argument-hint: [nom du style | list | fichiers à ajouter]
---
Charge le skill `style-guide`. Demande : $ARGUMENTS
Sans argument : `style.py current`, puis `style.py list`, et propose de choisir ou créer. Avec un nom qui n'existe pas : crée-le avec l'utilisateur (sources, questions, image de style). Avec des fichiers : `style.py add`. Pour partir d'un design livré : `style.py new "<nom>" --from defaut|clair|minimal`. Termine toujours par `style.py check` et, si un projet est ouvert, `style.py apply`.
