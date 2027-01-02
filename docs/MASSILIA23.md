# Massilia 0.23 · Un râtelier complet

[Bible](GAME_BIBLE.md) · [Armurerie](ARMES.md) · [Feuille de route](ROADMAP.md)

## À essayer

1. Ouvrez **Armurerie**, puis l’onglet **Revolvers**. Tirez au stand et rechargez : le barillet sort.
2. En **Survie extrême**, prenez une arbalète. Le tir ne fait presque aucun bruit, mais le carreau est lent.
3. Choisissez le **couteau de combat** et approchez un infecté de dos avec **F**.
4. Lancez une **balise** avec **3**, puis prenez une autre rue pendant que la horde s’y rend.

## Ce qui change

| Sujet | Avant | Maintenant |
| --- | --- | --- |
| Armes à feu et à corde | 24, huit familles | **36, douze familles** : revolvers, leviers, doubles canons et arbalètes en plus |
| Corps à corps | Coup de crosse | Coup de crosse et **neuf armes blanches** |
| Grenades | Aucune | **Cinq** : à fragmentation, incendiaire, fumigène, aveuglante, balise sonore |
| Équipement des combattants | Radio et sangles décalées devant le torse | Plaquées au gilet |

## Armes blanches

| Arme | Dégâts | Allonge | Geste | Cibles | Rôle |
| --- | --- | --- | --- | --- | --- |
| Coup de crosse | 55 | 2,5 m | 0,56 s | 1 | Immédiat, sans effort |
| Couteau | 42 | 2,05 m | 0,36 s | 1 | × 2,5 sur une cible endormie ou de dos |
| Machette | 58 | 2,45 m | 0,54 s | 2 | Polyvalente |
| Batte | 52 | 2,65 m | 0,60 s | 2 | Repousse |
| Marteau | 64 | 2,1 m | 0,50 s | 1 | Fait chanceler |
| Pied-de-biche | 50 | 2,5 m | 0,58 s | 1 | Ouvre les cloisons |
| Hachette | 72 | 2,2 m | 0,62 s | 1 | Dégâts rapides |
| Hache de pompier | 105 | 2,75 m | 0,96 s | 2 | Lourde, à deux mains |
| Masse | 130 | 2,6 m | 1,20 s | 2 | Démolit, mais s’entend |
| Sabre | 66 | 2,95 m | 0,66 s | 3 | Allonge |

Chaque corps traversé retire 25 % aux dégâts. Sans endurance, le geste dure 45 % de plus.

## Grenades

Deux au départ, trois au plus. Aucune en Survie extrême, en Ground Zero et en mode infecté. Certaines caisses de munitions en rendent une du même type. Le lancer est refusé dans l’avion.

| Engin | Déclenchement | Effet |
| --- | --- | --- |
| Fragmentation | 2,6 s | 210 au centre, rien à 8,5 m ; les murs protègent |
| Incendiaire | Au choc | Jusqu’à cinq foyers de 13 s, raccourcis par la pluie |
| Fumigène | 1,5 s | Coupe la vue pendant 15 s, sans dégât |
| Aveuglante | 1,6 s | Étourdit jusqu’à 4,6 s, aveugle aussi les joueurs |
| Balise | Une fois posée | Attire la horde 12 s, à 32 m |

Le fumigène ne blesse personne et la balise déplace de vrais corps : les hordes restent la seule menace qui avance.

## Origine des modèles

Toutes les armes sont des créations originales calculées par le code. Aucun fichier, image ou plan extérieur n’est utilisé, et les noms sont inventés.

## Mesures

- Fichier autonome : 24,19 Mo, soit 11,18 Mo compressé, pour un budget de 24,40 et 11,25.
- 200 parties de robots au fusil, résultats **identiques à la 0.22** : quai 100 %, piste O 65 %, E 72,5 %, N 85 %, les trois 67,5 %.
- Les robots n’emploient ni les nouvelles armes ni les grenades : leur équilibrage propre n’est **pas mesuré**.

## Reproduire

```sh
npm test
node --test tests/rack23.test.mjs tests/blades23.test.mjs tests/throwables23.test.mjs
npm run balance -- 200
npm run build && npm run weight
```

## Limites

- Les nouveaux sons sont fabriqués par le code et n’ont pas été jugés à l’écoute.
- Un seul type de grenade à la fois. Pas de commande à la manette.
- La fumée n’arrête ni une horde d’extraction déjà en marche, ni un infecté qui entend un bruit.
- Fumée, feux et grenades en vol disparaissent en changeant de lieu.
- Les foyers ne créditent pas d’élimination.
- Les leviers gardent une poignée pistolet, pour que la prise de main reste juste.
- Les gestes sont animés par le code, pas capturés sur un acteur.
- Aucune mesure sur carte graphique physique, ni essai avec de vrais joueurs.

Massilia est un **prototype jouable**, pas un jeu AAA terminé.
