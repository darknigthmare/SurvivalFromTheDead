# Massilia 0.20 · La rue réagit

[Bible](GAME_BIBLE.md) · [Guide des parcours](GUIDE_PARCOURS.md) · [Feuille de route](ROADMAP.md)

## À essayer

Lancez une **Survie classique** en solo. Ouvrez la carte avec **M** : neuf triangles marqués **O**, **E** et **N** montrent les caches des trois pistes. Sur place, cherchez un jalon avec un fanion et un feu coloré. Regardez le récepteur avant chaque cache. Il donne la valeur du sac, la prime de sortie et la menace.

## Ce qui change

| Sujet | Avant | Maintenant |
| --- | --- | --- |
| Vagues (classique solo) | Intervalle fixe, de plus en plus court | Montée, poussée et accalmie selon ce que vit le joueur |
| Port | Sorties toutes payées 50 CR | Trois pistes, neuf caches, jusqu’à 90 CR de prime à la bonne sortie |
| Rivaux | Éliminés sans le joueur en 58 à 81 s | Ils tiennent environ 2 min 30 à 4 min. Un joueur réel qui attend est submergé avant. |
| Récepteur | Éliminations et crédits | Sac, prime et menace |
| Décor | Arêtes vives, cylindres à 8 côtés | Arêtes chanfreinées, cylindres à 18 côtés, carrosseries, vitres, pare-chocs et palmiers courbes |
| Personnages et armes | Facettes visibles | Lumière continue, membres, casques, canons et boîtiers d’arme plus ronds |
| Netteté en qualité Auto | Plafond à 1 pixel par point | Jusqu’à 1,5 sur un écran dense, si la fluidité le permet |

La victoire passive des rivaux existait déjà en 0.19. Le banc d’essai l’a révélée : sur huit graines, un joueur immobile et invulnérable gagnait à chaque fois.

## Mesures

Vues fixes à 1000 × 562, qualité Haute, rendu logiciel, ombres comprises :

| Vue | Triangles 0.19 | Triangles 0.20 | Appels 0.19 | Appels 0.20 |
| --- | --- | --- | --- | --- |
| Rue et voiture | 0,66 M | 1,40 M | 343 | 471 |
| Palmiers | 0,65 M | 1,39 M | 326 | 450 |
| Cinq infectés | 0,79 M | 1,51 M | 356 | 483 |
| Soute | 0,69 M | 1,31 M | 209 | 243 |

Le profil **Basse** garde les volumes simples du décor. Les personnages et les armes sont affinés dans tous les profils : 11 000 à 13 000 triangles de près contre 9 600 à 11 000, et 2 100 à 3 400 au loin contre 1 600 à 2 700. Le fusil passe de 21 300 à 27 300. Le fichier autonome passe de 20,08 à 20,09 Mo.

Les résultats du banc de jeu sont dans la [bible](GAME_BIBLE.md#10-équilibrer-par-la-mesure).

## Reproduire

```sh
npm test
npm run balance -- 200
npm run build && npm run weight
```

`tests/smoothing.test.mjs` contrôle les volumes, `tests/rhythm.test.mjs` le rythme, `tests/port-routes.test.mjs` les pistes et les primes.

Le placement des pistes suit le guide [Level Design Master](https://github.com/darknigthmare/Skills-LevelDesignMaster/tree/027a64122f07f68fec7fc7a672990c8b4e0202de).

## Limites

- Le nombre de triangles double à peu près en qualité Haute et les appels de dessin augmentent de 16 à 38 %. L’effet sur la fluidité n’a pas été mesuré sur une carte graphique physique.
- Les façades, le mobilier et les textures gardent une construction simple. Le décor est plus doux, il n’est pas photoréaliste.
- Les robots ne remplacent pas des joueurs. Les durées de partie restent à observer.
- Le mode Escouade et les autres modes solo gardent leurs vagues habituelles.
- Les jalons n’ont pas de collision.
