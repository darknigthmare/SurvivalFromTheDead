# Les Hautes-Terres de Massilia

## Rejoindre la région en solo

Depuis la zone portuaire, partez à pied vers le repère **A7** du sud ou celui de l’est. Utilisez la touche d’interaction près de la barrière. La première route débouche face au hameau de Bellevue. La seconde mène à la pinède et au fort. Les deux portes permettent de retrouver le port, y compris si vous êtes arrivé par l’autre bout de l’autoroute.

Le nouveau secteur mesure **208 × 208 m**. L’autoroute à quatre voies le traverse du nord au sud. Cherchez les brèches dans les glissières et le séparateur central. Les voitures abandonnées et les deux poids lourds coupent les lignes de tir. À l’ouest, les pistes forestières relient 226 pins, des piles de grumes et la maison forestière. À l’est, la route des cultures dessert le mas, ses réserves de foin et ses silos. Le fort a deux accès, côté autoroute et côté champs. Son radar domine les enceintes, les blocs de béton et les conteneurs.

**Réglez une seule des quatre radios** pour appeler un hélicoptère. Les losanges indiquent les radios sur la carte. La distance affichée correspond à la projection au sol. Dans un bâtiment, la minicarte montre le niveau en cours et les deux sens de l’escalier. Suivez le signe « + » pour monter et « − » pour descendre. Les flèches indiquent la direction de marche. Les volées alternent à chaque palier.

| Bâtiment | Niveaux accessibles | Radio | Position de la radio (x, z) |
| --- | --- | --- | --- |
| Bellevue, au sud-ouest | Cave, RDC, R+1, R+2, toit | Appartement ouest au R+2 | −45, 43 |
| Mas des Oliviers, au sud-est | Cave, RDC, R+1, toit | Cave est | 64, 58 |
| Fort Méridien, au nord-est | Cave, RDC, R+1, toit | Caserne au R+1 | 60, −38 |
| Maison forestière, au nord-ouest | Cave, RDC, toit | Terrasse | −67, −53 |

Quand le **H** s’allume, rejoignez le toit de Bellevue (−44,5 m, 49 m) ou la piste au nord du fort (77 m, −65 m). Appelez l’appareil puis restez huit secondes dans le cercle. Sortir du cercle ou changer de niveau annule l’appel. La radio reste acquise pendant toute l’expédition.

Le signal du port et le quota de la horde restent obligatoires dans leurs modes respectifs. Le siège ferme la route pendant l’assaut. En Royale, il faut revenir au port pour conclure la partie. Les accès A7 sont réservés au solo à pied, hors extraction et hors transmission.

## Conception et réalisation

Le port et le métro proposaient déjà plusieurs itinéraires d’évacuation. Le nouveau parcours ajoute un choix entre la progression verticale à courte distance, dans les appartements, et un grand détour par les bois et le complexe militaire. Les quatre bâtiments occupent chacun 24 × 20 m. Ils partagent un escalier central à deux volées alternées. Une volée monte de 3,24 m sur 7 m et comporte 18 marches. On change d’altitude en avançant, sans interaction, y compris pour descendre sous terre.

Le secteur réunit 44 réserves de provisions, munitions, soins et butin. Avec le budget solo standard, 26 infectés se trouvent dehors et 12 occupent les caves, étages et terrasses. Les infectés proches réagissent au bruit et attaquent au niveau actif. Ils restent sur leur étage. Les fenêtres ouvertes permettent de viser un adversaire en contrebas. Les cloisons, allèges et dalles arrêtent les tirs.

- `src/heights-layout.mjs` décrit les volumes, marches, ouvertures, points d’intérêt et emplacements. La végétation suit une graine fixe et laisse les sentiers libres.
- `src/heights-space.mjs` gère les collisions, la hauteur, les lignes de tir et les grilles de navigation. `src/heights-map.mjs` dessine le plan à partir des mêmes volumes.
- `src/heights.mjs` échange les états du port et de la région. Le joueur conserve ses blessures, son infection, son inventaire et son butin. Les ressources déjà prises et les ennemis abattus restent absents au retour. Le secteur inactif est suspendu.
- `src/heights-art.mjs`, `src/heights-land.mjs` et `src/heights-buildings.mjs` construisent le décor à la première visite. Les géométries Three.js et les panneaux sont originaux. Les bâtiments reprennent directement les volumes de collision. Les matériaux et les véhicules réutilisent les ressources du port avec leurs licences existantes. Aucun téléchargement supplémentaire pendant la partie.

Les épaves de l’A7 servent de couvert fixe. La conduite et la pose de barricades restent au port. Le secteur est séparé de la ville par un changement de scène. Le trajet sur l’autoroute entre les deux environnements n’est pas simulé.

## Vérification

Méthode inspirée de *Level Design Master*, révision `9152722b1e9949e9b0beed80fcf79d127e9e0e2e`. Pour comparer les deux parcours avec les vitesses du jeu, le test pilote la simulation à 60 Hz en neutralisant les infectés pour ces seules mesures. Le chronomètre part au débouché sud de l’A7 et s’arrête sur la piste, avant les huit secondes d’attente.

| Trajet | Durée visée | Marche mesurée | Sprint avec endurance |
| --- | --- | --- | --- |
| Bellevue, radio du R+2, toit | 25 à 45 s | 36,53 s | 27,20 s |
| Pinède, radio de la maison forestière, fort | 85 à 150 s | 106,10 s | Non mesuré |

Lancer `node --test tests/heights.test.mjs` pour reproduire ces mesures et les vérifications des deux portes, du retour en ville, des réserves, des 12 volées dans les deux sens, des tirs, des attaques à l’étage, du butin et de l’évacuation par mode.

Le contrôle du client dans Chromium avec WebGL logiciel vérifie le changement de secteur, l’affichage du jeu et du HUD puis le déplacement sur l’A7. Ces contrôles ne mesurent ni les performances sur carte graphique dédiée ni le temps de découverte d’une personne qui ne connaît pas la carte.
