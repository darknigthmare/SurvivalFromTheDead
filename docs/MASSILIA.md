[Consulter la livraison 0.17 et ses quarante chantiers](MASSILIA17.md)

# Massilia 0.16 · Du cargo au poste central

**Démarrage.** Choisissez **Paramètres → Qualité graphique → Haute**, activez le brouillard volumétrique puis lancez **Survie classique → Cargo → HALO**. Au premier roulis, observez les bras et les valises. À la rampe, sautez avec **Espace** puis ouvrez la voile avec la même touche. Au sol, utilisez **B** devant une caisse pour trier son contenu. Au nord du port, cherchez **V** au ponton.

## Bilan des dix priorités de la 0.15

| Priorité | Dans la 0.16 | Vérification ou limite |
| --- | --- | --- |
| 1 · [Prise d’appui](APPUIS.md) | Les paumes suivent l’ourlet et les accoudoirs. Le réveil au sol, le brancard, le bras manquant et l’allée encombrée ont leurs propres réponses. | 27 places en toile, 22 sièges civils côté allée et deux positions au sol. Le seuil de 1 mm concerne les repères du squelette. |
| 2 · Turbulences | Jambes, bassin, bras et bagages réagissent au roulis, même avec la caméra stable. | Sur la graine 1, déplacement maximal de valise de 40 cm en cargo, 51 cm sur ML 218 et 40 cm sur Aster. |
| 3 · Recherche sonore | La tête précède la marche vers la dernière source audible. Un rideau peut imposer un détour ou une brèche. | Le coureur atteint la source par la seconde porte des 26 ateliers. Un test de siège a identifié puis permis de corriger un détour autour des barricades fraîchement posées. |
| 4 · [Gestes et matériaux](RENDU.md) | Les doigts de la main d’appui, l’index et les commandes du HALO ont des poses distinctes. Tissu Poly Haven CC0 et 31 poses supplémentaires extraites de la réception d’un saut FAIR 1. | 15 vues de contrôle, éclairages de jour, de nuit et en soute. Flexion des doigts en HALO à 30, 60 et 120 Hz. Les prises dédiées sur acteur et les photographies de terrain restent à faire. |
| 5 · [Ateliers et butin](BUTIN.md) | Diagnostic, réparation puis choix entre véhicule et tableau. La caisse permet de déposer, prendre et répartir les objets sous contrainte de poids. | O1, caisse puis O2 en 19,37 s de simulation sans adversaire. Vérification du refus de seconde prise concurrente et des présentations tactile et clavier. |
| 6 · [Horde au ponton](TRAVERSEE.md) | Le moteur, les fusées et la position des assaillants modifient l’accostage. Le remorqueur peut ramener l’équipage sans la balise. | Deux rives, interception, secours et conservation des identités. Le retour à terre se fait encore par transfert. |
| 7 · Équipage | Un pilote, un mécanicien, jusqu’à deux vigies. Les 95 crédits sont répartis une seule fois après livraison, avant l’extraction. | Contrôles de deux à quatre, pilote à terre, coupure, récupération de la place et cinq vues WebGL de l’équipage à quatre. |
| 8 · [Pluie et volumes](RENDU.md) | Brume de densité variable, ombres du soleil, lumière de la lampe, pluie sur la Seine et reflets mouillés à Tokyo. | Contrôles WebGL des deux profils, option coupée puis rétablie, sortie du volume en souterrain, reflets sur les deux rives. |
| 9 · Profils de rendu | Résolution automatique sensible aux lenteurs répétées, essai de foule, travelling hors charge et comparaison de trois rapports compatibles. | Deux scènes mesurées en logiciel. Aucun GPU physique disponible dans ce cloud. |
| 10 · [Endurance](HEBERGEMENT-PAIRE.md) | Paliers WSS avec deux vagues de coupures et une relève du serveur. | 16, 32, 64 et 100 connexions, 1 248 règlements uniques vérifiés en local. À 100, reprise en 777 ms après panne. Deux hôtes indépendants et 45 minutes réelles par palier restent à qualifier. |

## Deux compléments de la bible

- **[Terre 1:1](TERRE.md).** La révision `d614525` du dépôt Earth Centralisations sert à recalculer les quatre secteurs. Le SDK passe 223 tests. Les 15 972 points de contrôle de la carte ont conservé leur tuile. En solo, **M** permet de choisir une rue par clic ou coordonnées WGS84. La fréquence **G** du récepteur guide ensuite le joueur. Le test Chromium de Berlin vérifie le placement, le rejet hors secteur, l’effacement et la saisie.
- **[Le deuxième pilote](PILOTE.md).** Les décisions du Fort modifient la bataille de Factions solo. Après deux secondes au relais à pied, Samia attire la horde vers une rue libre, ou Lina aide les blessés des Remnants. Le prochain contact en cabine reste disponible.

## Contrôles reproductibles

Le guide de conception des niveaux a été vérifié à la révision `027a641`. Les parcours privilégient deux accès, une lecture visuelle de la panne, un détour de la horde et une décision avec conséquence au retour.

Sur Node.js 22, **688 tests du jeu réussis** et douze trajets du port simulés. Les deux distributions ont été recompilées. Les essais du serveur couvrent les invitations, la reprise après interruption, le transfert volontaire, les huit places au carrefour, les casiers et le rejet d’un paiement répété. L’audit npm ne signale aucune vulnérabilité connue. Le parcours web couvre le refuge, le saut HALO, Tokyo, la fouille, l’évacuation, la sauvegarde, le redéploiement et les commandes tactiles émulées.

```sh
npm ci
npm test
npm run routes
npm run build
npm run build:coop
npm run smoke -- --earth
npm run smoke -- --halo
npm run smoke -- --field
npm run smoke -- --web
npm run smoke:studio -- --software
npm run smoke:render -- --software
npm run smoke:crossing
COOP_PACKAGE=dist-coop npm run smoke:coop
```

Deux navigateurs ont rejoint le même salon, franchi la rampe et atteint le port avec leurs instruments respectifs. Le premier essai mené en parallèle du banc de rendu a dépassé le délai de commande de 18 s sur le pilote logiciel. La reprise isolée du même test sur la distribution finale a réussi sans changer les délais ni les règles de la partie.

### Mesures du moteur

Sur ce serveur Linux partagé, les trois séries de 600 mises à jour de 112 acteurs ont donné des médianes de 1,86, 1,72 et 1,77 ms. Les 95ᵉ percentiles atteignent 7,68, 2,79 et 10,24 ms. Les autres travaux de la machine ont influencé ces résultats.

Rendu Chromium 156.0.8078.79, WebGL 2, SwiftShader, profil Léger. Image de 528 × 297 pour une fenêtre de 960 × 540. Le délai mesure la soumission et l’attente de fin du rendu logiciel synchronisé.

| Scène | Mesure | 95ᵉ percentile des trois séries en ms | Triangles moyens approximatifs | Géométries, textures, programmes chargés |
| --- | --- | --- | --- | --- |
| 112 acteurs | 3 × 15 images | 1 129 / 1 805 / 1 441 | 605 000 | 312 / 148 / 40 |
| Travelling de 12 m sans foule | 3 × 30 images | 578 / 543 / 675 | 230 550 | 349 / 40 / 39 |

Ces délais logiciels sont trop élevés pour garantir la fluidité sur une machine dépourvue d’accélération graphique. Les comptes d’objets indiquent les ressources enregistrées dans WebGL. La mémoire vidéo en octets, les durées sur cartes physiques et les performances mobiles réelles sont inconnues. Le [protocole de comparaison](RENDU.md) écarte les séries incomplètes, les pilotes répétés et les versions incompatibles.

### Disponibilité

La 0.16 fonctionne dans le HTML autonome servi localement puis testé hors connexion, dans la distribution web et sur le conteneur local au port 3000. Le contrôle de santé a répondu `{"version":"0.16","ready":true}`. Le HTML du conteneur est identique à la compilation web. Le profil de cet environnement expose uniquement le port SSH. Le lanceur Windows est inclus avec son moteur Node.js et reste à tester sur Windows.

La CLI Vercel a refusé la 0.16 avec `api-deployments-free-per-day`. L’inspection du [domaine de production](https://survival-from-the-dead.vercel.app) confirme que la 0.14 est encore en place. Le site statique ne prend pas en charge les connexions persistantes de l’Escouade.

[Bible à jour](GUIDE_PARCOURS.md) · [Dix prochaines priorités](ROADMAP.md)


---
# Massilia 0.15 · Le réveil du cargo et la traversée du port

**Démarrage.** Dans la version 0.15, sélectionnez **Survie classique → Cargo → HALO**. Observez les deux premiers malades sans avancer. Essayez ensuite **L** en longeant les sièges au bruit des turbines. Recommencez sur un autre vol, cette fois en courant près d’un bagage. En profil **Haute**, regardez la lumière sur les tissus et le sol, puis l’horizon depuis la rampe et les vagues depuis le quai.

## Bilan des dix objectifs

| Objectif | Résultat dans le jeu | Essai et limite |
| --- | --- | --- |
| 1 · [Transformation](APPUIS.md) | Le même voyageur garde sa tenue et ses blessures. Le redressement part de sa pose précédente. Les positions changent selon la graine du vol. | Contrôle des deux poignets, des deux chevilles et de la tête au changement d’état. Film de 4,7 s sous deux angles dans une cabine isolée. |
| 2 · [Discrétion](APPUIS.md) | Les turbines couvrent une partie des pas. La collision avec un bagage peut réveiller les malades. Un dernier signal limite la durée du silence. | À 3 m dans le cargo, réaction après 0,53 s de marche au calme et 1,05 s au régime maximal. Trois vols comparés. |
| 3 · [Blindage](INFECTES.md) | Jusqu’à six empreintes restent sur le casque et les plaques. Un tir arrêté enlève zéro PV. | Rotation, retour en jeu et tirs visibles sous Chromium. La silhouette lointaine simplifie le détail. |
| 4 · [Appuis](APPUIS.md) | Les pas suivent la distance parcourue. La cheville reste à son emplacement pendant la charge. Le bassin et les genoux s’ajustent. Les poignets suivent la carrosserie et la poignée de secours. | Poursuite de sept secondes en soute à 30, 60 et 120 Hz, au moins dix appuis par essai et dérive horizontale inférieure à 1 mm sur les chevilles en charge. La rampe articulée et les marches ont des contrôles séparés. |
| 5 · [Ateliers](ROCADE.md) | Les 26 ateliers ont deux accès. Les rideaux fermés cachent le passage et résistent aux premières attaques. | Un brancard franchit l’atelier ouest et son rideau en 9,13 s sur 31,8 m. Les résidences en bordure restent fermées. |
| 6 · [Courant](ROCADE.md) | Chaque poste peut desservir le dépôt, la rue ou les soins. Il faut maintenir deux lignes vers la sortie. | Vérifications de l’usage simultané, des soins uniques par personne, du départ interrompu et de la reprise du réseau. |
| 7 · [Tokyo en escouade](TOKYO.md) | Vote partagé en rame, regroupement aux passages X et Y, livraison en T, huit secondes ensemble en Z et reçu par joueur. | 2 126 m et 443 s simulées à deux hors combat. Un redémarrage entre les deux votes a conservé le premier choix. |
| 8 · [Vedette](ROCADE.md) | Au **repère V**, **E** donne la barre. La panne interrompt la traversée, puis la balise peut rejoindre deux quais. Les 95 crédits vont dans le sac. Il faut encore évacuer. | 192 m en 29 s ou 252 m en 34 s. Le sac revient au ponton en cas de mort en mer. Cette course est solo. Les combats terrestres sont suspendus pendant la traversée. |
| 9 · [Capture et cartes graphiques](RENDU.md) | Deuxième séquence de quatre foulées adaptée des prises FAIR 1 sous licence MIT. Minuteur GPU WebGL et outil de comparaison de trois relevés. | **Partiel.** Les prises sources sont existantes. Une séance humaine dédiée et les trois cartes physiques restent à obtenir. |
| 10 · [Endurance](HEBERGEMENT-PAIRE.md) | Relève, profils persistants, mesure du trafic et contrôle des doubles règlements. Correction d’une ancienne référence de joueur lors d’une sauvegarde en pleine attaque. | **Partiel.** Les deux services partagent le même ordinateur. Les quatre paliers de 45 minutes réelles sur deux machines distantes restent à éprouver. |

Les films muets montrent des scènes contrôlées. Les deux réveils en vue joueur sont rendus image par image à 30 i/s sur une simulation à 60 Hz. L’alarme y est avancée à 0,75 s. Le passage du voyageur à l’état infecté puis sa chute sont déclenchés par le script de prise de vue à deux angles. La cadence des films ne mesure pas celle du jeu.

## Rendu, charge et réseau

Le [guide du rendu](RENDU.md) décrit les normales, l’occlusion ambiante, la rugosité, le métal, les nuages, les reflets, la lampe et la traversée de la lumière dans l’eau. Les cartes de matière sont dérivées des ressources du jeu. L’eau repose sur trois ondes et une profondeur estimée. Le profil léger économise les effets coûteux.

La scène de référence rassemble 112 infectés au port. Dans les trois séries de 600 mises à jour de la foule, le 95ᵉ percentile sous charge atteint 8,375, 4,991 et 4,321 ms. Le profil de rendu utilise trois panoramiques de 15 images dans Chromium 156.0.8078.79, profil léger à 528 × 297 sur SwiftShader. On compte en moyenne environ 593 400 triangles et 378 appels par image, contre 615 000 triangles et 370 appels dans le relevé précédent. Le moteur conserve 306 géométries, 143 textures et 38 programmes pendant le relevé.

Sous charge concurrente, le délai de fin de rendu au 95ᵉ percentile atteint 3 702, 4 367 et 6 579 ms. La cible de 33 ms est largement dépassée sur ce pilote logiciel. La charge de la machine diffère entre les relevés. Le nombre de triangles plus faible ne suffit pas à démontrer un gain de vitesse. Aucun temps GPU matériel n’est disponible.

Les [mesures WSS locales](HEBERGEMENT-PAIRE.md) couvrent 16, 32, 64 et 100 connexions. Les deux registres ont conservé 1 136 règlements uniques pour la série à profils persistants. Lors du premier essai à 100, un client a cessé de recevoir des états ou a perdu sa connexion après 242,31 s sous contention. Au nouvel essai, la charge de 328,73 s a donné un ping p95 de 179 ms et une reconnexion des 100 clients en 1,48 s. L’essai distinct à 64 avec profils persistants a demandé 6,44 s de reconnexion. La [simulation longue](DERNIERE-VEDETTE.md) couvre 45 minutes de jeu accélérées à chacun des quatre paliers. Elle a reçu 602 088 réponses pour 602 088 états, en 363 manches complètes et 18 reprises. À 100, les 45 minutes simulées ont pris 1 108,06 s réelles.

## Distribution et contrôles

La version autonome contient le jeu solo. Les lanceurs Escouade utilisent le serveur Node.js. Le port 3000 du conteneur local renvoie la 0.15 et une page identique à la compilation web. L’environnement cloud ne fournit pas de lien HTTP public pour ce port.

La tentative de publication de la 0.15 par la CLI Vercel a atteint la limite quotidienne du compte gratuit (`api-deployments-free-per-day`). Au moment du contrôle, le [domaine public](https://survival-from-the-dead.vercel.app) pointait toujours vers le déploiement de la 0.14. Le paquet statique de la 0.15 est fourni séparément.

Sous Node.js 22.24.0, la suite compte 640 tests, dont 12 situations de poursuite en réseau réunies dans un test de dérive des chevilles. La vérification inclut les compilations autonome, web et Escouade, les parcours du port, le rendu des deux profils dans Chromium, les connexions sécurisées, la relève après arrêt du processus, le passage de Tokyo à plusieurs et le contrôle de deux services sur deux disques. L’audit npm ne signale aucune vulnérabilité connue. Les mesures de cadence et de réseau sur PC de jeu restent ouvertes.

```sh
npm ci
npm test
npm run build
npm run build:coop
npm run routes
npm run smoke:render -- --software
npm run smoke:tokyo
COOP_PACKAGE=dist-coop npm run smoke:relay
COOP_PACKAGE=dist-coop npm run smoke:standby
COOP_PACKAGE=dist-coop npm run smoke:operations
COOP_PACKAGE=dist-coop npm run smoke:pair
```

La vérification des itinéraires et de leurs temps de parcours utilise [Level Design Master, révision 027a641](https://github.com/darknigthmare/Skills-LevelDesignMaster/tree/027a64122f07f68fec7fc7a672990c8b4e0202de). Les temps d’itinéraire du port sont mesurés entre objectifs avec les commandes du jeu, hors combats et lecture des indications.

[Bible du jeu](GUIDE_PARCOURS.md) · [Dix prochaines priorités](ROADMAP.md)

---

## Historique de Massilia 0.14 · De la soute au Dépôt Sud

Lors de cette livraison, la CLI de Vercel a rattaché le [site solo](https://survival-from-the-dead.vercel.app) à la version 0.14 en état READY. Les 65 fichiers de la distribution correspondent aux empreintes du manifeste Vercel. Le contrôle HTTP direct depuis le cloud a échoué à l’ouverture du tunnel proxy. Le test WebGL porte sur la distribution locale.

## État des dix chantiers

| Chantier | Résultat dans le jeu | Essai et limite |
| --- | --- | --- |
| 1 · [École d’esquive](ESQUIVE.md) | Borne au refuge, huit familles, séances de cinq, épreuve des huit, libre et records | Lancement, retour au stand et relecture des records après rechargement. Aucune dépense de raid. |
| 2 · Couloirs | Attente en file ou contournement du premier corps si l’épaule et sa sortie sont libres | 1,01, 1,56 et 2,94 m. Fermeture d’un rideau en cours d’approche. |
| 3 · [Rampement](INFECTES.md) | Diminution de la hauteur de tir, propulsion à un bras et recherche d’un appui latéral | Deux côtés vérifiés sur un obstacle bas. Les marches et rampes mobiles demandent encore une validation de contact fine. |
| 4 · Impacts | Premier panneau, sommet et plafonds pris en compte. Les gerbes réagissent aux réglages de gore | 256 gouttes et 128 traces. Volumes de collision simplifiés. Le relief des marches, la déformation des tissus et certains plafonds restent approximatifs. |
| 5 · [Cockpit](AC130.md) | Deux passages et choix entre soins et guidage, blessés présents dès l’ouverture des trois cabines | Tests du manifeste de vol, des déclencheurs et des interruptions. Une variation de tenue est possible lors d’une transformation civile. |
| 6 · [Échelle](ROCADE.md) | Voitures, barrières, palettes, portes, brancard et [24 armes](ARMES.md) mesurés | Dimensions de modèles originaux. Contrôles sur maillages proches, accessoires compris. Simplification graphique à distance. |
| 7 · [Soins](SOINS.md) | Compression d’un partenaire. **N** pour intervenir, **R** pour changer de bras | Arrêt, changement de soignant, déconnexion, reconnexion et consommation unique de la trousse. |
| 8 · [Tokyo](TOKYO.md) | R mène à Kiri, S à Shio. Deux quartiers fictifs de 1,2544 km² chacun, un par partie | Les deux trajets de contrôle avec combat font 2 620 et 2 058 m après la rame. Mode solo. |
| 9 · Gestes et foule | Import de prises locales, contrôle des poignets à trois cadences, profilage de 112 infectés | Les courbes utilisées viennent des prises FAIR 1 sous licence MIT et des animations procédurales. Il reste à enregistrer une séance humaine dédiée et à mesurer trois GPU physiques. |
| 10 · [Réseau et relève](HEBERGEMENT-PAIRE.md) | 16, 32, 64 et 100 places en WSS local. Deux processus, 212 reçus relus et 212 règlements uniques | Les mesures de charge durent une minute par palier. Les quatre séquences de 45 minutes sur deux machines distantes restent à exécuter. |

## Rendu, simulation et parcours

L’éclairage utilise une balance plus neutre dans la soute, des lampes de secours localisées et des matières moins brillantes au sol par temps sec. Le reflet du ciel sur sol mouillé évolue avec la pluie. Les ombres extérieures se recentrent par paliers sur la position du joueur. Les personnages restent des modèles de jeu. Les conditions de tournage des captures et de la courte vidéo sont contrôlées dans le moteur, avec caméra, horloge et impacts choisis pour montrer les poses. La vidéo est muette.

Le diagnostic de niveau s’appuie sur Level Design Master, révision `027a64122f07f68fec7fc7a672990c8b4e0202de`. L’essai du parcours de secours part de la même zone que la sortie rapide. La progression distingue un répit pour se rééquiper, une alerte audible à la remise en service et la décision de repartir par l’autre allée. Les rencontres inspirées de la gestion des temps de repos de Left 4 Dead n’imposent aucun délai universel aux vagues. Les trajets de la rocade et de Tokyo proviennent de commandes simulées.

Le test de foule place 112 infectés sur quatre files au port. Pour trois séries de 600 mises à jour après chauffe, le 95ᵉ percentile de la simulation seule vaut 2,29, 3,23 et 1,97 ms. L’essai de parcours de plusieurs cellules par rayon donnait 2,93, 2,09 et 2,82 ms. Le parcours de rayons initial est conservé. Budget indicatif de la simulation à 60 images/s sur cette machine, 5 ms.

En rendu léger, à 528 × 297 sur SwiftShader, trois panoramiques de 15 images passent d’environ 818 000 à 615 000 triangles et de 426 à 370 appels en moyenne. Au-dessus de 38 personnages, la géométrie lointaine commence à 9,5 m pour les infectés, avec une ombre de contact réservée aux 17 premiers mètres. Les personnages proches gardent leur squelette complet. Après ce changement, les p95 de fin de rendu logiciel valent 1 238, 1 003 et 869 ms. Le temps par image est très supérieur au budget de 33 ms. La charge partagée varie au fil des essais. Ces résultats ne permettent pas de prédire une cadence sur carte graphique.

En WSS local, pour deux séries comparables de 60 s au calme à 100 joueurs, le ping p95 passe de 58 à 11 ms, le trafic baisse de 68,2 % et le pic mémoire augmente de 6,9 %. La relève après coupure à 100 est vérifiée en 317 ms. Une rafale de reconnexions sous charge peut porter le p95 à 162,6 ms. Ces mesures n’incluent aucune traversée d’Internet. Le serveur local distribue le site et répond sur le port 3000. Le site Vercel reste solo sans domaine WSS persistant.

## Reproduire les essais

```sh
npm ci
npm test
npm run build
npm run build:coop
npm run routes
node scripts/profile-crowd.mjs
node scripts/profile-crowd.mjs --render --software
COOP_PACKAGE=dist-coop npm run smoke:relay
COOP_PACKAGE=dist-coop npm run smoke:standby
COOP_PACKAGE=dist-coop npm run smoke:operations
COOP_PACKAGE=dist-coop npm run smoke:pair
```

Sous Node 22.24.0, les 601 tests ont réussi. Pour la mesure sur matériel, utiliser `--render` ou `--render --high`, régler `CHROMIUM_PATH` au besoin et relever le nom du moteur affiché. La présence de SwiftShader signale un rendu logiciel.

### Préparer une séance de capture dédiée

Le traitement local `node scripts/motion-session.mjs session.json /tmp/gesture.json` lit trois prises BVH portant les articulations Left et Right Arm, ForeArm et Hand, Spine2 et Spine3. La fiche de session JSON contient les entrées `mag` pour le chargeur, `reach` pour le geste de la main et `weight` pour le portage. Chaque entrée donne le chemin relatif `file`, l’empreinte `sha256`, les images `first` et `last` incluses à partir de zéro, et la référence `authorization` de la licence ou de l’autorisation. Le script contrôle ces champs et la cohérence des gestes. La vérification des droits relève de la production. Le fichier de sortie doit être neuf. Conserver les originaux et justificatifs hors du dépôt. Après essai, le fichier dérivé peut remplacer `src/art/gesture.json`. Le traitement des deux sources historiques a reproduit les courbes existantes à l’octet près.

# Massilia 0.13 — du cargo au contact

Le jeu reste un prototype. Il comprend 16 modes solo, trois formats d’équipe, 54 contrats, 24 armes et 42 accessoires. Le travail de cette version porte sur la taille des objets, la perception des attaques et les gestes qui maintiennent l’attention dans la scène.

## Mesures et changements

| Objectif | Point de départ en 0.12 | Observation en 0.13 | Contrôle |
| --- | --- | --- | --- |
| Se repérer dans l’avion | Soute générique | [Cargo 07](AC130.md) de 40,41 × 29,79 m, allée de 2,18 m, plancher de 12,5 m et rampe de 3,05 m. Les 4 caisses fermées occupent environ 89,5 × 56,8 cm au sol pour 50,6 cm de haut, stroboscope compris. | `hercules.test.mjs` et `contact.test.mjs` mesurent la géométrie à l’exécution. Le cockpit reste fermé. |
| Anticiper une attaque | Dégâts dès la première vérification à portée | [Huit préparations](INFECTES.md) de 0,26 à 0,71 s. Retrait de la cible, décalage latéral et obstacle testés au contact. | 48 essais de contact et d’esquive, plus un volet, une interruption de coup et un cri interrompu. |
| Montrer les impacts | Réactions aux membres et fragments | Teint et lésions dans le repère du corps, sections articulées, gouttes et taches bornées. | Deux lots d’effets, 256 projections et 128 traces au maximum. Réglage local indépendant de la simulation. |
| 1. Saisir | Trajectoire de main générique | Point d’appui lié au levier ou au couvercle, doigts resserrés et retour progressif en visée. | Six leviers et quatre caisses, trois angles, 30, 60 et 120 Hz. La projection de la paume est contrôlée, chaque phalange n’a pas son propre solveur de collision. |
| 2. Observer à couvert | Position basse à 1,18 m | Déport de 32 cm de chaque côté, limité par les collisions du secteur. | Origine de tir, laser, posture de l’adversaire et mur latéral. |
| 3. Soigner | Application immédiate | [Choix du bras](SOINS.md), gestes de 1,8 à 3,2 s hors bonus, une trousse à la fin. | Deux blessures, réaffectation, interruption, réanimation et reconnexion. |
| 4. Suivre un signal | Impulsion au changement de fréquence | Maintien de **O**, clic pour l’arrière, source étouffée par les obstacles. Indications textuelles si le son est coupé. | Accès aux deux ascenseurs M2 avec le contrôleur, sans minicarte. Le test lit les paramètres audio ou le texte. Une écoute par des joueurs reste nécessaire. |
| 5. Sortir de Tokyo | Départ en séquence animée | [Trois voitures](TOKYO.md), verrou, R ou S, règlement à la sortie Y. | Avec combats, 77,55 s par diesel et R, 88,70 s par fusible et S en temps simulé. |
| 6. Retrouver la ville | Sauvetage limité à la sortie en cours | [Manhattan](MANHATTAN.md) conserve deux passages et un journal de faction. | Deux puis quatre membres sur invitation, relecture du disque, coupure à chaque porte, issues X puis Y. |
| 7. Traverser Utrecht | 11 167 m à pied en 32 min 27 s simulées | [Vélo et deux ponts](TERRE.md). Le circuit à vélo avec infectés atteint 11 231 m en 18 min 49 s simulées. | Quatre franchissements, 136 sauvegardes. Les axes géographiques viennent des données OSM, les dispositifs de secours sont fictifs. |
| 8. Retrouver la pilote | Journal au refuge | [Samia ou Lina](PILOTE.md) intervient au vol suivant. Le bonus est livré à l’atterrissage. | Relecture du profil, trois avions, Express et HALO. Communications écrites. |
| 9. Animation et lisibilité | Gestes adaptés de FAIR 1, taille unique | Mélange de marche, frappes par famille, prise de main et [grands caractères](DIEGESE.md). | Chromium WebGL à 390 × 844 et 1 920 × 1 080. Le rendu logiciel et les pas de simulation ne remplacent pas des mesures sur trois GPU physiques. Aucune séance de capture dédiée n’a eu lieu. |
| 10. Exploitation | Relève en processus locaux et durées accélérées | [Relève WSS](HEBERGEMENT-PAIRE.md) entre deux serveurs HTTPS conteneurisés, reprise des casiers et refus du doublon. | 0,05 s de décalage simulé dans le dernier essai. [Quatre paliers](DERNIERE-VEDETTE.md) de 60 s réelles, 16 à 100 clients locaux. Ping p95 à 100 de 364 ms. Deux machines distantes, domaine public et 45 minutes par palier restent à valider. |

Les mesures suivent les guides Game AI et Game Feel de 3AGameFactory, révision `c6ca6c4`, et Level Design Master, révision `027a64122f07f68fec7fc7a672990c8b4e0202de`. L’essai des rencontres distingue l’anticipation, l’esquive, le contact et le retour. Les itinéraires enregistrent le départ, l’action, les bifurcations et la sortie sans additionner les variantes. Les temps proviennent d’entrées scriptées sur le contrôleur du jeu. Ils ne prédisent pas la durée d’une première partie.

## Reproduire la version 0.13

```sh
npm ci
npm test
npm run build
npm run build:coop
COOP_PACKAGE=dist-coop npm run smoke:relay
COOP_PACKAGE=dist-coop npm run smoke:standby
COOP_PACKAGE=dist-coop npm run smoke:operations
npm run smoke:pair
npm run routes
node scripts/earth-endurance.mjs --bike
npm run smoke -- --field
npm run smoke -- --web
npm run smoke -- --halo
npm run smoke -- --earth
```

La suite locale compte 547 tests réussis sous Node.js 22.24.0. Les quatre parcours Chromium ci-dessus ont testé le récepteur, l’interphone de Tokyo, la collecte et l’extraction au port, la pause tactile, l’ouverture manuelle du parachute, le globe et Berlin. La vérification des dépendances npm n’a signalé aucune vulnérabilité connue lors de la compilation.

Utiliser Node 22.12 ou ultérieur, Chromium pour les parcours WebGL, Docker et OpenSSL pour la paire WSS. Le serveur local sur le port 3000 renvoie sa version et son état sur `/sante`. Les résultats des versions précédentes sont conservés ci-dessous à titre historique.

## Massilia 0.12 — de l’interphone au dernier train

Le prototype reste en développement. La branche comprend seize modes solo, trois formats d’équipe, 54 contrats, 24 armes et 42 accessoires. L'équipe a appliqué les parcours principal, alternatif et de repli de [Level Design Master](https://github.com/darknigthmare/Skills-LevelDesignMaster/tree/79c36483025a961090635b4f1e3490c8a5014390/.agents/skills/level-design-master) et les contrôles d’animation, de lisibilité et d’interaction de [GameFactory-3A](https://github.com/OpenDCAI/GameFactory-3A/tree/b185ac5bc627fb5ebd0d4588a3d39b9c056bd8c5). Les scènes et gestes ajoutés ici sont construits dans Three.js.

## Parcours vérifiés

| Demande | Réalisation et mesure | Limite |
| --- | --- | --- |
| 1. [Utrecht](TERRE.md) | 32 tuiles, 5 582 m vers l’ouest et retour à 11 168 m cumulés avec reprise à T3. En continu avec ennemis, 11 167 m en 32 min 23 s simulées et deux soins. | Archive embarquée chargée par colonnes, sur quatre secteurs distincts. |
| 2. [Monaco](TERRE.md) | 399 échantillons radar et 77 tronçons d’escalier. Dix points de contrôle, trois itinéraires d’extraction, murets, viaduc et galerie. | La grille SRTM3 décrit la forme générale du terrain. Les deux ouvrages de secours sont fictifs. |
| 3. [Manhattan](MANHATTAN.md) | Trois intérieurs, deux accès de repli. Quatre agents commandés par script, combat actif, 194,45 s vers X et 217,65 s vers Y, deux reprises par trajet. | Le groupe change de secteur ensemble. Les intérieurs sont inventés. |
| 4. [Tokyo](TOKYO.md) | Poste I puis diesel ou fusible, raccourci de 208 m et détour de 310 m. Les volets changent réellement les collisions. Deux extractions avec combat, puis séquence en voiture. | Terminus fictif solo, séquence de départ locale après règlement. |
| 5. [Gestes et instruments](DIEGESE.md) | Poignets, coudes et buste issus de deux autres extraits MIT. Contraintes des mains sur les 24 armes, le brancard et la prise des poignées. Projecteur d’écran lié au boîtier 3D. Posture basse pilotée par le serveur. | Les arcs capturés sont adaptés à la recharge et au transport. Une capture dédiée reste à réaliser. |
| 6. [Vol 07](PILOTE.md) | Depuis le Fort, deux choix après les trois dossiers. Conséquences au refuge et entrées conservées dans le journal. | Dialogues écrits. |
| 7. [Pacte du ponton](DERNIERE-VEDETTE.md) | Deux bornes, accord bilatéral, délai de révocation et affichage des occupants. | Trêve propre à Dernière vedette. |
| 8. [Patrouilles](PATROUILLES.md) | Une heure simulée, 60 transitions, deux relèves et 79 identifiants conservés, avec montée des eaux et réactions aux engagements. | Les tirs hors champ font réagir les groupes sans infliger de blessures invisibles. |
| 9. [Registre](REGISTRE.md) | Deux processus, transactions concurrentes, rattrapage après coupure et reprise d’un casier. | Les deux hôtes doivent faire confiance au même stockage POSIX privé. |
| 10. [Service](HEBERGEMENT.md) | 602 088 réponses WSS reçues aux quatre paliers de 16, 32, 64 et 100 clients. Chacun représente 45 minutes de jeu accéléré. | Banc local sur une machine. Un domaine public, 45 minutes en temps réel et trois GPU physiques restent à tester. |

## Reproduire les essais

Les **510 tests** de simulation, stockage, géométrie, scénario et animation passent sous Node.js 22. Chromium avec SwiftShader a parcouru le stand, le cargo, le saut HALO, l’interphone, le changement de fréquence et le globe. Les deux clients du test coop ont rejoint le port après le refuge et la soute. Le rendu logiciel sous charge a demandé un délai plus long. Le test de Tokyo a exposé un conflit de lecture entre l’infection et la posture. Les deux lignes sont maintenant lisibles ensemble.

```sh
npm ci
npm test
npm run build
npm run build:coop
npm run smoke -- --field
npm run smoke -- --earth
npm run smoke -- --halo
npm run smoke -- --web
node scripts/earth-endurance.mjs
COOP_PACKAGE=dist-coop npm run smoke:relay
COOP_PACKAGE=dist-coop npm run smoke:standby
COOP_PACKAGE=dist-coop npm run smoke:operations
node scripts/ledger-smoke.mjs
npm run routes
```

Le test de durée, ses cadences et les mesures de mémoire sont détaillés dans [Dernière vedette](DERNIERE-VEDETTE.md). Les captures vidéo utilisent des déplacements pilotés, des coupes et une cadence d’encodage distincte des performances réelles. Le serveur local reste lié à la boucle locale sur le port 3000. L’export Vercel est un site statique. La simulation réseau utilise un processus Node.js séparé.

# Massilia 0.11 — vérifications du globe au retour au refuge

La revue des trajets applique [Level Design Master, révision 79c36483025a961090635b4f1e3490c8a5014390](https://github.com/darknigthmare/Skills-LevelDesignMaster/tree/79c36483025a961090635b4f1e3490c8a5014390/.agents/skills/level-design-master). La revue des images et de la continuité reprend [GameFactory-3A, révision b185ac5bc627fb5ebd0d4588a3d39b9c056bd8c5](https://github.com/OpenDCAI/GameFactory-3A/tree/b185ac5bc627fb5ebd0d4588a3d39b9c056bd8c5). Les captures viennent du moteur WebGL dans Chromium avec SwiftShader. Les séquences ont été pilotées pour mettre les parcours en évidence. Ce sont des rendus de contrôle avec coupes, sans son. La cadence d’encodage vidéo ne mesure pas la fréquence d’affichage réelle.

## Boucles de jeu

| Passage | Validation | Limites |
| --- | --- | --- |
| [Vol](VOL.md) | Seuil de trois appareils, second appui anticipé, deux couches de nuages, huit terrasses et seize retours à la rue. Les files réagissent aux menaces. | Compression verticale. La priorité au deuxième lit d’Aster est un choix de mise en scène. |
| [Terre 1:1](TERRE.md) | SDK Earth Centralisations testé séparément, révision dc3b0cd. Deux postes obligatoires et un troisième facultatif. Globe, téléchargement ODbL et première rue de Berlin vérifiés dans la distribution. | Quatre extraits OSM, altitude du sol simplifiée, façades et enseignes fictives, aucune continuité entre villes. |
| [Paris](PARIS.md) | Deux rives, poste de coordination, vanne bloquante, deux replis, copie collective avec changement d’hôte, butin individuel et dernier équipier attendu. | Les portes changent de scène. La Seine ne se traverse pas à la nage. |
| [Armurerie](ARMES.md) | Trois profils pour chacune des 24 armes, contrôle sur dix tirs au stand et gestes selon les familles. | Les recharges et le brancard sont animés par calcul. De légères intersections de gants restent possibles. |
| [Carrières](CARRIERES.md) | Anciennes sauvegardes, trois spécialistes, quatre quartiers, neuf insignes, dossier de Noor et six nouveaux contrats. | Profil local. Les carrières ne sont pas communes à tous les hôtes. |
| [Patrouilles](PATROUILLES.md) | Une heure simulée et deux reprises par secteur. Douze infectés à Bellevue, 45 à Paris. Pluie et odeurs extérieures distinctes des galeries. | Mouvement hors champ à 1 Hz, sans calcul de combats distants. |
| [Équipe](ESCOUADE.md) | Patient transférable, lit, ambulance, civière et admission. Deux navigateurs Chromium avec micro artificiel. Filtre de proximité et radio à la reconnexion, contrôle mobile à 360 × 720. | Micro réel, intelligibilité à distance et appareils physiques à mesurer. |
| [Dernière vedette](DERNIERE-VEDETTE.md) | Deux cargos, nombre fini de places et attribution individuelle. Un seul salon WSS local avec 16, 32, 64 et 100 connexions. | Essais courts sans rendu des clients. À 100, p95 de 233,2 ms. Une première reprise sous charge graphique concurrente a perdu une connexion. La reprise isolée passe. |

## Temps de déplacement et choix

Les douze parcours de [Terre](TERRE.md) font entre 400 et 1 175 m. L’itinéraire court à Berlin est dégagé et le retour plus long vers le sud de Monaco pousse à choisir entre deux soins et la suppression de l’alerte. À New York, passer par les trois postes peut même raccourcir de deux mètres un trajet B → C → X. Les rues réelles imposent des détours. À Paris, les deux traversées allongent le trajet d’origine, de 551,9 à 735,7 m parcourus au total selon le choix de rive et de postes. Écouter L évite la fermeture du pont ouest. Les tests à 60 Hz marchent ou courent sans combat pour isoler les distances et les temps de copie. Des parties à l’aveugle restent nécessaires.

## Reproduire les essais

Avec Node.js 22.24.0, les 467 tests de la version passent. Les 226 tests du SDK Earth sont comptés séparément. La compilation autonome incorpore les données. Le lot web dépasse 700 ko avant compression pour le point d’entrée. L’audit npm ne signale aucune vulnérabilité connue à la date des essais. Le serveur local a renvoyé la version 0.11 sur le port 3000. Le [proxy WSS](HEBERGEMENT.md) a été contrôlé en réseau isolé avec une autorité de test. L’adresse Internet et les mesures sur trois GPU restent ouvertes.

```sh
npm ci
npm test
npm run build
npm run build:coop
npm run smoke -- --earth
npm run smoke -- --halo
COOP_PACKAGE=dist-coop npm run smoke:coop -- --hub
COOP_PACKAGE=dist-coop npm run smoke:relay
COOP_PACKAGE=dist-coop npm run smoke:standby
COOP_PACKAGE=dist-coop npm run smoke:operations
npm run smoke:ferry
npm run smoke:ferry -- 16 --retard
npm run routes
npm audit
```

Le reste de cette page conserve les rapports historiques, y compris les limites relevées avant l’intégration géographique.

# Massilia 0.10 — revue du survol, de l’armurerie et des itinéraires

Le contrôle de parcours suit [Level Design Master 10eeed0](https://github.com/darknigthmare/Skills-LevelDesignMaster/tree/10eeed02355b00aeb6ab9f89afc2367a3abc646f/.agents/skills/level-design-master). La revue des scènes et de la vidéo reprend [GameFactory-3A b185ac5](https://github.com/OpenDCAI/GameFactory-3A/tree/b185ac5bc627fb5ebd0d4588a3d39b9c056bd8c5). Les durées ci-dessous sont simulées à 60 Hz. Les parcours pilotés et les images WebGL de Chromium ne remplacent ni un essai à l’aveugle ni des mesures sur cartes graphiques physiques.

Le contrôle sous Node.js 22.24.0 compte 400 tests, dont deux couvrent la synchronisation initiale entre les navigateurs et le serveur. En Chromium, le parcours HALO depuis un profil vierge vérifie le passage de la cinématique à la soute, le changement de caméra, l’ouverture manuelle et le contact au port. Le test de charge reste réparti entre salons distincts, jusqu’à 100 connexions dans 25 groupes de quatre. Le test du Carrefour utilise huit connexions dans la même partie. Le contrôle de santé du conteneur répond en version 0.10 sur le port local 3000.

Au premier essai à deux fenêtres sous rendu logiciel, le serveur a continué le vol pendant la construction de la scène, jusqu’à perdre la liaison. Les clients signalent maintenant la première image du refuge et de la soute. Le délai maximal est de trente secondes. La réception d’un accusé en double et la restauration d’un ancien salon ne prolongent pas l’attente.

La lecture des commandes en ligne est indépendante du rendu. Le client logiciel en réseau attend la fin de l’image précédente avant d’en envoyer une autre au pilote. La commande `COOP_PACKAGE=dist-coop npm run smoke:coop -- --hub` a validé sur deux profils Chromium le casier, les deux vues de la soute, la marche au clavier vers la rampe et les deux interfaces au sol en Express. Le pilote du refuge suit les trames du serveur. L’essai utilise SwiftShader pour les deux scènes WebGL et le processeur pour les interfaces 2D. Le rendu peut encore être très lent sans GPU.

### Vol

Même saut au début du vol cargo au-dessus du port. La variante manuelle ouvre après 300 pas. Le compte à rebours reste à zéro pendant le survol de 5,4 s, qui peut être passé. La référence Express reste sélectionnable.

| Variante | Durée simulée | Pic de vitesse affiché | Ouverture |
| --- | ---: | ---: | ---: |
| Express | 6,02 s | 36,0 km/h | 60 m |
| HALO sans action | 16,70 s | 205,2 km/h | 133 m |
| HALO en piqué | 13,60 s | 302,1 km/h | 130 m |
| Manuelle | 21,92 s | 205,0 km/h | 1 360 m |
| Manuelle avec frein | 31,07 s | 205,0 km/h | 1 360 m |

Les 27 descentes de contrôle combinent trois départs, trois terrains et trois directions. La simulation vérifie aussi le retour d’une escouade dont les voiles s’ouvrent à des moments différents. La pression des infectés reprend à la fin de la descente collective. L’ouverture du secours peut apparaître quelques mètres sous le seuil à cause du pas discret et de la compression de l’horloge. Les passages d’un secteur à l’autre restent des raccords. La prise de vue est issue du moteur Three.js, avec changement de caméra et coupe sous voile. La fin à Paris montre une autre sortie.

### Trajets et menaces

| Situation | Mesure ou vérification | Conditions |
| --- | --- | --- |
| [Paris](PARIS.md) | 57,22 à 102,05 s selon le détour, hors vol | Six trajets pilotés avec combat. O expose pendant cinq secondes, D puis E réduit l’émission à 2,5 s. L réduit les renforts lors du duplex. |
| [Douanes et Alpes](OPERATIONS-COOP.md) | 83,68 s au bunker, 110,45 s dans les Alpes | Marche coordonnée à quatre sans combat. Essais distincts de relève et d’évacuation d’un blessé par ticket WebSocket. |
| [Bellevue](HAUTEURS.md) | Une façade et une volée modifient les trajets. Le treuil demande 2,5 s. | Accès de repli vérifiés avec et sans portage. |
| [M2](M2.md) | 8 s en direct, 14,52 s avec réarmement, 31,12 s par le coffre | Sans combat. Le contrôle de porte charge le modèle et lance des rayons dans le passage. |
| Aster 07 | Bracelet individuel, remise à zéro après interruption des soins, avantage unique au refuge | Parcours par étapes avec repositionnement. Le trajet complet à pied reste à mesurer. |
| [Armurerie](ARMES.md) | 24 armes, 42 pièces et six finitions, deux générations de sauvegarde | Validation des profils, des portées, du laser, de la relève du serveur et des niveaux audio. |

### Patrouilles hors champ

Le test de trente minutes fait avancer les patrouilles à 1 Hz entre les mises à jour physiques à 60 Hz. Les transitions du test utilisent les portes réelles avec repositionnement au départ. Les morts sont provoquées à intervalles contrôlés. Les six colonnes du port conservent 324 individus sur les 60 changements de zone. À la fin, 224 sont en réserve, 94 ont été éliminés et 6 restent actifs dont 2 en transit. Aucun identifiant ne compte deux fois. Le pic est de 13 actifs de ces colonnes et la file atteint trois personnes. Les monstres des autres populations ne font pas partie de cette comptabilité.

Les zones déjà visitées gardent des patrouilles au rez-de-chaussée, loin des points d’arrivée. Aucun dégât hors champ. Les objectifs, la météo, la simulation des véhicules et les étages supérieurs restent en attente. L’essai couvre la population et les transitions, sans simuler trente minutes de combat humain.

### Reproduire

```sh
npm ci
npm test
npm run routes
npm run build
npm run build:coop
npm run smoke -- --halo
npm run smoke
COOP_PACKAGE=dist-coop npm run smoke:coop -- --hub
COOP_PACKAGE=dist-coop npm run smoke:relay
COOP_PACKAGE=dist-coop npm run smoke:standby
COOP_PACKAGE=dist-coop npm run smoke:operations
```

## Historique de Massilia 0.9 — validation du solo, du Carrefour et des expéditions

## Méthode et résultats

La révision [GameFactory-3A b185ac5](https://github.com/OpenDCAI/GameFactory-3A/tree/b185ac5bc627fb5ebd0d4588a3d39b9c056bd8c5) guide la revue Three.js, navigateur et scènes. Le jeu reste sur son moteur Three.js. Le travail sur les accès et les détours suit le guide [Level Design Master au 3dd62ef](https://github.com/darknigthmare/Skills-LevelDesignMaster/tree/3dd62ef67d2631e0c77e8bcb7e85ab1f562ee5be/.agents/skills/level-design-master) et le guide de niveau référencé au c6ca6c4. Les essais de trajet exécutent les commandes du jeu à 60 Hz. Les temps sont ceux de la simulation. Les captures WebGL viennent de Chromium avec rendu logiciel. L’équilibre de parties humaines à l’aveugle et les fréquences d’images sur GPU physique restent inconnus.

| Cible | Avant | Après | Mesure |
| --- | --- | --- | --- |
| Deux trajets alpins complets | Aucun secteur alpin | T via F en 440,9 m et 91,50 s, H en 497,8 m et 101,80 s. 22 et 23 infectés tués | [Simulation Alpes](ALPES.md), graine 113 |
| Deux replis sous les douanes | S terminait toute mission | Neuf salles, douze liaisons. De la soute à X en 104,15 s, dont 338,5 m sous terre en 67,47 s. 32 infectés tués | [Simulation Douanes](BUNKER.md), graine 78 |
| Destruction lisible avant l’impact | Couverts et fenêtres | Trois travées et deux auvents. Avertissement, chute puis changement du passage, y compris pour les infectés | `tests/bunker.test.mjs` |
| Écart des temps moyens au poste inférieur à 0,5 s | Est (32, −15) en 3,99 s contre 4,64 s à l’ouest. Écart de 0,65 s | Est (33, −21) en 4,525 s contre 4,642 s. Écart réduit de 0,53 s. 16 lignes de tir coupées sur 16 | `tests/operations.test.mjs`, huit parcours |
| Pression conservée au changement de zone | Secteur quitté figé | Traversée A7, blessures et identifiants conservés, arrivées différées à saturation de la zone | `tests/operations.test.mjs` |
| Sauvetages simultanés | ML 218 et Aster 07 en solo | Vote à trois, sauvetages à quatre, deux actions sur le même colis sans récompense double | `smoke:operations` et `tests/operations.test.mjs` |
| Rencontre entre joueurs | Quatre joueurs alliés | Deux camps de quatre et reprise du même affrontement après redémarrage du processus | Huit WebSockets réels en boucle locale, `smoke:operations` |
| Vente et récupération | Un casier attaché à un navigateur | Lot réservé, retrait et paiement unique, réparation après interruption, liaison et révocation | `tests/market.test.mjs` et deux navigateurs avec `smoke:market` |

### État du contrôle de distribution

Sous Node.js 22.24.0, l’installation hors ligne à partir du verrou npm puis la suite complète donnent 339 tests réussis, aucun ignoré. Le paquet produit le HTML autonome, la version web et le serveur portable. Le parcours du navigateur traverse le refuge, le cargo, le parachute, la collecte, l’appel des secours, une diversion, l’extraction, le rechargement du profil et un redéploiement de nuit. Le premier essai pendant les rendus simultanés a dépassé le délai à la descente. La reprise a atteint l’écran de résultat et le déploiement suivant.

Le contrôle du marché à 390 et 1 100 pixels a montré que la suggestion de prix pouvait apparaître dans la saisie manuelle en quittant le champ de quantité. Le calcul se fait désormais pendant la saisie de la quantité. Deux pièces peuvent être affichées à 55 crédits au lieu des 60 suggérés. L’acheteur termine à 195, le vendeur à 305 et le casier de l’acheteur contient deux pièces. La liaison et le retour à l’ancien compte sont vérifiés.

Le conteneur Node.js 22 s’exécute avec le compte node, en lecture seule hors volume. Un arrêt suivi d’une relance a conservé l’invitation. L’accès Internet permanent, les certificats publics et le basculement des comptes vers un autre site restent à qualifier. Les contrôles HTTPS et WSS ont utilisé un certificat de test en boucle locale. Le CLI Vercel a refusé la publication de la 0.9 avec le code `api-deployments-free-per-day`.

### Lire les trajets

Au Carrefour, les accès ouest partent de (−33, 7) par les douanes. Les arrivées est passent par les conteneurs. Les deux camps s’exposent en quittant leurs premiers couverts pour tenir le cercle en (0, −5). En simulation sans combat, les quatre temps ouest sont de 4,60, 4,70, 4,53 et 4,73 s. Les quatre temps est sont de 4,43, 4,92, 4,40 et 4,35 s. Les arrivées restent décalées pour éviter que quatre corps se superposent. Le protocole vérifie la première course à pied. Il faut encore observer les routes de contournement et les retours de joueurs face à une équipe qui campe.

Les plans, embranchements, menaces et conditions de repli des deux nouvelles missions sont dans les guides [Alpes](ALPES.md) et [Bunker](BUNKER.md). Les contrats gardent les trente indices de la 0.8 et ajoutent dix récompenses. Sur le port, l’alarme du fourgon F à (−108, 66) attire quatre infectés. La fouille de cinq secondes peut être interrompue. Elle produit exactement deux caisses même avec deux demandeurs.

### Reproduire sur la distribution

```sh
npm ci
npm test
npm run routes
npm run build
npm run build:coop
npm run smoke
npm run smoke -- --web
export COOP_PACKAGE=dist-coop
npm run smoke:market
npm run smoke:operations
npm run smoke:coop -- --hub
npm run smoke:relay
npm run smoke:standby
npm run smoke:scale
npm run smoke:audio
npm run smoke:voice
```

Le test de charge ouvre de nombreux salons indépendants de quatre. Il demande vingt trames à chaque client sous seize secondes. Une tentative à 100 connexions a dépassé le délai pendant les rendus concurrents. La reprise isolée a livré les vingt trames en 1,607 s à 100 connexions réparties dans 25 salons. C’est une mesure courte sur boucle locale. Il faut distinguer cet essai de la capacité d’une partie unique. Le [service Docker](HEBERGEMENT.md) utilise le même paquet. Le contrôle local porte sur le processus, son invitation après redémarrage et la disponibilité du point de contrôle HTTP.

Les [personnages](PERSONNAGES.md) utilisent deux mouvements issus de FAIR 1 sous licence MIT. L’[atelier](ARMES.md) propose 24 armes, 42 accessoires et six finitions en plus des pièces de série. Les autres animations, le terrain et les matériaux reposent en grande partie sur des techniques procédurales. La qualité photoréaliste visée reste à atteindre.

## Historique de la version 0.8

## Comment reproduire les contrôles

Le client complet est disponible sous la forme d’un HTML autonome et d’un site statique. Le paquet d’hébergement contient la version web et le serveur de jeu. Les fichiers Blender exportés sont chargés par le moteur. Les scènes du dortoir, de l’évacuation et du transport médical sont générées par les scripts Python du répertoire `scripts`. Les modèles de personnages sont produits par le code Three.js.

| Test | Résultat local | Ce que le test établit |
| --- | --- | --- |
| `npm test` | 295 contrôles réussis sous Node.js 22.24.0 | Logique de combat, règles, trajets déterministes, sauvegardes, réseau, poses et structures des modèles. |
| `npm run smoke` et `npm run smoke -- --web` | Deux parcours Chromium terminés | Recrutement, refuge, cargo, saut, collecte, évacuation, sauvegarde, contrat et départ de nuit. Écran tactile émulé. |
| `npm run smoke:coop -- --hub` | Deux profils de navigateur et le serveur du paquet | Présence au refuge, vote, casier, chargement du cargo et arrivée dans le port. Déplacement au refuge piloté sur les trames reçues. |
| `npm run smoke:relay` | HTTPS, WSS, refus sans invitation et reprise sur un autre port | Les clients retrouvent leur siège et leur équipement en rejoignant dans l’ordre. Les caisses dans un rayon de 112 m sont transmises. Le nouveau fichier de relais garde aussi les caisses éloignées. |
| `npm run smoke:standby` | Arrêt forcé puis bascule volontaire sur deux sorties distinctes | Deux processus serveur, deux clients sans moteur graphique. Chaque client garde sa place au refuge après la relève et fournit au secours son propre ticket. |
| `npm run smoke:voice` et `npm run smoke:audio` | Voix synthétique de proximité, radio et signal stéréo | Émission et réception dans deux navigateurs, distinction gauche/droite et silence au volume nul. La qualité perçue reste à vérifier au casque. |
| `npm run smoke:scale` | 8, 32, 64 et 100 clients WebSocket | Vingt trames par connexion reçues en 1,63 s, 1,75 s, 1,74 s et 2,30 s sur une exécution locale. Chaque simulation regroupe quatre clients. |

Pour les tests du serveur compilé, utiliser `npm run build:coop` puis préfixer les commandes coop, relay et standby par `COOP_PACKAGE=dist-coop`. Les tests de simulation ne mesurent pas la fluidité réelle du moteur. Un essai de 100 connexions sur la boucle locale ne prédit ni la charge d’un monde partagé à 100, ni celle d’une partie longue avec des migrations et des voix actives. Une relève nécessite un second serveur joignable et une synchronisation préalable. L’écart de temps simulé après reprise ne mesure pas la pause ressentie par les joueurs.

### Parcours et limites

- [Vols](VOL.md) couvre le cargo, ML 218 et Aster 07. Le transport médical permet de secourir les quatre blessés et de larguer les trois colis sur les six configurations vérifiées.
- [Évacuations](SORTIES.md) explique les contrôles aux points C, K et A. Les deux défenses sont testées avec renforts actifs. Les évacuations se concluent par le bilan.
- [Hautes-Terres](HAUTEURS.md) mesure le parcours de Bellevue, de l’entrée sud à l’extraction, en 35,63 secondes à deux et 35,82 à quatre sur la graine 113. Les déplacements sont connus d’avance et sans latence.
- [Escouade](ESCOUADE.md) précise les cas de portage, l’ambulance et les tests de la M2. [Hébergement](HEBERGEMENT.md) précise la portée des comptes et des sauvegardes.
- [Survie](SURVIE.md) décrit la perception et les réserves de population. [Personnages](PERSONNAGES.md) distingue les détails visibles des volumes réellement touchés.
- Les sept escortes de `tests/channels.test.mjs` vérifient l’arrivée de chaque témoin par un trajet praticable, sans combat. Une autre épreuve couvre la mise à terre, la réanimation, la mort et la perte du témoignage. La difficulté de ces trajets sous la pression d’une horde demande des essais humains.
- Les captures WebGL sont produites dans Chromium avec rendu logiciel, parfois à partir d’un état de partie ou d’une caméra préparés. Les essais ne qualifient pas le photoréalisme, les performances sur GPU physique, le comportement sur mobile réel ni les lanceurs sur un bureau Windows ou macOS.

La [bible de jeu](GUIDE_PARCOURS.md) et la [feuille de route](ROADMAP.md) distinguent le contenu livré des objectifs à atteindre. Les vérifications de parcours utilisent [Level Design Master 9152722](https://github.com/darknigthmare/Skills-LevelDesignMaster/tree/9152722b1e9949e9b0beed80fcf79d127e9e0e2e) et les guides audio et sauvegardes accessibles depuis le projet.

## Historique de la 0.7

Les mesures qui suivent décrivent les versions précédentes.

- [Personnages et combat](PERSONNAGES.md) détaille les matériaux, les vêtements, le portage et la pénétration des panneaux.
- [Escouade](ESCOUADE.md) couvre la défense des accès, les blessés et le métro, avec les mesures à deux et quatre joueurs.
- [Les Hautes-Terres](HAUTEURS.md) donne les coordonnées des radios, les deux extractions et les trajets mesurés.
- [Hébergement](HEBERGEMENT.md) décrit le partage d’une invitation et la reprise sur un autre ordinateur.

### Ce que les essais mesurent

| Parcours ou fonction | En 0.6 | Critère de la 0.7 | Résultat et méthode |
| --- | --- | --- | --- |
| Réseau M2 | Solo | Arrivée groupée, aucun blessé laissé sur le quai | 49,65 s à deux par WebSocket local. 52,28 s à quatre en simulation. Itinéraire connu, combat inclus. |
| A7 via Bellevue | Indisponible | Traversée directe en 25 à 45 s | 36,53 s de marche, 27,20 s avec sprint, hors combat et appel final. |
| A7 via les bois | Indisponible | Détour en 85 à 150 s | 106,10 s de marche, mêmes exclusions. |
| Lecture du danger | Panoramique stéréo simple | Un tir se localise du bon côté et le verre réduit son niveau | `npm run smoke:audio` compare l’énergie des deux canaux dans Chromium, vitre fermée puis brisée. Le test vérifie aussi la réverbération et le silence. |
| Reprise de partie | Réservation de 12 s | Conserver la progression sur un autre processus | `npm run smoke:relay` transfère un duo entre deux ports avec certificat éphémère, vérification WSS et refus d’un accès sans clé. |
| Matériel perdu | Sac détruit | Une seule récupération possible | `tests/identity-audio.test.mjs` recrée le profil, neutralise le double et vérifie que ni sac ni prime ne réapparaissent. |

Guides utilisés pour la conception et la vérification des parcours et de l’économie du poste, dont [Level Design Master 9152722](https://github.com/darknigthmare/Skills-LevelDesignMaster/tree/9152722b1e9949e9b0beed80fcf79d127e9e0e2e), ainsi que les guides audio et sauvegardes du projet. Les mesures de parcours ne donnent pas la durée d’une première découverte à l’aveugle.

### Défense, persistance et reprise

Le boîtier de secours est posé sur la glissière à (7, −39). Deux assauts sont appelés aux secondes 2 et 12, avec un plafond de 3 puis 4 infectés supplémentaires par vague en plus du nombre de joueurs. Les emplacements sont vérifiés avant apparition et le plafond du groupe s’applique. Les attaquants privilégient la radio, gardent la possibilité de répondre à un leurre ou d’attaquer un défenseur au corps à corps. Une frappe à proximité et sans obstacle retire 12 points. Un même infecté doit attendre 1,25 s entre deux frappes.

Le modèle de radio et son antenne se régénèrent avec Blender 4.3 et `blender -t 3 -b --factory-startup --python-exit-code 1 -P scripts/blender_post.py -- --source`. Le fichier GLB de 261 372 octets est livré dans le jeu. Le module de géométrie des accessoires est commun à la rame et au poste. Un nouvel export du train dans un dossier isolé a donné un fichier identique à l’original.

Les données sont isolées par hôte. Un relais de partie inclut l’état des équipements et de la simulation, sans profil personnel, clé ni ticket de connexion. À la restauration, le serveur reconstruit les grilles, le suivi des cibles et les liens entre les joueurs, les sacs et les véhicules. Les tests de `tests/relay.test.mjs` couvrent le vote et le coût de la première construction, l’échec récupérable, les copies de secours, les conflits de progression, le retour en véhicule et la reprise sous terre.

### Audio et accessibilité

Les effets ponctuels utilisent une direction relative à la caméra, une atténuation par distance et un retard de propagation à 343 m/s. La ligne entre les oreilles et la source est testée au déclenchement. Les impacts sont filtrés selon le premier obstacle et les vitres détruites cessent d’atténuer. L’envoi vers la réverbération est plus fort en galerie qu’à ciel ouvert. L’ambiance baisse brièvement pendant les alertes. Le son reste entièrement synthétisé côté client. Les sous-titres ne dépendent pas du volume. Les palettes tactiques ajustent la carte et les principaux indicateurs du HUD.

### Limites des vérifications

Les captures ont été produites en WebGL avec rendu logiciel. Les scènes de contrôle utilisent des poses, des positions et une caméra choisies pour l’inspection. Le test tactile utilise une émulation. Les lanceurs Windows ont été inspectés, sans exécution native. Les résultats réseau sont locaux. Aucun serveur Internet permanent n’est fourni. La dernière version Vercel confirmée est la 0.5 après le refus de publication lié au quota quotidien. Les tests de la 0.7 portent sur les distributions locales.

## Historique de la version 0.6

La conduite et le franchissement des obstacles sont disponibles en solo et en **Escouade**. Le métro M2 relie deux accès du port en solo. Les règles actuelles précèdent l’historique de la 0.5. Les touches indiquées correspondent aux affectations par défaut.

### Personnages et chutes articulées

À courte distance, les infectés ont des paupières en volume, des sourcils et des joues animés. Le clignement, le cri, le sommeil et les réactions aux coups modifient ces traits et la mâchoire. Les mèches suivent le relief du crâne. `models-face.mjs` module la brillance de la peau, des yeux et des cheveux. Les marques de coups suivent la déformation de la zone touchée. Une blessure modifie aussi la posture, la longueur du pas ou la tenue de l’arme selon le membre atteint. Les opérateurs gardent leur équipement facial.

`models-ragdoll.mjs` part de la dernière pose et de la vitesse de déplacement. La direction du coup et le membre atteint déterminent l’impulsion initiale. **19 masses et 53 contraintes** représentent les segments du corps et les limites des articulations. Le calcul applique la gravité et le frottement au sol, puis corrige les contacts avec les murs et les obstacles destructibles voisins. Chaque chute compte 84 pas de 1/72 s. En réseau, le client rattrape les pas manquants à partir de la progression reçue, puis immobilise le corps en fin de chute. Ce calcul visuel local ne modifie ni les volumes de tir ni la navigation.

### Franchissement et escalade

À pied en surface, se placer face à un obstacle et appuyer sur **Espace**. `parkour.mjs` vérifie la portée du rebord, le trajet et la place disponible à l’arrivée. Si le passage est bloqué, le saut ordinaire reste possible.

| Obstacle du décor | Coût en endurance | Mouvement |
| --- | ---: | --- |
| Barrière, caisse basse ou voiture assez étroite | 12 | Passage par-dessus et réception de l’autre côté |
| Grande caisse ou conteneur simple, jusqu’à 2,65 m | 24 | Prise du rebord, traction et appui sur le toit |

Une fois sur le toit, le joueur peut marcher et tirer. Franchir son bord déclenche la descente si le sol est libre. Les mains rejoignent le rebord par cinématique inverse. En vue subjective, le personnage abaisse l’arme et avance la main d’appui. Les blessures au bras ou à la jambe allongent le franchissement. Le serveur transmet la phase, les points d’appui et la progression aux équipiers.

### Moto et flotte partagée

| Véhicule | Places | Vitesse maximale théorique en marche avant |
| --- | ---: | ---: |
| Moto Sillage | 1 | 26 m/s |
| Break Rive | 4 | 21 m/s |
| Blindé Bastide | 4 | 16 m/s |

La moto s’incline avec le braquage et la vitesse. Le pilote local suit cette inclinaison, les mains au guidon et les pieds sur les repose-pieds. Sur les trois modèles, la pression de chaque pneu modifie le profil de la roue. Les feux de freinage, les étincelles, la fumée et les projections d’eau reflètent l’état du véhicule.

En **Escouade**, **E** attribue la première place libre dans l’ordre pilote, tireur, passager gauche, passager droit. Le tireur utilise son arme depuis la trappe. Les tirs alliés s’arrêtent sur une coque occupée sans blesser l’équipage. À l’arrêt, **Espace** change de siège. Si le véhicule est plein, un autre occupant dispose de quatre secondes pour accepter l’échange. Pour descendre, freiner à 2 m/s ou moins et appuyer sur **E**. Toute l’équipe doit être à pied pour évacuer.

Le serveur gère les sièges et le déplacement. Une déconnexion du pilote entraîne le freinage et réserve son siège pendant le délai de reprise. Si le pilote quitte la session ou tombe à terre, un équipier disponible à bord prend le volant. Sur le client, `vehicle-smoothing.mjs` interpole les positions du break et du blindé en mouvement jusqu’au dernier état confirmé. Le tireur local utilise directement cet état pour maintenir l’alignement de la caméra et du tir.

`vehicle-impact.mjs` compare les empreintes orientées des châssis et distingue les impacts sur la coque, le moteur, le réservoir et chaque roue. Sous 60 % d’intégrité, le réservoir fuit. Un moteur hors service empêche d’accélérer. À l’arrêt, **R** restaure les pneus et ajoute jusqu’à 60 points à la coque, au moteur et au réservoir. **F** ajoute jusqu’à 60 points de carburant. Chaque opération coûte deux pièces, sous réserve des services gratuits de l’atelier en solo standard.

### Métro M2 et extraction ferroviaire

Les ascenseurs **Fort** en (−103, 17) et **Saint-Roch** en (10, 48) desservent un quai de 134 m. Les coordonnées du sous-sol sont locales. `metro.mjs` conserve séparément les acteurs et les caisses de chaque niveau. Le personnage garde ses blessures, son sac, ses munitions et sa progression dans la mission. La première descente place douze infectés et dix caisses. La simulation de la surface reprend à la remontée. Les deux réserves latérales ont deux issues chacune.

1. Descendre à pied avec **E**, hors transmission et hors extraction. En Siège, attendre la fin des trois vagues.
2. Suivre la galerie abritée ou éviter les deux flaques sous tension intermittente. Au poste central, appuyer sur **E** pour réarmer les pompes, mettre les flaques hors tension et alimenter le quai.
3. Rejoindre le marquage bleu de Saint-Roch et réserver une rame avec **E**. Rester dans un rayon de 3,32 m pendant l’attente puis les huit secondes d’embarquement. Quitter la zone annule la réservation.

`metro-layout.mjs` synchronise l’horloge, la rame, les portes et l’embarquement. Un train arrive toutes les 30 secondes et reste 13 secondes à quai. Si le départ est prévu dans moins de huit secondes, la réservation passe au train suivant. **Dernier survivant** interdit l’extraction. **Signal perdu** exige la transmission et **Nuit des hordes** les douze éliminations. Le modèle original `src/art/metro.glb` est produit par `scripts/blender_metro.py`. L’option `--source` enregistre aussi `../Massilia-Metro.blend`.

### Météo, crues et incendies

En surface, la pluie suit un cycle de 120 secondes, sauf dans **Signal perdu** où elle reste continue. Au-dessus de 60 % d’intensité, cinq points bas se remplissent. L’eau se retire lorsque la pluie faiblit. La profondeur locale peut réduire la vitesse du joueur à pied de 38 %. La pluie, l’eau et l’état des pneus modifient ensemble l’accélération, le freinage et la dérive en virage. Au niveau d’eau maximal, la vitesse de pointe baisse de 18 % pour le blindé et de 47 % pour le break et la moto.

Un baril qui explose peut enflammer les étals, les bancs et les barricades. `hazards.mjs` suit jusqu’à seize foyers simultanés et vérifie les dégâts toutes les demi-secondes. La pluie et la crue accélèrent l’extinction. Les quatre rideaux métalliques des quartiers s’ouvrent et se referment avec **E**. Un passage occupé empêche la fermeture. Le changement déclenche un bruit et actualise les collisions et la navigation.

### Blessures et antidote NEX-13

| Blessure | Effet sans traitement |
| --- | --- |
| Fracture | Sprint impossible et vitesse réduite de 28 % pendant 24 s |
| Bras touché | Rechargement 55 % plus long pendant 16 s |
| Hémorragie | Perte de 1 point de vie par seconde pendant 12 s |

Le jeu détermine les blessures d’après les dégâts qui traversent la protection du véhicule et l’armure. Chez un adversaire, un coup à la jambe d’au moins 15 points réduit son allure de 34 % sans cumul.

**H** consomme un soin, traite les blessures et restaure jusqu’à 55 points de vie. **J** ou le sac permet d’injecter un antidote avant la transformation. Une dose trouvée dans une caisse médicale est utilisée en priorité. À défaut, l’injection coûte un soin et deux pièces. Elle ramène l’infection à zéro et protège des nouvelles expositions pendant 45 secondes. En Escouade, la réanimation traite aussi les blessures.

### Recrutement et veille de nuit

Le refuge propose une mission gratuite de recrutement par poste alimenté. Une seule demande peut être active. Aïcha demande une visite à l’hôpital, Yanis un trajet de 100 m au volant et Lina une visite du marché et du commissariat dans la même sortie. Il faut ensuite remporter la partie ou réussir l’extraction en solo standard. Le spécialiste rejoint le refuge et prend la garde. Pendant la visite, **E** permet de parler aux recrues et de changer la personne de garde.

Dans **Veille de nuit**, quinze infectés avancent dans la galerie du stand de tir. La grille démarre avec cent points d’intégrité et en perd dix à chaque attaque au contact. Éliminer tous les intrus avant la rupture débloque le contrat **Le dernier verrou**.

### Occlusion et fréquence des animations

`visibility.mjs` vérifie trois lignes de vue depuis la caméra vers la tête et les épaules des personnages éloignés. Le client écarte le modèle si les trois directions sont obstruées. Ce filtrage épargne les équipiers et les personnages proches. Les caisses ont aussi une distance maximale d’affichage.

| Réglage | Début des tests d’occlusion | Poses à 24 Hz maximum | Poses à 10 Hz maximum | Limite des caisses |
| --- | ---: | ---: | ---: | ---: |
| Standard | 31 m | Après 24 m | Après 61 m | 108 m |
| Économique | 16 m | Après 13 m | Après 34 m | 48 m |

Au retour vers le joueur, le client décale les seuils de 2 m et 4 m pour stabiliser la cadence. Les attaques, les réactions aux coups, les franchissements et les chutes des acteurs visibles gardent une mise à jour par image. Ces choix de rendu ne réduisent pas la fréquence de simulation.

### Serveur local et comptes d’escouade

L’hôte lance `Jouer.cmd` sur Windows ou `sh Jouer.command` dans le dossier décompressé sur macOS ou Linux. Le paquet Windows x64 inclut le binaire Node.js 22.24.0 issu de `node-win-x64` et sa licence. Le paquet multiplateforme requiert Node.js 22.12 ou plus récent sur l’hôte. Choisir le nombre de joueurs crée un code aléatoire et ouvre le jeu sur le poste local. Le terminal affiche une invitation par interface IPv4 privée. L’invitation préremplit la taille et le code du salon. Elle ne contient pas la référence personnelle du joueur.

Depuis les sources, utiliser `npm run build:coop` puis `npm run listen -- 2`. Pour tester sans ouverture du navigateur, utiliser `node scripts/serve.mjs --listen --no-browser 2`. Le serveur écoute sur le port 3000 par défaut. Le paquet utilise HTTP et WebSocket sur un réseau de confiance. Son lancement ne configure aucun accès depuis Internet. Fermer le processus arrête les parties actives.

`scripts/accounts.mjs` conserve un bilan individuel dans `.massilia` sur l’hôte. `MASSILIA_DATA` permet de choisir un répertoire persistant séparé des compilations. Le serveur additionne les éliminations et les crédits d’extraction à partir de sa simulation. Un identifiant de partie empêche un second règlement consécutif. Les clés des comptes sont générées et conservées dans le navigateur, par adresse de serveur. L’écriture du bilan utilise un fichier temporaire, une copie de secours et un renommage. Ce système n’établit pas d’identité vérifiée et ne synchronise pas l’entrepôt solo. Conserver le même navigateur et la même adresse. Ne pas exposer directement le port HTTP du poste à Internet.

### Mesures et contrôles de la 0.6

Le contrôle de parcours a utilisé [Level Design Master 8c5311d](https://github.com/darknigthmare/Skills-LevelDesignMaster/tree/8c5311d5b9e639ccbd4860742c61d0e93df96b1d). Les douze parcours de surface de `npm run routes` restent praticables. La suite `tests/metro.test.mjs` couvre les changements de niveau, l’alimentation, les deux fuites, le train et les restrictions d’évacuation. Le parcours souterrain de contrôle, simulé à 60 Hz sans combat, prend 27,03 s à pied ou 19,75 s en courant. Le détour par les deux locaux porte le trajet à 36,32 s. Le temps de découverte sans connaître la carte reste inconnu.

| Contrôle | Avant | Après | Mesure |
| --- | --- | --- | --- |
| Rendu de l’avenue en Performance, 960 × 540 | 197 951 triangles et 121 appels avant filtrage des détails de la 0.6 | 136 939 triangles et 117 appels | Dernière image de `node scripts/measure.mjs 3000 low` |
| Médianes de rendu logiciel de l’avenue | 225, 198, 220 ms en 0.5 | 185, 164, 166 ms en 0.6 | Trois séries de quinze images après cinq images de chauffe |
| Accès au métro | Hall seul en 0.5 | Deux stations et une sortie en 0.6 | WebGL et tests de parcours |
| Persistance des bilans | En mémoire pour la durée de la partie côté serveur | Deux évacuations individuelles et 50 crédits par membre retrouvés après redémarrage | Session locale à deux clients WebSocket |

La sélection des instances éloignées dans `city-visibility.mjs` réduit les petits détails hors champ et rétablit leurs matrices et couleurs au retour de la caméra. Le script annonce 6,73 s jusqu’à la fin de la chauffe, 163 géométries et 30 textures dans cette vue. Ces mesures sous SwiftShader dépendent aussi de la charge du serveur de test. L’environnement ne dispose pas de GPU physique. Activer **Paramètres → Afficher les performances** pour lire le temps d’image sur le poste du joueur.

La compilation du site et le fichier autonome se vérifient avec les commandes du [guide](../README.md). Le mode réseau se teste avec `COOP_PACKAGE=/chemin/du/paquet npm run smoke:coop`. La publication 0.6 a rencontré la limite quotidienne de déploiements Vercel. La dernière version de production confirmée est la 0.5. Les contrôles de la 0.6 portent sur les distributions locales. Le lanceur Windows a été vérifié comme fichier de commandes avec fins de ligne CRLF, sans exécution sur un PC Windows.

## Historique de la version 0.5

Les sections suivantes décrivent la version 0.5, ses essais et ses limites au moment de sa publication.

### Périmètre

La 0.5 propose six modes solo et le mode réseau **Escouade**. La 0.3 a établi le port et son rendu. La 0.4 a introduit l’épave, les relais et le scénario Signal perdu. Cette révision étend les rues, ouvre quatre bâtiments et ajoute le Siège, la conduite, la destruction locale et les installations permanentes du refuge.

La partie commence à bord du cargo. Le refuge est facultatif pour permettre de repartir immédiatement après un échec. La caisse en soute justifie de s’attarder malgré la seconde contamination à 11 secondes. Le largage automatique à 24 secondes protège les joueurs qui n’ont pas repéré la rampe. Au sol, le joueur décide entre récupérer davantage de matériel, tenir une balise bruyante et affronter les derniers rivaux.

Trois balises vertes appellent un hélicoptère et une bleue appelle un bateau à l’Embarcadère, au nord du port. Les deux moyens demandent de tenir huit secondes. Hors Siège, l’appel du bateau tente de faire apparaître trois infectés, celui de l’hélicoptère sept, dans la limite de la population active. En solo, sortir du rayon de 5 m annule le sauvetage et impose un nouvel appel. Le dernier survivant d’un mode compétitif gagne automatiquement. En PvE nocturne, seule l’extraction après douze éliminations d’infectés sécurise le butin.

### Signal perdu

Le mode PvE de jour impose la pluie et une transmission avant le départ. La boîte noire près de l’épave M-217 active un seul des trois relais selon le nombre de bandes déjà rapportées. L’utilisation exige une ligne de vue et une distance de 2,6 m au plus. La défense du relais demande six secondes dans un rayon de 4 m avec une ligne de vue dégagée. Perdre le contact annule la transmission. L’évacuation au sas des douanes demande ensuite huit secondes dans un rayon de 5 m. Le sas et le relais font du bruit.

Les balises, l’ouverture du sas et le règlement de fin de partie respectent les règles du mode. Une mort après transmission ne débloque aucune bande. Les missions des autres modes restent facultatives. En Survie extrême, le lot et les renforts restent au refuge. Le dossier [Bible du jeu](GUIDE_PARCOURS.md) décrit les règles de chaque mode.

### Secteur et navigation

L’aire terrestre passe d’une emprise de 160 × 160 m à **220 × 190 m**, avant déduction des bâtiments et des obstacles. Dans `src/world-layout.mjs`, `bounds = 110` définit le demi-côté de la grille carrée. La bande d’eau au nord, de `z = −110` à `z = −80`, arrête les déplacements sans couper les lignes de vue. L’Embarcadère reste à `(0, −76)`. La rocade suit les axes `x = ±79` et `z = 78`.

| Site | Centre (x, z) en mètres | Surface au sol | Repères et caisse solo |
| --- | --- | --- | --- |
| Hôpital Saint-Roch | (−54, 94) | 28 × 20 m | Accueil, salle du scanner, lits et perfusions. Soins. |
| Commissariat du Port | (41, 94) | 26 × 18 m | Guichets, garde à vue et casiers. Munitions. |
| Métro du Fort | (−94, 10) | 20 × 28 m | Billetterie, portillons et plan du réseau. Trésor. |
| Marché des Docks | (94, −30) | 20 × 28 m | Étals, rayonnages et caisse. Provisions. |

Chaque plan de plain-pied ménage quatre ouvertures et deux traversées perpendiculaires. Un accès latéral peut être vitré ou barricadé au début d’une sortie. Les tests de traversée du plan fixe et ceux des obstacles destructibles sont donc distincts. Les étages des façades et les quais souterrains du métro ne sont pas accessibles.

Les murs, les cloisons et les principaux meubles utilisent un même repère local pour le rendu et les volumes de collision. `city-districts.mjs` construit les enveloppes et les luminaires, `city-furniture.mjs` le mobilier et `city-district-art.mjs` les surfaces peintes. Les objets décoratifs fins restent sans collision individuelle. `sim-space.mjs` découpe l’espace en cellules et réemploie le plan de rues entre les parties. La carte et la reconnaissance d’un site lisent les coordonnées de `districts`.

#### Temps de trajet depuis le largage central

Contrôle réalisé avec le guide [Level Design Master, révision 8c5311d](https://github.com/darknigthmare/Skills-LevelDesignMaster/tree/8c5311d5b9e639ccbd4860742c61d0e93df96b1d). La cible consiste à conserver l’évacuation directe et à permettre un détour par chaque quartier sans tirer, détruire un obstacle ou prendre un véhicule. Le jeu reste conçu pour des sorties courtes.

`npm run routes` exécute douze trajets **simulés** en Survie classique, graine 217, au pas de 1/60 s. Les départs se font au centre après atterrissage. Le pilote automatique utilise le navigateur de la horde et les commandes de déplacement du joueur. Les ennemis sont écartés pour isoler les collisions et les temps de déplacement. Le personnage a un rayon de 34 cm, marche à 4,5 m/s et court à 7,4 m/s tant que son endurance le permet. Il fouille au cœur du site facultatif, rejoint le centre de la balise la plus proche à vol d’oiseau et appelle les secours.

| Étape avant la balise | Balise | Distance en courant | Arrivée au site en courant | Appel en courant | Appel en marchant |
| --- | --- | --- | --- | --- | --- |
| Direct | Quai Nord | 33,7 m | — | 4,55 s | 7,48 s |
| Direct | Embarcadère | 75,6 m | — | 11,75 s | 16,80 s |
| Hôpital Saint-Roch | Place du Fort | 216,2 m | 22,52 s | 35,87 s | 48,05 s |
| Commissariat du Port | Digue Est | 185,3 m | 20,60 s | 30,82 s | 41,18 s |
| Métro du Fort | Place du Fort | 156,6 m | 16,75 s | 25,67 s | 34,80 s |
| Marché des Docks | Digue Est | 221,5 m | 19,65 s | 37,03 s | 49,23 s |

Chaque extraction ajoute huit secondes à l’appel. Avant correction, l’itinéraire automatique vers l’hôpital s’arrêtait à 47,62 m au sud du centre, devant la moto. La carte de navigation tient désormais compte des véhicules stationnés et se recalcule quand le pilote monte ou descend. Les douze parcours aboutissent. Le test de terrain suit également un marcheur qui contourne la moto puis vérifie la voie libérée. Les temps de découverte sans connaître la carte, sous pression réelle et sur réseau distant restent inconnus.

### Siège de Massilia et destruction

Le Siège est un mode solo sans rivaux. Trois vagues de vingt secondes commencent à l’atterrissage. Après une minute, les balises deviennent utilisables. Il faut encore appeler les secours puis tenir huit secondes. L’appel accélère les arrivées du siège au lieu d’ajouter une vague indépendante.

`sim-siege.mjs` répartit les renforts sur six axes par vague. Tous les quarts de seconde, les groupes avancent vers une cible, un bruit ou un leurre. Les **720 infectés** correspondent à la population totale suivie par `horde-aggregate.mjs`. À chaque mise à jour, la somme des réserves, des actifs et des éliminés doit rester constante.

- Les renforts apparaissent à au moins 15 m du joueur, hors du champ avant dégagé. Un infecté intact situé hors de vue à au moins 61 m peut rejoindre la réserve.
- Les plafonds successifs sont de 30, 50 et 112 personnages, dans la limite du budget de la partie. Le client prévoit 72 acteurs en Siège et 48 sur le chemin économique. Les autres modes utilisent par défaut un budget de 40.
- Les groupes éloignés orientent les arrivées. Seuls les acteurs matérialisés peuvent attaquer. Aucun cercle de dégâts ne rétrécit la carte.

`sim-cover.mjs` gère les vitrages, les barricades et les barils. Les impacts et les explosions modifient le même état que celui consulté par la navigation et les tirs. `destruction-art.mjs` dessine les débris temporaires. En solo au sol, la commande **X** par défaut ou le sac permet de poser une barricade pour trois pièces, avec quatre constructions actives au maximum. Le jeu refuse notamment les emplacements qui recouvrent une entité ou un objectif. Les barils proches peuvent exploser en chaîne.

### Conduite en solo

Les sorties solo utilisent `vehicles.mjs` pour ajouter jusqu’à six véhicules aux emplacements prévus. La carte les repère par un **V**. Le break Rive, la moto Sillage et le blindé Bastide ont chacun leur encombrement, leur accélération, leur direction et leur protection. Le calcul du déplacement contrôle l’avant, le centre et l’arrière du véhicule. Les collisions peuvent endommager la coque et briser un obstacle. Les voitures incendiées du décor restent statiques.

**Interagir** permet de monter ou de descendre. Reculer freine puis engage la marche arrière. Les commandes de visée et de tir freinent aussi. À l’arrêt, **Recharger** répare la coque et **Frapper** remplit le réservoir. Chaque intervention coûte deux pièces, sauf si l’atelier dispose encore de ce service pour la sortie.

### Menu et refuge évolutif

Depuis **Jouer**, le sélecteur de mode précède **Se déployer**. **Armurerie** définit l’arme de départ. Le menu **Refuge** regroupe la visite 3D, les installations, les archives NEX-13, les renforts consommables et l’entrepôt. On peut démarrer une sortie directement depuis l’accueil ou depuis le poste d’embarquement du refuge. Les commandes du menu et les postes de la visite partagent le même profil.

Dans **Refuge → Développer le refuge**, `base.mjs` vérifie les crédits, l’énergie disponible et les conditions de recrutement. Chaque niveau du groupe électrogène coûte 110 crédits et alimente un poste, jusqu’à trois. Les installations sont permanentes. Le tableau de l’atelier 3D reflète les postes en service et la personne de garde. Ce tableau se met à jour lorsqu’on quitte le panneau de construction.

| Poste | Coût en crédits | Avantage en solo standard | Spécialiste associé |
| --- | ---: | --- | --- |
| Laboratoire NEX-13 | 130 | Un soin supplémentaire au départ | Aïcha retire 15 points d’infection supplémentaires par soin. |
| Atelier mécanique | 90 | Une réparation et un plein offerts par sortie | Yanis augmente de 50 % la distance parcourue à carburant égal. |
| Armurerie renforcée | 125 | Un chargeur supplémentaire en réserve | Lina apporte quatre pièces au départ, dans la limite du sac. |

Chaque recrutement coûte 85 crédits. Un seul spécialiste peut être de garde. Les renforts achetés pour une sortie et le lot stocké restent au refuge en Survie extrême et en Escouade. Le menu **Contrats** suit notamment les retours du Siège et de l’Escouade, la reconnaissance des quatre sites et la conduite. Visiter un site à pied marque celui-ci sur la carte de la sortie. Il faut survivre pour inscrire cette visite dans la progression permanente.

Les touches par défaut se retrouvent dans **Commandes**. **E** déclenche une interaction, **M** ouvre la carte, **B** le sac et **V** change la vue. Les anciennes affectations sont conservées lors du chargement. Si **X** est déjà attribué à une autre action, consulter la touche retenue pour construire.

### Escouade et serveur de jeu

Le mode **Escouade** réunit deux à quatre personnes. Après **Se déployer**, choisir la même taille d’équipe sur chaque client. Pour rejoindre des amis, saisir le même code de 4 à 10 lettres ou chiffres. Laisser le champ vide pour la recherche automatique. La partie démarre dès que le salon est complet.

Le premier saut lance la descente de toute l’équipe. Le serveur fournit le paquetage et conserve une liste commune de caisses. Chaque caisse ne peut être fouillée qu’une fois. Pour relever un équipier à terre, approcher à moins de 2,5 m, déclencher **Interagir** et rester à portée et en vue pendant deux secondes. L’équipier se relève avec 55 points de vie. Si tous les équipiers tombent ou si l’un d’eux reste à terre 25 secondes, la sortie échoue. Pour évacuer, les membres encore en partie doivent être debout et réunis dans le même rayon pendant huit secondes consécutives. Ouvrir un menu ne suspend pas l’horloge du serveur.

| Composant | Rôle |
| --- | --- |
| `src/online.mjs` | Envoie les commandes jusqu’à 30 fois par seconde, conserve l’orientation locale de la caméra et réconcilie les identités des objets à chaque état reçu. |
| `scripts/squad-server.mjs` | Accepte les connexions WebSocket à `/escouade`, rassemble les joueurs, avance la simulation à 60 Hz et envoie un état individualisé tous les quatre pas, soit 15 Hz. |
| `src/team.mjs` | Filtre les commandes et calcule positions, combats, interactions, réanimations et issue collective. Les clients ne fixent ni leurs dégâts ni leurs crédits sur le serveur. |
| `scripts/serve.mjs` | Sert la compilation `dist-web/` et les connexions d’escouade depuis un même processus Node.js. Le serveur de développement et la prévisualisation Vite attachent aussi le gestionnaire WebSocket. |

Après 450 ms sans nouvelle commande, le serveur neutralise les entrées du joueur. Une coupure involontaire en cours de partie réserve sa place 12 secondes. Le client effectue jusqu’à six tentatives de reconnexion avec son ticket en mémoire. Un départ explicite libère la place en attente ou retire le membre de la partie en cours. Le serveur garde au plus 24 salons et 64 connexions. Ces plafonds ne constituent pas une mesure de capacité en charge.

#### Démarrage local

Les essais de cette révision utilisent Node.js 24.22.3 et npm 11.19.1. Pour reproduire la configuration, privilégier Node.js 24. Vite 7.3.8 déclare `^20.19.0 || >=22.12.0` dans ses métadonnées. Utiliser le fichier de verrouillage du dépôt.

```sh
npm ci
npm run dev
```

Ouvrir `http://127.0.0.1:3000/`. Pour tester le serveur sur la compilation web, arrêter Vite puis lancer les commandes suivantes à la racine du dépôt.

```sh
npm run build:web
HOST=127.0.0.1 PORT=3000 npm run serve:coop
```

La commande ci-dessus utilise la syntaxe des shells POSIX. Sans réglage, `scripts/serve.mjs` écoute sur `0.0.0.0` au port 3000. `npm run build` fournit séparément le fichier autonome `dist/index.html`. Il suffit pour les modes solo.

Le navigateur utilise par défaut le même hôte que la page et le chemin `/escouade`, via `ws` en HTTP ou `wss` en HTTPS. Si le client et le serveur sont hébergés séparément, définir `VITE_COOP_URL` avec l’URL WebSocket complète **avant** la compilation web. Sur le serveur, `COOP_ORIGIN` peut autoriser l’origine exacte de la page, avec le protocole et le port éventuel, sans chemin. Un hébergement statique seul ne lance aucun processus WebSocket.

### Architecture

| Responsabilité | Fichiers et comportement |
| --- | --- |
| Cycle de jeu | `main.mjs` ouvre les menus, prépare le paquetage et règle le raid. `client.mjs` relie la simulation à Three.js, au HUD, aux commandes et aux sons. |
| Simulation | `simulation.mjs` gère le vol, la descente, le tir, les vagues et les issues. Le client solo avance à pas fixe de 1/60 s et limite le rattrapage à 0,2 s par image. La graine des parties de test est injectable. |
| Adversaires | `sim-actors.mjs` gère les huit types d’infectés et les rivaux. `infected.mjs` pilote le réveil, le cri, la charge de nuit et le franchissement des obstacles bas. Ils recherchent des cibles visibles, suivent le bruit et se combattent. Le budget d’acteurs inclut les rivaux et les corps encore animés. |
| Opération | `mission.mjs` définit les archives, la météo, la progression et les conditions du sas. `mission-art.mjs` et `crash-art.mjs` animent les relais, la porte et l’épave. `map.mjs` et `hud.mjs` lisent le même objectif. |
| Navigation et rendu | `world-layout.mjs` définit les empreintes communes aux collisions, à la carte et au décor. `sim-space.mjs` résout les déplacements et les lignes de vue. Les fichiers `world*.mjs` de Massilia construisent le secteur, l’avion, la mer et le ciel. |
| Refuge et personnages | `refuge.mjs` et `refuge-art.mjs` fournissent six postes et trois cibles mobiles. `models*.mjs` construit les acteurs, les armes et les caisses. `effects.mjs` anime les impacts et la diversion. |
| Progression | `sim-supplies.mjs` réutilise les objets du dépôt, avec les modules `scavenger-raid`, `scavenger-inventory` et `infection`. Le combat et le règlement réutilisent `combat.mjs` et `match.mjs`. `profile.mjs` tient les comptes des contrats et des primes. |
| Sauvegarde | `storage.mjs` utilise `sftd.profile.v1`, sa copie `.bak` et la réserve existante `sftd-3d-stash-v2`. Le retrait du lot suit le premier rendu réussi. Un onglet qui constate une modification externe refuse d’écraser la sauvegarde. |

Les fichiers `world3d.mjs` et `world-stream.mjs` appartiennent aux prototypes précédents. Le Siège réutilise la comptabilité de population du dépôt. Les autres modes continuent de créer des vagues locales d’acteurs physiques.

### Image et éclairage

La cabine, les quais, les coques des cargos et les rues sont construits en mètres. Les feux utilisent la position des voitures incendiées du plan. Le bateau d’évacuation approche du ponton en fonction du temps passé dans la zone. La touche **T** et la commande tactile de lampe pilotent le projecteur en vue subjective et à la troisième personne. La lampe est active dès le départ de nuit et s’éteint pendant la descente.

- `port-media.mjs` décode le panorama et les matériaux. `world-art.mjs` et `world-batch.mjs` combinent relief, rugosité, couleurs des sommets et marquages. `world-air.mjs` projette le panorama sur le ciel et module sa réflexion sur l’eau.
- En qualité **Haute**, le soleil projette des ombres dynamiques en 2 048 × 2 048. `photography.mjs` traite la lumière en espace linéaire et utilise la profondeur pour renforcer les ombres de contact. L’arme et le HUD sont dessinés séparément. La cible de rendu emploie la demi-précision si le navigateur la prend en charge.
- Le mode **Performance** limite la résolution et recalcule les ombres du soleil au changement de scène. Le mode **Automatique** adapte la résolution et privilégie le chemin économique sur SwiftShader et llvmpipe. Les personnages passent à un modèle simplifié à distance.
- `storm.mjs` dessine les traits de pluie dans l’espace 3D et les impacts sur le sol, désactivés en mode économique. Le ciel, le brouillard, la mer et la lumière varient avec l’orage. Le tonnerre survient 1,5 s après l’éclair. La pluie reste maximale dans Signal perdu et varie de la 45e à la 105e seconde sur un cycle de deux minutes dans les autres modes au sol.
- Les deux niveaux de détail des personnages utilisent le même squelette. Les poses de cri, réveil, charge et escalade traduisent l’état de la simulation. Les impacts réduisent la protection du blindé. Le matériel porté et les visages se construisent avec `models-body.mjs` et `models-fieldkit.mjs`.
- Dans les nouveaux sites, les sols carrelés combinent joints, traces de passage, usure et ombres de contact peintes. Deux lumières ponctuelles éclairent le site proche hors mode économique. Des surfaces translucides simulent les faisceaux de poussière aux ouvertures orientées vers le soleil. Ces faisceaux s’atténuent sous la pluie et disparaissent la nuit.
- La pluie modifie la rugosité et la teinte de l’asphalte. Le programme de rendu de `storm.mjs` masque les précipitations sous les quatre toits à partir des empreintes de `districts`. Les détails intérieurs sont masqués au-delà de 57 m du centre du site.
- `models-tailoring.mjs` associe des valeurs de rugosité et de métallisation aux zones de l’atlas des personnages. `models-motion.mjs` calcule les articulations des jambes et le mouvement de la main pendant le rechargement. `models-view.mjs` réemploie cette chronologie pour la vue subjective.
- `fleet-art.mjs` réutilise les coques et les roues du fichier Blender exporté, anime la direction et la rotation des roues et incline la moto en virage. En qualité élevée, les bas de caisse reçoivent des salissures procédurales.

### Vérification reproductible

1. Installer avec `npm ci` puis lancer `npm test`. Les suites incluent les prototypes historiques. `tests/simulation.test.mjs` couvre les combats, la navigation, la collecte, la diversion, l’infection et les issues de Massilia. `tests/progression.test.mjs` vérifie le stand de tir, les retraits, les contrats et la récupération du profil. `tests/models.test.mjs` contrôle les maillages, les poses, les coordonnées de texture et le changement de niveau de détail.
   Les suites `tests/infected.test.mjs` et `tests/mission.test.mjs` vérifient les comportements, les interruptions, la météo, l’assurance et les conditions d’extraction. Le dernier scénario pilote le regard et les commandes pendant trois sorties avec la graine 217, depuis la soute jusqu’au bunker, avec vagues actives.
2. Exécuter `npm run build` puis `npm run smoke` avec Chromium. Le script sert uniquement le HTML compilé sur un port local temporaire, refuse les ressources externes et lit les indications affichées dans le HUD. Un profil neuf construit le générateur et l’atelier puis vérifie la dépense et la sauvegarde après rechargement. Un deuxième profil choisit le Vesper 9, achète des plaques et une trousse, visite le refuge, saute, fouille, lance un leurre et tient le Quai Nord, vérifie les crédits après rechargement, retire une prime et redécolle de nuit.
3. Le même script émule le tactile en 390 × 844 puis 844 × 390 et vérifie la pause, le tir, la lampe, la carte, le sac, l’abandon et le retour à l’accueil.
4. Exécuter `npm run build:web` puis `npm run smoke -- --web` pour rejouer ces parcours avec les ressources séparées de la distribution Vercel.
5. Pour une vérification manuelle, rejoindre l’Embarcadère, quitter la zone pendant l’appel et constater la remise à zéro. Rappeler le bateau et tenir huit secondes. Vérifier la prime du contrat *Le dernier passeur*. Lancer un leurre vers une rue dégagée et observer les infectés hors contact. Tester le mode Dernier survivant et vérifier l’absence de balises.

#### Contrôles propres à la 0.5

Les scripts de navigateur utilisent `playwright-core` et un Chromium installé séparément. Si son exécutable ne se trouve pas dans `/usr/bin/chromium`, définir `CHROMIUM_PATH`. Pour isoler les nouvelles suites ou vérifier le réseau sur la compilation courante, exécuter les commandes suivantes.

```sh
node --test tests/districts.test.mjs tests/destruction.test.mjs tests/field.test.mjs tests/siege.test.mjs tests/coop.test.mjs
npm run build:web
npm run smoke:coop
```

- **Quartiers** — le test vérifie les quatre issues de chaque plan fixe, une route avec une marge de 1,3 m, la limite du quai et les dimensions et couleurs du scanner chargé par Three.js. Vérifier également sur place la traversée après destruction d’une vitre, les reflets sous l’orage et l’absence de pluie à l’intérieur.
- **Siège et destruction** — contrôler la conservation de la population, la limite d’acteurs, l’ouverture des secours après la troisième vague, les explosions et la réouverture des passages pour les infectés.
- **Réseau** — les tests Node couvrent les entrées invalides, une fouille simultanée, le relevage, l’extraction groupée et la reconnexion de deux clients WebSocket. Le script navigateur lance son propre serveur sur un port local temporaire, ouvre deux profils Chromium et vérifie le passage du salon privé à la soute puis à la rue.
- **Refuge et conduite** — `tests/field.test.mjs` couvre les affectations du personnel, la reprise des profils existants, la conduite, la panne sèche, l’entretien et les visites validées après une sortie réussie. En jeu, construire un générateur et un poste, recruter puis affecter un spécialiste, vérifier le panneau de l’atelier et recharger la page. Pour le garage, essayer séparément le premier plein et la première réparation, puis vérifier le coût des interventions suivantes.

#### Serveur transportable et diffusion

`npm run build:coop` construit le client web et regroupe le serveur dans `dist-coop/scripts/serve.mjs` avec Vite en mode serveur. La distribution inclut `ws` et son fichier de licence MIT. Déplacer le dossier hors du dépôt puis lancer `COOP_PACKAGE=/chemin/vers/le/dossier npm run smoke:coop` depuis le dépôt pour tester cette copie avec deux clients Chromium. L’hôte de jeu a seulement besoin de Node.js 22.12 ou ultérieur. Il exécute `node scripts/serve.mjs` dans le dossier décompressé, ou ouvre `Jouer.cmd` sur Windows. Le serveur affiche les adresses IPv4 privées disponibles et écoute sur le réseau local. Le réserver à un réseau de confiance.

La première [publication Vercel](https://survival-from-the-dead.vercel.app) de la 0.5 sert les fichiers statiques de `dist-web`. Les 24 fichiers du client ont été comparés aux empreintes du manifeste reçu de Vercel. Cette mise en ligne précède la correction du contournement des véhicules stationnés. La limite quotidienne du service a empêché la publication de la révision corrigée lors de la validation. Le code de la branche et les archives téléchargeables incluent cette correction. Le contrôle direct de l’URL depuis l’environnement de construction a été bloqué par son proxy. Le test Chromium porte sur la même compilation servie localement. Un serveur WebSocket reste nécessaire pour la coopération.

#### Mesure du rendu

Lancer `npm run dev`, puis `node scripts/measure.mjs 3000 low`. Pour la qualité Haute, remplacer `low` par `high`. Le script effectue cinq rendus de chauffe en 960 × 540 puis trois séries de quinze images en tournant la caméra depuis l’avenue. Il cumule les appels des différentes passes, y compris l’arme. Il mesure le délai de rendu et de présentation depuis JavaScript. Cette vue fixe ne simule ni une horde rapprochée ni un raid entier.

| Révision | Médianes des trois séries en ms | Appels sur la dernière image | Triangles soumis |
| --- | --- | --- | --- |
| 0.3, `47ca89b` | 197, 190, 183 | 106 | 153 608 |
| 0.4, épave chargée | 216, 250, 224 | 129 | 167 591 |
| 0.5, nouveaux sites et flotte | 225, 198, 220 | 120 | 196 251 |

Sur SwiftShader, le chargement mesuré par le script en 0.5 prend 8,0 s et la dernière image utilise 160 géométries et 29 textures. La scène soumet neuf appels de moins qu’en 0.4 et environ 17 % de triangles supplémentaires. Les temps des deux révisions se recouvrent. Ces relevés ne permettent pas de conclure à une accélération.

Entre la 0.3 et la 0.4, le coût a augmenté dans ce relevé logiciel. Il faudra notamment mesurer le bénéfice d’un modèle d’épave simplifié à distance et de l’élimination des décors cachés par les façades. La comparaison utilise le même cadrage et le même navigateur en mode Performance. L’ancienne révision chargeait uniquement les ressources du port.

Les essais locaux ont utilisé Node.js 24 et Chromium sous Linux avec rendu logiciel. Le rendu 3D peut être lent sans accélération matérielle. La résolution automatique ajuste le tampon 3D sans réduire la netteté du HUD. Le pas de simulation ne garantit pas la cadence d’affichage. Les mesures sur carte graphique dédiée et sur téléphones physiques restent à réaliser.

### Origine des ressources

Les bâtiments, personnages, animations et équipements sont procéduraux. Les trois vignettes d’armes proviennent des modèles du projet. Une illustration originale générée pour Massilia habille le menu. Trois images originales ont été générées avec ImageGen pour la version 0.3 et converties au format WebP. `src/art/port-sky.webp` fournit le panorama de la rade, `port-surfaces.webp` les surfaces du décor et `models-atlas.webp` les textures des personnages et équipements. Aucune ressource graphique des jeux de référence n’est incluse. `sound.mjs` synthétise les bruitages avec Web Audio. Les seules bibliothèques visuelles et typographiques embarquées sont Three.js, Lucide, Anton, Barlow Condensed et IBM Plex Mono. La compilation intègre leurs notices consultables dans les paramètres. Le serveur Node.js utilise en plus `ws` sous licence MIT. Sa notice est fournie dans `node_modules/ws/LICENSE` après installation.

#### Épave originale et source Blender

`src/art/wreck.glb` est un modèle autonome de 10 657 triangles répartis sur neuf primitives de rendu avec atlas embarqué. Le générateur `scripts/blender_wreck.py` emploie Blender 4.3, NumPy, Pillow et la police DejaVu Sans Bold installée dans `/usr/share/fonts/truetype/dejavu/`. Le modèle exporté suffit pour jouer, compiler et tester.

Exécuter depuis la racine pour régénérer le GLB et enregistrer la scène éditable dans le dossier parent du dépôt. La commande remplace ces fichiers.

```sh
blender -b --factory-startup -P scripts/blender_wreck.py -- --blend
```

Le paramètre supplémentaire `--render` produit trois vues Cycles dans `../scratch/`. Le boîtier nommé `Recorder` reste indépendant pour disparaître lors de la collecte. Les colliders du fuselage et la position du boîtier figurent dans `world-layout.mjs`.

#### Flotte et scanner sous Blender 4.3

Les fichiers GLB sont fournis dans `src/art/`. Blender est nécessaire pour les régénérer, pas pour jouer. Les dimensions sont exprimées en mètres. Les générateurs emploient les couleurs de sommets et les matériaux PBR de Blender. Les modèles et leur géométrie sont originaux.

| Modèle | Contenu exporté | Chargement |
| --- | --- | --- |
| `fleet.glb` | 11 072 triangles, trois coques nommées `car`, `truck` et `bike`, dix roues indépendantes | `prepareFleet()` dans `fleet-art.mjs` |
| `scanner.glb` | 6 512 triangles, portique, tunnel, table coulissante, commandes et témoins lumineux | `preparePort()` dans `port-media.mjs` |

Depuis la racine, les commandes suivantes remplacent les exports et enregistrent les scènes éditables dans le dossier parent du dépôt.

```sh
blender -b --factory-startup -P scripts/blender_fleet.py -- --blend
blender -b --factory-startup -P scripts/blender_scan.py -- --source
```

La première produit `../Massilia-Vehicules.blend`. Ajouter `--render` après `--blend` pour écrire `../scratch/flotte.jpg`. La seconde produit `../Massilia-Scanner.blend` et `../Massilia-Scanner.jpg`. Les scènes de présentation possèdent leur propre éclairage. Les rendus Cycles servent à inspecter la géométrie et les finitions. La lumière finale en jeu dépend de Three.js et de la météo.

#### Données géographiques

L’audit de [Earth Centralisation](https://github.com/darknigthmare/earth-centralisations/tree/3d16b53d1c20318048a2e5946eac9d268deb7301) a identifié le SDK privé `@darknigthmare/earth-sdk` 0.1.0, ses modules de projection, ses tuiles et ses maillages. Aucune licence générale de réutilisation n’a été identifiée pour cette révision. Aucun code ni jeu de données géographiques de ce dépôt n’est embarqué. La géométrie locale de Massilia est fictive. L’intégration géographique 1:1 demandera une autorisation de réutilisation et une vérification des licences et attributions des données.

### Limites

- En solo, le navigateur reste maître des règles et du stockage. Les écritures du profil et de la réserve sont distinctes. Les progrès dépendent de l’origine et du profil du navigateur. Il n’y a pas de synchronisation entre appareils.
- En Escouade, le serveur arbitre la partie en mémoire. Le règlement des crédits et la sauvegarde restent locaux. Il n’y a ni comptes distants ni persistance des salons après redémarrage du processus. Le code de salon sert à retrouver une équipe et ne remplace pas une authentification. La conduite et les avantages des installations sont réservés au solo.
- Les reflets du port utilisent le ciel et ne reproduisent pas tous les objets en mouvement. Les faisceaux de poussière sont des effets de surface. Les personnages, la végétation et certains véhicules laissent voir leur géométrie simplifiée à courte distance.
- Les quatre sites explorables complètent une seule carte. La destruction porte sur les éléments identifiés dans `sim-cover.mjs`. Les murs porteurs et les bâtiments environnants ne s’effondrent pas. Les autres cartes et la portée géographique de la bible restent à développer.
