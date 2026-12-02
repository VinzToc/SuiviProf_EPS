# SuiviProf EPS (v0.16.0)
Carnet de suivi des séances d'EPS intégré à MesAppsEPS Prof (identifiant d'application : `suiviprof`).
- Une classe = un classeur ; un onglet par cycle + un onglet Bilan automatique.
- Une séance = un groupe de colonnes daté. Par défaut : Appel, Tenue, Dispense, Infirmerie, Comportement (même largeur), puis les colonnes ajoutées (équipe, temps, distance, nombre/note, calcul, texte).
- Page 📅 Organisation : année scolaire et zone (calendrier officiel 2026-2027 intégré, mise à jour en ligne depuis data.education.gouv.fr), jours fériés calculés (option Alsace-Moselle), périodes interruptives par classe, trimestres/semestres, semaines A/B avec bascules.
- Par classe : créneaux (jour, horaires, toutes semaines / A / B), évaluation par trimestres ou semestres, cycles à dates indépendantes rattachés à un ou plusieurs créneaux, répartition automatique en N cycles, génération des séances (les séances déjà saisies sont conservées).
- Cycles nommés par APSA (liste reprise de Gestion AS Pronote) avec leur champ d'apprentissage (CA1 à CA5), proposé automatiquement et modifiable.
- Bilan « Parcours par champ d'apprentissage » : séances pratiquées par élève et par CA, CA non programmés signalés.
- Séances à venir repliées et grisées ; séance annulable avec motif ; bilan filtrable par période.
- Colonne « 🧩 Grille CompEval » : grilles d'évaluation par compétences lues dans CompEval (clé `compeval_v1` du navigateur, même adresse vinztoc.github.io) ou importées (.json exporté par CompEval). La grille est copiée dans la colonne ; évaluation élève par élève, note calculée comme dans CompEval.
- Colonne « 🏆 Tournoi CreaTournoi » : résultats d'un tournoi CreaTournoi (clé `creatournoi_resultats_v1`, même adresse vinztoc.github.io) — 4 cases par élève (joués, gagnés, arbitrés, classement selon la formule Ch / P / Pf / Ed), détail des matchs au clic, mise à jour automatique, colonne informative hors moyennes. Ajout depuis SuiviProf (＋ colonne) ou depuis CreaTournoi (Classement → Envoyer dans SuiviProf).
- Colonne « 🔁 Conversion MultiConvert » : modèle de l'appli [MultiConvert](https://vinztoc.github.io/MultiConvert/) (clé `multiconvert_v1`, même adresse vinztoc.github.io, ou fichier .json importé) appliqué à une colonne source du cycle. Moteur commun `mc-core.js`, **identique** dans les deux dépôts. Le modèle est copié dans la colonne (`o.m`) ; 🆕 et « Appliquer la version à jour » quand il a changé dans MultiConvert. Barème : note comptée dans la moyenne si cochée (`o.moy`), avec coefficient ; tables filles / garçons selon le champ `sexe` de l'élève (portail). Barème adapté : table `rows.A` du modèle appliquée aux élèves cochés dans la colonne (`o.adapt`). Colonne transférée depuis l'onglet Évaluer de MultiConvert (`o.link`) : source = colonne de performance de la séance, table forcée par élève `o.sx` ; une saisie dans la source est recopiée dans `multiconvert_eval_v1` (liste `pend`, enregistrée dans MesAppsEPS Prof par MultiConvert).
- Colonne « 🔁 Conversion » en **saisie directe** (`o.direct`, barèmes uniquement) : la performance est rangée dans la colonne elle-même ; la case ouvre une fenêtre avec l'échelle curseur verticale du composant commun `mc-scale.js` (identique dans MultiConvert), table G / F / Adapté par élève (`o.sx`, `o.adapt`), et chaque saisie est recopiée dans MultiConvert (`multiconvert_eval_v1`, liste `pend`).
- Colonne 🧮 Calcul : opérations somme, moyenne, min, max, progression, vitesse (distance ÷ temps), vitesse sur une distance fixe (temps + distance saisie), formule libre.
- Enregistrement dans MesAppsEPS Prof en mode « lignes » (une ligne par élève et par séance : Date, Cycle, Séance, Appel, Tenue, Infirmerie, Dispense, Comportement, Équipe, Mesures, Observations).

Dépôt : `VinzToc/SuiviProf_EPS`, publié sur https://vinztoc.github.io/SuiviProf_EPS/ (GitHub Pages).
Ajouter la ligne de `apps.json-ligne.txt` dans `apps.json` du portail.

## Programmation d'équipe (CoordoEPS)
- Organisation annuelle → « 📥 Importer la programmation d'équipe » : fichier `.json` produit par CoordoEPS (application du coordonnateur), ou directement depuis CoordoEPS ouvert dans le même navigateur.
- Choix de l'enseignant (classes cochées automatiquement, créneaux filtrés dans les classes partagées), reprise du calendrier de l'équipe, génération des séances.
- Correspondance des classes : la programmation est faite en fin d'année avec des noms prévus ; une classe absente de la liste Pronote se rattache à une classe réelle (proposition automatique si seuls espaces/casse diffèrent ; choix mémorisé dans `S.progMap`).
- Évaluations : les dates des cycles (`evals`) donnent leur titre aux séances concernées (marquées `evt`) ; un titre saisi par l'enseignant n'est jamais remplacé.
- Créneaux importés marqués `pg:1` (id du coordonnateur), cycles importés marqués `pg:<id du cycle CoordoEPS>` : un réimport met à jour sans dupliquer ; cycles retirés supprimés seulement s'ils n'ont aucune saisie.
