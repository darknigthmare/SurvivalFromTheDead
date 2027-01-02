# Massilia 0.18 · Freiner sur les commandes et vérifier sa voile

## Prise en main

1. Dans **Mode de jeu**, choisissez **HALO**. Un ancien profil qui avait retenu **Express** garde son choix et ouvre toujours la voile à la sortie pour une descente de six secondes. Les profils neufs démarrent en HALO.
2. Choisissez **Mon secours HALO**. Le seuil par défaut passe de 135 à **75 m**. Pour garder plus de temps de manœuvre sous voile, réglez-le sur 100 ou 135 m. En escouade, la première personne choisit le type de saut et chaque équipier règle son propre seuil.
3. Sautez avec **Espace**, puis appuyez une seconde fois pour ouvrir avant le seuil. Une commande anticipée attend que votre personnage ait franchi la porte. Maintenez **Maj** pour piquer.
4. Levez les yeux après l’ouverture. Suivez chaque commande orange jusqu’à son élévateur puis les suspentes jusqu’aux nervures. Virez avec les touches de déplacement et freinez au clic droit. Avec **V**, observez le harnais depuis l’extérieur. Le réglage sans balancement conserve le contrôle du regard.

Les indications sont celles du jeu. L’altimètre et les vitesses sont simulés. Le modèle de vol n’est pas destiné à l’entraînement réel.

## Rendu et contrôles

Les cordages relient désormais les points de prise des gants en vue subjective ou les poignets du squelette en vue extérieure aux points décrits sur la voile. Les deux nappes avant, les deux nappes arrière et les commandes de frein suivent le gonflage, le virage et l’incidence. Les câbles sont des tubes à six faces. La largeur minimale tient compte de la distance et de la résolution interne, ce qui élargit visuellement les fils fins sur les profils économiques. Les sangles près du joueur suivent la caméra comme ses mains. Leur raccord aux caissons est recalculé en trois dimensions. Les contacts et le textile restent procéduraux.

L’inclinaison automatique de la vue vers le sol s’efface en approchant de la limite du regard. Avant cette correction, la caméra en vue subjective pouvait rester trop basse pour apercevoir la voile même en regardant tout en haut. En vue extérieure, le recul tient compte du format d’écran. Le profil de chute réduit progressivement l’accélération de l’horloge entre 325 et 155 m. La chute libre sous 155 m se déroule à vitesse de simulation normale.

## Mesures

Simulation à 60 pas par seconde, cargo, graine 7643, à partir de la position de départ en cabine, sans ondes radio ni manœuvre horizontale. Le seuil est évalué avant chaque pas. La première ouverture peut se situer jusqu’à un pas sous le seuil.

| Chute | Début après la commande de sortie | Ouverture mesurée | Voile entièrement ouverte |
| --- | ---: | ---: | ---: |
| Standard, seuil 75 m | 13,97 s | 74,38 m | 37,97 m |
| Piqué, seuil 75 m | 11,05 s | 74,35 m | 23,09 m |
| Standard, seuil 100 m | 13,53 s | 99,08 m | 62,67 m |
| Standard, seuil 135 m | 12,92 s | 134,23 m | 97,82 m |

Le test de réception sur la terrasse T3 de 15 m vérifie, sur une trajectoire en piqué, qu’il subsiste plus de 6 m de hauteur au-dessus du toit à plein gonflage. Chaque équipier conserve son seuil lors d’une reprise du serveur. L’essai des vues vérifie les maillages et les raccords sur trois formats. Les captures WebGL utilisent le navigateur Chromium avec rendu logiciel, sans mesure de performance sur carte graphique de jeu.

```sh
node --test tests/halo18.test.mjs tests/halo.test.mjs tests/air-insertion.test.mjs tests/team-operations.test.mjs
SHOT_DIR=./captures node scripts/halo-smoke.mjs --software
```

[Passage au-dessus des terrasses et commandes de vol](VOL.md) · [Bible](GUIDE_PARCOURS.md)
