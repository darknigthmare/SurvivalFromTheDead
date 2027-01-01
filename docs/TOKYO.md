# Neon Graveyard · le dernier départ

Le terminus est un quartier fictif de Tokyo, sous une pluie nocturne. Choisissez **Mode de jeu → Neon Graveyard**. Pour apprendre le parcours, sélectionnez **Express**. Pour le survol et la chute libre, gardez **HALO**. La gare fictive dispose d’un plan propre, indépendant du globe Terre.

## Lire la rue

À l’atterrissage, traversez le passage piéton vers l’enseigne de la ligne 03. Le premier voyant vert indique **I**, l’interphone du parvis. Approchez à moins de 2,55 m, appuyez sur **E** puis restez sur place jusqu’à la fin du geste. Tirer, frapper, courir, quitter la zone ou appuyer de nouveau interrompt le travail. La poignée tourne, la barre du boîtier avance et les volets mettent 1,6 seconde à se lever après remise sous tension.

| Trajet | Choix | Suite |
| --- | --- | --- |
| **I → G → A → L → X** | À droite, amorcer le diesel. La sirène rabat les infectés vers le générateur. | Traverser le volet central. L’aiguillage coupe le courant. Suivre les feux ambre vers le levier de secours L, puis revenir au quai. |
| **I → F → B → A → X** | À gauche, prendre le fusible et un soin à la clinique. Longer le câble bleu jusqu’à B. | Les deux volets s’ouvrent. On peut se replier par l’ouest. L’aiguillage garde le courant. |

Le récepteur propose les deux destinations après le premier appel. **I** ouvre l’appareil, **E** change de canal, puis **I** rend la main. Le guidage automatique revient lorsque la destination choisie disparaît. L’autre chemin reste disponible jusqu’à la mise sous tension.

## Embarquer en X

L’aiguillage A, ou le levier L après la panne, appelle le train. Les roues freinent à l’approche et les portes s’écartent à l’arrêt. À **X**, le voyant passe au vert après 11,15 secondes. Rejoignez la zone d’embarquement et activez X pendant une seconde. Sortez de la zone ou tirez pour annuler avant la fin.

La caméra accompagne l’entrée et la fermeture des portes. La commande de saut permet de passer cette animation de 3,59 secondes. **La partie continue à bord.** Le sac, les munitions, la santé, les blessures, l’infection et les crédits restent ceux du même personnage. Les infectés du quartier restent à quai. Les caisses laissées sur le quai deviennent inaccessibles.

## Traverser la rame

1. **D** se trouve vers l’arrière, sous l’enseigne rouge. Deux infectés remontent le couloir depuis la dernière voiture. Utilisez D pour isoler cette voiture. Si un infecté bloque le seuil, repoussez-le ou éliminez-le. Les infectés ayant déjà franchi la cloison restent dangereux. La cloison fermée bloque les déplacements et les tirs.
2. Faites demi-tour vers l’avant. Choisissez **R** ou **S** par interaction avec le boîtier correspondant. Les deux itinéraires d’accès au train donnent droit aux deux destinations. Le premier choix à bord fixe le trajet.
3. En route, le plan des voitures remplace le plan de rue. Le GPS offre les fréquences R et S après le verrouillage de D. Sur le terminal, sélectionnez une destination puis refermez l’appareil pour manipuler la commande. Vous pouvez continuer à vous déplacer, à tirer, à vous soigner ou à fouiller.
4. Le signal vert au plafond désigne la porte de sortie. Au freinage, attendez l’arrêt et l’ouverture de cette porte, puis rejoignez **Y** sur le quai et interagissez. La partie se conclut à Y avec un seul bilan. Une mort à bord empêche l’extraction.

| Choix | Voie | Risque |
| --- | --- | --- |
| **R** | Refuge Kiri à 256 m de l’aiguillage | Parcours plus long, accès par la porte du milieu et quai protégé. |
| **S** | Triage Est à 144 m de l’aiguillage | Deux infectés supplémentaires arrivent par l’avant. Un coffre y est accessible. Sortie par la voiture de tête jouable. |

Le modèle représente cinq voitures. Les trois centrales sont accessibles avant verrouillage. Le couloir, les projectiles et les acteurs utilisent le repère de la rame. Le décor extérieur défile selon la vitesse intégrée, jusqu’à 14 m/s, soit 50,4 km/h. Le tunnel utilise des sections répétées tant que la destination reste indécise. Les deux gares sont fictives.

## Essais

`node --test tests/tokyo.test.mjs` vérifie le saut, les annulations, les portes, la cloison, le GPS et les deux trajets jusqu’au bilan. Depuis le parvis, le parcours sans combat par le diesel mesure 208 m jusqu’à X en 45,98 s. Le réseau de secours demande 310 m en 62,68 s. Les crédits de base restent respectivement 280 et 330 avant le butin éventuel.

| Essai à 60 Hz | Temps simulé jusqu’à Y |
| --- | ---: |
| Diesel puis S, sans adversaires | 71,45 s |
| Fusible puis R, sans adversaires | 93,93 s |
| Diesel puis R, infectés actifs | 77,55 s |
| Fusible puis S, infectés actifs | 88,70 s |

Les contrôles avec combat utilisent les commandes simulées et la graine 132. Le test supplémentaire de lecture du bilan appelle deux fois l’enregistrement sur la même partie pour vérifier le décompte unique des trajets et des passages silencieux. Ces mesures servent au réglage. Une découverte manuelle peut durer bien plus longtemps.
