# Massilia 0.25 · Les intérieurs se fouillent

[Bible](GAME_BIBLE.md) · [Butin](BUTIN.md) · [Feuille de route](ROADMAP.md)

## À essayer

1. Au port, prenez l’accès A7 vers Bellevue et montez dans les étages. Fouillez cuisines, lits et bureaux avec **E**.
2. Descendez dans la cave du Mas des Oliviers.
3. À New York, entrez dans une épicerie ou une pharmacie de rue.
4. Marchez contre un établi ou un étal : ils vous arrêtent de face et se contournent par le flanc.

## Butin des intérieurs

Le butin se pose sur les meubles déjà présents, à la hauteur réelle du plateau, ou au pied d’un casier. Ce qu’on trouve va avec le meuble : conserves en cuisine, soins au dispensaire, munitions au bunker.

| Lieu | Places possibles |
| --- | ---: |
| Bellevue, Mas des Oliviers, Fort Méridien et Maison forestière, caves et étages compris | 193 |
| Magasins de New York, arrière-boutiques comprises | 73 |
| Bunker des Douanes | 58 |
| Métro M2 | 45 |
| Dispensaire, immeuble et station de Manhattan | 48 |

Selon le meuble et l’objet, une place sur six à une sur deux environ est garnie. Le tirage dépend de la partie et ne change pas quand on revient. Un objet se prend par le bord du meuble, jamais à travers un mur ou un plancher.

## Scènes solides

Établis, étals, sacs de sable et cantines arrêtent le joueur. Les infectés proches les contournent. Aucune scène ne se pose devant un objectif, une sortie ou un angle de passage. Les balles et les engins les traversent encore.

## Apparence

- **Rayons** : conserves, flacons, bouteilles, paquets et cartons à l’échelle remplacent les blocs arrondis des magasins et de Manhattan. Les étagères des appartements portent des cartons à arêtes franches et des caisses sanglées.
- **Deux-roues et engins** : motos, scooters, vélos, side-car, triporteur, quad et treize engins de chantier ou agricoles sont reconstruits : cadre, moteur, fourche, rayons, chaîne, câbles, chenilles, vérins, godets à dents. Cotes inchangées, sans marque.
- **Vitres minces** : teinte lisse avec l’anticrénelage, à la place d’une grille de points.

## Défauts anciens corrigés

- La mer remplissait les caves des hauteurs, à un mètre vingt du sol.
- Chaque botte de paille tirait une barre blanche démesurée à travers la carte et dans la ferme. Une coordonnée manquait depuis la 0.7.
- Les objets déjà pris dans une ville de Terre pouvaient manquer dans une autre.

## Poids

Les quatre textures d’asphalte et de tissu passent de JPEG à WebP, de 2,33 à 1,26 Mo, avec un écart moyen de 2 à 6 niveaux sur 255 par canal. Le fichier du jeu passe de 24,27 à 22,92 Mo (10,17 Mo compressé), deux-roues compris.

## Mesures

986 essais automatisés passent. Un essai pose un survivant devant chaque objet tiré et vérifie qu’il peut le prendre. Une mesure dans le rendu compare chaque place à la surface dessinée dessous : au plus 3,5 cm d’écart dans les lieux du tableau.

| Piste, 40 parties par ligne | 0.24 | 0.25 |
| --- | ---: | ---: |
| Quai | 100 % | 100 % |
| Ouest | 65 % | 60 % |
| Est | 72,5 % | 72,5 % |
| Nord | 85 % | 85 % |
| Tour complet | 70 % | 67,5 % |

Ce sont des sorties réussies par un robot. Un écart d’une ou deux parties sur quarante ne prouve rien.

## Limites

- Les deux-roues comptent 5 500 à 11 200 triangles de près, jusqu’à 15 400 pour le side-car et le triporteur. Le coût sur une vraie carte graphique n’est pas mesuré.
- Sans anticrénelage, les vitres minces gardent un grain visible.
- Tuk-tuks, voiturettes et buggy gardent leur ancienne carrosserie, encore simple.
- Prototype : ni carte graphique physique, ni vrais joueurs, ni écoute des sons.
- Paris, Tokyo et les Alpes n’ont que les scènes posées contre les murs, sans butin sur le mobilier. Seule New York a des magasins.
- L’affichage du butin des intérieurs à plusieurs n’a pas été contrôlé dans deux navigateurs.
- Le corps à corps reste trop sûr et les pistolets-mitrailleurs faibles pour le robot. Rien n’a été réglé.
