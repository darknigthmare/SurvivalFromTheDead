# Massilia 0.24 · La rue se fouille

[Bible](GAME_BIBLE.md) · [Armurerie](ARMES.md) · [Butin](BUTIN.md) · [Feuille de route](ROADMAP.md)

## À essayer

1. Au port, longez les murs. Un éclat blanc signale un objet à prendre avec **E**.
2. Trouvez une arme : elle passe à la bretelle. **2** échange les deux armes.
3. Approchez un **établi** et appuyez sur **E**. Montez un accessoire trouvé, ou assemblez une arme.
4. Prenez une fusée, regardez le ciel, puis appuyez sur **5**.

## Butin au sol

Neuf scènes se posent contre les murs : poste de secours, barrage, bivouac, chantier, étal, bagages, dépannage, cache d’armes et établi. Ce qui s’y trouve va avec le lieu : soins au poste de secours, conserves au bivouac, outils au chantier.

| Trouvaille | Où va-t-elle ? |
| --- | --- |
| Arme à feu, avec ses cartouches et son usure | À la bretelle, puis en échange de l’arme tenue |
| Accessoire (29 modèles) | Trousse de 8 pièces, à monter à un établi |
| Arme blanche ou outil | En main ; l’ancienne reste au sol |
| Engin | Sacoche, si elle est vide ou du même type |
| Soins, vivres, matériaux, munitions | Sac, selon le poids |

Le contenu dépend de la partie, pas du joueur. En équipe, le serveur décide et un objet n’est pris qu’une fois. Les caisses contiennent aussi les six nouveaux matériaux, et une caisse d’outillage sur deux un accessoire.

## Table de modification et fabrication

À l’établi, le sac s’ouvre sur la **table de modification**. Chaque pièce affiche son effet réel sur l’arme tenue. Une pièce démontée retourne dans la trousse.

| Recette | Matériel | Établi | Résultat |
| --- | --- | --- | --- |
| Bandages propres ×2 | 1 tissu, 1 alcool | Non | Soin léger |
| Bouteille incendiaire | 1 tissu, 1 alcool | Non | 1 engin |
| Fusée éclairante | 1 alcool, 1 pièce, 1 ruban | Oui | 1 fusée |
| Cartouches ×12 | 1 pièce, 1 alcool | Oui | Munitions |
| Resserrer la lame | 1 ruban | Non | Moitié de l’usure rendue |
| Surin de verre | 1 tissu, 1 ruban | Non | 38 dégâts, 7 coups, discret |
| Planche cloutée | 1 bois, 1 pièce | Non | 50 dégâts, 14 coups |
| Lance de fortune | 1 bois, 1 pièce, 1 ruban | Non | 64 dégâts, 20 coups, allonge 3,3 m |
| Batte barbelée | 1 bois, 2 pièces | Oui | 74 dégâts, 26 coups, deux cibles |
| Masse à engrenage | 3 pièces, 1 ruban | Oui | 96 dégâts, 34 coups, lente |
| Tromblon de tuyau | 3 pièces, 1 bois, 1 ruban | Oui | Un coup, gerbe de 13 plombs |
| Cloueur d’atelier | 4 pièces, 2 rubans | Oui | 18 clous, presque muet, 24 m |
| Arbalète à lames | 3 pièces, 2 bois, 1 ruban | Oui | 96 dégâts, muette |

La **clé à griffe** et la **pelle** se trouvent sur les chantiers. Une arme de fortune s’use à chaque coup porté, puis casse : la main revient à la crosse. Ces armes n’existent ni à l’armurerie ni au départ.

## Fusées

Au sol, une fusée éclaire 22 s et attire la horde. Le regard levé à plus de 34°, elle monte à 46 m, éclaire le quartier 30 s, et les corps marchent vers elle. Sous une voûte ou à l’étage, elle retombe au sol.

## Proportions et apparence

- **Véhicules** : vitres transparentes avec sièges et volant, passages de roue creusés, feux, calandres, plaques fictives et inscriptions. Grue, grande échelle, bétonnière, petite benne et remorque ramenées à leur longueur réelle.
- **Fret** : les cubes de bois de 2,4 m deviennent des palettes de caisses, de cartons ou de charges bâchées, à encombrement égal.
- **Mobilier** : bacs, panneaux, barrières et abribus redessinés. Affiches de Paris au format A0.
- **Façades de Terre** : appuis, stores, climatiseurs ou jardinières, corniches.

Les références sont des ordres de grandeur courants, pas des fiches techniques. L’essai `scale24` tolère 8 % sur les véhicules et 10 % sur les objets.

## Aussi

- À Monaco et à Manhattan en solo, une alarme appelle moins de corps si le joueur est gravement blessé, comme à Tokyo.
- Le banc mesure douze familles d’armes, les armes de fortune, cinq engins et le contact.

## Mesures

- Fichier autonome : 24,27 Mo, soit 11,21 Mo compressé, pour un budget de 24,40 et 11,25. Il ne reste que 0,04 Mo compressé.
- Mêmes 200 parties de robots au fusil qu’en 0.23 : quai 100 %, piste O 65 %, E 72,5 %, N 85 %, les trois 70 % (67,5 % avant). Sur 360 parties : 100, 67, 68, 75 et 60 %.
- Triangles des véhicules proches : + 5 %. À New York, l’image passe de 811 000 à 895 000 triangles, sans appel de dessin en plus.

Piste E, 22 parties par lot, 440 au total. Avec si peu de parties, un écart de 10 points ne prouve rien.

| Lot | Survie | | Lot | Survie |
| --- | --- | --- | --- | --- |
| Fusils lisses, carabines, leviers, doubles canons | 100 % | | Armes de fortune | 91 % |
| Revolvers | 95 % | | Contact seul | 100 % |
| Pistolets, arbalètes | 91 % | | Contact de fortune | 95 % |
| Assaut, précision, mitrailleuses | 86 % | | Fusil et fumigène ou balise | 91 % |
| Rafales | 73 % | | Fusil et fragmentation ou aveuglante | 77 % |
| Pistolets-mitrailleurs | 59 % | | Fusil et bouteille incendiaire | 73 % |

Deux points à surveiller. Le **contact seul** réussit trop bien entre les mains d’un robot, qui recule et frappe sans hésiter. Les **pistolets-mitrailleurs** paraissent faibles. Aucun réglage n’est changé avant un essai avec de vrais joueurs.

## Reproduire

```sh
npm test
node --test tests/arms24.test.mjs tests/scale24.test.mjs tests/balance-arms.test.mjs
npm run balance -- 360
npm run balance -- 440 regular armes
npm run build && npm run weight
```

## Limites

- Le butin au sol est dehors et dans le bunker. Ni l’intérieur des immeubles, ni le métro n’en ont.
- Aucune scène n’est solide : on les traverse.
- Les sons de la fusée et de la lame brisée n’ont pas été jugés à l’écoute.
- Les deux-roues restent les véhicules les plus anguleux. Les vitres minces ont une trame visible de près.
- Aucune mesure sur carte graphique physique, ni essai avec de vrais joueurs.

Tous les modèles sont originaux et calculés par le code. Massilia est un **prototype jouable**, pas un jeu AAA terminé.
