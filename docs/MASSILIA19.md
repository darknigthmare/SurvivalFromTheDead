# Massilia 0.19 · Du vol au port Hercule

## Première sortie

Choisissez le vol cargo avec le film d’ouverture et les animations activées. Pendant les 2,42 dernières secondes de la séquence, la caméra rejoint la position et l’orientation du regard. L’arme remonte dans la dernière seconde. Le récepteur se lève une fois les commandes reprises. Si vous passez le film, le jeu rend les commandes pendant le bref fondu. Le profil Express garde son départ direct.

Sur **Terre 1:1**, choisissez **New York** au crépuscule. **M** montre les tableaux électriques. Le chiffre permet de reconnaître le circuit et la couleur donne son état. Rejoignez un repère orange, regardez le levier au pied du mât, puis appuyez sur **E**. La rangée s’allume et le bruit attire les infectés proches. Tirez sur une tête de lampadaire, puis coupez et rétablissez le courant. La lampe endommagée reste éteinte. Les enseignes ont leur propre alimentation.

Tirez sur le corps d’une borne rouge. Tant que la conduite est alimentée, un jet monte puis retombe. Approchez de la borne et utilisez **E** pour fermer la vanne du secteur. La réouverture remet les fuites sous pression. Le jet dure 24 secondes dont trois à pression décroissante. Une conduite isolée reste sèche même après un second tir.

Une voiture réagit à l’endroit touché. Essayez un pneu, puis une vitre latérale et enfin la carrosserie. Les roues perdent leur pression indépendamment. Au volant, le freinage et la direction dépendent de leur état. Les voitures en stationnement restent immobiles. Le coffre devient inaccessible pendant un incendie et le butin est perdu si la voiture explose. Une fuite grave en présence de carburant peut déclencher un feu. Éloignez-vous pendant les **5,2 secondes** qui précèdent l’explosion. Un jet actif à moins de 4,4 m du centre du véhicule peut éteindre le feu. Un mur ou un angle de rue peut abriter du souffle.

Les empreintes correspondent au pied qui touche effectivement le sol. Suivez un passant ou un infecté depuis la pluie jusqu’à l’arrière-boutique. Le son des pas change au seuil et la boue s’atténue séparément sous chaque pied. Les traces restent au plus 45 secondes sous abri. Les flaques et les traces sont locales à la vue. La pluie nocturne sur Terre est une variation d’ambiance simulée.

## Corps et soins

Les [restes et la réanimation](CORPS19.md) modifient la conduite d’un combat. Un adversaire humain tombé peut se relever si sa tête est intacte. La transformation conserve ses blessures. Les joueurs secourables et les civils évacués suivent leurs propres règles. Le réglage **Démembrements et projections de sang** permet de masquer les effets graphiques.

[Gestes et transferts](SOINS19.md) décrit les commandes par défaut. **H** choisit le geste adapté à la blessure, **R** change le côté à soigner, **4** utilise un antalgique, **J** injecte le NEX-13 et **N** aide un coéquipier. Les gestes sont des animations du jeu.

## Points 4 à 8 de la feuille de route 0.18

| Point | Épreuve jouable | Contrôle reproductible |
| --- | --- | --- |
| 4 · Alimentation | Couper un circuit, isoler la conduite et constater qu’une ampoule cassée reste noire. | `tests/urban19.test.mjs` vérifie aussi la reprise à Utrecht et les états transmis à quatre destinataires. |
| 5 · Relais | Dans [Manhattan en équipe](COURSIERS19.md), suivre une sacoche qui traverse une réserve, la retirer puis rejoindre son poste. | `tests/manhattan-couriers.test.mjs` simule retraits concurrents, déconnexion, relève et remise unique. |
| 6 · Aster 07 | Transporter deux blessés distincts entre la soute, les ambulances, la vedette et Saint-Roch. | `tests/aster19.test.mjs` intervertit les places et vérifie l’identité, les blessures et les sacs. |
| 7 · Port Hercule | Choisir [Monaco](HORIZONS19.md) en solo ou par vote, activer deux relais et rejoindre le quai X. | `tests/monaco19.test.mjs` fait franchir l’ancienne bordure à quatre joueurs et huit infectés puis contrôle la relève. |
| 8 · Pluie | Marcher près des gouttières, entrer dans un commerce, comparer le son et les marques laissées au sol. | `tests/urban19.test.mjs` contrôle le transfert de boue et la protection du toit. Les variations de reflets restent à vérifier sur matériel physique. |

Le placement des repères suit le parcours entrée, décision, action et sortie du guide [Level Design Master](https://github.com/darknigthmare/Skills-LevelDesignMaster/tree/027a64122f07f68fec7fc7a672990c8b4e0202de). Les tableaux sont rattachés aux mâts, les bornes évitent les accès aux boutiques et les deux entrées des réserves offrent une route pour quitter la rue après avoir fait du bruit. Le poste de remise du pli et le quai d’extraction restent des destinations distinctes.

## Reproduire les essais

Avec Node.js 22.12 ou plus récent et les dépendances installées, exécutez ces commandes à la racine. Les contrôles de rendu utilisent Chromium. Les captures WebGL positionnent la caméra dans des scènes préparées. Les tests de simulation vérifient séparément les tirs, les dégâts et les règles de jeu.

```sh
node --test --test-concurrency=3
npm run build
npm run build:coop
npm run build:bench
SHOT_DIR=/tmp/massilia19 npm run smoke:urban -- --software --high
npm run smoke:healing -- --software
npm run smoke:remains -- --software
COOP_PACKAGE=dist-coop npm run smoke:operations
COOP_PACKAGE=dist-coop npm run smoke:relay
COOP_PACKAGE=dist-coop npm run smoke:standby
```

## Limites de cette version

- Les [horizons](HORIZONS19.md) prolongent visuellement les secteurs. Le terrain praticable couvre les zones chargées. Le globe ne simule pas chaque rue de la planète.
- L’équipement des rues concerne les lampadaires et les bornes installés à Massilia et sur Terre. Les quatre villes disposent de 258 véhicules stationnés au total. Certaines voitures de décor des autres modes restent statiques. Les dégâts utilisent des volumes simplifiés, le jet et les éclats sont procéduraux.
- La sauvegarde en cours de trajet concerne Utrecht. La relève d’hôte concerne l’escouade. Une nouvelle sortie démarre avec des circuits et des véhicules intacts.
- La [bible](GUIDE_PARCOURS.md) conserve les chantiers ouverts. Le multijoueur distant permanent et les performances sur plusieurs cartes graphiques physiques restent à qualifier. Le site Vercel héberge le solo, l’[escouade](HEBERGEMENT.md) utilise le serveur Node fourni.
