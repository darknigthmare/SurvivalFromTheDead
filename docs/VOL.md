# Massilia 0.16 — de la cabine aux terrasses

Les [appuis en cabine](APPUIS.md) décrivent le réveil, les réactions au roulis, le déplacement des bagages et la recherche d’un son. À l’ouverture du parachute, les deux mains se referment sur les commandes de frein. Le [guide de rendu](RENDU.md) précise les réglages de la brume et des matières.

## Survol et saut HALO

Les profils commencent en **HALO**. La séquence de 5,4 s passe du fuselage à l’allée de la cabine. Une action ou un déplacement rend immédiatement le contrôle. Le compte à rebours et les attaques attendent la fin de cette séquence. Désactiver les mouvements de caméra la supprime aussi. La destination est la géométrie rendue au sol, décalée sous l’appareil. Les hublots ont des ouvertures dans la coque. Le vol militaire part vers le sud, les deux autres vols suivent l’axe opposé.

1. En soute, gagnez le bord de la rampe et regardez vers le bas. À partir du signal, **Espace** donne le départ. En cabine, rejoignez une issue ouverte.
2. En chute libre, utilisez les commandes de déplacement et orientez le regard. **Maj** augmente la vitesse limite. **V** bascule entre gants en vue subjective et personnage suspendu.
3. **Espace** déclenche une ouverture manuelle. Depuis la 0.18, [le secours HALO](HALO18.md) intervient à **75 m** par défaut. Réglez-le sur 100 ou 135 m pour vous donner plus de temps sous voile. Le clic droit permet de freiner. Levez les yeux pour suivre les suspentes jusqu’à la voile. Le jeu effectue l’arrondi à 6 m.
4. Le bilan conserve l’altitude d’ouverture et la durée de descente. Ouvrir à la main et réussir la sortie valide le contrat *Sous voile*. Le choix **Express** conserve l’insertion automatique de six secondes sans survol.

Le jeu compresse la distance verticale au-dessus de 75 m et le temps de chute. L’altimètre exprime une hauteur simulée de 2 350 à 2 040 m au moment du saut. Les vitesses affichées précèdent l’accélération de l’horloge. Le modèle sert au jeu. Les trajectoires ne reproduisent pas une procédure aéronautique.

### Entre le seuil et la première rue

Le cargo et les deux cabines conservent leur position relative au terrain jusqu’au franchissement du seuil. Sur le vol civil et le vol sanitaire, la porte 1 débouche près du poste et la porte 2 au milieu de l’allée après déverrouillage. En escouade, la sortie empruntée par le premier joueur vaut pour tout le groupe. Chacun part de sa dernière position et conserve son équipement. La course jusqu’au seuil dure au plus 2,42 s. Une seconde pression sur **Espace** pendant cette course arme l’ouverture, qui attend la sortie. Le champ de vision revient progressivement de la visée à la course. En mode confort le mouvement ne modifie ni le roulis ni l’orientation du regard.

Deux couches nuageuses sont centrées sur les altitudes simulées de 1 410 et 500 m. Chaque rayon de vue échantillonne une texture de densité volumique, avec cinq intervalles par couche en économie et quatorze en qualité supérieure. Les trouées laissent voir les points de repère. La pluie assombrit les bancs. La direction du vent indique le côté vers lequel la voile dérive. Près d’une façade du port, le flux d’ouest ralentit et dévie. Le freinage réduit l’autorité du déplacement horizontal. Commencez le virage avant de survoler le point visé.

### Se poser en hauteur dans le port

Sur le trajet HALO du port, les **croix blanches entourées d’orange** identifient huit surfaces plates. Leur contour apparaît aussi sur le radar. Visez une terrasse et corrigez la dérive au vent. La hauteur indiquée à côté du nom de la terrasse est la distance au toit. L’altimètre de gauche reste référencé au port. Le mode Hardcore masque l’aide sur la carte et conserve les marquages physiques.

Après réception, deux paires de chevrons orange mènent aux deux lignes de rappel. **Avancez** entre les repères lumineux pour descendre. Vérifiez la présence d’infectés au pied de la ligne. Si le passage est barré, longez la rambarde pour rejoindre le second accès. Les prises de tir restent possibles en hauteur. Les interactions de rue attendent la fin de la descente. Le dessus des autres immeubles reste interdit. L’assistance dirige progressivement la voile vers une rue de 56 à 24 m d’altitude. Express et le Carrefour conservent leurs propres insertions.

| Repère | Bâtiment | Hauteur | Rue au nord | Rue latérale |
| --- | --- | ---: | ---: | ---: |
| T1 | Vigie nord | 15 m | 5,37 s | Ouest 4,93 s |
| T2 | Cours du Fort | 12 m | 4,58 s | Ouest 4,82 s |
| T3 | Les Arcades | 15 m | 5,15 s | Ouest 5,38 s |
| T4 | Les Orangers | 12 m | 5,13 s | Ouest 4,72 s |
| T5 | Belle-Rive | 9 m | 3,57 s | Ouest 3,92 s |
| T6 | Mistral | 9 m | 3,57 s | Ouest 4,70 s |
| T7 | Fret 01 | 8 m | 4,27 s | Est 4,10 s |
| T8 | Fret 03 | 9 m | 4,23 s | Est 4,30 s |

Ces temps proviennent d’une simulation à 60 Hz du centre de la terrasse jusqu’au trottoir, hors combat. Le départ cargo au bord de la rampe et une ouverture au 310e pas donnent 22,42 à 22,78 s jusqu’au toit. En 0.10, la descente ramenait tous les joueurs dans une rue. Les essais couvrent les seize trajets, une obstruction au pied de la corde, le chargement d’une trame en vol et deux équipiers posés à des hauteurs différentes. Les vues WebGL couvrent les trois cabines, les nuages et la première terrasse sous Chromium. La transition est procédurale. Les rendus intermédiaires ne mesurent pas la cadence sur matériel physique et ne valident pas la découverte à l’aveugle.

```sh
node --test tests/halo.test.mjs tests/air-insertion.test.mjs tests/parkour.test.mjs tests/flight*.test.mjs
```

### Transfert de Saint-Roch

Sur Aster 07, le premier patient à franchir la porte peut ensuite être escorté depuis la zone d’arrivée du port. Ce parcours complémentaire existe dans Survie classique, Signal perdu et Nuit des hordes. Le bracelet du lit détermine le nom de la personne. **E** au repère SOS commence l’escorte ou relève la personne à terre. Le hall de Saint-Roch se situe en (−54, 91). Les deux acteurs doivent y rester cinq secondes à pied, à moins de 5 m et sans cloison entre eux et le point d’admission. Le premier appel attire cinq infectés. Partir interrompt les soins.

Une admission ajoute 95 crédits au sac et un soin sur place. L’hôpital prépare un soin pour la prochaine sortie solo standard. Le registre du refuge conserve aussi les transferts non terminés. La mission du mode choisi reste indépendante du transfert.

## Choisir un départ

Dans **Mode de jeu**, choisissez un départ en haut du panneau puis un mode solo. Le menu principal affiche les deux choix. Le départ est mémorisé localement. Un profil plus ancien ou une valeur inconnue revient au cargo. En expédition, deux à quatre joueurs votent pour un vol. À égalité, le premier vote concerné l’emporte. Le format PvP conserve le cargo. Dans tous les vols en groupe, le premier saut entraîne les autres. L’horloge, les passagers, l’ouverture des portes et les colis sont partagés. Chaque membre peut intervenir ailleurs dans la cabine pendant qu’un autre libère un blessé. Finir en premier la même action évite un doublon.

| Départ | Temps avant largage automatique | Objectifs facultatifs |
| --- | ---: | --- |
| [Cargo AC-130J](AC130.md) | 24 s | Appeler la clinique ou la tour depuis le cockpit. Fouiller la caisse et rejoindre la rampe. Les deux infectés sont présents à bord. |
| Vol civil ML 218 | 38 s | Libérer quatre passagers parmi les 44 places. Chaque personne évacuée ajoute 35 crédits au butin. |
| Humanitaire Aster 07 | 45 s | Détacher quatre blessés et larguer trois colis. Chaque évacuation ajoute 20 crédits et chaque paire donne une trousse. |

Les touches sont celles du profil par défaut. **M** ouvre le plan de cabine des deux vols civils. **E** déclenche l’action affichée. **Espace** permet de sauter près d’une issue utilisable. Sur mobile, les mêmes actions passent par les commandes tactiles. Le parachute de secours prend le relais au terme du compte à rebours si le joueur est encore vivant. L’insertion Express dure six secondes. En HALO, le temps de descente dépend de la chute et de l’ouverture choisies.

## Reconnaître un infecté immobile

Dans le cargo, l’un des deux infectés est affaissé sur une assise et le second gît sur la rampe. Dans ML 218, cherchez un passager prostré sur un siège côté allée. Dans Aster 07, regardez au sol entre les lits. La caméra peut les apercevoir pendant la cinématique. Ils restent immobiles jusqu’à la prise de contrôle. Ils sont vulnérables avant de se relever.

- Appuyez sur **L** dès la prise de contrôle. En escouade, tous les membres actifs doivent rester accroupis pour conserver le silence. Le rayon de détection immédiate tombe de 2,14 m à 59 cm. Les pas peuvent se faire entendre au-delà, surtout pendant un creux du moteur. Un tir sans modérateur s’entend dans toute la cabine.
- Deux bagages dépassent sur le bord de l’allée. Ralentissez avant de les frôler. Leur chute alerte même les infectés plus éloignés. Surveillez les indications **Pas discrets**, **Chute de bagage** et **Silence maintenu**.
- La tête se redresse avant le torse. Le personnage avance progressivement dans l’allée. Le réveil dure 1,56 s sur un siège, 2,06 s au sol et 2,16 s sur un lit. Le passage d’une personne peut retarder la sortie dans l’allée jusqu’à 0,68 s. Les attaques attendent la fin de la transition.
- En restant discret, vous pouvez traverser le premier signal sans provoquer de réveil. La dernière alarme impose le réveil à 14 s dans le cargo et à 8 s dans les deux autres vols. Toutes les quinze secondes sur les vols civils, la contamination gagne les sections voisines. Un voyageur encore présent peut changer d’état sur son siège ou son lit. Il garde son identifiant et sa position. Un voyageur secouru ne se transforme plus. Une section vidée à temps ne produit aucun remplaçant.

Les tests `tests/cabin-wake.test.mjs` et `tests/cockpit.test.mjs` suivent les identités dès le départ sur six graines par vol, puis contrôlent la reprise serveur pendant le réveil et pendant un appel radio. Le passager garde sa tenue, ses blessures et son squelette. La peau et le regard évoluent pendant le redressement. Les [mesures des appuis et de l’audition](APPUIS.md) détaillent le protocole et ses limites.

Les cotes ont été relevées dans les maillages. Le brancard Aster équipé, support de perfusion compris, mesure 2,141 × 0,718 × 1,784 m. Les trois palettes de fret font 1,20 × 1,00 m pour 144 mm d’épaisseur. Les colis se déplacent avec leur palette, tandis que le bâti reste fixé au plancher. La baie ouverte des appareils civils laisse 1,233 m entre ses montants à hauteur du bassin. Son linteau commence à 1,906 m du pont. Ces dimensions décrivent les accessoires du jeu.

## Trouver une issue et garder les passagers en vie

1. Neutralisez l’infecté dans l’allée. Le foyer initial se trouve au poste, en cabine ou à l’arrière selon la partie. Les sièges, armoires et lits arrêtent les tirs à leur hauteur. Une tête qui dépasse peut rester exposée.
2. Repérez les personnes en gilet orange. Les **P** du plan indiquent leur position. Une pression sur **E** lance le sauvetage. Pour un lit médical, restez à côté pendant 1,26 seconde. Le blessé se redresse et quitte son lit.
3. Choisissez votre sortie. La porte 1, à l’avant, est toujours disponible. La porte 2, au milieu, demande une pression sur **E** puis 1,53 seconde à proximité. S’éloigner réinitialise la commande. Le côté des deux portes varie selon la partie.
4. Attendez l’arrivée des rescapés avant de sauter pour recevoir leur récompense. Les rescapés choisissent une porte ouverte en fonction de la distance, du danger et de la foule. Le compteur « Évacués » progresse au passage de la porte. Partir plus tôt interrompt les secours en cours.

### Quand la file ralentit

Sur le plan de cabine, le trait vert indique la porte visée. Le symbole **…** en orange signale une attente ou un repli. Dégager l’allée ou ouvrir la porte 2 permet de relancer une évacuation. Le bilan signale les changements de porte après le premier choix.

- Sur ML 218 comme sur Aster 07, un rescapé laisse passer la file devant son siège. Les suivants gardent leurs distances. Deux files arrivant en sens opposé doivent partager la même issue. Le lit 2 d’Aster, signalé par **U**, passe en priorité à la jonction. Une personne déjà engagée termine son passage.
- Un infecté au contact force la tête de file à reculer puis à attendre. Une flambée à l’avant coupe aussi l’évacuation par la porte 1. Neutralisez la menace, utilisez l’extincteur ou dégagez un itinéraire vers la porte 2. Un rescapé déjà dans le couloir transversal revient d’abord vers l’allée pour changer de porte.
- Un équipier dans le passage fait dévier et ralentir les rescapés. La collision avec les joueurs reste souple pour qu’un équipier immobile ne condamne pas à lui seul une issue.

Le joueur ne peut pas viser un rescapé. Une personne encore attachée dans une section nouvellement contaminée peut se transformer en infecté. Une même personne ne peut être à la fois secourue et transformée.

## Incidents en vol

| Instant | Effet dans ML 218 et Aster 07 |
| ---: | --- |
| 8 s | Une brèche s’ouvre en face de la porte 2. La pression baisse et les corps sont attirés vers l’ouverture. L’effet s’atténue avec la distance et disparaît à 20 s. |
| 15 s | NEX-13 se propage aux sections adjacentes au foyer. Un occupant encore attaché peut se relever dans chaque section gagnée. |
| 17 s | Un chariot prend feu près de la porte 1. Appuyez sur **E** à moins de 2,88 m pour l’éteindre. Une fois établi, le feu inflige cinq points toutes les 0,64 seconde à moins de 1,55 m, avant absorption par l’armure. |
| 30 s | Une dernière section peut être contaminée si l’épidémie a commencé à l’une des extrémités. |
| Six secondes avant la fin | Un avertissement annonce le parachute de secours. |

La dépressurisation applique une force locale au joueur et aux infectés. Les cloisons limitent sa portée. Saisir une commande ou une sangle stabilise brièvement le joueur. Les mouvements de caméra et les débris respectent l’option de mouvement. Les pulsations lumineuses des alarmes dépendent du réglage des flashs. L’altimètre et le ciel suivent le temps de simulation. L’avion suit une trajectoire scriptée. En HALO, le pilotage commence en chute libre.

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
- `src/cabin-flow.mjs` compare les deux trajets dès que la porte 2 est disponible puis toutes les 0,27 s. Une marge de 2,5 m de coût pondéré évite les changements répétés entre deux files proches. L’arrêt immédiat et l’espacement sont vérifiés à chaque pas. La relève du serveur conserve la file et le choix de chaque passager.
- `src/flight.mjs` réutilise la propagation de `src/aircraft.mjs`. La simulation présente les passagers séparément des ennemis. À la sortie, `g.flightReport` conserve le bilan et le manifeste. Le port reprend son propre espace de collision.
- `src/flight-cabin.mjs`, `flight-media.mjs` et `flight-effects.mjs` génèrent la coque, les hublots, les sièges, le balisage, le ciel défilant et les effets de feu et de brèche. Les passagers partagent les squelettes et matériaux décrits dans [Personnages](PERSONNAGES.md).
- `scripts/blender_medevac.py` produit le lit médical original autonome de 304 448 octets avec Blender 4.3.2. Les quatre lits sont instanciés après regroupement par matériau. Les écrans actifs affichent une courbe animée décorative. Aucun diagnostic médical n’est calculé.

Pour régénérer le lit depuis la racine du dépôt et vérifier les variantes, les poses, les tirs et le trajet complet avec les seules commandes du jeu, exécutez les commandes suivantes.

```sh
blender -b --factory-startup -t 2 -P scripts/blender_medevac.py
node --test tests/flight.test.mjs tests/simulation.test.mjs tests/models*.test.mjs
node --test tests/cabin-flow.test.mjs tests/operations.test.mjs tests/team-aster.test.mjs
```

Le GLB est livré avec le jeu. Blender sert uniquement à sa fabrication.
