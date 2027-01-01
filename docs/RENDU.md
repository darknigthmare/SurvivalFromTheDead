# Massilia 0.17 · Le rendu de la matière et de la mer

## De la chaussée à l’atelier

Sur le profil détaillé, la couche de granulats utilise la couleur et la rugosité **Asphalt 02** de Rob Tuytel, Poly Haven, CC0, en 1 024 × 1 024. [Origine, licence et empreintes des JPEG](../src/art/asphalt-credit.txt). La route conserve les marques à l’échelle et les variations de fréquence. Les normales et l’occlusion sont dérivées localement. Le profil léger conserve son atlas. Les canaux de métal et de patine restent calculés.

L’intensité commande les impacts de gouttes. La pellicule d’eau s’accumule pendant l’averse et s’évacue plus lentement. Dans un atelier proche, les deux portes modulent la diffusion volumétrique d’après leur course de 0,55 s. Le masque du toit écarte les flaques dans l’atelier. L’intégration utilise seize échantillons par rayon au niveau détaillé et dix lorsque la passe réduite est active. Un câble à dix tronçons subit la pesanteur, les rafales et les contacts proches au pas de 1/60 s. Il est décoratif et local au client.

Le même état des rideaux module le retour du son et l’atténuation de l’averse. Les sources positionnées en intérieur ont un premier écho filtré en fonction du lieu. Les sous-titres précisent la hauteur des sources proches de la verticale. La matière des pas dépend de la cabine, de la chaussée, de la neige ou du magasin.

`npm run smoke:streets -- --software` compare les deux positions du rideau depuis la même caméra, la façade et l’intérieur à Manhattan et une des marches de la nouvelle emprise de Monaco. Voir [le bilan de la 0.17](MASSILIA17.md).

Dans **Paramètres → Qualité graphique**, choisissez **Haute** avant de partir. Au port, regardez la coque du cargo depuis le ponton, puis la ligne de lumière au ras des vagues. En longeant le quai, le reflet des objets visibles change avec le point de vue. Les marches d’un infecté, son ouïe et la résistance des plaques suivent les mêmes règles quel que soit le profil.

| Fonction | Léger | Haute et automatique sur carte graphique |
| --- | --- | --- |
| Visage, vêtement, gants et arme proches | Normales tangentes, occlusion locale, rugosité et métal | Identique avec lumière d’environnement |
| Bâtiments, tôle, sol du cargo, panneaux, tissu et bitume | Relief simplifié | Canaux de matière et réaction de la chaussée à la pluie |
| Ciel | Panorama, brume et deux bancs de chute à cinq échantillons | Deux bancs à quatorze échantillons, couche haute éclairée intégrée sur dix tranches |
| Mer | Surface plane, normales animées et reflet panoramique | Maillage déformé, écume, transmission, diffusion et réflexion |
| Éclairage | Rendu direct | Profondeur, occlusion des contacts, diffusion dans le faisceau et réponse des hautes lumières |
| Brouillard volumétrique | Brume du décor | Volume éclairé, réglable séparément |
| Reflets des objets visibles | Désactivés | Port, Paris sur les deux rives et voies humides de Tokyo, si l’échelle de rendu atteint 78 % |

En mode automatique sur SwiftShader ou llvmpipe, le jeu privilégie le profil léger. Le mode Haute permet de contrôler les effets sur un tel pilote avec une cadence potentiellement très faible. En automatique sur GPU, le moteur réévalue l’échelle sur 60 images. Il réduit la résolution si la médiane dépasse 25 ms ou si le 90ᵉ percentile dépasse 33,33 ms. Il faut deux fenêtres fluides consécutives pour l’augmenter. Un chargement ponctuel pèse ainsi moins sur la résolution de toute la partie. Le rendu de la montre, de la carte et du récepteur conserve la résolution de l’écran. La réduction des mouvements immobilise les déplacements de la couche supérieure et de la houle. Les éclairs dépendent de l’option des flashs.

## Voir les changements de la 0.16

En **Haute**, laissez **Brouillard volumétrique** actif. Regardez la rampe dans la soute, puis les rayons de la lampe sous la pluie au port. Coupez l’option pour comparer depuis la même position. À Paris, traversez le pont vers la rive nord, puis entrez dans les galeries. À Tokyo, suivez le reflet des enseignes jusqu’à la rame. Les profils graphiques ne modifient ni les dégâts ni la détection.

- **Brouillard.** `airlight.mjs` suit seize échantillons de densité 3D par rayon, jusqu’à la première surface opaque ou la limite du secteur. La hauteur, le vent, la pluie, le cône de la lampe et la visibilité du soleil modulent la diffusion. Le filtrage en profondeur limite les débordements sur les silhouettes. La cible mesure au plus la moitié de la résolution et 720 pixels de large, un tiers et 432 pixels quand le profil automatique réduit les effets. Les intérieurs couverts tels que le métro, les égouts et la rame de Tokyo restent isolés du brouillard extérieur. Les surfaces transparentes et les objets hors champ ont des limites de profondeur ou de reflet.
- **Gants.** Les coutures, les renforts et les profils des doigts sont modélisés. L’index se replie à la visée et au tir. En HALO, les deux mains se referment autour des sangles de frein. Les cartes [Fabric Pattern 07](https://polyhaven.com/a/fabric_pattern_07) de Poly Haven, sous CC0, apportent les normales OpenGL, l’occlusion, la rugosité et le canal métallique en 1 024 × 1 024. Le textile reste diélectrique. Le jeu garde sa couleur de base. [Provenance et empreintes](../src/art/cloth-credit.txt).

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
npm run smoke:studio -- --software
node scripts/profile-crowd.mjs
node scripts/profile-crowd.mjs --render --software
node scripts/profile-crowd.mjs --render --software --walk
```

Le test WebGL alterne les deux profils et vérifie les canaux chargés, la couche de nuages, le profil maritime, l’arrêt de la houle, le faisceau, les tirs sur le casque et le plastron et les erreurs de shader. `SHOT_DIR` permet d’écrire les images dans un dossier existant. Les tests `marine.test.mjs` et `infected-view.test.mjs` contrôlent les textures, le maillage maritime, les impacts, la reprise et la continuité d’animation.

Le studio produit quinze vues des modèles du jeu avec trois éclairages. Il montre la prise de la poignée, le tir, la main ouverte, la commande de frein et les impacts sur le casque et le plastron à environ un mètre. Ces cadrages de contrôle ne reproduisent pas l’interface d’une partie.

Pour comparer trois cartes, lancer la première commande sur chaque poste avec le même Chromium, la même version du jeu et des noms de sortie distincts. `CHROMIUM_PATH` permet d’indiquer le chemin local. L’option `--high` doit être identique sur les trois postes.

```sh
node scripts/profile-crowd.mjs --render --high > poste1.json
node scripts/compare-crowds.mjs poste1.json poste2.json poste3.json
```

Le programme refuse un pilote logiciel, anonyme ou répété, des résolutions ou versions différentes et des séries incomplètes. Le nom du pilote doit être recoupé avec l’inventaire physique. Le temps de soumission CPU, la durée de fin de rendu et les mesures de [minuteur GPU WebGL](https://registry.khronos.org/webgl/extensions/EXT_disjoint_timer_query_webgl2/) sont distincts. Le temps GPU reste inconnu si les 45 relevés matériels valides manquent. Refaire ensuite les trois mesures avec `--walk` dans d’autres fichiers. Ce second essai déplace la caméra de 12 m par aller-retour sur une voie libre du port, sans foule, sur trois séries de 30 images. Les deux scènes ont des identifiants distincts. Les compteurs de géométries, textures et programmes indiquent des objets WebGL, pas un nombre d’octets de mémoire vidéo. Chaque panoramique de 15 images est une vérification courte. Sur 15 valeurs, le 95ᵉ percentile est le maximum.

[Mesures et limites de la version](MASSILIA.md)

## Banc autonome de la 0.17

Lancez `npm run build:bench` depuis la racine du dépôt. Le résultat `dist-bench/scripts/bench.html` se transporte dans un seul fichier. Les ressources et les mentions de licence y sont incorporées. Dans la distribution, ouvrez le banc depuis un navigateur récent compatible WebGL 2. Le fichier ne lit pas le profil et ne transmet aucun relevé.

Choisissez **112 infectés au port** ou **Travelling de 12 m**, puis Léger ou Haute qualité. Branchez le portable au secteur si nécessaire. Conservez la même alimentation, le même navigateur et la même qualité sur les trois machines. Cliquez sur **Lancer la mesure**, gardez la page visible et téléchargez le JSON. **Recommencer** rouvre la scène à froid. Cinq images de préchauffage précèdent les trois séries de 15 images de foule ou de 30 images du travelling. Le temps par image s’arrête à la confirmation de fin de rendu. Le 95e centile du délai de bout en bout inclut le temps passé à attendre la confirmation. Il ne faut pas le convertir en fréquence de jeu garantie.

L’outil partage le scénario et les calculs avec `scripts/profile-crowd.mjs` via `scripts/port-meter.mjs`. La fenêtre de référence mesure 960 × 540 avec un rapport de pixel de 1. Le profil léger réduit la cible à 528 × 297. Le titre du navigateur des relevés autonomes porte la mention « interactif » pour éviter de les mélanger avec les tests sans fenêtre. Comparez au moyen de `node scripts/compare-crowds.mjs poste1.json poste2.json poste3.json`. Le contrôle rejette les pilotes logiciels et les séries incompatibles. Un navigateur peut masquer ou simplifier les informations de la carte. La mémoire WebGL est comptée en ressources. Une mesure de VRAM en octets nécessite un outil du constructeur.

Après compilation, `npm run smoke:bench` charge le fichier seul sur un port local dans Chromium, coupe la connexion du navigateur, contrôle le nombre d’images et valide le rapport exporté. L’option `SHOT_DIR` désigne un dossier existant qui recevra l’image du résultat et les mesures. Le pilote logiciel peut avoir besoin de plusieurs minutes.
