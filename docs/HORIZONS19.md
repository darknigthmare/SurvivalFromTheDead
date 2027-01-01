# Port Hercule et les horizons de la version 0.19

## Rejoindre la jetée

Choisissez **Terre 1:1 → Monaco** en solo ou votez pour **Monaco · Port Hercule** en escouade de deux à quatre. Le vol reste un choix séparé. Le groupe arrive au crépuscule. La balise du dispensaire A distribue un soin à chaque membre présent. La sirène B réduit la vague d’évacuation. Les archives C rapportent davantage au prix d’une interception. Le groupe se partage la prime d’objectif. Le porteur d’un lot conserve ses objets.

Après deux relais, suivez X vers le sud-est. En approchant de l’eau, gardez la jetée entre les deux rangées de pontons. Un panneau bleu annonce le dernier hectomètre. L’appel se lance à moins de cinq mètres du terminal blanc. En équipe, un retardataire interrompt le décompte. Un blessé transporté compte dans le rassemblement. Si tous les joueurs valides quittent le cercle, il faut rappeler. Tenez huit secondes ensemble.

Sur **M**, proposez un point de rendez-vous que chacun peut accepter ou quitter. Pour viser la jetée, essayez **43,736023° N et 7,427146° E**. Le jeu recale le repère sur la rue accessible la plus proche. Les coordonnées viennent du secteur simulé. Les bateaux et pontons flottants sont du décor, la traversée à pied s’arrête au quai.

| Parcours depuis le départ Express | Longueur simulée | Temps sans combat |
| --- | ---: | ---: |
| A, B, X | 1 953 m | 347,17 s |
| B, C, X | 2 044 m | 363,35 s |
| A, C, B, X | 2 295 m | 407,13 s |

Ces parcours exécutent les commandes de course et d’interaction du jeu solo avec épuisement, extraction incluse. Les scénarios de groupe contrôlent séparément le franchissement et le rassemblement.

## Un repère pour le relief, les acteurs et la carte

Le carré jouable de **1 200 m de côté** utilise seize tuiles XYZ au niveau 16. Les trois postes de collecte gardent leur position dans le centre. La jetée est à 334 m à l’est et 553 m au sud de l’origine. L’ancienne limite au sud était à 400 m. Aucune transition de scène ou correction d’origine ne s’y déclenche.

- Les 2 016 emprises et 693 lignes routières comprennent une marge. Les axes et le trait de côte proviennent de l’extrait OSM de Monaco daté du 5 mars 2016. La fermeture du polygone marin est reportée hors champ. Le masque d’eau interdit la marche et autorise les tirs au-dessus de la surface. Les îlots isolés, les relations complexes et les quais flottants ne font pas l’objet d’un relevé détaillé.
- La tuile SRTM3 N43E007 fournit 2 806 valeurs du géoïde EGM96, sur 46 lignes et 61 colonnes. À l’échelle radar, le quai se confond avec la mer. Le jeu crée un plateau à 1,80 m dans les six mètres du bord, puis rejoint la mesure interpolée à cinquante mètres du bord. Le bassin visuel a une profondeur fictive de 2,35 m. Le zéro d’altitude de la scène est décalé de 90 m et le récepteur rétablit ce décalage. Le tracé côtier ne donne ni les hauteurs réelles des quais ni la profondeur du port.
- Les pontons, l’amarrage, les voiliers, les feux et la signalisation sont conçus pour le jeu. Les reflets de l’eau sont calculés dans le matériau, à partir de la direction de vue, du vent simulé et de l’heure de départ.
- La géométrie des rues reste chargée et partagée entre les joueurs, les infectés et les caisses. Les contrôles de tir, la navigation et la reprise de l’hôte utilisent le même terrain. Les coursiers de quartier et leur progression restent réservés au solo.

## Prolonger la vue

Le moteur conserve une assise sous le décor au-delà des bords de chaque secteur Terre et de la gare de Tokyo. À Monaco, le pavage de 5 m descend jusqu’à 1,25 m près de l’eau. La pente distante passe à une maille de 20 m en s’appuyant sur la rangée de points du premier maillage. Au-delà des mesures, le relief prolonge la dernière valeur disponible.

Des boîtes orientées selon la plus longue façade simplifient 1 122 autres bâtiments autour de Monaco et 382 autour de West Village. Leurs dimensions sont arrondies au mètre. Les volumes, la lisière du parc de Berlin et les zones plus ouvertes du secteur ouest d’Utrecht sont complétés par génération déterministe. Une couche de détail ajoute les toitures, les gaines et les troncs proches. Le moteur réduit ces détails à 278 m en qualité légère ou 402 m en qualité détaillée, avec hystérésis pour éviter les oscillations. Les distances sont mesurées depuis les centres de blocs de 224 m. Les grands volumes restent jusqu’au-delà du brouillard. Le plan de coupe de la caméra se situe à 825 m, au-delà de la brume de descente à 750 m.

**Les horizons sont visuels.** Les barrières et garde-corps signalent toujours la limite de jeu. Aucun trajet entre les villes ne s’ouvre. L’extension physique de cette version concerne Monaco.

## Vérification et provenance

Les rues, les emprises, les volumes simplifiés et la côte sont issus de données © [contributeurs OpenStreetMap](https://www.openstreetmap.org/copyright), sous ODbL 1.0. Les altitudes proviennent du modèle public NASA/NGA SRTM3. [Extraits, liens, licences et révision du SDK](TERRE.md#provenance-et-redistribution). Le bouton **Données de la carte** du globe exporte également les emprises simplifiées et le polygone marin. Aucun serveur géographique n’est requis en jeu.

Avec Node.js 22.12 ou plus récent, depuis la racine du dépôt, ces commandes couvrent les principaux contrôles.

```sh
node --test tests/earth*.test.mjs tests/streets*.test.mjs tests/monaco19.test.mjs tests/team-operations.test.mjs
npm run smoke:operations
```

- Les essais de jonction déplacent quatre équipiers et huit infectés avec leurs commandes et leur navigation. Chaque pas est inférieur à 35 cm en trois dimensions et les pieds des acteurs au sol suivent les mêmes hauteurs. La reprise reconstruit les quatre objectifs avant de poursuivre le décompte collectif.
- Le contrôle réseau ouvre quatre WebSockets locaux, vote à trois contre un, saute de l’avion et compare l’altitude du récepteur à celle de chaque joueur à la réception.
- Pour contrôler les projections avec le dépôt Earth Centralisations vérifié dans le sous-dossier `earth` du répertoire d’entrée, lancer `npm run earth:verify -- "$DOSSIER_ENTREE"`. Les 15 972 points testés dans les quatre secteurs conservent leur tuile. Les 3 993 points de Monaco reviennent à moins de 0,001 m de leur position plane. Ce contrôle porte sur les calculs, sans valider la précision géographique des relevés.
- Les cinq contrôles radar supplémentaires lisent les indices 304/501, 306/515, 316/513, 317/513 et 318/510, attendus respectivement à 273, 67, 3, 0 et 0 m. Les deux derniers points illustrent la faible définition de la côte dans le raster.
