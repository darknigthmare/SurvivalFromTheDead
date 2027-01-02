# Massilia 0.9 — personnages, secours et tirs

## Mouvement humain et adaptation au jeu

Deux extraits de mouvement d’acteur du dépôt [Animated Drawings de Meta, FAIR 1](https://github.com/facebookresearch/AnimatedDrawings/tree/b859684857519c7424da51a0b0862fbd1fd258f4/examples/bvh/fair1) sont adaptés au squelette de Massilia. La [notice MIT et la provenance](../src/art/fair-motion.txt) sont intégrées à la distribution par Vite. Les fichiers BVH complets ne sont ni téléchargés par le navigateur ni inclus dans la partie.

| Source | Extrait en secondes | Usage dans le jeu |
| --- | --- | --- |
| `zombie.bvh` | 4,60 à 10,80 et raccord depuis 3,70 | Quatre foulées, huit appuis, balancement du torse, inclinaison de la nuque, épaules et coudes |
| `jumping.bvh` | 2,40 à 2,86 | Saut du combattant, inclinaison du buste et de la tête, déplacement des chevilles et orientation des pieds |

Le script replace les articulations dans le repère du bassin, convertit les axes et élimine le déplacement global. Pour la marche, il repère les contacts alternés au sol, répartit seize échantillons entre deux appuis et raccorde la dernière demi-foulée à la première. Les courbes utilisent dix canaux quantifiés en milliradians ou millimètres et occupent 3 060 octets en mémoire, hors code et petits tampons individuels.

La cadence dépend de la vitesse de déplacement. Le marcheur et le dormeur réveillé reprennent jusqu’à 81 % de la pose enregistrée pour le haut du corps. Le poids descend à 48 % pour la brute et à 35 % pour le blindé et le hurleur. Il diminue pendant les attaques, les réactions aux coups et le sommeil. Les jambes gardent leurs contraintes d’appui au sol. Les autres espèces conservent leurs cycles procéduraux.

Pour le saut, la vitesse verticale situe le combattant dans la séquence. Les pieds passent derrière le bassin à la montée et devant à la réception. La hauteur du saut est locale à l’étage ou à la pente. La trajectoire reste simulée et les prises de l’arme restent contraintes. Les franchissements, la moto, la réanimation, le transport et les chutes gardent leurs solveurs dédiés.

Les deux extraits ne couvrent ni la capture faciale ni les autres actions. Les visages utilisent la géométrie des paupières, les mouvements de regard et les matériaux du jeu. Les nouvelles mèches possèdent une longueur irrégulière par fibre. Les détails fins s’atténuent à distance. Le combattant proche porte maintenant le modèle et les accessoires de [l’atelier](ARMES.md). Le tableau 0.8 ci-dessous décrit le corps avec son arme générique, avant ajout de l’ensemble d’atelier.

### Reproduire les courbes

Avec les dépendances du projet installées, placer les deux fichiers de la révision indiquée dans un dossier externe puis exécuter les commandes suivantes depuis la racine.

```sh
node scripts/bake-capture.mjs /chemin/vers/fair1 > /tmp/massilia-mocap.mjs
cmp /tmp/massilia-mocap.mjs src/models-mocap.mjs
node --test tests/models-capture.test.mjs tests/models.test.mjs
```

Les identifiants Git des fichiers sources sont `9a0ffe8d4f9d2af642b293cd99fb62534d5d6a5a` pour la marche et `6251ae2e0cd9b15dff6f94b8a0d5146d8d1e116e` pour le saut. Les tests comparent les poses à 10, 24 et 60 mises à jour par seconde, le raccord de marche, les phases du saut et l’immobilité au palier.

## Visages et matières en 0.8

Le maillage proche concentre davantage de sommets autour du nez, des pommettes et des orbites. Dans `models-optics.mjs`, chaque iris comporte une pupille, des fibres radiales, un anneau périphérique et deux reflets. La teinte change entre les infectés et les passagers. Le regard varie avec le temps et l’identité. Le clignement des paupières réduit aussi la partie visible de l’iris. À distance, la version légère conserve les yeux peints dans l’atlas.

La peau utilise une seconde échelle de détail pour les pores, les écarts de teinte et la rugosité. Le nez, les lèvres et les paupières ont des réponses différentes à la lumière. Les coiffures combinent des mèches courbes, des pointes irrégulières et des fibres calculées à la surface. Les fibres fines s’atténuent à distance pour limiter le scintillement. Les verres des lunettes des combattants reprennent un reflet rasant.

Les gants, les poignets et le métal de l’arme en vue subjective utilisent le relief du matériau à deux échelles. Des coutures, des nervures et des détails du bracelet complètent la géométrie des mains. Les effets optiques de proximité partagent les textures de finition existantes. Ils ne nécessitent aucune passe transparente par œil.

## Passagers et blessés

Le rôle `passenger` possède quatre variantes, des vêtements moins usés et un gilet de sauvetage orange avec boucles, sangle et tirette. Dans [les deux nouveaux avions](VOL.md), `seated` passe de 1 à 0 lors de la libération. Le passager assis replie les jambes avec le solveur des genoux. Sur un lit, `litter` active la pose allongée, le redressement du torse, la flexion des jambes puis la mise en appui. Les yeux, la respiration et la rotation de tête restent animés pendant la transition.

Les passagers restent distincts des cibles de combat. Lors d’une contamination, le moteur remplace une personne encore attachée par un infecté dans l’allée. Les chutes des infectés utilisent les volumes de collision propres à chaque appareil.

## Budget des maillages en 0.8

| Corps complet | Triangles proches | Triangles éloignés |
| --- | ---: | ---: |
| Passager ou blessé | 10 582 à 10 866 | 1 762 |
| Survivant ou rival | 9 728 | 2 832 |
| Marcheur | 10 536 à 10 904 | 1 638 |
| Coureur | 10 820 | 1 638 |
| Brute | 9 874 | 2 458 |
| Blindé | 10 666 | 2 826 |
| Hurleur | 10 828 | 2 066 |
| Dormeur | 10 578 | 1 858 |
| Grimpeur | 10 078 | 2 146 |
| Nocturne | 9 484 | 1 908 |

Les valeurs proviennent des index de triangles des deux maillages avant blessure. Un test local a animé 40 acteurs sur 160 pas avec alternance de distance, vérification des sommets et contrôle de l’unicité du niveau visible. Ce test vérifie les poses sur processeur. Il ne mesure pas la fréquence d’affichage WebGL. Les portraits de contrôle ont été cadrés sous un éclairage de studio. Les vues des passagers et des blessés proviennent du client de jeu.

## Historique 0.7 — secours et tirs

## Dans la partie

- Au port, maintenez la visée pour tirer à travers une surface légère. Le FA-47 peut encore blesser une cible derrière une tôle. Le Vesper 9 perd davantage de puissance. Chaque plomb du Bastion 12 suit sa propre trajectoire.
- Un tir sans viser frappe le premier obstacle et l’endommage. Une vitre brisée laisse ensuite passer les tirs suivants, y compris les autres plombs d’une même cartouche.
- Un infecté qui perd un avant-bras frappe moins fort. Une atteinte grave sous le genou ralentit sa poursuite et interrompt sa charge. Les tirs passent dans les zones dégagées.
- En coop, **K** près d’un équipier à terre permet de le porter. Un deuxième sauveteur peut presser **K** pour déployer le brancard. Le premier guide le déplacement. Une fois le blessé déposé, appuyez une fois sur **E** et restez près de lui deux secondes pour le relever. Les touches indiquées sont celles du profil par défaut.

## Silhouettes et matières

Les maillages originaux sont générés en JavaScript avec Three.js. Les doigts des infectés se courbent en plusieurs segments. Les marcheurs, les coureurs et les dormeurs portent une surchemise ouverte sur le vêtement intérieur. Le bord inférieur varie avec la coupe. Les revers, le col, les rabats et les boutons se détachent du torse. Les humains ont un col de protection, des sangles repliées, des boucles d’épaule, un micro déporté avec câble et des fixations de casque.

`models-finish.mjs` produit une texture déterministe de 576 × 576 pixels calée sur les neuf cases de l’atlas couleur existant. Le canal rouge décrit le microrelief, le vert la rugosité et le bleu la réponse métallique. Pores, sergé, trame du nylon, coutures et usure des pièces métalliques ont des profils distincts. La foule partage la texture et ses niveaux de réduction. Les traces d’impact suivent les coordonnées de repos du corps et restent propres à chaque personnage.

Le modèle proche utilise un matériau PBR. À partir de 16 mètres, le modèle allégé reprend le même squelette et un matériau Phong. Une hystérésis de 14 % évite les bascules répétées près de la limite. Un seul corps est dessiné par personnage et par passe. Les ombres, le brancard et les fragments temporaires ont leurs propres passes ou objets.

| Maillage complet | Triangles proches | Triangles éloignés |
| --- | ---: | ---: |
| Survivant ou rival | 9 728 | 2 832 |
| Marcheur selon la tenue | 10 558 à 10 912 | 1 638 |
| Coureur | 10 828 | 1 638 |
| Brute | 9 946 | 2 458 |
| Blindé | 10 738 | 2 826 |
| Hurleur | 10 836 | 2 066 |
| Dormeur | 10 600 | 1 858 |
| Grimpeur | 10 150 | 2 146 |
| Nocturne | 9 556 | 1 908 |

## Portage synchronisé

`team-carry.mjs` décide du portage et du déplacement. Le serveur communique `carryPose`, la position et le cap. `models-carry.mjs` place les mains par cinématique inverse avec une oscillation commune calculée à partir du temps de la partie.

| Pose | Rendu |
| --- | --- |
| `shoulder` | Le sauveteur se penche, soutient le corps et range l’arme. |
| `shouldered` | Le blessé repose en travers des épaules, les jambes fléchies. |
| `front`, `rear` | Les porteurs se tiennent à 1,15 m du centre et saisissent les poignées latérales. |
| `stretcher` | Le blessé s’allonge sur la toile. Les tubes, les sangles et l’appui-tête forment un seul maillage. |

Le modèle du brancard apparaît à la première prise à deux. Sa géométrie est partagée. Le dépôt restitue la pose normale, le sac et l’arme. Les rôles sont exclusifs avec la conduite et l’escalade.

## Traversée des matériaux

`traceShot` recherche le premier contact sans modifier l’état de la partie. Lors d’un tir réel, `combat-ballistics.mjs` résout de nouveau la trajectoire après chaque surface franchie, au maximum deux fois. Chaque obstacle reçoit les dégâts disponibles avant la traversée. Seule la trajectoire en cours ignore les panneaux traversés encore debout. Les collisions, le cheminement et les lignes de vue continuent de les prendre en compte.

| Surface | Résistance | Projection minimale sur la normale |
| --- | ---: | ---: |
| Vitre | 0,13 | 0,21 |
| Banc | 0,24 | 0,38 |
| Étal | 0,31 | 0,39 |
| Rideau de tôle | 0,49 | 0,47 |
| Barricade | 0,67 | 0,58 |

Ces coefficients servent à l’équilibrage. La puissance commence à 1. Le coût d’une traversée vaut la résistance multipliée par `1 + distance × 0,0054`, divisée par la projection sur la normale et par la capacité de l’arme. Celle-ci vaut 1 pour le FA-47, 0,465 pour le Vesper 9 et 0,205 par plomb pour le Bastion 12. Une projection insuffisante ou une puissance restante inférieure à 0,115 arrête le tir. Murs fixes, véhicules, fûts et troisième panneau interrompent également la trajectoire. Les rayons sont instantanés et les volumes de collision simplifiés.

## Impacts et blessures des infectés

Après absorption par l’armure, chaque impact de projectile d’un joueur transmet une impulsion au corps. Le torse réagit dans son repère local. La simulation amortit la poussée et la soumet aux collisions du déplacement. À la mort, les contraintes de la chute articulée et le calcul du contact au sol écartent les segments perdus. Les contacts utilisent les obstacles voisins du port, les parois du quai ou de la rame en M2 et les objets de l’étage courant dans les Hautes-Terres.

Seuls les infectés peuvent perdre un membre. Chaque avant-bras et chaque bas de jambe accumule séparément les dégâts localisés d’au moins 6 points. Le seuil vaut 32 points, ou 64 pour une brute. Un tir à la tête ne provoque la séparation que s’il est fatal et inflige au moins 50 points.

| Masque `lost` | Côté dans le repère du corps | Effet |
| --- | --- | --- |
| 1 et 2 | Avant-bras en X négatif et positif | Dégâts de mêlée multipliés par 0,60 par perte, avec arrondi et plancher à 2. |
| 4 et 8 | Jambes en X négatif et positif | Allure multipliée par 0,64 par perte, en plus de la boiterie. Le pied restant reprend l’appui. Après deux pertes, la cible descend sur les genoux. |
| 16 | Tête | Mort et chute articulée. |

Le serveur conserve les compteurs par membre et transmet le masque cumulé, la dernière séparation `sever`, son instant `severAt` et la direction de l’impact. Les deux maillages partagent leurs attributs d’origine. Un index de triangles propre à chaque combinaison de pertes est créé à la demande puis réutilisé. Un second marcheur portant la même tenue reste intact.

Le client proche peut afficher un fragment si la dernière séparation date de moins de 0,45 s. Il suit une trajectoire avec pesanteur, rotation, rebond et arrêt, pendant au plus 2,12 s. Cet effet local reste sans influence sur les collisions des joueurs, le butin ou le décompte des morts. Un client qui rejoint tard retrouve les pertes de membres sans rejouer les projections anciennes.

## Vérification

```sh
node --test tests/ballistics.test.mjs tests/models*.test.mjs tests/team-rescue.test.mjs
```

Les tests couvrent notamment les tirs à plusieurs couches, le véhicule derrière la tôle, la réduction des dégâts après protection, le passage par une zone dégagée, l’état reçu par deux clients, la séparation des maillages, les appuis après chute et l’alignement des poignées. Les vérifications visuelles utilisent des positions de départ contrôlées dans le client WebGL, avec un tir simulé au port et une équipe de quatre dont un observateur.

## Corps humains en 0.21

Les volumes modelés décrits plus haut sont remplacés par huit corps MakeHuman (CC0), habillés et recalés sur le même squelette. Les courbes de mouvement, les contraintes d’appui, les blessures et les niveaux de détail sont conservés. `models-human.mjs` découpe gilets, plaques et sangles dans la surface du corps. [Origine, mesures et limites](MASSILIA21.md).

## Silhouettes et ombres en 0.22

Treize silhouettes remplacent les huit premières. Les tenues sont teintées par personne, le sang et le teint suivent des taches irrégulières. Près du joueur, l’ombre vient du corps simple, qui partage le squelette et les blessures du corps détaillé. Il n’est jamais dessiné à l’écran. [Mesures et limites](MASSILIA22.md).
