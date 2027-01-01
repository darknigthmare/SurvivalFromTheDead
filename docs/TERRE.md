# Terre 1:1 • le réseau des quatre secteurs

Dans **Mode de jeu**, choisissez **Terre 1:1**. Tournez le globe à la souris, au doigt ou avec les flèches. Sélectionnez un point ou un secteur dans la liste puis confirmez. Le bouton de déploiement reprend le vol choisi. Le registre local mémorise chaque liaison lors de l’extraction. Quitter une zone ou mourir ne valide aucun secteur. Le bouton **Données de la carte** sous le globe permet de récupérer le fichier JSON avec la base locale, les emprises et les attributions, même dans le fichier autonome.

Le globe utilise les positions cartésiennes des centres de déploiement sur l’ellipsoïde WGS84. La silhouette mondiale de Natural Earth est une carte de repérage simplifiée au 1:110 millions. Le personnage se déplace à l’échelle horizontale d’un mètre par unité dans les quatre emprises ci-dessous. Le nombre de tuiles indique le découpage XYZ à la résolution 16. Les données sont préchargées localement. Un changement de tuile conserve le même repère continu. Aucun service de positionnement, compte cartographique ou téléchargement de tuiles n’est nécessaire.

| Secteur | Emprise | Anneaux de bâtiments en mémoire | Lignes de voirie | Tuiles | A → B → X | B → C → X | A → C → B → X |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| West Village, New York | 492 × 492 m | 1 137 | 58 | 4 | 814 m | 1 094 m | 1 092 m |
| Monte-Carlo, Monaco | 492 × 492 m | 699 | 285 | 4 | 946 m | 1 084 m | 1 175 m |
| Wittevrouwen, Utrecht | 492 × 492 m | 2 205 | 188 | 4 | 840 m | 992 m | 1 110 m |
| Großer Stern, Berlin | 256 × 256 m | 5 | 142 | 2 | 400 m | 486 m | 509 m |

Le navigateur charge aussi des façades et des rues périphériques au-delà des limites. Les nombres incluent cette marge. Les distances viennent des commandes de déplacement simulées, départ Express et extraction incluse, sans ennemis. Les essais ne prédisent ni la durée en découverte ni la difficulté avec combat. Ils comparent le dispensaire, la sirène et le détour par les archives à vitesse de course avec épuisement. À New York le détour exploite le réseau des rues et coûte deux mètres de moins que la variante B C X. Berlin offre un départ court et plus exposé au milieu des voies du parc.

## Choisir une route

- A fournit deux soins et 85 crédits.
- B coupe la sirène, réduit les renforts à l’appel et rapporte 145 crédits.
- C déclenche une alerte autour du poste avec 210 crédits à rapporter.
- X ouvre après deux postes distincts. Tenir huit secondes dans le rayon de cinq mètres. Sortir annule le décompte. Le troisième poste reste facultatif. En cas de retour à X, le premier groupe d’infectés reste actif.
- Les lettres sur la carte correspondent à des balises fictives. Les lieux ne représentent aucun service de secours du monde réel.

## Raccord avec Earth Centralisations

Le jeu utilise [le SDK privé 0.1.0](https://github.com/darknigthmare/earth-centralisations/tree/dc3b0cd0be423f4d9e5c48d24197bb3e2452404c/sdk) à la compilation des données. L’audit initial à la révision da836f7 porte sur la bible géospatiale, le registre, les projections, les indices XYZ, les profils et les conventions de hauteur. La [proposition commune nº 6](https://github.com/darknigthmare/earth-centralisations/pull/6) apporte la transformation inverse d’un repère à axe Y vertical. Les 226 tests du SDK passent localement. La révision utilisée inclut cette contribution. Le dépôt privé conserve ses sources. Le jeu distribue le résultat du traitement et un script de régénération nécessitant l’accès au SDK.

`scripts/earth-pack.mjs` appelle worldProfile, FloatingOrigin.project, localToWGS84, toECEF, tileAt, bounds et approximateDistance. Les coordonnées échangées sont en EPSG:4326, les centres cartésiens en EPSG:4978. Axe X vers l’est, Y vers le haut et Z vers le sud. Les sommets sont arrondis au centimètre après projection. La carte affiche une approximation locale à partir des dérivées par mètre. Les collisions des bâtiments sont échantillonnées tous les 50 cm, la recherche d’itinéraire tous les mètres. Les emprises proviennent des chemins fermés OSM. Les cours intérieures et relations complexes ne sont pas interprétées. Les hauteurs dépendent des étages renseignés ou d’une estimation, les largeurs de chaussée de la classe de rue. Le sol de référence est tangent à l’ellipsoïde, sans relief altimétrique. Habillage, mobilier, infectés et balises relèvent du jeu.

La hauteur des sauts est compressée pour le rendu. Cette version ne propose ni le déplacement à pied entre les continents, ni des bâtiments visitables partout, ni un modèle photogrammétrique mondial. La carte radar et la grande carte s’appuient sur les mêmes géométries que le rendu.

## Provenance et redistribution

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Les données transformées de `src/art/earth.json` sont disponibles sous [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/), indépendamment des autres fichiers du projet. Les extraits archivés ne reflètent pas nécessairement les lieux actuels. Aucune adresse, donnée nominative, identité de contributeur ni position du joueur réel n’est importée. Les producteurs des échantillons sont les contributeurs OpenStreetMap. Les dépôts qui suivent hébergent les extraits. Aucun code de ces projets n’a été importé.

- [New York](https://raw.githubusercontent.com/valhalla/valhalla/1a1a072e38e8f2f34e609562e034f574cedf81f5/test/data/nyc.osm.pbf) et [Utrecht](https://raw.githubusercontent.com/valhalla/valhalla/1a1a072e38e8f2f34e609562e034f574cedf81f5/test/data/utrecht_netherlands.osm.pbf) via les fixtures Valhalla.
- [Monaco](https://raw.githubusercontent.com/Project-OSRM/osrm-backend/950be6e8036a2ec4c45a9244fca7e3cf3dd094e6/test/data/monaco.osm.pbf) via OSRM. En-tête du 5 mars 2016.
- [Berlin](https://raw.githubusercontent.com/graphhopper/graphhopper/894fdb3264eef62726a3e5d808422ba3fd94d431/core/files/berlin-siegessaeule.osm.gz) via GraphHopper.
- Globe généré à partir de [Natural Earth, terres 110m](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/ca96624a56bd078437bca8184e78163e5039ad19/geojson/ne_110m_land.geojson), domaine public. Seuls les contours arrondis sont conservés dans `src/art/land.json`.

Pour reconstruire, placer les quatre extraits dans un répertoire extérieur au projet, avec leur nom d’origine. Nommer le fichier Natural Earth `land.geojson` et placer le dépôt Earth à la révision indiquée dans `earth` au même niveau. Utiliser Python avec osmium 4.4.0 et Node.js 22. Depuis le dépôt du jeu, exécuter les commandes suivantes en remplaçant le chemin. Seuls les deux fichiers de données sont à régénérer. Les empreintes des fichiers sources sont contrôlées avant traitement.

```sh
python3 scripts/earth-osm.py /chemin/donnees
node scripts/earth-pack.mjs /chemin/donnees
node --test tests/earth.test.mjs
```
