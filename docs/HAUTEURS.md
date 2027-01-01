# Les Hautes-Terres de Massilia

## Rejoindre la région à pied ou en véhicule

Depuis la zone portuaire, dirigez-vous vers le repère **A7** du sud ou celui de l’est. Utilisez la touche d’interaction près de la barrière. La première route débouche face au hameau de Bellevue. La seconde mène à la pinède et au fort. Les deux portes permettent de retrouver le port, y compris si vous êtes arrivé par l’autre bout de l’autoroute.

En **Escouade**, deux à quatre personnes peuvent traverser ensemble. Les membres actifs se rassemblent à moins de 9 m de la même porte, même s’ils voyagent dans plusieurs véhicules. Approchez à moins de 3,6 m à pied ou de 6,2 m au volant. Les autres passagers gardent leur place. Les équipiers déconnectés doivent revenir ou quitter la partie. Relevez les blessés ou portez-les à la porte. L’ambulance peut passer avec son patient et poursuivre la réanimation de l’autre côté.

Au volant, **freinez à moins de 2 m/s, relâchez le frein puis appuyez sur E**. Pour descendre près de la barrière, maintenez le frein en utilisant E. Chaque véhicule amené doit avoir un pilote, un moteur en état, du carburant et une coque intacte ou réparable. L’état mécanique, les provisions et les places sont conservés. Une place libre est réservée de l’autre côté pour chaque véhicule et chaque piéton. Si l’arrivée est entièrement bloquée, le groupe reste ensemble au point de départ.

Trois véhicules utilisables attendent dans la région. Le break est à l’ouest de l’autoroute, près de Bellevue. La moto est au sud-est côté cultures. Le blindé stationne à l’intérieur du fort. La carte les montre avec un **V** et repère les ambulances par une croix. Un véhicule laissé sur place reste à son emplacement après un aller-retour. Les carcasses sur les voies restent des obstacles.

Le nouveau secteur mesure **208 × 208 m**. L’autoroute à quatre voies le traverse du nord au sud. Cherchez les brèches dans les glissières et le séparateur central. Les voitures abandonnées et les deux poids lourds coupent les lignes de tir. À l’ouest, les pistes forestières relient 226 pins, des piles de grumes et la maison forestière. À l’est, la route des cultures dessert le mas, ses réserves de foin et ses silos. Le fort a deux accès, côté autoroute et côté champs. Son radar domine les enceintes, les blocs de béton et les conteneurs.

**Réglez une seule des quatre radios** pour appeler un hélicoptère. Les losanges indiquent les radios sur la carte. La distance affichée correspond à la projection au sol. Dans un bâtiment, la minicarte montre le niveau en cours et les deux sens de l’escalier. Suivez le signe « + » pour monter et « − » pour descendre. Les flèches indiquent la direction de marche. Les volées alternent à chaque palier.

| Bâtiment | Niveaux accessibles | Radio | Position de la radio (x, z) |
| --- | --- | --- | --- |
| Bellevue, au sud-ouest | Cave, RDC, R+1, R+2, toit | Appartement ouest au R+2 | −45, 43 |
| Mas des Oliviers, au sud-est | Cave, RDC, R+1, toit | Cave est | 64, 58 |
| Fort Méridien, au nord-est | Cave, RDC, R+1, toit | Caserne au R+1 | 60, −38 |
| Maison forestière, au nord-ouest | Cave, RDC, toit | Terrasse | −67, −53 |

Quand le **H** s’allume, rejoignez le toit de Bellevue (−44,5 m, 49 m) ou la piste au nord du fort (77 m, −65 m). Appelez l’appareil puis restez huit secondes dans le cercle. Sortir du cercle ou changer de niveau annule l’appel. La fréquence est partagée pendant toute l’expédition. En équipe, tous les membres doivent être réunis à pied sur la même piste, au même étage. Un blessé porté compte pour le sauvetage. Le compteur repart de zéro si quelqu’un sort du cercle ou perd sa connexion. L’appel est annulé lorsque la piste est vide.

Les conditions du mode restent en vigueur. Terminez la transmission, le quota de la horde ou le sauvetage du contact au port selon la mission. En survie sans fin, atteignez la quatrième vague au port. Le siège ferme la route pendant l’assaut. En Royale, il faut revenir au port pour conclure la partie. Les modes Infecté et Guerre de factions restent au port. Les portes A7 ferment pendant une extraction ou une transmission.

## Conception et réalisation

Le port et le métro proposaient déjà plusieurs itinéraires d’évacuation. Le nouveau parcours ajoute un choix entre la progression verticale à courte distance, dans les appartements, et un grand détour par les bois et le complexe militaire. Les quatre bâtiments occupent chacun 24 × 20 m. Ils partagent un escalier central à deux volées alternées. Une volée monte de 3,24 m sur 7 m et comporte 18 marches. On change d’altitude en avançant, sans interaction, y compris pour descendre sous terre.

Le secteur réunit 44 réserves de provisions, munitions, soins et butin. Avec le budget solo standard, 26 infectés se trouvent dehors et 12 occupent les caves, étages et terrasses. Les infectés réagissent aux pas, aux tirs et aux appels radio. Lorsqu’une poursuite change de niveau, ils rejoignent le palier, empruntent la volée dans le bon sens et peuvent attaquer sur les marches. Un étage silencieux peut encore les semer. Les grimpeurs franchissent aussi les allèges des fenêtres et les séparateurs de l’A7. Les fenêtres ouvertes permettent de viser un adversaire en contrebas. Les cloisons, allèges et dalles arrêtent les tirs.

- `src/heights-layout.mjs` décrit les volumes, marches, ouvertures, points d’intérêt et emplacements. La végétation suit une graine fixe et laisse les sentiers libres.
- `src/heights-space.mjs` gère les collisions, la hauteur, les lignes de tir et les grilles de navigation. `src/heights-map.mjs` dessine le plan à partir des mêmes volumes.
- `src/heights.mjs` échange les états du port et de la région. Le joueur conserve ses blessures, son infection, son inventaire et son butin. Les ressources déjà prises et les ennemis abattus restent absents au retour. Le secteur inactif est suspendu.
- `src/heights-art.mjs`, `src/heights-land.mjs` et `src/heights-buildings.mjs` construisent le décor à la première visite. Les géométries Three.js et les panneaux sont originaux. Les bâtiments reprennent directement les volumes de collision. Les matériaux et les véhicules réutilisent les ressources du port avec leurs licences existantes. Aucun téléchargement supplémentaire pendant la partie.

- `src/heights-transit.mjs` transfère le groupe et les véhicules. `src/heights-patrol.mjs` relie les itinéraires d’étage au réseau d’escaliers. Les équipiers peuvent se séparer entre bâtiments et niveaux. Chaque instantané de jeu renvoie l’étage du joueur et ceux de ses alliés. La carte et les repères de l’interface indiquent les écarts de niveau. Le client et le relais d’hôte reconstruisent les grilles localement.
- En solo, le repère **D** d’une ancienne identité conserve son étage. Une fois l’infecté abattu, il faut rejoindre le sac sur le bon palier pour récupérer son contenu.

La pose de barricades reste au port. Le secteur est séparé de la ville par un changement de scène. Le trajet sur l’autoroute entre les deux environnements n’est pas simulé.

## Vérification

Méthode inspirée de *Level Design Master*, révision `9152722b1e9949e9b0beed80fcf79d127e9e0e2e`. Pour comparer les deux parcours avec les vitesses du jeu, le test pilote la simulation à 60 Hz en neutralisant les infectés pour ces seules mesures. Le chronomètre part au débouché sud de l’A7 et s’arrête sur la piste, avant les huit secondes d’attente.

| Trajet | Durée visée | Marche mesurée | Sprint avec endurance |
| --- | --- | --- | --- |
| Bellevue, radio du R+2, toit | 25 à 45 s | 36,53 s | 27,43 s |
| Pinède, radio de la maison forestière, fort | 85 à 150 s | 106,10 s | Non mesuré |

Avec les infectés actifs, le test pilote deux ou quatre équipiers depuis l’entrée sud. Chaque membre vise et tire sur les menaces devant lui, grimpe jusqu’à la radio de Bellevue et rejoint le toit. Sur la graine 113, le groupe de deux sort en 35,63 s et celui de quatre en 35,82 s, attente de huit secondes comprise. Ces résultats proviennent d’un trajet déterministe sans latence.

Lancer `node --test tests/heights.test.mjs tests/team-heights.test.mjs` pour reproduire ces mesures et les vérifications des deux portes, du retour en ville, des réserves, des 12 volées dans les deux sens, des tirs, des attaques à l’étage, du butin et de l’évacuation par mode.

Le second fichier couvre aussi les départs simultanés, la reprise d’une partie en toiture, les transferts de passagers, l’ambulance, les soins, les attaques sur les marches et le franchissement des fenêtres. Le contrôle dans Chromium avec WebGL logiciel affiche des instantanés serveur de quatre équipiers dans le client du jeu, notamment un départ en voiture et à moto, un contact dans la cage d’escalier et l’hélicoptère en toiture. Ces contrôles ne mesurent ni les performances sur carte graphique dédiée ni le temps de découverte d’une personne qui ne connaît pas la carte.

## Bellevue · ouverture et repli

Au rez-de-chaussée, la façade est porte un boîtier jaune marqué **01 BRÈCHE**. Utilisez **Interagir** depuis la cour ou l’appartement puis éloignez-vous à plus de 3,7 m. Après quatre secondes, le pan de mur tombe. Ce raccourci rend aussi la pièce vulnérable aux tirs depuis la cour. La carte remplace **!** par une double flèche.

Le boîtier **02 VOLÉE** se trouve sur la première volée montante du rez-de-chaussée. Il existe une seconde commande au premier étage. L’activation laisse quatre secondes pour rejoindre un palier. Une personne sur les marches risque jusqu’à 40 points de dégâts et se retrouve au palier le plus proche. Les débris coupent la montée et la descente. Les infectés ne peuvent plus poursuivre un joueur par cette volée.

Au repère **T**, utilisez le treuil jaune pour passer d’un palier à l’autre, y compris avec un blessé. L’arrimage dure 2,5 secondes et le transfert est instantané. Reculer ou interagir à nouveau annule le passage. La cave et les volées menant au toit restent accessibles à pied. La destruction persiste lors d’un retour par l’A7 et à la reprise d’une sauvegarde du serveur.

Ce mécanisme porte sur deux éléments précis de Bellevue. Les autres bâtiments conservent leurs escaliers. Les essais de `tests/heights-fracture.test.mjs` couvrent le tir et la marche à travers la brèche, la montée et la descente de la cave au toit, puis le passage avec un blessé après une relève à quatre.
