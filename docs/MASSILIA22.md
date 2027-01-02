# Massilia 0.22 · Un vrai parc, des rues meublées

[Bible](GAME_BIBLE.md) · [Guide des parcours](GUIDE_PARCOURS.md) · [Feuille de route](ROADMAP.md)

## À essayer

1. Lancez **Terre 1:1** et changez de ville. Les voitures, camions et objets de rue suivent la région.
2. Au port, longez un conteneur : la tôle est ondulée. Les caisses ont des planches, les séparateurs des bandes.
3. En **Escouade** de deux à quatre, ouvrez une cache de piste. Les crédits sont partagés entre les membres présents.
4. En **Survie extrême**, traversez une rue face à un rival lointain. Sa balle met elle aussi un temps à arriver.

## Ce qui change

| Sujet | Avant | Maintenant |
| --- | --- | --- |
| Véhicules | Quelques voitures répétées | **139 types** : 50 voitures, 16 fourgons, 22 camions, 3 semi-remorques, 7 bus, 17 deux-roues, 6 légers, 13 engins, 5 remorques |
| Objets | Caisses et blocs simples | **110 objets** : mobilier de rue, chantier, port, secours, armée, ferme, marché |
| Cartes | Mobilier propre à chaque carte | Un seul catalogue pour la Terre, Massilia, les Hautes-Terres, Paris, la Seine, Tokyo et les Alpes |
| Personnages | Huit corps | Treize silhouettes, garde-robe teintée, sang et teint moins uniformes |
| Ombre des personnages | Corps complet | Corps simple, 6 à 9 fois moins de triangles, même ombre |
| Tirs des rivaux | Impact immédiat | 360 m/s, sans visée en avance, en Survie extrême et en Escouade |
| Pistes | Solo | Aussi l’Escouade au port, de deux à quatre |
| Alarmes de mission | Flux continu | Poussée de 14 s puis accalmie de 8 à 14 s à Manhattan, Monaco et Tokyo |

Un conteneur du port, en x 27 et z −16, n’avait pas de hauteur. Il arrêtait le joueur sans être dessiné. Il est maintenant visible, et un test interdit ce défaut.

Les balles s’arrêtent maintenant sur le nez haut des fourgons, et pas seulement sur leur caisse. Une partie d’escouade enregistrée en 0.21 replace sur la chaussée un joueur pris dans un véhicule ajouté.

## Le catalogue

Chaque modèle est calculé par le code, sans image ni fichier 3D. Les noms restent génériques : ni marque ni logo.

- `motor-catalog.mjs` et `prop-catalog.mjs` décrivent chaque type : dimensions, région, usage, teintes.
- `forge.mjs` et `motor-bodies.mjs` fabriquent la forme, en version détaillée et en version simple.
- `forge-stock.mjs` affiche tout dans **un seul lot**. Le calcul s’étale sur plusieurs images quand on approche.
- `street-fleet.mjs` meuble les villes de Terre. `map-sites.mjs` et `map-fleet.mjs` meublent les autres cartes.

Le catalogue connaît huit régions : Amérique du Nord, Europe, Japon, Asie, Amérique du Sud, Afrique, Moyen-Orient et Océanie. Ajouter un type, c’est ajouter une ligne et, si la forme est nouvelle, une fonction de dessin.

### Règles de placement

1. Un volume solide garde son **empreinte de collision exacte**. Le modèle le plus proche est choisi, puis ajusté.
2. Les petits objets ne bloquent ni le joueur, ni les hordes, ni les tirs. Ils restent le long des murs.
3. Un petit objet s’efface quand une caisse tirée au sort tombe dessus.
4. Aucun objet près d’une sortie, d’un poste de mission ou d’un passage.
5. La même carte donne toujours le même placement.

| Carte | Éléments | Types différents |
| --- | --- | --- |
| Massilia | 699 | 58 |
| Hautes-Terres | 73 | 31 |
| Paris | 234 | 47 |
| Seine | 67 | 37 |
| Tokyo, gare | 258 | 30 |
| Tokyo, quartier hospitalier | 4 726 | 32 |
| Alpes | 143 | 32 |

| Ville de Terre | Garés | Lourds | Modèles |
| --- | --- | --- | --- |
| New York | 108 | 20 | 31 |
| Monaco | 90 | 25 | 37 |
| Utrecht | 31 | 20 | 29 |
| Berlin | 29 | 3 | 23 |

## Mesures

| Sujet | Mesure |
| --- | --- |
| Première image d’une carte | 26 à 262 ms de fabrication, une seule fois |
| Pire image ensuite, en avançant | 7 ms, contre 76 ms avant l’étalement |
| Entretien du lot par image | 0,01 à 0,41 ms |
| Personnage proche dans la passe d’ombre | 1 500 à 2 700 triangles, contre 10 200 à 23 800 |
| Fichier autonome | 23,80 Mo, soit 10,93 Mo compressé |

Ces temps viennent du processeur de la machine d’essai, sans carte graphique. Le poids monte de 1,75 Mo, surtout à cause des nouveaux corps et tenues. Le budget de `npm run weight` a été relevé volontairement.

L’équilibrage de la Survie classique est **identique à la 0.21** sur 200 parties de robots : quai 100 %, piste O 65 %, E 72,5 %, N 85 %, les trois 67,5 %.

## Reproduire

```sh
npm test
node --test tests/forge22.test.mjs tests/shell22.test.mjs
npm run balance -- 200
npm run build && npm run weight
```

`tests/forge22.test.mjs` contrôle le catalogue, les formes, le lot, le placement et l’ombre. `tests/port-outer.test.mjs` compare chaque modèle du port à sa collision. `tests/streets18.test.mjs` contourne chaque véhicule des quatre villes.

## Limites

- « Terre » désigne quatre secteurs jouables, pas la planète. Le catalogue est prêt pour d’autres régions, mais elles n’ont pas encore de ville.
- Les petits objets sont décoratifs : on les traverse, et ils n’arrêtent pas une balle.
- Les véhicules garés ne se conduisent pas. Seuls les véhicules de mission se pilotent.
- Les modèles sont crédibles à hauteur de rue, pas photoréalistes. Les habitacles sont cachés par des vitres sombres.
- Monaco et Manhattan en solo gardent des alarmes de taille fixe.
- L’équilibrage de la Survie extrême avec les nouvelles balles n’est pas mesuré.
- Aucune mesure sur carte graphique physique, ni essai avec de vrais joueurs.
