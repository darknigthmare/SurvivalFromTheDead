# White Death · Opération Aiguille Blanche

Choisissez votre vol dans **Solo → White Death** ou votez pour cette destination en [escouade de deux à quatre](OPERATIONS-COOP.md). Le parachute s’ouvre au-dessus du Val des Cerfs, à 2 130 m. Dans la 0.8, Noor transmettait depuis les Alpes et le sauvetage se déroulait à Massilia. Cette opération ajoute le terrain et le sauvetage sur place. L’ancien témoignage reste jouable dans le réseau d’urgence.

## Ramener Noor et les noms

1. **N, infirmerie ouest**. Après le saut, tournez à gauche puis traversez le pont balisé _Secours_. Approchez de Noor à moins de 2,6 m et utilisez **Interagir**. Dès cet instant, les infectés peuvent la blesser. Elle traverse les portes et les ponts à pied.
2. **R, observatoire est**. Cherchez le dôme et son télescope. À 2,45 m du terminal, lancez la copie. Pendant quatre secondes, gardez Noor à portée du terminal (5 m) et surveillez les deux portes. La sortie de zone, un obstacle entre vous et le poste ou la chute de Noor interrompt la copie. Une seule copie vaut 160 crédits de butin. Le témoignage des Remnants confronte la date des bracelets à celle de la liste imprimée.
3. **H, héliport sud-est**. Retraversez la gorge. Appelez l’hélicoptère et tenez le cercle de 4,8 m ensemble pendant huit secondes.
4. **T, télécabine nord**. Pour éviter la seconde traversée, remettez d’abord le courant à **F**, dans l’atelier au sud du pont ouest. On peut le faire avant de retrouver Noor. Après la copie, revenez vers la gare et appelez la cabine. La même défense de huit secondes s’applique.

Si Noor tombe, approchez à moins de 2,4 m pour la relever. Elle repart avec 65 points de vie et trois secondes de répit. Recommencer une copie ou un appel ne multiplie ni la prime ni les renforts. La mort du joueur fait perdre le butin de cette sortie. Les contrats **White Death** et **Dernière cabine** se valident uniquement à l’extraction.

## Lecture du niveau

```text
          Nord · plateau à +8 m
    N Infirmerie ─── T Gare ────── R Observatoire
         │             │              │
      Secours        Relais          Dôme
~~~~~~~~~╪~~~~~~~~~~~~~╪~~~~~~~~~~~~~~╪~~~~~~~~~~ torrent
         │             │              │
    F Atelier       Parachute      Refuge du Cerf
                       ↓              H Héliport
          Sud · plateau à 0 m
```

Le raccourci de l’atelier s’anticipe depuis le parachute. Les trois traversées offrent un pont direct vers chaque repère, avec des voies latérales au pied et à la tête des rampes. La traversée centrale de 9,6 m laisse davantage de place aux esquives. Les deux ponts extérieurs font 7,6 m de large. Chaque rampe monte de 8 m en 32 m de projection horizontale. Le rebord du plateau coupe la visée rasante depuis le sud. La tour rouge et blanche se détache au centre dans l’axe du pont du relais. Les entrées de 3,6 m laissent passer l’escorte dans les deux sens.

Le terrain jouable mesure 208 × 208 m. La grille de navigation à pas de 1 m comporte 29 947 cellules reliées au point de départ. Obstacles, rayons de tir, plan et modèles utilisent les coordonnées de `src/alps-layout.mjs`. La hauteur des meubles, des façades et du sol sert au combat. Les pignons, le télescope et les branches restent décoratifs. Aucune traversée n’impose un saut. La course atteint 7,4 m/s, la marche 4,5 m/s, le saut 5,2 m/s au départ sous une accélération de 14 m/s². Noor suit à 4,7 m/s et accélère à 5,8 m/s au-delà de 6 m.

Les 24 caches du secteur comprennent des munitions, des soins, des provisions et des objets de valeur. Les colis préparés à bord d’Aster 07 s’ajoutent près du point de chute. L’exposition initiale comprend jusqu’à 22 infectés avec un recul de 12 m par rapport à l’atterrissage. La copie attire jusqu’à trois renforts. La gare en attire trois et l’héliport cinq, sous réserve de la capacité en acteurs, d’un emplacement libre et d’une distance de sécurité de 11 m.

**Blizzard.** Sur un cycle de 52 s, une alerte intervient à 16 s. La visibilité chute entre 19 et 25 s, reste réduite jusqu’à 34 s puis revient à la normale à 40 s. Le brouillard et le bruit du vent réduisent la détection des infectés. La perte de chaleur passe de 0,83 à 3,43 points par seconde. Sous 25 %, la fatigue freine le sprint et la récupération du souffle. Les quatre bâtiments ouverts rendent 3 points par seconde. Les six braseros **+** en rendent 24 par seconde à moins de 4 m. Le froid seul ne retire aucun point de vie.

## Mesures reproductibles

Lancer `node --test tests/alps.test.mjs` dans le dépôt. Le scénario de parcours commence à la réception du parachute, graine 113, 60 pas par seconde. Les contrôles suivent un chemin calculé par le navigateur du jeu. L’essai calme retire les ennemis et conserve la marche. L’essai armé sprint quand possible, s’arrête pour viser à moins de 22 m, recharge et se soigne. Les deux essais attendent Noor, copient le registre puis défendent la sortie. Les distances sont mesurées au sol en projection horizontale.

| Route et essai | Distance |       F |    Noor | Arrivée R | Arrivée sortie | Extraction | Infectés abattus |
| -------------- | -------: | ------: | ------: | --------: | -------------: | ---------: | ---------------: |
| H, marche      |  497,5 m |       — | 43,72 s |   77,32 s |       114,60 s |   122,58 s |                0 |
| T, marche      |  440,7 m | 17,67 s | 44,15 s |   77,77 s |       102,00 s |   109,98 s |                0 |
| H, combat      |  497,8 m |       — | 32,92 s |   62,73 s |        93,10 s |   101,80 s |               23 |
| T, combat      |  440,9 m | 12,45 s | 33,12 s |   63,20 s |        83,02 s |    91,50 s |               22 |

Le raccourci économise 56,9 m et 10,30 s dans l’essai armé. Son coût principal est la décision précoce de rejoindre F. Le premier pic de tempête coïncide avec l’arrivée à N en sprint. Le second tombe pendant le retour de R. La cible de 90 à 140 s pour une sortie dirigée est compatible avec ces parcours simulés. Il reste à observer des personnes découvrant la carte, notamment leur lecture du détour F et leur réaction à une réanimation sur le pont. Cette mesure exclut les vols, la fouille libre, le temps de rendu et les détours de découverte.

## Production

Le modèle de télécabine et sa suspente sont produits par `scripts/blender_alps.py`. Pour les régénérer, lancer `blender -t 3 -b --factory-startup --python-exit-code 1 -P scripts/blender_alps.py`. Le jeu charge `src/art/alps.glb` à l’entrée dans le mode. Le relief, les aiguilles, les ornières, les charpentes, le dôme, les balises et les panneaux sont générés localement. Le bonnet et la trousse suivent le squelette animé de Noor, y compris pendant une chute. Le massif est fictif. Il n’utilise aucun relevé géographique ni modèle extrait d’un autre jeu.

Le contrôle visuel s’effectue avec le client WebGL sous Chromium. Une capture sert à examiner l’architecture et la signalétique, sans constituer un relevé de performances sur GPU physique. Le brouillard et les particules varient avec le cycle de tempête. Les limites du secteur restent fermées, les chalets hors mission ne sont pas visitables, et le secteur est réservé au solo.
