# Massilia 0.15 · Le rendu de la matière et de la mer

Dans **Paramètres → Qualité graphique**, choisissez **Haute** avant de partir. Au port, regardez la coque du cargo depuis le ponton, puis la ligne de lumière au ras des vagues. En longeant le quai, le reflet des objets visibles change avec le point de vue. Les marches d’un infecté, son ouïe et la résistance des plaques suivent les mêmes règles quel que soit le profil.

| Fonction | Léger | Haute et automatique sur carte graphique |
| --- | --- | --- |
| Visage, vêtement, gants et arme proches | Normales tangentes, occlusion locale, rugosité et métal | Identique avec lumière d’environnement |
| Bâtiments, tôle, sol du cargo, panneaux, tissu et bitume | Relief simplifié | Canaux de matière et réaction de la chaussée à la pluie |
| Ciel | Panorama, brume et deux bancs de chute à cinq échantillons | Deux bancs à quatorze échantillons, couche haute éclairée intégrée sur dix tranches |
| Mer | Surface plane, normales animées et reflet panoramique | Maillage déformé, écume, transmission, diffusion et réflexion |
| Éclairage | Rendu direct | Profondeur, occlusion des contacts, diffusion dans le faisceau et réponse des hautes lumières |
| Reflets des objets visibles | Désactivés | Port et surface mouillée sur le plan du sol, si l’échelle de rendu atteint 78 % |

En mode automatique sur SwiftShader ou llvmpipe, le jeu privilégie le profil léger. Le mode Haute permet de contrôler les effets sur un tel pilote avec une cadence potentiellement très faible. En automatique sur GPU, le moteur réévalue l’échelle sur 60 images. Il réduit la résolution au-dessus de 25 ms de moyenne, puis la remonte sous 18,52 ms. Le rendu de la montre, de la carte et du récepteur conserve la résolution de l’écran. La réduction des mouvements immobilise les déplacements de la couche supérieure et de la houle. Les éclairs dépendent de l’option des flashs.

## Choix techniques

Le moteur est **Three.js r180**, sous licence MIT, rendu WebGL 2. Les fonctions de profondeur, la réflexion du panorama, le brouillard, le mélange de hautes lumières, les nuages traversés en HALO et la rugosité des armes existaient dans la 0.14. L’analyse suit NextGen Contextual Tech 1.9.0. Les contrôles statiques du dépôt ont été complétés par l’observation des ressources effectivement chargées dans Chromium.

- **Matières.** Les couleurs de base restent en sRGB. Les [cartes PBR](https://github.com/mrdoob/three.js/blob/r180/src/materials/MeshStandardMaterial.js) utilisent des valeurs linéaires. `surface-channels.mjs` calcule un gradient tangent et estime l’occlusion des creux sur deux voisinages. Un atlas regroupe occlusion, rugosité, métal et relief dans les canaux rouge, vert, bleu et alpha. Les neuf îlots du personnage isolent les bords. La foule partage la même paire de textures. Le détail des rues est estimé à partir de la luminance, de l’oxydation et de la classe du matériau. Les surfaces n’ont pas été mesurées au scanner. Les petits accessoires génériques gardent des matériaux simples.
- **Blindage.** Le serveur conserve au plus six empreintes distinctes, en millimètres pour le torse et en angle et hauteur pour le casque. Le matériau lit la position avant déformation du squelette. Les marques suivent le corps, sans création d’un maillage par balle. La silhouette lointaine simplifiée ne porte pas les détails millimétriques.
- **Atmosphère.** `marine-layer.mjs` utilise un champ de densité tridimensionnel périodique issu du générateur du HALO et de la [texture 3D de Three.js](https://github.com/mrdoob/three.js/blob/r180/src/textures/Data3DTexture.js). Deux lectures vers le soleil estiment l’ombre de chaque échantillon. Le panorama reste visible près de l’horizon.
- **Eau.** Trois ondes modèlent les grandes ondulations. Les pentes et les détails de surface orientent la réflexion. L’atténuation de Beer-Lambert dépend du trajet réfracté dans une colonne d’eau dont la profondeur est estimée depuis le quai. Le mouvement de la vedette commande le sillage. Ce calcul ne modélise ni un fond exploré en plongée, ni la mécanique des fluides du bateau.
- **Reflets et lampe.** `optical-path.mjs` recherche une intersection dans la profondeur de l’image, puis affine la position. La lumière déjà présente prend le relais quand le rayon quitte l’écran. Une voiture hors champ ne pourra donc pas apparaître dans une flaque. Le faisceau de la lampe utilise une densité homogène, plus forte sous la pluie, intégrée jusqu’au premier obstacle. Les mains sont rendues après cette passe.
- **Décisions.** Les cartes de matière partagées ont été prioritaires car elles peuvent remplacer les lectures du relief antérieur. Les nuages, les vagues et les reflets dépendent du profil. Le lancer de rayons matériel et les techniques exigeant des vecteurs de mouvement et un historique de profondeur restent hors de ce chemin WebGL 2. Aucun changement de moteur ou de licence.

## Vérification et comparaison

```sh
npm run smoke:render -- --software
node scripts/profile-crowd.mjs
node scripts/profile-crowd.mjs --render --software
```

Le test WebGL alterne les deux profils et vérifie les canaux chargés, la couche de nuages, le profil maritime, l’arrêt de la houle, le faisceau, les tirs sur le casque et le plastron et les erreurs de shader. `SHOT_DIR` permet d’écrire les images dans un dossier existant. Les tests `marine.test.mjs` et `infected-view.test.mjs` contrôlent les textures, le maillage maritime, les impacts, la reprise et la continuité d’animation.

Pour comparer trois cartes, lancer la première commande sur chaque poste avec le même Chromium, la même version du jeu et des noms de sortie distincts. `CHROMIUM_PATH` permet d’indiquer le chemin local. L’option `--high` doit être identique sur les trois postes.

```sh
node scripts/profile-crowd.mjs --render --high > poste1.json
node scripts/compare-crowds.mjs poste1.json poste2.json poste3.json
```

Le programme refuse un pilote logiciel, anonyme ou répété, des résolutions ou versions différentes et des séries incomplètes. Le nom du pilote doit être recoupé avec l’inventaire physique. Le temps de soumission CPU, la durée de fin de rendu et les mesures de [minuteur GPU WebGL](https://registry.khronos.org/webgl/extensions/EXT_disjoint_timer_query_webgl2/) sont distincts. Le temps GPU reste inconnu si les 45 relevés matériels valides manquent. Chaque panoramique de 15 images est une vérification courte. Sur 15 valeurs, le 95ᵉ percentile est le maximum.

[Mesures et limites de la version](MASSILIA.md)
