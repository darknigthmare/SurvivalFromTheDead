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

Les colonnes du port ralentissent de 16 % sous une pluie maximale. Au cœur d’un bassin entièrement inondé, la vitesse restante est multipliée par 0,54. Le niveau d’eau retenu est celui du dernier passage en surface. Aucun cycle d’inondation supplémentaire ne tourne à distance. Le calcul réutilise la météo de la partie et les traces déjà enregistrées, sans champ supplémentaire à transmettre.

## Contrôles reproductibles

```sh
node --test tests/distant-horde.test.mjs tests/remote-patrol.test.mjs
```

Les essais isolent le déplacement à fréquence réduite, sans poursuivre un combat pendant une heure. Les deux transferts de chaque état utilisent l’encodeur et le décodeur du serveur de relève. Le temps simulé est avancé par secondes. L’intégrité du monde, les positions avant et après sérialisation, les blessures, les niveaux et les dormeurs sont contrôlés. Les transitions sont déclenchées aux accès du jeu. Ces essais ne mesurent ni la latence Internet ni le temps de rendu sur une carte graphique.

Lors du contrôle sur une heure simulée avec alternance de pluie et de temps sec à chaque minute, les 12 infectés de Bellevue
(8 en mouvement et 4 dormeurs) et les 45 de Paris ont conservé leurs
identifiants. À Paris, 19 ont patrouillé sur la rive gauche, 5 dans les
galeries et 11 sur la Seine. Les deux reprises du relais par secteur ont
conservé les positions.
