# Massilia 0.21 · De vrais corps

[Bible](GAME_BIBLE.md) · [Guide des parcours](GUIDE_PARCOURS.md) · [Feuille de route](ROADMAP.md)

## À essayer

1. Lancez une **Survie classique** et approchez un infecté : visage, mains, plis et coutures tiennent de près.
2. Activez **Paramètres → Sous-titres directionnels**, puis écoutez la rue monter, pousser et se vider.
3. En **Survie extrême** ou en **Escouade**, visez devant un coureur à plus de trente mètres.
4. Relancez une partie : les caches **O**, **E** et **N** n’attendent plus toujours au même endroit.

## Ce qui change

| Sujet | Avant | Maintenant |
| --- | --- | --- |
| Personnages | Volumes modelés, visages peints | Huit corps humains habillés, cinq visages, vraies mains, tissus et cheveux. Casques, gilets et sangles épousent le corps. |
| Contre-jour | Visages noirs | La rue renvoie un peu de lumière, en proportion de l’ambiance |
| Façades | Photo à plat | Vitres en retrait, persiennes et linteaux en saillie, chaînes d’angle, génoises |
| Voitures | Roues dessinées | Pneu bombé, jante creusée, branches et moyeu |
| Passe d’ombre | Chanfreins compris | Volumes simples, même ombre |
| Rythme | Survie classique en solo | Aussi Survie extrême, Nuit des hordes, Sans répit et Escouade de deux à quatre |
| Phases | Radio seulement | Une nappe, un signe d’entrée et un sous-titre par phase |
| Caches | Neuf emplacements fixes | Trois dispositions par piste, 27 emplacements vérifiés |
| Balles | Impact immédiat partout | Temps de vol en Survie extrême et en Escouade au port |
| Corps au sol | Appuyés sur les mains | Paumes couchées, corps plus bas |

En Survie extrême, les rivaux s’usent maintenant lentement, comme en Survie classique. Un joueur caché n’y gagne plus sans se battre.

## Mesures

Vues fixes à 1000 × 562, qualité Haute, rendu logiciel, ombres comprises :

| Vue | Triangles 0.20 | Triangles 0.21 | Appels 0.20 | Appels 0.21 |
| --- | --- | --- | --- | --- |
| Rue et voiture | 1,40 M | 1,57 M | 471 | 471 |
| Palmiers | 1,39 M | 1,56 M | 450 | 448 |
| Cinq infectés | 1,51 M | 1,70 M | 483 | 482 |

Les volumes simples dans la passe d’ombre retirent environ 0,2 million de triangles à la vue de la rue. Ils compensent la moitié du relief des façades.

| Personnage | Près | Loin |
| --- | --- | --- |
| Marcheur, passager | 10 200 à 12 300 | 1 500 à 1 800 |
| Infecté équipé | 12 300 à 17 500 | 1 900 à 2 500 |
| Joueur et rival | 23 800 | 2 700 |

Le fichier autonome passe de 20,09 à **22,04 Mo**, soit 9,67 Mo compressé. C’est le prix des corps et des peaux. Le budget de `npm run weight` a été relevé volontairement.

Banc de jeu, 200 parties de robots en Survie classique, mêmes graines :

| Plan | Survie 0.20 | Survie 0.21 | Gain à la sortie 0.21 |
| --- | --- | --- | --- |
| Quai Nord | 100 % | 100 % | 50 CR |
| Piste O | 75 % | 65 % | 368 CR |
| Piste E | 80 % | 72,5 % | 364 CR |
| Piste N | 70 % | 85 % | 362 CR |
| Les trois | 62,5 % | 67,5 % | 521 CR |

Avec 40 parties par ligne, un écart de 10 points reste dans le bruit de mesure.

L’essai des dispositions a aussi écarté un emplacement : un tableau électrique y captait la touche **E** avant la caisse. Un test interdit maintenant tout tableau ou vanne à moins de 3,5 m d’une cache.

## Origine des corps

Maillages, peaux, cheveux et vêtements viennent de **MakeHuman**, sous licence CC0 1.0. Aucune capture de mouvement n’est reprise. Les crédits sont dans `src/art/humans-credit.txt` et consultables en jeu. Logos et signatures ont été retirés.

`scripts/humans-atlas.py` compose la texture et `scripts/bake-humans.mjs` forme, habille, recale sur le squelette du jeu et simplifie les corps. Les deux lisent le dossier `assets` du paquet npm `ara3d-data` 1.4.0, à placer hors du dépôt. Le jeu ne télécharge rien.

```sh
python3 scripts/humans-atlas.py /chemin/vers/assets src/art/humans.webp
node scripts/bake-humans.mjs /chemin/vers/assets
```

## Reproduire

```sh
npm test
npm run balance -- 200
npm run build && npm run weight
```

`tests/humans.test.mjs` contrôle les corps, `tests/facade.test.mjs` les façades, `tests/rhythm.test.mjs` le rythme et la partition, `tests/round-flight.test.mjs` les balles à 10, 50 et 150 m, `tests/port-routes.test.mjs` les 27 emplacements.

## Limites

- Aucune mesure sur carte graphique physique. Le nombre de triangles monte encore de 12 à 13 % sur les vues mesurées.
- Les personnages sont crédibles, pas photoréalistes. Huit corps et cinq visages se répètent dans une foule.
- Les visages ont peu de gestes : paupières, sourcils, pommettes et mâchoire. Ils ne parlent pas.
- Les rivaux tirent encore avec un impact immédiat. Une balle n’a ni chute ni perte d’énergie.
- La plus longue portée du catalogue est de 95 m. L’essai à 150 m utilise une arme de test.
- Le rythme de l’Escouade est testé sur le serveur du jeu, pas avec de vrais joueurs à distance.
- Les nappes sonores ont été contrôlées par leurs réglages et leurs enchaînements, pas à l’oreille.
- Les durées de partie et la difficulté restent à observer avec des débutants.
