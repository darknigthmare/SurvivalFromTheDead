# Appuis et discrétion à bord

## Lire les sons

Sur les [trois vols](VOL.md), **L** permet de s’accroupir ou de se relever. Avancez lentement au milieu de l’allée. Une montée en régime du moteur réduit la portée des pas. Chaque pas entendu augmente l’alerte, qui diminue entre deux bruits. L’alarme de routine peut être franchie en silence tant que tous les membres actifs restent accroupis et discrets. Un choc de bagage, une présence trop proche ou un tir peuvent provoquer un réveil anticipé. Le signal final réveille les occupants encore immobiles.

| Vol | Cycle du moteur | Portée d’un pas au calme puis au régime maximal | Portée du choc au calme | Signaux de routine | Dernier signal |
| --- | ---: | ---: | ---: | ---: | ---: |
| Cargo | 5,7 s | 6,70 puis 2,55 m | 10,40 m | 2,45 et 11 s | 14 s |
| ML 218 | 6,3 s | 4,70 puis 2,54 m | 8,10 m | 2,80 s | 8 s |
| Aster 07 | 4,9 s | 5,65 puis 2,60 m | 9,10 m | 2,80 s | 8 s |

Le test acoustique garde le récepteur à 3 m des pas. Il simule une vitesse de marche de 4 m/s et une course à 6 m/s. Le choc du bagage est isolé à 4 m après un basculement de 0,32 s. Chaque cellule compare deux départs du stimulus, d’abord au régime minimal puis au régime maximal. Le moteur poursuit son cycle pendant la mesure. Les temps correspondent au nombre de pas de simulation écoulés à 60 Hz jusqu’à la première réaction.

| Vol | Marche | Course | Bagage |
| --- | ---: | ---: | ---: |
| Cargo | 0,53 puis 1,05 s | 0,27 puis 0,52 s | 0,35 puis 0,35 s |
| ML 218 | 0,78 puis 1,57 s | 0,52 puis 0,52 s | 0,35 puis 0,35 s |
| Aster 07 | 0,53 puis 1,05 s | 0,27 puis 0,52 s | 0,35 puis 0,35 s |

Les portées sont des réglages de jeu. Aucun niveau sonore physique en décibels n’est simulé. Le serveur arbitre les réactions, conserve le déplacement résiduel vers le pas suivant et transmet l’instant des chutes pour animer les bagages après une reconnexion.

## Suivre la même personne

La graine choisit la position du premier cas parmi des sièges installés ou des points au sol. Le passage d’un voyageur blessé à l’état infecté conserve le même objet de simulation. Le client le retrouve par son identifiant lorsque sa liste change. Le modèle garde le gilet, le visage et les blessures. La coloration de la peau et du regard évolue avec le redressement. Au début, le squelette mêle la pose du voyageur et celle de l’infecté, avec compensation des 72,4 cm de hauteur du brancard.

Le contrôle compare la tête, les deux poignets et les deux chevilles avant et juste après le changement d’état, à temps de simulation égal. La tolérance est de 1 mm sur les deux vols. La vérification visuelle suit un voyageur du ML 218 sous deux angles simultanés pendant 4,7 s. La scène de contrôle utilise la cabine et le personnage du jeu avec une transformation et une blessure mortelle déclenchées par script.

## Contrôler les appuis

Le rythme dépend du chemin parcouru par le personnage affiché. Au contact, la cheville conserve sa cible dans le repère du monde. Le bassin descend selon la portée disponible des deux jambes. Au retour, le pied se dégage avant de retrouver sa cible suivante. L’escalier utilise la face supérieure de chaque marche. La rampe suit le vérin du cargo. Une portière est accrochée par un rayon sur le maillage du véhicule. L’ancrage local suit la carrosserie tant que le bras peut atteindre la prise. La poignée de la porte 2 de l’avion tourne puis descend avec le panneau.

- La poursuite d’un marcheur en soute dure sept secondes à 30, 60 et 120 Hz. Le test exige au moins dix prises d’appui et compare chaque cheville à la première position de sa phase de charge. La dérive horizontale doit rester sous 1 mm.
- En escouade, la position affichée et la pose sont calculées ensemble. Le contrôle fait progresser un marcheur à 1,6 m/s en recevant dix messages par seconde pour un affichage à 60 Hz. À 5, 14 et 25 m, sur les deux profils et deux terrains, la cheville en charge reste sous le millimètre de dérive pendant les deux secondes de chaque essai. La position et le squelette des silhouettes lointaines à cadence réduite sont maintenant actualisés sur la même image. Le contrôle exécute la mise à jour 3D du client, sans dessiner les pixels.
- La rampe bouge pendant onze secondes. Le test compare la hauteur des semelles au panneau articulé. Il vérifie aussi la hauteur de toutes les marches et parcourt les dix-huit premières marches de Bellevue dans les deux sens.
- La voiture tourne et avance à 30, 60 et 120 Hz. Une fois la prise établie, le poignet doit rester à moins de 1 mm du même point dans le repère de la carrosserie. Devant la porte de l’avion à portée de bras, le contrôle compare le poignet du joueur à la poignée elle-même sur les versions gauche et droite, avec la même tolérance.

Le seuil de 1 mm concerne les positions des os aux instants testés. Les doigts et les semelles souples ne sont pas simulés individuellement. Les sauts, chutes, corps portés et membres arrachés gardent leurs propres poses. Les silhouettes éloignées en foule dense peuvent utiliser une représentation simplifiée.

```sh
node --test tests/cabin-silence.test.mjs tests/models-contacts.test.mjs tests/cabin-wake.test.mjs tests/flight-view.test.mjs
```

## Repérer le transfert de poids

Au réveil, les épaules basculent et les mains prennent appui avant l’extension des genoux. Dans le cargo, les paumes suivent l’affaissement de la toile près de l’ourlet. Sur ML 218 elles se posent sur les accoudoirs. Au sol et sur le brancard, les bras poussent de part et d’autre du bassin. Lorsque l’allée est occupée, la pose attend avec les mains encore posées, puis la main côté allée se dégage en dernier sur le siège civil. Un bras manquant ne sert plus d’appui.

Le contrôle utilise les deux poignets du squelette et un point de contact dans chaque paume. Il couvre les 27 assises en toile installées, les 22 sièges civils côté allée, les deux positions au sol et les deux types de voyageur transformé. Il alterne passage libre et passage occupé. Pendant la charge, chaque paume doit rester à moins d’un millimètre de sa hauteur de référence et de sa première position horizontale. Cette mesure porte sur des repères anatomiques liés aux os. Une vérification WebGL complémentaire montre le voyageur en entier et la main côté allée dans le même plan de deux secondes.

## Réagir au roulis

Au premier mouvement des bagages, relâchez le sprint ou accroupissez-vous. Les personnages debout compensent avec les genoux, le bassin et le torse. Les bagages sur roues accélèrent le long de la pente, rebondissent contre le bord de l’allée et ralentissent plus vite une fois renversés. La détection d’une chute utilise leur position courante. Le mode de caméra stable conserve les déplacements, les gestes et les sons, sans incliner le regard du joueur.

| Appareil | Début de la première rafale | Déplacement maximal observé d’un bagage | Dérive latérale sur 22 pas de sprint |
| --- | ---: | ---: | ---: |
| Cargo | 2,14 s | 40 cm | 6,8 cm |
| ML 218 | 2,61 s | 51 cm | 5,7 cm |
| Aster 07 | 3,26 s | 40 cm | 6,6 cm |

Les distances proviennent de la graine 1. Le premier essai suit les deux bagages pendant 430 pas à 60 Hz. Le sprint commence à 2,74 s, 3,31 s et 3,88 s respectivement dans les trois allées. Le même déplacement accroupi reste dans l’axe à 1 mm près. La relève en équipe conserve la position, la vitesse, le pivot et le dernier choc de chaque bagage. Les rafales suivent une chronologie écrite. Le calcul utilise un plan incliné avec gravité, frottement et rebond aux bords de l’allée. Les bagages ne font pas office de barricades.

### Origine du rééquilibrage

La réception du saut dans [FAIR 1, jumping.bvh](https://github.com/facebookresearch/AnimatedDrawings/blob/b859684857519c7424da51a0b0862fbd1fd258f4/examples/bvh/fair1/jumping.bvh) fournit la flexion, le retour du buste et le mouvement asymétrique des bras. La prise appartient au jeu de données Animated Drawings de Meta, sous [licence MIT](../src/art/fair-motion.txt). Les images 347 à 527 incluses, comptées à partir de zéro, couvrent 2,894674 à 4,396234 s. L’extrait déjà employé pour le saut aérien s’arrête à 2,86 s.

Le script `scripts/bake-capture.mjs` prend une image sur six et calcule 31 poses. Chacune comporte dix angles et la compression relative du bassin. Les infectés debout et libres de leurs bras utilisent ce geste pendant la rafale. La direction du roulis détermine le bras qui part en premier. Les chevilles continuent de suivre le plancher. Un coup en cours garde la priorité. Le contrôle compare les deux paumes à des instants communs à 30, 60 et 120 Hz, avec une tolérance de 1 mm. Ce geste adapte une réception déjà enregistrée. Il n’y a eu ni nouvelle prise en studio ni mesure sur un avion réel.

## Détourner un infecté

Au port, frappez un rideau métallique fermé avec **F** puis éloignez-vous accroupi. Le coup inflige les dégâts habituels au rideau. Tant que le panneau tient, le bruit garde pour origine la face frappée. Un infecté situé derrière la cloison oriente la tête vers ce point. Il attend environ 0,32 s, en plus du délai de propagation, avant de chercher un passage. Les deux entrées d’un atelier sont réévaluées en fonction des rideaux, des barricades et des véhicules garés. Après avoir atteint le point entendu, le personnage balaye les lieux du regard pendant au plus 1,82 s. Le bruit ne transmet pas les déplacements suivants du joueur. Un adversaire directement visible ou une nouvelle alerte peut interrompre cette recherche.

Dans l’avion, la radio, les pas et les chutes de bagages peuvent aussi orienter l’attention. Dans le cargo, les deux passages autour du pupitre permettent de contourner la cloison. L’équipier accroupi derrière celle-ci cesse de guider l’infecté dès la perte du contact visuel. Le serveur conserve la source et l’échéance de recherche. Le client distant reçoit l’angle du regard.

Les essais parcourent les 26 ateliers avec un coureur, depuis le côté fermé jusqu’à la source par l’autre porte. Ils couvrent aussi un changement d’accès pendant le détour, le silence puis l’appel radio du cockpit, un coup réel de crosse en équipe et une reprise du serveur pendant l’écoute. Les distances et l’atténuation par les parois sont des paramètres de jeu. Le choix explicite entre deux accès concerne le cockpit et les ateliers. Les autres secteurs conservent leur navigation habituelle.

```sh
node --test tests/cabin-forces.test.mjs tests/infected-search.test.mjs tests/models-capture.test.mjs
```
