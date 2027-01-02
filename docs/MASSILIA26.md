# Massilia 0.26 · La Terre 1:1 se meuble par des règles

[Bible](GAME_BIBLE.md) · [Terre 1:1](TERRE.md) · [Feuille de route](ROADMAP.md)

## À essayer

1. Dans **Terre 1:1**, choisissez Monaco ou Utrecht et entrez par une devanture ouverte.
2. Près de l’arrivée, montez avec **E** sur la moto ou dans la fourgonnette d’artisan. **V** change de vue, **Espace** ou le clic droit freine.
3. À New York, baissez-vous derrière un étal : les balles s’y arrêtent.
4. Dans les Alpes, fouillez les comptoirs des refuges.

## Des règles, pas un tirage au hasard

Les immeubles et les rues viennent du relevé OpenStreetMap. Le jeu en déduit le reste. La même adresse donne toujours le même résultat.

- **Pièces** : une façade assez large, un trottoir accessible et assez de profondeur ouvrent une pièce. Largeur, angle de rue, surface, hauteur et voisinage décident de l’usage. Un commerce se répète rarement dans la même rue.
- **Mobilier** : chaque usage a son plan, avec un passage libre de la porte au fond. Un pétrin va à la boulangerie, des tiroirs à la pharmacie.
- **Enseignes** : en anglais à New York, en français à Monaco, en néerlandais à Utrecht, en allemand à Berlin.
- **Véhicules** : utilitaires devant les commerces, voitures familiales près des logements, engins agricoles à la campagne. Le coffre correspond au véhicule.
- **Objets de rue** : chaque ville garde les siens. Horodateurs, bouches d’incendie et cabines sont espacés. Ce qui se trouve devant une porte va avec le commerce et laisse le passage.

| Secteur | Pièces par règles | Usages | Véhicules stationnés | Places de butin dans les pièces et magasins |
| --- | ---: | ---: | ---: | ---: |
| New York | 16, plus 12 magasins existants | 7 | 108 | 115 |
| Monaco | 42 | 11 | 90 | 61 |
| Utrecht | 94 | 11 | 129 | 199 |
| Berlin | 3 | 2 | 29 | 9 |

Le secteur de Berlin est un rond-point au milieu d’un parc : il n’a que cinq bâtiments.

Une place n’est garnie que dans une partie des cas. Trois pièces sur cinq environ ont aussi une caisse, marquée d’une croix verte sur la carte.

## Conduire

La **moto trail** atteint 68 km/h, la **fourgonnette d’artisan** 56 km/h. Pneus, moteur, réservoir et vitres s’abîment séparément, comme à Marseille. Les roues suivent la pente. Une marche ou un escalier arrête le véhicule. On ne tire pas en conduisant. Il faut descendre pour activer un poste ou partir. À Utrecht, la sauvegarde retient leur place, leur essence et leurs dégâts.

## Balles et décors

Étals, établis, sacs de sable et cantines arrêtent les balles jusqu’à leur hauteur réelle. Au-dessus, le tir passe. La règle est calculée par le serveur à plusieurs.

## Butin hors de la Terre 1:1

| Lieu | Où chercher | Places possibles |
| --- | --- | ---: |
| Paris, rue et galeries | Au pied des étals, voitures et piles de caisses | 116 |
| Kiri et Shio, à Tokyo | Sur les barrières basses, au pied des camionnettes et conteneurs | 982 et 1 242 |
| Refuges des Alpes | Comptoirs et bancs | 36 |

Les quartiers de Kiri et Shio n’avaient aucun butin au sol : le jeu le coupait après le voyage en train.

## Mesures

994 essais automatisés passent. Ils vérifient que chaque pièce se rejoint à pied depuis la rue, que l’allée reste libre, que le corridor d’Utrecht se recalcule à l’identique et que les deux véhicules roulent dans les quatre villes. Une mesure dans le rendu compare le butin à la surface dessinée dessous, autour du joueur : 3 cm d’écart au plus sur les points contrôlés à New York, Monaco, Paris, Tokyo et dans les Alpes.

Le fichier du jeu pèse 22,98 Mo (10,19 Mo compressé), contre 22,92 Mo pour la 0.25.

Au banc, 40 parties de robot par piste donnent les mêmes sorties réussies que la 0.25 : Quai 100 %, Ouest 60 %, Est 72,5 %, Nord 85 %, tour complet 67,5 %.

## Limites

- La moto et la fourgonnette sont réservées au solo. Un seul exemplaire de chaque se trouve près de l’arrivée. Les voitures stationnées se fouillent mais ne se conduisent pas.
- Usages, enseignes et intérieurs sont inventés. Seuls l’emprise des bâtiments et le tracé des rues sont réels.
- Une seule pièce par façade, au rez-de-chaussée. Les étages ne se visitent pas.
- Les deux gares de Tokyo et les quais de Paris n’ont pas de butin sur leur mobilier.
- À plusieurs, l’arrêt des balles et le butin des intérieurs n’ont pas été contrôlés dans deux navigateurs.
- Tuk-tuks, voiturettes et buggy gardent leur ancienne carrosserie, encore simple.
- Prototype : ni carte graphique physique, ni vrais joueurs, ni écoute des sons.
- Le corps à corps reste trop sûr et les pistolets-mitrailleurs faibles pour le robot.
