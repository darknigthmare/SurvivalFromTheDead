# Neon Graveyard · le dernier départ

Le terminus est un quartier fictif de Tokyo, sous une pluie nocturne. Choisissez **Mode de jeu → Neon Graveyard**. Pour apprendre le parcours, sélectionnez **Express**. Pour le survol et la chute libre, gardez **HALO**. La gare fictive dispose d’un plan propre, indépendant du globe Terre.

## Lire la rue

À l’atterrissage, traversez le passage piéton vers l’enseigne de la ligne 03. Le premier voyant vert indique **I**, l’interphone du parvis. Approchez à moins de 2,55 m, appuyez sur **E** puis restez sur place jusqu’à la fin du geste. Tirer, frapper, courir, quitter la zone ou appuyer de nouveau interrompt le travail. La poignée tourne, la barre du boîtier avance et les volets mettent 1,6 seconde à se lever après remise sous tension.

| Trajet | Choix | Suite |
| --- | --- | --- |
| **I → G → A → L → X** | À droite, amorcer le diesel. La sirène rabat les infectés vers le générateur. | Traverser le volet central. L’aiguillage coupe le courant. Suivre les feux ambre vers le levier de secours L, puis revenir au quai. |
| **I → F → B → A → X** | À gauche, prendre le fusible et un soin à la clinique. Longer le câble bleu jusqu’à B. | Les deux volets s’ouvrent. On peut se replier par l’ouest. L’aiguillage garde le courant. |

Le récepteur propose les deux destinations après le premier appel. **I** ouvre l’appareil, **E** change de canal, puis **I** rend la main. Le guidage automatique revient lorsque la destination choisie disparaît. L’autre chemin reste disponible jusqu’à la mise sous tension.

## Tenir le quai

L’aiguillage A, ou le levier L après la panne, appelle le train. Les roues freinent à l’approche et les portes s’écartent à l’arrêt. À **X**, le voyant passe au vert après 11,15 secondes. Rejoignez la zone d’embarquement puis déclenchez la dernière seconde de départ. Le bilan conserve le butin selon les règles de l’extraction solo. La caméra franchit la porte X. La rame se referme, le quai défile derrière les vitres. On peut tourner la tête ou passer le départ avec **Espace**. Le résultat est déjà arrêté. Désactiver le balancement dans les paramètres coupe cette séquence de 6,36 secondes. Le parcours vers la station suivante reste à développer.

## Essais

`node --test tests/tokyo.test.mjs` couvre le saut, les annulations, les portes et les récompenses uniques. Les circuits de référence depuis le parvis donnent 208 m en 45,97 s pour le diesel et 310 m en 62,67 s pour le réseau de secours, sans combat. Avec visée et déplacements automatisés sur la graine 132 et les infectés actifs, les durées passent à 46,28 et 63,28 s. Ces mesures servent au réglage des trajets. Une première découverte à la main peut être beaucoup plus longue.
