# Massilia 0.18 · De la soute aux rues du West Village

## Un premier trajet

Dans **Mode de jeu**, choisissez **HALO** et **Mon secours HALO → 75 m**. En **Terre 1:1**, cochez **Départ au crépuscule** puis sélectionnez New York. Une fois la rampe atteinte, sautez avec **Espace**. Attendez l’ouverture automatique ou appuyez de nouveau pour ouvrir plus tôt. Levez les yeux, freinez au clic droit et passez en vue extérieure avec **V**. Un ancien profil en **Express** garde son déploiement immédiat. [Réglages et mesures du vol](HALO18.md)

Sur le trottoir, cherchez **R** avec **M**, prenez un pli avec **E** puis rejoignez son poste. En choisissant B vous coupez les alarmes des voitures. Essayez l’autre itinéraire en fouillant un coffre armé avant d’avoir désactivé B. Une alarme dure six secondes. Écoutez l’envol des pigeons et observez le changement de direction des marcheurs. Cherchez une réserve et l’écriteau **STREET EXIT** pour changer de rue. Deux postes suffisent pour ouvrir X. Défendez la sortie huit secondes pour conserver le butin et la relation avec le coursier.

### Au stand du refuge

Tirez de face puis de biais, avec une arme courte, un fusil équipé d’un silencieux, puis une arme à grenaille. Dans **Paramètres**, comparez avec et sans **Projectiles visibles en vol**. La pointe lumineuse quitte la bouche de l’arme du joueur et la traînée disparaît progressivement. Chaque plomb utilise son propre trajet. Un obstacle opaque coupe la vue. Une vitre traversée laisse poursuivre la balle. Une gerbe peut frapper plusieurs surfaces. Les éclats et les réactions au contact dépendent de la cible.

Le temps d’affichage de la course, de 72 à 170 ms avant extinction, est volontairement allongé. La simulation résout toujours les dégâts au moment du tir. Elle ne modélise ni chute du projectile en vol ni correction pour une cible mobile. La vue locale s’appuie sur l’embout du modèle, la vue distante sur une origine estimée depuis la ligne de tir reçue. Le rendu avance entre deux trames du serveur. En duel, le tir étouffé d’un adversaire proche reste audible sans diffuser son rayon complet. Une seule volée peut produire plusieurs tracés dans un lot de 96 projectiles visibles au maximum.

## Avancement de la bible

| Objectif de la 0.17 | Résultat dans cette livraison | Ce qui reste à vérifier ou produire |
| --- | --- | --- |
| 1 · Appuis | Sur les pivots, lever et replacer les deux pieds successivement. Chevilles, genoux et poignets contraints. [Mesures à 30, 60 et 120 Hz](APPUIS18.md) | Blessures multiples, contacts extrêmes et transitions lointaines à comparer à des prises réelles. |
| 2 · Gestes de référence | Nouveaux contrôles des poses du squelette. | Prises de référence du portage, du soin et du rechargement avec autorisations. |
| 3 · Revenants de SEC-13 | [Inès et Malik](REFUGE18.md) au refuge selon les personnes sauvées. Le bidon et les deux gourdes sont à réserver séparément. | Étendre les conséquences aux autres refuges et convois. |
| 4 · Portage | [Aster 07, ambulance et vedette](TRAVERSEE.md). Le même patient peut débarquer avec les porteurs. Reprise d’un blessé par **K** en équipe. | Plusieurs patients simultanés. À pied en solo, le patient suit son escorte. |
| 5 · Profondeur des rues | [Six réserves sur douze commerces](LUMIERES18.md), triage, épicerie et atelier. Ravitaillement supplémentaire et issues accessibles aux infectés. | Deux porteurs réels sous pression. Les tests de civière utilisent son gabarit. |
| 6 · Géographie | [Quatre secteurs](TERRE.md). Projection de 15 972 points vérifiée avec le SDK Earth Centralisations à la révision `53651bb`. | Extension jusqu’au port de Monaco et validation de terrain des altitudes. |
| 7 · Météo | Pas sur la neige à l’Aiguille Blanche, abris et effacement en 12 à 72 s selon la tempête. | Ruissellement local et vent dans les arbres du port. |
| 8 · Matières | Implantation de l’éclairage par voie, fenêtres, vitrines, couloirs et asphalte avec rugosité. | Séries de surfaces 2K et 4K cohérentes. Les emplacements des lumières sont générés, les véhicules et l’activité sont fictifs. |
| 9 · Rendu | Captures sous WebGL 2 logiciel, profils léger et détaillé pour le parachute. | Mesures sur trois GPU physiques et comparaison WebGPU. |
| 10 · Réseau | Seuil de secours propre à chaque équipier, reprise, tirs et transfert du patient testés localement. | Répétition en conditions Internet avec deux hôtes WSS et 100 joueurs sur la durée. |

Le monde jouable du globe est limité à quatre secteurs à l’échelle métrique. Les contrats des coursiers et les coffres des voitures se jouent en solo. Les [dix priorités](ROADMAP.md) précisent les prochains essais. Le [serveur d’escouade](HEBERGEMENT.md) s’exécute sur un hôte Node.js, indépendamment du site solo.

## Du trajet direct au détour par les archives

La comparaison reprend la méthode de [Level Design Master](https://github.com/darknigthmare/Skills-LevelDesignMaster/tree/027a64122f07f68fec7fc7a672990c8b4e0202de). Les temps des parcours indiquent une course simulée sans combat, de l’arrivée Express à la validation de la sortie. Les distances concernent le parcours du navigateur du jeu. Un joueur peut choisir un autre passage.

| Cible | Avant | 0.18 | Source |
| --- | ---: | ---: | --- |
| New York, garder un itinéraire sans archives | 814 m | 821 m en 149,62 s | Simulation `tests/earth.test.mjs`, A B X |
| New York, conserver le détour par les trois postes | 1 092 m | 1 100 m en 198,07 s | Même simulation, A C B X |
| New York, développer les échappatoires | 0 réserve traversante | 6 sur 12 | Géométrie et navigation dans `tests/earth-lighting.test.mjs` |
| Monaco, accès au dispensaire et à la sirène | 1 607 m | 1 605 m en 286,52 s | Simulation A B X |
| Utrecht, accès au dispensaire et à la sirène | 926 m | 926 m en 168,22 s | Simulation A B X |
| Berlin, accès au dispensaire et à la sirène | 400 m | 419 m en 79,42 s | Simulation A B X |
| Retarder le secours HALO | 135 m | 75 m par défaut | [Simulation du gonflage](HALO18.md) |
| Limiter la torsion en pivot | Chaussure retournée jusqu’à 180° sur le cas initial | Cap relatif de la chaussure limité à 41,42° sur les essais debout | [Mesures du squelette](APPUIS18.md), pas de mesure sur une personne |

**Pression simulée**. Avec la graine 42, les centres de New York, Monaco et Berlin comptent 32 infectés à l’arrivée et Utrecht 29. Ce décompte couvre le secteur actif. La sirène, le poste C et une fouille bruyante peuvent concentrer la menace dans une rue. Les commandes simulées vérifient les distances et les choix disponibles. L’intensité maximale ressentie et le temps de découverte à l’aveugle par des joueurs restent inconnus.

**Observé dans le moteur**. Les prises WebGL montrent la trajectoire, les deux perspectives sous voile et le résultat de l’éclairage au sol. Le parcours du globe à Berlin et le saut manuel vers le port ont été contrôlés en affichant une sélection d’images complètes sous Chromium. Le rendu continu était trop lent sur le processeur du banc pour terminer le parcours de Berlin dans le délai du test.

## Reproduire les essais

Avec Node.js 22.12 ou plus récent et Chromium installé, lancer depuis la racine du dépôt. Utiliser `CHROMIUM_PATH` si nécessaire. Sur un ordinateur équipé d’une carte graphique, omettre `--software`.

```sh
npm ci
npm test
npm run build
npm run build:coop
npm run build:bench
npm run routes
SHOT_DIR=./captures npm run smoke:projectiles -- --software
SHOT_DIR=./captures npm run smoke:halo -- --software
SHOT_DIR=./captures npm run smoke:neighborhood -- --software
COOP_PACKAGE=dist-coop npm run smoke:relay
COOP_PACKAGE=dist-coop npm run smoke:standby
COOP_PACKAGE=dist-coop npm run smoke:operations
```

Le contrôle du tir compare les pixels d’une même scène, option désactivée puis activée. Le contrôle de quartier ouvre le globe, change l’heure de départ et observe le contact puis le coffre de Manhattan. Les vues rapprochées utilisent des positions préparées pour isoler chaque détail. Les mesures des appuis portent sur les os du squelette. Les essais automatiques ne certifient ni les performances du matériel du joueur ni la qualité de toutes les poses en cours de partie.
