# Massilia 0.4 — version jouable solo

## Périmètre

La partie commence à bord du cargo. Le refuge est facultatif pour permettre de repartir immédiatement après un échec. La caisse en soute justifie de s’attarder malgré la seconde contamination à 11 secondes. Le largage automatique à 24 secondes protège les joueurs qui n’ont pas repéré la rampe. Au sol, le joueur décide entre récupérer davantage de matériel, tenir une balise bruyante et affronter les derniers rivaux.

Trois balises vertes appellent un hélicoptère et une bleue appelle un bateau à l’Embarcadère, au nord du port. Les deux moyens demandent de tenir huit secondes. L’appel du bateau tente de faire apparaître trois infectés, celui de l’hélicoptère sept, dans la limite de la population active. Sortir du rayon de 5 m annule le sauvetage et impose un nouvel appel. Le dernier survivant d’un mode compétitif gagne automatiquement. En PvE nocturne, seule l’extraction après douze éliminations d’infectés sécurise le butin.

## Signal perdu

Le mode PvE de jour impose la pluie et une transmission avant le départ. La boîte noire près de l’épave M-217 active un seul des trois relais selon le nombre de bandes déjà rapportées. L’utilisation exige une ligne de vue et une distance de 2,6 m au plus. La défense du relais demande six secondes dans un rayon de 4 m avec une ligne de vue dégagée. Perdre le contact annule la transmission. L’évacuation au sas des douanes demande ensuite huit secondes dans un rayon de 5 m. Le sas et le relais font du bruit.

Les balises, l’ouverture du sas et le règlement de fin de partie respectent les règles du mode. Une mort après transmission ne débloque aucune bande. Les missions des autres modes restent facultatives. En Survie extrême, le lot et les renforts restent au refuge. Le dossier [Bible du jeu](GAME_BIBLE.md) décrit les règles de chaque mode.

## Architecture

| Responsabilité | Fichiers et comportement |
| --- | --- |
| Cycle de jeu | `main.mjs` ouvre les menus, prépare le paquetage et règle le raid. `client.mjs` relie la simulation à Three.js, au HUD, aux commandes et aux sons. |
| Simulation | `simulation.mjs` gère le vol, la descente, le tir, les vagues et les issues. Le client avance à pas fixe de 1/60 s et limite le rattrapage à 0,2 s par image. La graine des parties de test est injectable. |
| Adversaires | `sim-actors.mjs` gère les huit types d’infectés et les rivaux. `infected.mjs` pilote le réveil, le cri, la charge de nuit et le franchissement des obstacles bas. Ils recherchent des cibles visibles, suivent le bruit et se combattent. Le plafond de 40 acteurs inclut les rivaux et les corps encore animés. |
| Opération | `mission.mjs` définit les archives, la météo, la progression et les conditions du sas. `mission-art.mjs` et `crash-art.mjs` animent les relais, la porte et l’épave. `map.mjs` et `hud.mjs` lisent le même objectif. |
| Navigation et rendu | `world-layout.mjs` définit les empreintes communes aux collisions, à la carte et au décor. `sim-space.mjs` résout les déplacements et les lignes de vue. Les fichiers `world*.mjs` de Massilia construisent le secteur, l’avion, la mer et le ciel. |
| Refuge et personnages | `refuge.mjs` et `refuge-art.mjs` fournissent cinq postes et trois cibles mobiles. `models*.mjs` construit les acteurs, les armes et les caisses. `effects.mjs` anime les impacts et la diversion. |
| Progression | `sim-supplies.mjs` réutilise les objets du dépôt, avec les modules `scavenger-raid`, `scavenger-inventory` et `infection`. Le combat et le règlement réutilisent `combat.mjs` et `match.mjs`. `profile.mjs` tient les comptes des contrats et des primes. |
| Sauvegarde | `storage.mjs` utilise `sftd.profile.v1`, sa copie `.bak` et la réserve existante `sftd-3d-stash-v2`. Le retrait du lot suit le premier rendu réussi. Un onglet qui constate une modification externe refuse d’écraser la sauvegarde. |

Les fichiers `world3d.mjs` et `world-stream.mjs` appartiennent aux prototypes précédents. Les travaux expérimentaux de migration de populations restent séparés de la simulation jouable. Cette dernière crée des vagues locales de personnages physiques. Les dégâts proviennent des combats et de l’infection.

## Image et éclairage

La cabine, les quais, les coques des cargos et les rues sont construits en mètres. Les feux utilisent la position des voitures incendiées du plan. Le bateau d’évacuation approche du ponton en fonction du temps passé dans la zone. La touche **T** et la commande tactile de lampe pilotent le projecteur en vue subjective et à la troisième personne. La lampe est active dès le départ de nuit et s’éteint pendant la descente.

- `port-media.mjs` décode le panorama et les matériaux. `world-art.mjs` et `world-batch.mjs` combinent relief, rugosité, couleurs des sommets et marquages. `world-air.mjs` projette le panorama sur le ciel et module sa réflexion sur l’eau.
- En qualité **Haute**, le soleil projette des ombres dynamiques en 2 048 × 2 048. `photography.mjs` traite la lumière en espace linéaire et utilise la profondeur pour renforcer les ombres de contact. L’arme et le HUD sont dessinés séparément. La cible de rendu emploie la demi-précision si le navigateur la prend en charge.
- Le mode **Performance** limite la résolution et recalcule les ombres du soleil au changement de scène. Le mode **Automatique** adapte la résolution et privilégie le chemin économique sur SwiftShader et llvmpipe. Les personnages passent à un modèle simplifié à distance.

- `storm.mjs` dessine les traits de pluie dans l’espace 3D et les impacts sur le sol, désactivés en mode économique. Le ciel, le brouillard, la mer et la lumière varient avec l’orage. Le tonnerre survient 1,5 s après l’éclair. La pluie reste maximale dans Signal perdu et varie de la 45e à la 105e seconde sur un cycle de deux minutes dans les autres modes au sol.
- Les deux niveaux de détail des personnages utilisent le même squelette. Les poses de cri, réveil, charge et escalade traduisent l’état de la simulation. Les impacts réduisent la protection du blindé. Le matériel porté et les visages se construisent avec `models-body.mjs` et `models-fieldkit.mjs`.

## Vérification reproductible

1. Installer avec `npm ci` puis lancer `npm test`. Les suites incluent les prototypes historiques. `tests/simulation.test.mjs` couvre les combats, la navigation, la collecte, la diversion, l’infection et les issues de Massilia. `tests/progression.test.mjs` vérifie le stand de tir, les retraits, les contrats et la récupération du profil. `tests/models.test.mjs` contrôle les maillages, les poses, les coordonnées de texture et le changement de niveau de détail.
   Les suites `tests/infected.test.mjs` et `tests/mission.test.mjs` vérifient les comportements, les interruptions, la météo, l’assurance et les conditions d’extraction. Le dernier scénario pilote le regard et les commandes pendant trois sorties avec la graine 217, depuis la soute jusqu’au bunker, avec vagues actives.
2. Exécuter `npm run build` puis `npm run smoke` avec Chromium. Le script sert uniquement le HTML compilé sur un port local temporaire, refuse les ressources externes et lit les indications affichées dans le HUD. Il choisit le Vesper 9, achète des plaques et une trousse, visite le refuge, saute, fouille, lance un leurre et tient le Quai Nord, vérifie les crédits après rechargement, retire une prime et redécolle de nuit.
3. Le même script émule le tactile en 390 × 844 puis 844 × 390 et vérifie la pause, le tir, la lampe, la carte, le sac, l’abandon et le retour à l’accueil.
4. Exécuter `npm run build:web` puis `npm run smoke -- --web` pour rejouer ces parcours avec les ressources séparées de la distribution Vercel.
5. Pour une vérification manuelle, rejoindre l’Embarcadère, quitter la zone pendant l’appel et constater la remise à zéro. Rappeler le bateau et tenir huit secondes. Vérifier la prime du contrat *Le dernier passeur*. Lancer un leurre vers une rue dégagée et observer les infectés hors contact. Tester le mode Dernier survivant et vérifier l’absence de balises.

### Mesure du rendu

Lancer `npm run dev`, puis `node scripts/measure.mjs 3000 low`. Pour la qualité Haute, remplacer `low` par `high`. Le script effectue cinq rendus de chauffe en 960 × 540 puis trois séries de quinze images en tournant la caméra depuis l’avenue. Il cumule les appels des différentes passes, y compris l’arme. Il mesure le délai de rendu et de présentation depuis JavaScript. Cette vue fixe ne simule ni une horde rapprochée ni un raid entier.

| Révision | Médianes des trois séries en ms | Appels sur la dernière image | Triangles soumis |
| --- | --- | --- | --- |
| 0.3, `47ca89b` | 197, 190, 183 | 106 | 153 608 |
| 0.4, épave chargée | 216, 250, 224 | 129 | 167 591 |

Le coût a augmenté dans ce relevé logiciel. Il faudra notamment mesurer le bénéfice d’un modèle d’épave simplifié à distance et de l’élimination des décors cachés par les façades. La comparaison utilise le même cadrage et le même navigateur en mode Performance. L’ancienne révision chargeait uniquement les ressources du port.

Les essais locaux ont utilisé Node.js 24 et Chromium sous Linux avec rendu logiciel. Le rendu 3D peut être lent sans accélération matérielle. La résolution automatique ajuste le tampon 3D sans réduire la netteté du HUD. Le pas de simulation ne garantit pas la cadence d’affichage. Les mesures sur carte graphique dédiée et sur téléphones physiques restent à réaliser.

## Origine des ressources

Les bâtiments, personnages, animations et équipements sont procéduraux. Les trois vignettes d’armes proviennent des modèles du projet. Une illustration originale générée pour Massilia habille le menu. Trois images originales ont été générées avec ImageGen pour la version 0.3 et converties au format WebP. `src/art/port-sky.webp` fournit le panorama de la rade, `port-surfaces.webp` les surfaces du décor et `models-atlas.webp` les textures des personnages et équipements. Aucune ressource graphique des jeux de référence n’est incluse. `sound.mjs` synthétise les bruitages avec Web Audio. Les seules bibliothèques visuelles et typographiques embarquées sont Three.js, Lucide, Anton, Barlow Condensed et IBM Plex Mono. La compilation intègre leurs notices consultables dans les paramètres.

### Épave originale et source Blender

`src/art/wreck.glb` est un modèle autonome de 10 657 triangles répartis sur neuf maillages avec atlas embarqué. Le générateur `scripts/blender_wreck.py` emploie Blender 4.3, NumPy, Pillow et la police DejaVu Sans Bold installée dans `/usr/share/fonts/truetype/dejavu/`. Le modèle exporté suffit pour jouer, compiler et tester.

Exécuter depuis la racine pour régénérer le GLB et enregistrer la scène éditable dans le dossier parent du dépôt. La commande remplace ces fichiers.

```sh
blender -b --factory-startup -P scripts/blender_wreck.py -- --blend
```

Le paramètre supplémentaire `--render` produit trois vues Cycles dans `../scratch/`. Le boîtier nommé `Recorder` reste indépendant pour disparaître lors de la collecte. Les colliders du fuselage et la position du boîtier figurent dans `world-layout.mjs`.

L’audit de [Earth Centralisation](https://github.com/darknigthmare/earth-centralisations/tree/3d16b53d1c20318048a2e5946eac9d268deb7301) a identifié le SDK privé `@darknigthmare/earth-sdk` 0.1.0, ses modules de projection, ses tuiles et ses maillages. Aucune licence générale de réutilisation n’a été identifiée pour cette révision. Aucun code ni jeu de données géographiques de ce dépôt n’est embarqué. La géométrie locale de Massilia est fictive. L’intégration géographique 1:1 demandera une autorisation de réutilisation et une vérification des licences et attributions des données.

## Limites

Le client solo reste maître des règles et du stockage. Les écritures du profil et de la réserve sont distinctes et ne constituent pas une transaction distribuée. Il n’y a ni serveur autoritaire, ni synchronisation entre appareils, ni mode coopératif en ligne. Les reflets du port utilisent le ciel et ne reproduisent pas tous les objets en mouvement. Les personnages, la végétation et certains véhicules laissent voir leur géométrie simplifiée à courte distance. Le secteur n’inclut pas les autres cartes, les véhicules pilotables, les intérieurs de chaque bâtiment ou la destruction étendue de la bible.
