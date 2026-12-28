CHRONOS 3.0 — Outils de chronologie
======================================
Application web statique, sans dépendance, conçue pour smartphone, tablette
(portrait et paysage) et ordinateur. Les calculs se font sur l'appareil.

INSTALLATION
Décompressez l'archive ; créez un dépôt GitHub nommé chronos.
Déposez le CONTENU du dossier chronos à la racine (index.html, style.css,
engine.js, app.js, sw.js, manifest.webmanifest, icons/).
Dans Settings > Pages, choisissez Deploy from a branch, main, / (root).
Ouvrez l'adresse HTTPS obtenue dans Chrome ; menu > Installer l'application
ou Ajouter à l'écran d'accueil. Premier chargement en ligne nécessaire.
En local sur ordinateur : python -m http.server 8000, depuis ce dossier,
puis http://localhost:8000. Un double-clic direct sur le HTML ne garantit pas
le stockage local ou l'installation PWA.

OUTILS
* Conversions aller/retour entre dates grégoriennes, juliennes et républicaines,
  avec jour de la semaine, jour de décade et mode France (réforme de 1582).
* Âge et écart exact en jours, années/mois/jours (grégorien proleptique).
* Fenêtre de naissance probable à partir de l'âge déclaré en ans révolus ;
  marge d'erreur facultative.
* Ajout ou retrait de jours.
* Correction du millésime : 1er janvier, Noël, Annonciation florentine/pisane,
  Pâques. Les dates répétées ou absentes en style de Pâques sont signalées.
* Pâques et fêtes mobiles : comput julien ou grégorien.
* Historique de calculs volontaire : copie, export JSON/CSV et restauration.
* Sources historiques et conventions détaillées dans l'onglet Aide.

LIMITES
- Le calendrier républicain historique est pris du 22/09/1792 au 31/12/1805
  inclus ; ans III, VII, XI sextiles. An XIV limité au 10 nivôse.
- Les modes France et style ancien sont des conventions générales, pas une
  détermination automatique du calendrier ou du style de chaque acte.
- La correction de style de Pâques suppose le dimanche de Pâques ; usages
  locaux différents possibles. Les calendriers antérieurs à leur adoption
  sont des équivalences proleptiques.
- Les dates de fêtes fixes et locales ne sont pas incluses.
- L'âge déclaré est un indice. Le calcul de la naissance utilise une convention
  d'anniversaire au dernier jour du mois, notamment le 29 février.
- Les dates civiles saisies vont de l'an 1 à 9999 ; extrêmes historiques à
  interpréter avec précaution. Pas de date avant J.-C. en entrée.
- Le stockage de petits résultats utilise localStorage. Sauvegardez le JSON
  avant de changer d'appareil ou de vider le navigateur. Pas de synchronisation.
- Les liens de référence externes sont consultables seulement en ligne.

Références : Archives départementales de Meurthe-et-Moselle ; tableau de
concordance du Sénat ; Archives de la Ville d'Angers ; AD Haute-Marne.
Vérifications : tests numériques et tests de logique/structure. L'installation
sur tablette doit être vérifiée dans Chrome (service worker + stockage local).

NOUVEAUTÉS V2 — CHRONOS
- Nouveau nom et icône sablier.
- Calendrier mensuel grégorien, julien et français, clic sur un jour pour
  afficher sa conversion. Le mois de décembre 1582 en mode France omet les
  dix jours sautés, sans créer de faux jours de la semaine.
- Cache hors connexion isolé par adresse d'installation.
- Compatibilité des sauvegardes JSON v1 et maintien de la clé de données
  Calendarium existante. Si l'application v1 est déjà publiée, déposez les
  fichiers v2 dans le même dépôt pour mettre à jour le site ; faites d'abord
  une sauvegarde JSON. Rechargez si nécessaire, ou réinstallez l'icône PWA.

NOUVEAUTÉS V3
- Un seul convertisseur : choix du calendrier de départ, saisie jour/mois/année,
  choix du calendrier d’arrivée ; résultat automatique, sans bouton de calcul.
- Calendriers grégorien, julien et républicain ; inversion de la conversion,
  copie de la date, jour de semaine, sauvegarde facultative.
- Mode historique France (julien/grégorien) accessible dans les options avancées.
  Les dates supprimées lors de la réforme de 1582 restent invalides.
- Repères sur les réformes en France, dans les États pontificaux, en Espagne,
  au Portugal, en Grande-Bretagne et en Russie : sources et exemple d’octobre 1917.
- Tous les autres outils et le format JSON de sauvegarde sont conservés.
  Pour mettre à jour : sauvegardez d’abord, puis remplacez les fichiers du même
  dépôt et rechargez en ligne pour permettre le renouvellement du cache.
