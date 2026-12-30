# Massilia 0.2 — version jouable solo

## Périmètre

La partie commence à bord du cargo. Le refuge est facultatif pour permettre de repartir immédiatement après un échec. La caisse en soute justifie de s’attarder malgré la seconde contamination à 11 secondes. Le largage automatique à 24 secondes protège les joueurs qui n’ont pas repéré la rampe. Au sol, le joueur décide entre récupérer davantage de matériel, tenir une balise bruyante et affronter les derniers rivaux.

La carte rapproche les trois zones d’extraction pour tester ces choix sur des sorties courtes. L’appel attire de nouveaux infectés. Sortir du rayon de 5 m annule le sauvetage et impose un nouvel appel. Le dernier survivant d’un mode compétitif gagne automatiquement. En PvE nocturne, seule l’extraction après douze éliminations d’infectés sécurise le butin.

## Architecture

| Responsabilité | Fichiers et comportement |
| --- | --- |
| Cycle de jeu | `main.mjs` ouvre les menus, prépare le paquetage et règle le raid. `client.mjs` relie la simulation à Three.js, au HUD, aux commandes et aux sons. |
| Simulation | `simulation.mjs` gère le vol, la descente, le tir, les vagues et les issues. Le client avance à pas fixe de 1/60 s et limite le rattrapage à 0,2 s par image. La graine des parties de test est injectable. |
| Adversaires | `sim-actors.mjs` gère les marcheurs, coureurs, brutes et rivaux. Ils recherchent des cibles visibles, suivent le bruit et se combattent. Le plafond de 40 acteurs inclut les rivaux et les corps encore animés. |
| Navigation et rendu | `world-layout.mjs` définit les empreintes communes aux collisions, à la carte et au décor. `sim-space.mjs` résout les déplacements et les lignes de vue. Les fichiers `world*.mjs` de Massilia construisent le secteur, l’avion, la mer et le ciel. |
| Refuge et personnages | `refuge.mjs` et `refuge-art.mjs` fournissent cinq postes et trois cibles mobiles. `models*.mjs` construit les acteurs, les armes et les caisses. `effects.mjs` anime les impacts et la diversion. |
| Progression | `sim-supplies.mjs` réutilise les objets du dépôt, avec les modules `scavenger-raid`, `scavenger-inventory` et `infection`. Le combat et le règlement réutilisent `combat.mjs` et `match.mjs`. `profile.mjs` tient les comptes des contrats et des primes. |
| Sauvegarde | `storage.mjs` utilise `sftd.profile.v1`, sa copie `.bak` et la réserve existante `sftd-3d-stash-v2`. Le retrait du lot suit le premier rendu réussi. Un onglet qui constate une modification externe refuse d’écraser la sauvegarde. |

Les fichiers `world3d.mjs` et `world-stream.mjs` appartiennent aux prototypes précédents. Les travaux expérimentaux de migration de populations restent séparés de la simulation jouable. Cette dernière crée des vagues locales de personnages physiques. Les dégâts proviennent des combats et de l’infection.

## Vérification reproductible

1. Installer avec `npm ci` puis lancer `npm test`. Les suites incluent les prototypes historiques. `tests/simulation.test.mjs` couvre les combats, la navigation, la collecte, la diversion, l’infection et les issues de Massilia. `tests/progression.test.mjs` vérifie le stand de tir, les retraits, les contrats et la récupération du profil.
2. Exécuter `npm run build` puis `npm run smoke` avec Chromium. Le script sert uniquement le HTML compilé sur un port local temporaire, refuse les ressources externes et lit les indications affichées dans le HUD. Il choisit le Vesper 9, achète des plaques, visite le refuge, saute, fouille, tient le Quai Nord, vérifie les crédits après rechargement, retire une prime et redécolle de nuit.
3. Le même script émule le tactile en 390 × 844 puis 844 × 390 et vérifie la pause, le tir, la carte, le sac, l’abandon et le retour à l’accueil.
4. Pour une vérification manuelle, quitter une zone pendant l’appel et constater la remise à zéro. Lancer un leurre vers une rue dégagée et observer les infectés hors contact. Tester le mode Dernier survivant et vérifier l’absence de balises.

Les essais locaux ont utilisé Node.js 24 et Chromium sous Linux avec rendu logiciel. Le rendu 3D peut être lent sans accélération matérielle. La résolution automatique ajuste le tampon 3D sans réduire la netteté du HUD. Le pas de simulation ne garantit pas la cadence d’affichage. Les mesures sur carte graphique dédiée et sur téléphones physiques restent à réaliser.

## Origine des ressources

Les bâtiments, personnages, animations et équipements sont procéduraux. Les trois vignettes d’armes proviennent des modèles du projet. Une illustration originale générée pour Massilia habille le menu. `sound.mjs` synthétise les bruitages avec Web Audio. Les seules bibliothèques visuelles et typographiques embarquées sont Three.js, Lucide, Anton, Barlow Condensed et IBM Plex Mono. La compilation intègre leurs notices consultables dans les paramètres.

L’audit de [Earth Centralisation](https://github.com/darknigthmare/earth-centralisations/tree/3d16b53d1c20318048a2e5946eac9d268deb7301) a identifié le SDK privé `@darknigthmare/earth-sdk` 0.1.0, ses modules de projection, ses tuiles et ses maillages. Aucune licence générale de réutilisation n’a été identifiée pour cette révision. Aucun code ni jeu de données géographiques de ce dépôt n’est embarqué. La géométrie locale de Massilia est fictive. L’intégration géographique 1:1 demandera une autorisation de réutilisation et une vérification des licences et attributions des données.

## Limites

Le client solo reste maître des règles et du stockage. Les écritures du profil et de la réserve sont distinctes et ne constituent pas une transaction distribuée. Il n’y a ni serveur autoritaire, ni synchronisation entre appareils, ni mode coopératif en ligne. Seul l’hélicoptère est jouable comme moyen d’extraction. Le secteur n’inclut pas les autres cartes, les véhicules pilotables, les intérieurs de chaque bâtiment ou la destruction étendue de la bible.
