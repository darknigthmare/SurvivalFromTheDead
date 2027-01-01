# Massilia 0.9 — trois départs en avion

## Choisir un départ

Dans **Mode de jeu**, choisissez un départ en haut du panneau puis un mode solo. Le menu principal affiche les deux choix. Le départ est mémorisé localement. Un profil plus ancien ou une valeur inconnue revient au cargo. En expédition, deux à quatre joueurs votent pour un vol. À égalité, le premier vote concerné l’emporte. Le format PvP conserve le cargo. Dans tous les vols en groupe, le premier saut entraîne les autres. L’horloge, les passagers, l’ouverture des portes et les colis sont partagés. Chaque membre peut intervenir ailleurs dans la cabine pendant qu’un autre libère un blessé. Finir en premier la même action évite un doublon.

| Départ | Temps avant largage automatique | Objectifs facultatifs |
| --- | ---: | --- |
| Cargo | 24 s | Fouiller la caisse, éliminer l’infecté et rejoindre la rampe. Un second infecté apparaît à 11 s. |
| Vol civil ML 218 | 38 s | Libérer quatre passagers parmi les 44 places. Chaque personne évacuée ajoute 35 crédits au butin. |
| Humanitaire Aster 07 | 45 s | Détacher quatre blessés et larguer trois colis. Chaque évacuation ajoute 20 crédits et chaque paire donne une trousse. |

Les touches sont celles du profil par défaut. **M** ouvre le plan de cabine des deux nouveaux vols. **E** déclenche l’action affichée. **Espace** permet de sauter près d’une issue utilisable. Sur mobile, les mêmes actions passent par les commandes tactiles. Le parachute de secours prend le relais au terme du compte à rebours si le joueur est encore vivant. La descente pilotée dure six secondes.

## Trouver une issue et garder les passagers en vie

1. Neutralisez l’infecté dans l’allée. Le foyer initial se trouve au poste, en cabine ou à l’arrière selon la partie. Les sièges, armoires et lits arrêtent les tirs à leur hauteur. Une tête qui dépasse peut rester exposée.
2. Repérez les personnes en gilet orange. Les **P** du plan indiquent leur position. Une pression sur **E** lance le sauvetage. Pour un lit médical, restez à côté pendant 1,26 seconde. Le blessé se redresse et quitte son lit.
3. Choisissez votre sortie. La porte 1, à l’avant, est toujours disponible. La porte 2, au milieu, demande une pression sur **E** puis 1,53 seconde à proximité. S’éloigner réinitialise la commande. Le côté des deux portes varie selon la partie.
4. Attendez l’arrivée des rescapés avant de sauter pour recevoir leur récompense. Après avoir quitté le siège ou le lit, chacun gagne la plus proche des portes alors ouvertes. Le compteur « Évacués » progresse au passage de la porte. Partir plus tôt interrompt les secours en cours.

Les rescapés suivent un trajet dans l’allée. Ils peuvent se croiser et traverser les combattants. Le joueur ne peut pas les viser. Une personne encore attachée dans une section nouvellement contaminée peut se transformer en infecté. Une même personne ne peut être à la fois secourue et transformée.

## Incidents en vol

| Instant | Effet dans ML 218 et Aster 07 |
| ---: | --- |
| 8 s | Une brèche s’ouvre en face de la porte 2. La pression baisse et les corps sont attirés vers l’ouverture. L’effet s’atténue avec la distance et disparaît à 20 s. |
| 15 s | NEX-13 se propage aux sections adjacentes au foyer. Un infecté apparaît dans chaque section gagnée. |
| 17 s | Un chariot prend feu près de la porte 1. Appuyez sur **E** à moins de 2,88 m pour l’éteindre. Une fois établi, le feu inflige cinq points toutes les 0,64 seconde à moins de 1,55 m, avant absorption par l’armure. |
| 30 s | Une dernière section peut être contaminée si l’épidémie a commencé à l’une des extrémités. |
| Six secondes avant la fin | Un avertissement annonce le parachute de secours. |

La dépressurisation applique une force locale au joueur et aux infectés. Les cloisons limitent sa portée. Saisir une commande ou une sangle stabilise brièvement le joueur. Les mouvements de caméra et les débris respectent l’option de mouvement. Les pulsations lumineuses des alarmes dépendent du réglage des flashs. L’altimètre et le ciel suivent le temps de simulation. Le trajet aérien est scripté et le pilotage commence au parachute.

## Colis d’Aster 07

Les **C** du plan signalent les colis à larguer. Appuyez une fois sur **E** et restez près du chargement pendant 0,73 seconde. La plateforme descend, son témoin vire au vert et le manifeste reçoit une ligne. Le cadre reste fixé au plancher. Un colis ne peut être commandé qu’une fois.

| Étiquette | Contenu à récupérer au sol |
| --- | --- |
| Soins | Deux trousses et une ration |
| Rations | Deux bouteilles et deux rations |
| Munitions | Quarante cartouches |

À l’atterrissage, le jeu cherche des emplacements libres autour du joueur. Il évite les obstacles, les véhicules et les caisses déjà présentes. Il privilégie un accès direct depuis le point de chute. Les colis prennent la forme de caisses « Aster 07 » à fouiller avec **E**. La capacité du sac et la prise partielle s’appliquent normalement. Ces caisses ne contiennent pas de crédits. La livraison n’est exécutée qu’une fois.

## Bilan et progression

Le rapport de vol indique le départ, sa durée, l’issue utilisée ou l’interruption, le foyer initial, les personnes évacuées et les incidents rencontrés. Sur Aster 07, il distingue les colis effectivement déposés au sol du total commandé. Les crédits de secours entrent dans le butin de la partie. Une mort peut les faire perdre. Le profil enregistre les personnes secourues après une victoire ou une extraction.

## Réalisation et vérification

- `src/flight-layout.mjs` partage les dimensions entre les obstacles, les deux décors et le plan. L’allée civile mesure 1,34 m de large entre les volumes de collision. Les plans de sol sont calculés une seule fois par variante.
- `src/flight.mjs` réutilise la propagation de `src/aircraft.mjs`. La simulation présente les passagers séparément des ennemis. À la sortie, `g.flightReport` conserve le bilan et le manifeste. Le port reprend son propre espace de collision.
- `src/flight-cabin.mjs`, `flight-media.mjs` et `flight-effects.mjs` génèrent la coque, les hublots, les sièges, le balisage, le ciel défilant et les effets de feu et de brèche. Les passagers partagent les squelettes et matériaux décrits dans [Personnages](PERSONNAGES.md).
- `scripts/blender_medevac.py` produit le lit médical original autonome de 304 448 octets avec Blender 4.3.2. Les quatre lits sont instanciés après regroupement par matériau. Les écrans actifs affichent une courbe animée décorative. Aucun diagnostic médical n’est calculé.

Pour régénérer le lit depuis la racine du dépôt et vérifier les variantes, les poses, les tirs et le trajet complet avec les seules commandes du jeu, exécutez les commandes suivantes.

```sh
blender -b --factory-startup -t 2 -P scripts/blender_medevac.py
node --test tests/flight.test.mjs tests/simulation.test.mjs tests/models*.test.mjs
```

Le GLB est livré avec le jeu. Blender sert uniquement à sa fabrication.
