# Patrouilles hors champ

## Retour par le même itinéraire

À Bellevue, rejoignez une pièce d’étage et repérez un infecté. Quittez la zone par l’A7 avec les autres membres. Laissez passer plusieurs secondes puis revenez. Un infecté du palier peut avoir changé de pièce. Une victime conserve sa blessure et un dormeur immobile attend toujours un stimulus local.

À Paris, descendez par U1, ressortez par U2 ou U3 puis prenez le pont ou la passerelle. Revenir aux galeries après une traversée laisse aux patrouilleurs le temps de changer de position. Les deux accès de la Seine et les trois entrées du souterrain possèdent une protection d’approche pour limiter les arrivées en embuscade. Les poursuivants déjà engagés franchissent toujours le sas avec leur délai propre.

## Simulation

`src/distant-horde.mjs` emploie les listes d’acteurs des scènes visitées. Une horloge par partie déclenche au plus un pas par seconde simulée. La position et le cap changent sur place. Les blessures, les objets, les identifiants, les morts et les ennemis en attente conservent leur état. L’éloignement seul ne fait subir aucun dégât. Réduire la fréquence évite de calculer en continu les combats et les animations de toutes les zones.

- Dans les Hautes-Terres, le contrôleur à fréquence réduite prend les étages supérieurs et les caves sans joueur à proximité. Un acteur en poursuite ou engagé dans un escalier reste sous le contrôle du simulateur de proximité. Chaque bâtiment utilise la grille de son étage, y compris les débris des parties détruites. Une patrouille reste sur son niveau en dehors d’une poursuite.
- Dans Paris, la rue principale, les galeries et la traversée de la Seine conservent leurs listes respectives. Chaque zone inactive utilise sa grille et ses obstacles. La fermeture du pont coupe également la simulation distante du passage ouest.
- Un leurre encore actif a priorité sur un bruit proche du même étage. Les autres pas suivent une direction déterministe avec deux déviations possibles. Avant d’avancer, on vérifie le segment, la séparation entre corps du même niveau et l’éloignement des entrées.

## Pluie et pistes en extérieur

Un bruit ordinaire porte à 43 m par temps sec et à 28,81 m sous une pluie maximale, avant le coefficient propre à la source. Une arme atténuée reste plus discrète. Un leurre actif conserve sa priorité et son rayon. Sans signal audible, un infecté peut encore suivre une odeur récente. Le vent et la pluie ne créent aucune cible fictive quand le groupe est absent.

Les règles de proximité `audible` et `followScent` servent aussi en extérieur hors champ. La pluie réduit la portée de détection. La piste conserve la durée de vie attribuée lors de son dépôt, de trois à neuf secondes. Une cloison pleine, un autre étage ou une autre zone coupe la piste. La rive et la Seine ne consultent jamais les odeurs des galeries. Les volumes du métro et des galeries, les pièces du port et les étages couverts de Bellevue gardent leur fonctionnement initial. Le toit de Bellevue est exposé.

Les colonnes du port ralentissent de 16 % sous une pluie maximale. Au cœur d’un bassin entièrement inondé, la vitesse restante est multipliée par 0,54. Les patrouilleurs ralentissent dans l’eau et évitent de s’enfoncer plus loin dans un bassin en crue, sauf en poursuite d’un signal ou lors d’un engagement.

## Pendant l’absence de l’équipe

La boucle de 120 s continue dans le port lorsqu’on quitte la surface pour les hauteurs ou le métro. Pendant la pluie forte, la crue monte de 0,048 fois l’intensité de la pluie par seconde. Elle baisse de 0,029 par seconde le reste du temps. Le mode Signal perdu maintient la pluie maximale. Les messages radio annoncent la montée ou la décrue lorsqu’on franchit le seuil de 45 %. Le niveau d’eau revient avec les rues et l’horloge météo se poursuit au retour. Ni la M2 ni les bâtiments ne deviennent des bassins.

- **Engagements** · Un rival du port encore actif se repositionne s’il voit un infecté. Il recule s’il est blessé, trop proche de l’ennemi ou pris dans l’eau. Les tirs de barrage font refluer la première ligne et leur bruit attire les patrouilles voisines. Un mur ou une forte pluie peuvent couper le contact. Le calcul à une seconde ne lance aucun projectile et ne retire aucun point de vie, chargeur ou butin. Les tirs susceptibles de tuer reprennent dans le secteur actif.
- **Objectifs** · Les antennes allumées, les pompes de la M2, le groupe auxiliaire de Joliette et les transmissions parisiennes détournent une partie des patrouilles. La ligne sécurisée de Jules désactive l’attraction du boulevard et du poste de coordination. Les adversaires ne peuvent ni terminer ni annuler une mission à la place du joueur. Les minuteurs d’interaction et les incendies de la surface attendent le retour.
- **Transferts** · Si les deux côtés de l’A7 ont été visités et que l’équipe est dans le métro, un signal dans un seul des deux secteurs peut déclencher une migration au portail de Bellevue. Un infecté au sol à moins de 12 m et en vue de la porte peut partir, au plus une fois toutes les 34 s. Le temps de traversée dépend de la distance et de sa vitesse. Le même individu quitte sa liste, entre dans la file de poursuite puis rejoint la destination. Si le joueur arrive en chemin, le mécanisme de poursuite de proximité prend le relais. Une porte encombrée ou un secteur complet retarde le mouvement.
- **Suivi** · Les positions, blessures, plaques brisées et membres perdus suivent le corps. Aucun transfert ne crée de soin ou de double. Les appels radio à distance ont un délai partagé de 37 s pour garder les alertes locales audibles. Les grilles de navigation sont recalculées sur l’hôte et ne sont pas envoyées aux clients.

## Contrôles reproductibles

```sh
node --test tests/distant-horde.test.mjs tests/remote-patrol.test.mjs tests/regional-alerts.test.mjs
```

Les essais isolent le déplacement à fréquence réduite, sans poursuivre un combat pendant une heure. Les deux transferts de chaque état utilisent l’encodeur et le décodeur du serveur de relève. Le temps simulé est avancé par secondes. L’intégrité du monde, les positions avant et après sérialisation, les blessures, les niveaux et les dormeurs sont contrôlés. Les transitions sont déclenchées aux accès du jeu. Ces essais ne mesurent ni la latence Internet ni le temps de rendu sur une carte graphique.

Lors du contrôle sur une heure simulée avec alternance de pluie et de temps sec à chaque minute, les 12 infectés de Bellevue
(8 en mouvement et 4 dormeurs) et les 45 de Paris ont conservé leurs
identifiants. À Paris, 19 ont patrouillé sur la rive gauche, 5 dans les
galeries et 11 sur la Seine. Les deux reprises du relais par secteur ont
conservé les positions.

Le circuit régional de la graine 555 alterne sur une heure entre la surface, Bellevue et la M2 lors de 60 changements de secteur. Un rival et un infecté blessés sont placés dans la même rue pour provoquer une rencontre. Un blindé à 23 points de vie avec sa plaque détruite et un membre perdu traverse l’A7. La première coupure survient en transit, la seconde en crue. Les 79 identifiants sont restés uniques. Les blessures et l’état des deux joueurs sont conservés. Une vérification distincte couvre la coupure de la ligne à Paris. Ces essais de simulation ne remplacent pas une session multijoueur d’une heure en temps réel.
