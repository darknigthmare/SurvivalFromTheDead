# Terre 1:1 · Les rues après la tombée du jour

## Un trajet à essayer

Dans **Mode de jeu → Terre 1:1**, cochez **Départ au crépuscule** puis choisissez **New York**. Pour comparer le même carrefour de jour, revenez à la carte et décochez la case. La lumière se règle au départ de la mission.

Repérez les vitrines éclairées au niveau du trottoir. Un passage marqué **STREET EXIT** relie six des douze boutiques accessibles à une autre face du bâtiment. Au fond, un second lot de ravitaillement attend les joueurs. Les infectés peuvent emprunter le même couloir. Entre deux rayons, vérifiez l’issue avant de fouiller.

| Enseigne | Réserve | Risque à surveiller |
| --- | --- | --- |
| FIRST AID | Salle de triage, éclairage froid, lits, paravents et poches de perfusion | Un paravent peut masquer le côté d’un lit. |
| GROCERY | Réserve avec étagères en quinconce et colis sous des plafonniers chauds | Un long axe de tir relie les deux portes. |
| HARDWARE | Atelier avec établi, casiers et sortie latérale | La rue reste masquée derrière le coude. |

Quatre passages traversent le bâtiment et deux tournent à droite. Les six autres commerces conservent une sortie unique. Les réserves, les activités et l’éclairage sont fictifs. L’emprise de chaque bâtiment provient des données projetées de [Terre 1:1](TERRE.md). Les rues et les bâtiments sont crédités aux [contributeurs d’OpenStreetMap](https://www.openstreetmap.org/copyright), sous ODbL 1.0.

## Où tombent les faisceaux

Le moteur parcourt les axes routiers locaux en mètres. Il prend en compte la largeur de la chaussée, cherche un emplacement libre sur l’accotement puis oriente la potence vers la voie. Un mur, un véhicule, une entrée de boutique, un poste de secours ou une chaussée voisine peuvent exclure l’emplacement. À Monaco, le pied du mât suit le relief. Dans la galerie, les luminaires suivent le plafond. À Utrecht, les tabliers mobiles et les passages des relais restent dégagés.

| Zone contrôlée | Mâts calculés | Emplacements de mobilier |
| --- | ---: | ---: |
| West Village | 265 | 263 |
| Großer Stern | 163 | 146 |
| Monte-Carlo | 794 | 386 |
| Utrecht, colonnes chargées autour de l’abscisse 0 | 601 | 580 |

Les comptes portent sur les emplacements du décor de la version 0.18. Avec le [prolongement vers le port Hercule](HORIZONS19.md) en 0.19, le calcul sur l’ensemble de Monaco produit 1 684 mâts et 816 emplacements de mobilier. Ils excluent les appliques, les lampes d’intérieur et les balises. Le décompte d’Utrecht varie avec les colonnes en mémoire. Aucun relevé réel de l’éclairage public ou de l’occupation des logements n’est utilisé.

- Les mâts sont séparés d’au moins 12 m. Les trois hauteurs de 3,26 m, 5,12 m et 6,70 m correspondent aux chemins, rues et grandes voies du jeu.
- Une carte d’éclairement d’un échantillon par mètre dépose les couleurs sur le sol et le bas des façades. Un test de visibilité limite le passage à travers les murs. L’altitude locale limite la projection en pente. Les plafonds ne reçoivent pas la projection du sol.
- En complément de cette carte, le profil Léger réserve une lumière ponctuelle aux sources proches. Le profil détaillé en réserve deux. Le choix dépend de la distance, de la puissance et des obstacles. La couleur d’un poste change après sa récupération.
- Les fenêtres utilisent les dimensions des carreaux de la texture et un choix stable par mur. Les vitrines, les auvents et les seuils ouverts ont des sources différentes. Le sol de chaque réserve conserve un carrelage de 50 cm jusque dans le passage.
- L’asphalte utilise la texture [Asphalt 02 de Rob Tuytel](https://polyhaven.com/a/asphalt_02), sous licence CC0. Les UV sont projetées dans le repère du quartier. En qualité détaillée, la rugosité vient du fichier d’origine. Les normales et l’occlusion sont estimées. [Crédits des fichiers](../src/art/asphalt-credit.txt).
- Des bancs, bornes, bacs, diables chargés et panneaux renversés apparaissent près du joueur. Au-delà des 300 premiers mètres vers l’ouest à Utrecht et en opération Manhattan en équipe, les pigeons s’envolent vers les lampadaires à l’approche du personnage ou au départ d’un tir. Les groupes des centres solo suivent leur propre simulation de quartier. Ces accessoires sont visuels. Les véhicules, les rayons, les cloisons et les passages de secours utilisent les collisions du jeu.

## Validation et limites

L’essai ciblé se lance avec Node.js 22.12 ou plus récent depuis le dossier du jeu.

```sh
node --test tests/earth-lighting.test.mjs
node scripts/neighborhood-smoke.mjs --software
```

Les treize tests ciblés couvrent les quatre implantations, la reconstruction des colonnes, l’éclairage, la libération de la texture, les vitrines, les réserves, le navigateur des infectés et l’envol des pigeons. Le test de passage vérifie les douze seuils, les six traversées dans les deux sens et le balayage d’une civière virtuelle de 2,10 × 0,78 m pendant les deux virages. Le test de navigation déplace un acteur avec les collisions du jeu entre les deux lots de chaque réserve. Le déplacement à deux porteurs en pleine horde reste à éprouver.

Les captures WebGL 2 contrôlent l’aspect en lumière de jour et au crépuscule, dont les trois types de réserve. Le rendu logiciel utilisé pour le contrôle ne mesure pas la fluidité sur une carte graphique de jeu. Les occultations de l’éclairage statique restent approximatives à la limite des murs, autour du mobilier et sur les pentes abruptes. Les ombres des petits accessoires ne sont pas toutes calculées. Le quartier conserve l’heure choisie au lancement.
