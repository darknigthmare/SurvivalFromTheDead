# Terre 1:1 • le réseau des quatre secteurs

Dans **Mode de jeu**, choisissez **Terre 1:1**. Tournez le globe à la souris, au doigt ou avec les flèches. Sélectionnez un point ou un secteur dans la liste puis confirmez. Le bouton de déploiement reprend le vol choisi. Le registre local mémorise chaque liaison lors de l’extraction. Quitter une zone ou mourir ne valide aucun secteur. Le bouton **Données de la carte** sous le globe permet de récupérer le fichier JSON avec la base locale, les emprises et les attributions, même dans le fichier autonome.

## Un premier trajet de nuit

Le réglage **Départ au crépuscule** se mémorise avec le profil solo. Décochez-le pour comparer un même carrefour de jour. [Implantation de l’éclairage et plans des réserves](LUMIERES18.md)

| Quartier | Coursiers de A, B et C | Véhicules stationnés |
| --- | --- | ---: |
| New York | June, Dev, Carmen | 108 |
| Monaco | Lou, Karim, Chiara | 90 |
| Berlin | Anja, Emil, Yusuf | 29 |
| Utrecht | Lotte, Sem, Sanne | 129 |

En solo, cherchez **R** sur **M** et approchez-vous à moins de 2,55 m, sans mur entre vous. **E** accepte le pli. Passez au poste A, B ou C demandé. Si le poste est déjà rétabli, le pli part aussitôt. Les 35 crédits et la confiance du contact s’acquièrent à l’extraction. Au retour, le repère devient vert. Les relais connus offrent respectivement un soin, douze cartouches ou quinze points de protection dans la limite de 100.

Un coffre s’ouvre par l’arrière avec **E**. Son contenu correspond au véhicule : soins dans une ambulance, outils chez un artisan. Un véhicule sur quatre a une alarme. Le voyant rouge et le texte **Alarme active** préviennent avant la fouille. Coupez la sirène au poste B ou profitez des six secondes de bruit pour détourner les infectés. La carcasse sert de couvert. Les voitures stationnées ne sont pas pilotables. En solo, une moto et une fourgonnette attendent près de l’arrivée et se conduisent.

Les groupes de pigeons décollent quand vous courez vers eux, quand une menace passe ou quand ils entendent du bruit. Les marcheurs empruntent des tronçons de rue et contournent les véhicules. En découvrant un nouvel îlot, d’autres infectés peuvent arriver loin derrière vous ou à couvert. Leur nombre reste plafonné. Les coursiers et les plis sont réservés aux secteurs solo. Les pigeons de Manhattan en escouade suivent une animation locale. Une ancienne sauvegarde d’Utrecht récupère les contacts à la reprise sans recréer les infectés existants.

## Repères et dimensions

Le globe utilise les positions cartésiennes des centres de déploiement sur l’ellipsoïde WGS84. La silhouette mondiale de Natural Earth est une carte de repérage simplifiée au 1:110 millions. Le personnage se déplace à l’échelle horizontale d’un mètre par unité dans les quatre emprises ci-dessous. Le nombre de tuiles indique le découpage XYZ à la résolution 16. Les données sont préchargées localement. Un changement de tuile conserve le même repère continu. Aucun service de positionnement, compte cartographique ou téléchargement de tuiles n’est nécessaire.

| Secteur | Emprise | Anneaux de bâtiments | Voirie | Tuiles | A → B → X | B → C → X | A → C → B → X |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| West Village, New York | 492 × 492 m | 1 137 | 58 | 4 | 821 m | 1 095 m | 1 100 m |
| Monte-Carlo et port Hercule, Monaco | 1 200 × 1 200 m | 2 016 | 693 | 16 | 1 953 m | 2 044 m | 2 295 m |
| Utrecht, depuis Wittevrouwen | 5 626 × 492 m | 11 568 | 3 776 segments | 32 | 926 m | 999 m | 1 144 m |
| Großer Stern, Berlin | 256 × 256 m | 5 | 142 | 2 | 419 m | 486 m | 512 m |

Les nombres de bâtiments et de voies comprennent une marge de décor au-delà des limites. La voirie compte les lignes OSM entières à New York, Monaco et Berlin. À Utrecht, chaque tronçon entre deux sommets est compté une seule fois dans sa colonne de rattachement. Les distances viennent des commandes de déplacement simulées, départ Express et extraction incluse, sans ennemis. Les essais ne prédisent ni la durée en découverte ni la difficulté avec combat. Ils comparent le dispensaire, la sirène et le détour par les archives à vitesse de course avec épuisement. À New York, la tournée des trois postes coûte cinq mètres de plus que B C X et 279 m de plus que A B X. Berlin offre un départ court et plus exposé au milieu des voies du parc.

## Pièces, véhicules et objets par règles

Chaque secteur ouvre des pièces au rez-de-chaussée des bâtiments relevés : 16 à New York en plus des magasins ci-dessous, 42 à Monaco, 94 à Utrecht et 3 à Berlin. L’usage dépend de la façade, de la rue et du voisinage. Les règles sont dans `src/earth-program.mjs`, le placement dans `src/earth-rooms.mjs`. `node scripts/earth-rooms.mjs` recalcule le corridor d’Utrecht et `tests/world26.test.mjs` vérifie qu’il est identique. Les [notes de la 0.26](MASSILIA26.md) donnent le détail et les limites.

## Étages et voitures garées

En solo, 40 immeubles ouvrent 98 étages : 16 à New York, 27 à Monaco, 54 à Utrecht et 1 à Berlin. Un étage n’existe que si la hauteur du bâtiment relevé le contient, avec trois étages au plus. Le plan est dans `src/loft-plan.mjs`, les collisions et l’escalier dans `src/earth-lofts.mjs`, le dessin dans `src/earth-lofts-art.mjs`. Les 356 véhicules stationnés se conduisent par les règles de `src/earth-garage.mjs`. `tests/world27.test.mjs` monte et redescend chaque escalier. Les [notes de la 0.27](MASSILIA27.md) donnent le détail et les limites.

## West Village, rez-de-chaussée et rendez-vous

À New York, **douze croix vertes** marquent des commerces accessibles à pied depuis la rue, y compris dans l’opération Manhattan. Une façade suffisamment large, un trottoir relié au réseau piéton et un volume libre à l’intérieur de l’emprise sont nécessaires. Le test d’accès écarte les cours fermées avant de percer les portes. Chacun possède une caisse, des étagères et un comptoir. Six réserves ajoutent une seconde caisse et une sortie. Le plafond rétablit l’obstacle au-dessus du magasin. Les pièces, enseignes, usages et stocks sont imaginaires. Seule l’emprise extérieure vient du relevé OSM.

Depuis la rue en escouade, ouvrez **M** et proposez un point en cliquant ou via sa latitude et sa longitude. Chaque équipier décide s’il veut le suivre. Les membres qui le suivent retrouvent le canal **G**. Une nouvelle proposition exige un nouvel accord. L’hôte recalcule la rue depuis les coordonnées, conserve le numéro de proposition et rejette les anciennes réponses. L’auteur peut effacer le repère. Un coéquipier peut le faire si l’auteur quitte ou perd la connexion. Les itinéraires d’intérieur continuent d’indiquer les sorties.

`tests/streets17.test.mjs` reproduit la marche dans chaque magasin et la conservation des accords de navigation après relève. `npm run smoke:streets -- --software` produit deux vues du premier commerce avec la variable `SHOT_DIR` affectée à un dossier existant.

## Choisir une route

- A fournit deux soins et 85 crédits.
- B coupe la sirène, réduit les renforts à l’appel et rapporte 145 crédits.
- C déclenche une alerte autour du poste avec 210 crédits à rapporter.
- X ouvre après deux postes distincts. Tenir huit secondes dans le rayon de cinq mètres. Sortir annule le décompte. Le troisième poste reste facultatif. En cas de retour à X, le premier groupe d’infectés reste actif.
- Les lettres sur la carte correspondent à des balises fictives. Les lieux ne représentent aucun service de secours du monde réel.

## Utrecht à pied ou à vélo

**Pour la traversée**, activez T0 près du départ Express. Les chevrons orange mènent à T1, T2, T3, T4 puis T5. En saut HALO, on peut rejoindre T0 sur la carte ou sortir du quartier vers l’ouest. Passer 246 m à l’ouest de l’origine enclenche la traversée automatiquement. **Les deux départs remplacent la sauvegarde précédente.** Pour une mission courte, restez dans le quartier et activez deux postes ordinaires.

- Relevez les cinq postes dans l’ordre avec la commande d’interaction. Chacun rapporte 45 crédits. À l’approche d’un relais, un groupe d’infectés et un lot de soins ou de munitions peuvent apparaître une seule fois.
- À T5, faites demi-tour. Suivez les chevrons verts, puis livrez le carnet à T0 pour 300 crédits supplémentaires. Le gain total de 525 crédits reste dans la partie jusqu’à l’extraction.
- Deux postes parmi A, B et C et le maintien à X restent indispensables. On peut les visiter avant ou après le carnet. L’activation de X peut aussi conclure la mission courte sans terminer la traversée.
- Ouvrez la carte pour situer les six relais. La barre du bas couvre toute la liaison, la carte au-dessus suit les rues à portée du joueur. Les balises T0 et T5 sont séparées de 5,2 km à vol d’oiseau.
- Pour poursuivre après avoir fermé l’onglet, ouvrez le globe et sélectionnez **Reprendre Utrecht** dans le même navigateur et à la même adresse. Un seul emplacement solo est conservé dans `localStorage` sous la clé `sftd.utrecht.v1`. La position, le matériel, les blessures, les caisses et les rencontres sont enregistrés aux relais, aux changements de tuile, toutes les dix secondes de jeu et en pause. L’extraction ou la fin de partie supprime ce point de reprise. Si le navigateur refuse l’écriture, un message signale le problème. Quitter avec un abandon explicite termine la partie.

### Emprunter le vélo

À T0, lancez la traversée. Le vélo vert **UV-03** est à deux mètres du départ Express. Appuyez de nouveau sur la touche d’interaction près du vélo. Le terminal ouvert propose aussi **V** tant que le vélo est garé.

| Commande | Effet |
| --- | --- |
| Avancer | Pédaler jusqu’à environ 30 km/h en terrain libre. |
| Avancer et courir | Atteindre 45 km/h brièvement en consommant de l’endurance. |
| Regarder, gauche et droite | Orienter la roue dans l’axe du regard ou diriger au clavier. |
| Relâcher | Ralentir en roue libre. Le pédalier s’immobilise, les roues continuent de tourner. |
| Reculer | Freiner. |
| Interagir à un relais | S’arrêter et relever le poste sans quitter la selle. |
| Sauter | Freiner jusqu’à l’arrêt et garer le vélo. Revenez près du cadre et interagissez pour repartir. |

Sur le vélo, les mains tiennent le guidon. Garez-le avant de tirer, de lancer un leurre, de fouiller une caisse ou de traiter les postes A, B, C et X. La position du vélo, son compteur, le mouvement des pédales et l’état des ponts appartiennent à la sauvegarde de la traversée. Le jeu conserve un seul vélo. Un point de reprise de la version précédente place le vélo à T0.

Deux ponts mobiles jalonnent les chevrons. **P1** est sur la voie étroite avant T1, **P2** sur la traversée du grand canal à proximité de T4. À pied ou en selle, l’approche commande la descente des deux battants. Freinez avant la barrière rayée et attendez le feu vert. Depuis la position haute il faut 4,25 secondes. Les capteurs prolongent le passage si un infecté ou un vélo garé occupe le tablier. Après le dégagement, les barrières se referment et le pont se relève. Sur le grand canal, des voies parallèles restent accessibles. Suivez les chevrons verts au retour pour retrouver les deux ponts.

Les axes des deux ponts proviennent des voies OpenStreetMap projetées. Les mécanismes de secours et les signaux P1 et P2 ont été créés pour le jeu. Les parties mobiles mesurent 12,9 m et 21 m. Les roues du vélo, d’un rayon de 34,5 cm, tournent selon la distance réellement parcourue. Le pédalier et les poignées partagent les mêmes coordonnées avec le squelette du cycliste.

### Mesures reproductibles

**Vélo.** `node --test tests/earth-cycle.test.mjs` simule les commandes à 30 Hz, sans adversaires, avec reprise à T3, retour par les mêmes relais, stationnement puis reprise à pied. La course parcourt 11 232 m en 1 128 s, soit 18 min 48 s. Elle traverse chaque pont une fois par sens. Les autres contrôles vérifient le freinage, la sauvegarde pendant la descente d’un pont, la détection d’un vélo garé sur le tablier et le guidage du GPS. Le contrôle des chevilles et des poignets à 30, 60 et 120 Hz porte sur les coordonnées du squelette animé en simulation.

**Marche.** Le test de marche avec commandes simulées à 30 Hz parcourt 5 581 m jusqu’à T5 puis revient à T0, pour 11 168 m cumulés. Il reconstruit la partie à T3 avant de poursuivre, contrôle les collisions à chaque pas et finit par A, B et X. Il retire les adversaires pour mesurer le parcours. La ligne des chevrons comporte 764 points et mesure environ 5 645 m à l’aller. De légères différences viennent du rayon d’interaction et des raccourcis du navigateur.

**Endurance avec les infectés.** `node scripts/earth-endurance.mjs` joue l’aller-retour entier avec les règles de survie et les adversaires présents, en simulant les commandes de course et de soin. Il conserve le même personnage, n’interrompt jamais la partie et relit le dernier point de reprise dans une seconde instance à la toute fin. À la graine 42, T5 est atteint en 971 secondes et le retour à T0 en 1 947 secondes de simulation, soit 32 min 27 s pour 11 167 m. Le personnage a consommé un soin. Il lui reste 99 points de vie et treize points d’armure avec 7 % d’infection. Le test vérifie les collisions et la reprise avec 40 infectés conservés. Le stockage en mémoire reçoit 217 écritures, séparément du test de navigateur qui contrôle le stockage local réel.

La variante `node scripts/earth-endurance.mjs --bike` joue avec les infectés actifs, en selle et sans interruption. Elle repasse par T4 à T1 au retour, vérifie les quatre franchissements et recharge le dernier point de reprise dans une nouvelle instance. Le trajet complet mesure 11 231 m en 18 min 49 s simulées, avec 40 infectés conservés et 136 écritures. L’écart d’un mètre avec la mesure sans combat correspond aux rayons d’approche différents des deux tests.

**Découpage.** Le jeu embarque une archive locale pour fonctionner hors ligne. Les 32 tuiles XYZ de niveau 16 sont groupées en 16 colonnes de deux. Le navigateur décode à la demande les contours et les collisions de six colonnes au plus. Les groupes 3D suivent un horizon de 326 m de part et d’autre du joueur. La géométrie des colonnes éloignées est libérée. Les façades proches reçoivent leurs détails par cellules de 64 m. Les infectés à plus de 120 m conservent leurs coordonnées et leurs blessures en attendant le retour du joueur.

La grille de navigation à un mètre est commune aux colonnes, avec 1 763 211 cellules accessibles. Les 53 plans d’eau coupent le passage sauf au droit de la voirie. En dehors des parties mobiles de P1 et P2, les traversées de chaussée sont simplifiées à niveau, y compris si une rue passe sur l’eau sans indication de pont dans l’extrait. Le jeu compte 56 segments signalés comme ponts et 143 emprises végétalisées. La végétation individuelle, le mobilier et la signalisation sont procéduraux. Des parcelles peu documentées à l’ouest restent dégagées.

## Monaco en dénivelé

Depuis la version 0.19, le départ à Monte-Carlo et la jetée du port Hercule utilisent un cadre commun. En solo ou à deux, trois ou quatre en escouade, activez deux des trois postes et rejoignez **X sur la jetée**. En équipe, lancez l’appel puis restez huit secondes tous ensemble dans un rayon de cinq mètres. [Parcours, contrôles et limites de l’horizon](HORIZONS19.md)

Le terrain de Monte-Carlo utilise **2 806 mesures radar SRTM3** à trois secondes d’arc. À cette latitude, leur espacement est d’environ 67 m est-ouest et 93 m nord-sud. Les hauteurs se rapportent au géoïde EGM96. Le jeu soustrait 90 m pour centrer la scène puis rétablit ce décalage sur l’instrument d’altitude. Les courbes de la carte sont espacées de dix mètres. Les valeurs sont interpolées entre quatre voisins et reportées sur un maillage de cinq mètres. Le radar voit aussi des toits et des arbres. Il donne une pente générale, avec une précision insuffisante pour mesurer une marche ou une porte.

Les 43 chemins OSM classés `steps` du secteur central fournissent 152 tronçons utiles après découpage. Le littoral OSM délimite la zone navigable à pied. Le sol des quais est aménagé pour le jeu à 1,80 m au-dessus du plan d’eau, avec raccord progressif au relief sur 44 m. Les marches suivent le tracé et le dénivelé interpolé. Les longues volées pentues ont un muret de soutènement côté amont et une rampe métallique de l’autre côté. Les collisions des garde-corps sont calculées le long de l’axe de chaque volée renforcée. Les autres rampes sont décoratives. Le sol, la visée, les sauts, les caisses et les déplacements des infectés utilisent ce relief.

Le passage couvert orange d’environ 30 m et le viaduc vert d’environ 23 m sont **deux ouvrages de secours fictifs** construits sur des rues existantes. L’extrait jouable ne contient aucun tunnel routier complet suffisamment documenté. La galerie protège les flancs et bloque les lignes de tir au plafond. Le tablier du viaduc surélève la chaussée de 1,82 m au sommet. Les garde-corps empêchent d’en couper les côtés. Les deux ouvrages et cinq escaliers sont parcourus dans les deux sens dans `tests/earth-relief.test.mjs`.

Les dix points ci-dessous contrôlent l’orientation du raster et la conversion des hauteurs. Ils reprennent des valeurs entières lues dans le fichier source. Les indices partent de zéro au coin nord-ouest. Cela vérifie la restitution de la source, sans constituer un relevé de terrain indépendant.

| Ligne | Colonne | Latitude N | Longitude E | Altitude radar |
| ---: | ---: | ---: | ---: | ---: |
| 309 | 505 | 43,742500° | 7,420833° | 145 m |
| 309 | 509 | 43,742500° | 7,424167° | 95 m |
| 310 | 506 | 43,741667° | 7,421667° | 120 m |
| 310 | 508 | 43,741667° | 7,423333° | 96 m |
| 311 | 505 | 43,740833° | 7,420833° | 118 m |
| 311 | 510 | 43,740833° | 7,425000° | 70 m |
| 312 | 506 | 43,740000° | 7,421667° | 100 m |
| 312 | 508 | 43,740000° | 7,423333° | 86 m |
| 313 | 505 | 43,739167° | 7,420833° | 92 m |
| 313 | 510 | 43,739167° | 7,425000° | 64 m |

## Raccord avec Earth Centralisations

Pour la 0.19, les données ont été contrôlées sur la branche principale d’[Earth Centralisations, SDK 0.1.0](https://github.com/darknigthmare/earth-centralisations/tree/53651bb6ad7a5ea70e412458ddf376cabe88b800/sdk), révision `53651bb6ad7a5ea70e412458ddf376cabe88b800`. Les 223 tests du SDK passent. Le générateur exige cette révision et un répertoire SDK propre. L’ancienne référence `dc3b0cd` provenait de la [proposition nº 6](https://github.com/darknigthmare/earth-centralisations/pull/6). L’adaptateur `scripts/earth-sdk.mjs` résout maintenant l’inverse par itérations sur la projection du SDK, hauteur ellipsoïdale comprise. Le code privé reste dans son dépôt. Le jeu fonctionne hors connexion avec les résultats calculés à la compilation. Les lots géographiques du dépôt central ne sont pas tous incorporés à Massilia.

**Repère personnel.** Dans une rue du mode Terre solo, ouvrez **M**, cliquez sur la carte ou entrez la latitude puis la longitude en degrés décimaux et choisissez **Viser**. Le jeu place le repère sur une cellule de rue accessible et affiche ses coordonnées, le cap et la distance directe. **I** déplie le récepteur, **G** désigne la fréquence GPS dans sa liste. Les obstacles peuvent imposer un détour. La saisie hors secteur conserve le repère. **Effacer** rend la main au suivi automatique. Le jeu n’interroge pas la position réelle du navigateur.

`scripts/earth-pack.mjs` appelle worldProfile, FloatingOrigin.project, toECEF, tileAt, bounds et approximateDistance. Les coordonnées échangées sont en EPSG:4326, les centres cartésiens en EPSG:4978. Axe X vers l’est, Y vers le haut et Z vers le sud. Les sommets sont arrondis au centimètre après projection. Chaque secteur fournit une grille de seize points WGS84. La carte et le récepteur utilisent une interpolation cubique sur les deux axes. Les 15 972 points de vérification, dont 3 993 par secteur, reviennent à leur position dans le plan avec un écart inférieur à un millimètre et conservent leur tuile XYZ. Cette mesure contrôle uniquement le calcul numérique. Elle ne mesure ni la précision des relevés ni l’erreur due à l’arrondi du maillage. Les collisions des bâtiments sont échantillonnées tous les 50 cm, la recherche d’itinéraire tous les mètres. Les emprises proviennent des chemins fermés OSM. Les cours intérieures et relations complexes ne sont pas interprétées. Les hauteurs dépendent des étages renseignés ou d’une estimation, les largeurs de chaussée de la classe de rue. Les trois secteurs sans relief ont un sol plan tangent à l’ellipsoïde. À Utrecht, `scripts/earth-corridor.mjs` calcule aussi 43 points de référence espacés de 135 m pour vérifier la continuité du corridor. Le décor, les infectés et les balises relèvent du jeu.

La hauteur des sauts est compressée pour le rendu. Cette version ne propose ni le déplacement à pied entre les continents, ni des bâtiments visitables partout, ni un modèle photogrammétrique mondial. La carte radar et la grande carte s’appuient sur les mêmes géométries que le rendu.

## Provenance et redistribution

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Les données OSM transformées de `src/art/earth.json`, `src/art/earth-west.json` et `src/art/earth-relief.json` sont disponibles sous [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/), indépendamment des autres fichiers du projet. Les extraits archivés ne reflètent pas nécessairement les lieux actuels. Aucune adresse, donnée nominative, identité de contributeur ni position du joueur réel n’est importée. Les producteurs des échantillons sont les contributeurs OpenStreetMap. Les dépôts qui suivent hébergent les extraits. Aucun code de ces projets n’a été importé.

- [New York](https://raw.githubusercontent.com/valhalla/valhalla/1a1a072e38e8f2f34e609562e034f574cedf81f5/test/data/nyc.osm.pbf) et [Utrecht](https://raw.githubusercontent.com/valhalla/valhalla/1a1a072e38e8f2f34e609562e034f574cedf81f5/test/data/utrecht_netherlands.osm.pbf) via les fixtures Valhalla.
- [Monaco](https://raw.githubusercontent.com/Project-OSRM/osrm-backend/950be6e8036a2ec4c45a9244fca7e3cf3dd094e6/test/data/monaco.osm.pbf) via OSRM. En-tête du 5 mars 2016.
- [Berlin](https://raw.githubusercontent.com/graphhopper/graphhopper/894fdb3264eef62726a3e5d808422ba3fd94d431/core/files/berlin-siegessaeule.osm.gz) via GraphHopper.
- Globe généré à partir de [Natural Earth, terres 110m](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/ca96624a56bd078437bca8184e78163e5039ad19/geojson/ne_110m_land.geojson), domaine public. Seuls les contours arrondis sont conservés dans `src/art/land.json`.

Les altitudes de `src/art/earth-relief.json` proviennent des lignes 289 à 334 et colonnes 478 à 538 de [N43E007.hgt](https://raw.githubusercontent.com/CNES/cars/0bfcdf0491a6fbb286606ab21399d65c921792dd/tests/data/input/phr_paca/srtm/N43E007.hgt), modèle public SRTM de la NASA et de la NGA. La copie de la tuile et ses [métadonnées](https://raw.githubusercontent.com/CNES/cars/0bfcdf0491a6fbb286606ab21399d65c921792dd/tests/data/input/phr_paca/srtm/N43E007.omd) sont conservées dans les données de test de [CARS, CNES](https://github.com/CNES/cars/tree/0bfcdf0491a6fbb286606ab21399d65c921792dd), projet sous [Apache 2.0](https://github.com/CNES/cars/blob/0bfcdf0491a6fbb286606ab21399d65c921792dd/LICENSE). Seuls des échantillons de la tuile radar du domaine public sont repris. L’empreinte SHA-256 de la tuile source est `10266c1825e5961f68ac06887276694c95627dcca38793547889691a6acf658c`.

## Régénération

Pour reconstruire, placer les quatre extraits et `N43E007.hgt` dans un répertoire extérieur au projet, avec leur nom d’origine. Nommer le fichier Natural Earth `land.geojson` et placer le dépôt Earth à la révision indiquée dans `earth` au même niveau. Utiliser Python avec osmium 4.4.0 et Node.js 22. Depuis le dépôt du jeu, exécuter les commandes suivantes en remplaçant le chemin. Les empreintes des fichiers sources sont contrôlées avant traitement.

```sh
python3 scripts/earth-osm.py /chemin/donnees
node scripts/earth-pack.mjs /chemin/donnees
python3 scripts/earth-corridor.py /chemin/donnees
node scripts/earth-corridor.mjs /chemin/donnees
npm run earth:verify -- /chemin/donnees
node --test tests/earth*.test.mjs
```

Le test de reprise dans Chromium utilise un profil temporaire et un point de reprise obtenu par déplacement simulé vers T1. Il ouvre le globe sous trois formats d’écran, reprend la partie, déclenche la pause et vérifie que la sauvegarde reste proposée après rechargement. Avec le serveur de développement actif, exécuter `node scripts/earth-smoke.mjs http://127.0.0.1:3000`. Les variables `CHROMIUM_PATH` et `SHOT_DIR` permettent de choisir l’exécutable et le dossier de captures.
