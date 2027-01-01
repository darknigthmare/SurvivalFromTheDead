# Last Republic · Le faubourg des Deux-Heures

Paris, rive gauche. Deux messages radio portent la même immatriculation. Trois minutes les séparent. Jules veut savoir lequel vient de la piste. Le joueur peut rapporter une bande et s’échapper, ou s’attarder dans le quartier pour recouper les deux enregistrements.

## Partir et revenir

1. Choisissez Paris en solo ou votez pour **Paris · Last Republic** dans l’expédition en escouade. Cargo, vol civil et aide humanitaire desservent le quartier. Le saut libre et la descente rapide utilisent tous deux le terrain parisien.
2. Repérez la grande horloge verte **J** sur le parvis. Prenez le récepteur de Jules avec la commande d’interaction. Consultez la carte avec **M**.
3. Choisissez votre fréquence. **O** donne l’enregistrement de 06 h 14 sur le boulevard. Le poste déclenche une alarme et vous expose pendant cinq secondes. À l’est, rétablissez le courant au disjoncteur **D** avant de rejoindre la verrière **E**. La bande de 06 h 17 demande deux secondes et demie sans alarme.
4. Appuyez une fois pour commencer une copie. Vous pouvez tirer et bouger dans un rayon de 2,8 m du poste. Si vous sortez ou perdez le contact visuel, recommencez au même poste. La première fréquence ajoute 120 CR au butin de la partie. La seconde porte le total des deux enregistrements à 340 CR.
5. Appelez la vedette au **pont des Cendres B**. Tenez huit secondes dans le cercle de 4,55 m. Un repli hors de la zone annule l’appel et permet de le relancer. Embarquez pour conserver votre butin.

## Le choix des galeries

Le palais central coupe le tir direct entre le parvis et les quais. À l’ouest, le boulevard offre des vues lointaines entre les barricades. À l’est, les angles de la galerie vitrée cachent les contacts jusqu’aux dernières traversées. La tour de la rive opposée et le pont indiquent le nord.

Trois accès fonctionnent dans les deux sens, même avant d’avoir trouvé le récepteur. **U1** rejoint Concorde côté boulevard, **U2** le passage de la verrière et **U3** le quai, à quatorze mètres de la vedette. Le disjoncteur de secours souterrain alimente le même circuit que celui de la rue. Un joueur arrivé devant le poste E sans courant peut descendre par U2, réarmer le circuit et remonter au même endroit.

Deux infectés alertés à moins de neuf mètres de la trappe peuvent suivre le joueur. Le premier arrive après 1,4 s, le second après 1,88 s si les deux le suivent ensemble. Ils conservent leurs blessures. Le retour par le même accès demande 1,15 s. Le changement de niveau conserve notamment les caisses déjà fouillées et les survivants de chaque étage.

**L**, le standard de Last Horizon dans la branche nord-est, accepte le récepteur de Jules. Il faut trois secondes d’écoute pour comprendre d’où appelait le second pilote. Cette écoute évite le blindé et la hurleuse supplémentaires du double enregistrement. La vedette attire toujours jusqu’à cinq infectés. L’alarme du boulevard peut en appeler quatre autres. Chaque groupe arrive au plus une fois, sous réserve d’espace et de la limite d’acteurs.

## Les deux rives

Après la première bande, choisissez entre l’extraction B et la traversée. **P** ouvre sur le pont des Cendres à l’ouest. **S** mène à la passerelle à l’est. Dans les deux sens, un groupe se présente à la même porte. La traversée reste jouable à pied. La barge, les bus et les véhicules brisent les lignes de vue. L’eau bloque le déplacement.

La vanne ouest ferme le pont 21 secondes après la première entrée dans le secteur si le passage est libre. L’écoute à **L** avant la fermeture protège la ligne. Le volet ne s’abat pas sur un corps. La passerelle est reste disponible et les deux portes sud permettent de revenir au quai d’origine. Une porte déjà fermée reste condamnée après un changement de scène.

Sur la rive droite, activez **R** pour 320 crédits de butin à partager. Soit vous repartez vers B, soit vous appelez la vedette nord **N**. Rassemblez les survivants et tenez huit secondes. Un retardataire remet le temps à zéro. Changer de rive ou de galerie conserve les blessures, les objets fouillés et les poursuites en attente. Un équipier peut tenir le signal pendant qu’un autre récupère des réserves.

Les parcours au nord de `tests/seine.test.mjs` durent 109,08 s pour 551,9 m et 143,65 s pour 735,7 m, sans combat. Le contrôle à quatre couvre la reprise du serveur pendant l’enregistrement puis après la fermeture, ainsi que l’attente du dernier joueur. Un autre groupe sécurise la ligne et se replie au sud.

## Parcours vérifiés

Lancer `node --test tests/paris.test.mjs` depuis la racine. Les six itinéraires utilisent les commandes de déplacement et d’interaction à 60 Hz, sans téléportation entre les objectifs de rue. Les mesures commencent à la pose au centre de la zone de saut (0, 69) et finissent à l’embarquement. Les distances horizontales excluent le changement d’étage. La marche sans ennemis isole la géométrie et les délais. L’essai en combat utilise la même graine 113, le sprint, les rechargements et le tir à l’arrêt contre les menaces éveillées à moins de 22 m.

| Itinéraire | Distance à pied | Marche | Combat | Infectés éliminés | Pic visible |
| --- | ---: | ---: | ---: | ---: | ---: |
| J → O → B | 269,7 m | 72,95 s | 57,48 s | 20 | 2 |
| J → D → E → B | 273,4 m | 71,30 s | 57,22 s | 18 | 4 |
| J → O → U1 → U3 → B | 289,2 m | 77,32 s | 61,03 s | 24 | 3 |
| J → O → U1 → D → U2 → E → B | 441,7 m | 113,72 s | 91,95 s | 35 | 4 |
| J → O → U1 → D → L → U2 → E → B | 458,2 m | 120,40 s | 96,63 s | 33 | 4 |
| J → D → E → U2 → U1 → O → B | 493,7 m | 125,28 s | 102,05 s | 36 | 3 |

Le pic estime les contacts visibles à 48 m, avec un rayon de vue depuis 1,60 m, un champ vertical de 66° en 16/9 et un échantillonnage à 10 Hz. Trois silhouettes entrent dans le champ pendant les cinq premières secondes. Les voies directes arrivent à moins d’une seconde d’écart en combat. Le détour par L coûte 4,68 s sur le trajet ouest-est et retire deux renforts. Les tirs du pilote automatique sont assez précis pour éviter toute blessure sur ces six essais. La découverte des accès, la compréhension des panneaux et la difficulté pour un joueur qui découvre le secteur restent à tester avec des joueurs.

## Fabrication et périmètre

Le quartier est fictif. La Seine et les îlots lointains habillent le survol et l’horizon. Les façades fermées, les véhicules immobilisés et les murs du palais servent de limites ou de couvert. Les [patrouilles](PATROUILLES.md) continuent à un pas par seconde dans les secteurs inactifs. La traversée ajoute sept réserves. Le quartier dispose de 22 réserves en surface et de sept en sous-sol. Les colis humanitaires livrés s’y ajoutent.

- `src/paris-layout.mjs` décrit les positions communes aux collisions, à la carte, aux objectifs et aux scènes.
- `src/paris.mjs` gère les deux étages, les poursuivants, la réception et l’extraction.
- `src/paris-map.mjs` dessine la carte de l’étage actif.
- `src/paris-art.mjs`, `src/paris-facades.mjs`, `src/paris-street.mjs` et `src/paris-river.mjs` réalisent l’éclairage, les façades, la signalétique, les galeries et la rive opposée.

L’horloge originale est générée dans Blender. Pour reconstruire `src/art/paris.glb`, utiliser la commande suivante.

```sh
blender -t 2 -b --factory-startup --python-exit-code 1 -P scripts/blender_paris.py
```

Ajouter `-- --source` pour enregistrer aussi le fichier Blender dans le dossier parent du dépôt. Les prises de vue du parvis, du boulevard, du passage, des galeries et de la Seine ont été contrôlées dans le client WebGL sous Chromium en rendu logiciel. Ces contrôles ne mesurent pas les performances sur carte graphique ou téléphone.
