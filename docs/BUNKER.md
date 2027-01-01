# Dernière consigne · Douanes

Cette opération jouable en solo ou en [escouade de deux à quatre](OPERATIONS-COOP.md) prolonge le passage au relais de **Signal perdu**. Dans les autres modes, le sas S conserve son rôle d’extraction. Dans **Dernière consigne**, franchir S engage une seconde partie de raid. Le port reste accessible jusqu’à la fin des huit secondes d’ouverture.

## Jouer

1. Sautez du cargo et rejoignez l’épave au nord-ouest sous l’orage. Utilisez l’action **Interagir** sur la boîte noire. Le losange ambre désigne ensuite un relais parmi les trois chapitres du manifeste.
2. Transmettez pendant six secondes à moins de quatre mètres du relais. Rejoignez le sas S des douanes. Après l’appel, restez huit secondes dans un rayon de cinq mètres. Les autres évacuations de surface, le train et le départ depuis les hauteurs ne valident pas cette opération.
3. En bas, ouvrez le plan. Le nord correspond au haut de la carte. Dans le sas, prenez les munitions et les soins si votre sac le permet. Tournez à gauche vers G. Réarmer le groupe déverrouille les deux accès du laboratoire L au nord-est. Le conteneur de transport sous pression identifie le laboratoire.
4. Si vous montez par la galerie ouest, passez par le déversoir Y puis cherchez **P** dans les archives. Le registre vaut 90 CR, ajoute 24 secondes au délai du monte-charge et neutralise la surcharge du couloir nord si vous le prenez à temps.
5. Le **dossier NEX-13** sur la tablette des écrans du laboratoire vaut 155 CR. Sa saisie déclenche les sirènes. Partez au sud vers X ou à l’ouest vers Y. Sans registre, les étais nord lâchent après huit secondes. Si la galerie est déjà obstruée, passez par la quarantaine.
6. **X** ferme 38 secondes après la saisie, ou 62 secondes avec le registre. Il rapporte 70 CR supplémentaires. Le chronomètre continue pendant l’appel. **Y** ne ferme pas. Une preuve récupérée après la condamnation de X conserve sa valeur sans rouvrir l’issue.
7. À l’issue choisie, interagissez puis restez huit secondes à moins de 3,05 m. Un infecté actif dans ce périmètre et en vue de la borne suspend le décompte. Sortir annule l’appel. Un nouvel appel évite de dédoubler les renforts. Les gains sont sécurisés à l’évacuation.

Le sac, l’armure, les munitions, les blessures, l’infection, les modifications de l’arme et le compte de la partie suivent le joueur depuis le cargo. Il peut soigner, sauter, recharger, tirer, frapper et lancer un leurre en sous-sol. Les véhicules et les barricades construites restent au port.

## Plan des salles

| Ouest | Centre | Est |
| --- | --- | --- |
| **P** Archives, registre et rayonnages | **Q** Quarantaine, lits et réserve médicale | **L** Laboratoire, dossier et consoles |
| **Y** Déversoir, sortie de secours | **C** Contrôle, bureau et traversée est-ouest | **R** Stockage, racks et accès au fret |
| **G** Énergie, groupe et réserve de munitions | **S** Sas 03, point d’entrée | **X** Monte-charge et issue à durée limitée |

Les neuf salles mesurent chacune 18 × 16 m et partagent 12 galeries de six mètres de large. Les tronçons horizontaux mesurent 30 m, les verticaux 26 m. L’espace intérieur atteint 114 × 100 m, avec 4,25 m sous plafond. Les pieds de porte, les meubles, les murets et les supports cassables occupent une partie de cette surface. Les directions du viseur et les distances affichées indiquent la cible à vol d’oiseau. En cas d’éboulement, consultez le plan pour trouver le détour.

Quinze infectés gardent le niveau à l’entrée. La mise sous tension en libère deux au laboratoire. La saisie du dossier peut en attirer quatre de plus, puis le premier appel de sortie en attire jusqu’à trois. Un emplacement de renfort occupé, dégagé dans la ligne de vue ou à moins de dix mètres du joueur est écarté. Le plafond de population de la partie reste prioritaire. Douze réserves fixes permettent de refaire le plein.

## Dalles et éboulements

Deux auvents du port et trois travées du bunker sont destructibles dans cette opération. Les deux supports rayés de chaque travée ont chacun 96 points de résistance. Les armes, les coups, les attaques des infectés et les collisions en surface peuvent les rompre. La première rupture incline le tablier. Après la seconde, une sirène et le viseur préviennent de la chute. Les réglages de mouvement et de flash limitent le tremblement et les éclats de lumière.

La chute commence après 2,45 s et dure 0,72 s avec accélération. Sous le tablier, l’impact vaut 74 points avant protection pour le joueur et 255 pour un infecté. Un véhicule touché est enseveli. Sa protection s’applique une dernière fois au conducteur. Les survivants et les réserves sont dégagés vers une cellule accessible. Les débris bloquent la marche, les tirs et la vue jusqu’à 2,55 m, même après avoir vidé un chargeur dessus.

Les trois travées intérieures peuvent céder dans la même partie. De G vers L, le trajet par S, C et Q reste libre. Depuis Q, on peut rejoindre X par C et S ou Y par P. Ces ruptures concernent les cinq ouvrages décrits. Les autres bâtiments du port et le reste de la structure porteuse restent fixes.

## Mesures et contrôles

Le niveau applique le guide **Level Design Master**, révision `3dd62ef67d2631e0c77e8bcb7e85ab1f562ee5be`, avec ses références sur l’estuaire et l’extraction. Le parti pris est une seconde zone de raid brève, avec un détour optionnel et une issue de secours permanente. La version 0.8 terminait la partie à S. Les mesures suivantes isolent le trajet ajouté. Les temps de découverte humaine restent à mesurer.

| Vérification | Avant | Après | Source |
| --- | --- | --- | --- |
| Entrée du bunker | Extraction immédiate après le sas | Progression continue du cargo jusqu’au règlement final | Test de raid continu |
| Dernière voie après trois chutes | Passage oriental initialement coupé par le mobilier | G, P, L, X et Y restent atteignables en marchant | Test des deux étais |
| Défense de sortie | Arrivées initiales écartées à cause des lignes de vue | Renforts hors de vue aux deux issues | Test des renforts |
| Chute sur un véhicule | Risque de coincer le conducteur | Ensevelissement et dégagement à pied | Test du tablier extérieur |

Exécuter `node --test tests/bunker.test.mjs`. La simulation avance à 60 Hz. Le conducteur automatique utilise les commandes normales de déplacement, de tir et de soin. Les essais de trajet neutralisent les infectés pour isoler les distances. Ils incluent l’appel final de huit secondes. Les essais avec combat conservent les infectés. La graine de référence est 78.

| Depuis le sas inférieur | Distance parcourue | Durée simulée |
| --- | ---: | ---: |
| G → L → X, sprint avec endurance, trajet seul | 314,6 m | 61,23 s |
| G → P → L → X, marche, trajet seul | 338,4 m | 83,27 s |
| G → L → Y, marche, trajet seul | 367,7 m | 89,75 s |
| G → P → L → X, sprint et combat, départ en sous-sol | 338,6 m | 66,98 s |
| G → P → L → X, sprint et combat après le port | 338,5 m | 67,47 s |

Le dernier essai commence au premier contrôle du cargo et atteint le sas inférieur en 36,68 s. L’ensemble prend 104,15 s dans cette exécution guidée, avec 32 infectés éliminés et 98 PV à la sortie. Les temps de chargement, l’ouverture du plan et la lecture ne sont pas inclus.

Le plan, les portes et les collisions partagent les données de `src/bunker-layout.mjs`. Le rendu WebGL assemble les travées mobiles, le marquage, le mobilier et les éclairages locaux. Les deux conteneurs du laboratoire proviennent du modèle original `src/art/bunker.glb`, reconstruit avec `blender -b --factory-startup -t 2 -P scripts/blender_bunker.py`. Le maillage Blender compte 6 696 sommets et 5 542 polygones avant triangulation. En cas d’échec du chargement, la cuve procédurale reste visible et conserve son volume de collision.
