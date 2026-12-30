# Massilia 0.8 · Approche discrète et migrations

Dans le port, surveillez les indications au-dessus de vos barres de santé et les flèches sur la carte. La fatigue influe sur le prochain sprint et sur la précision. Vos traces continuent d’attirer les infectés après votre départ.

## Rompre une poursuite

1. Cassez la ligne de vue en contournant un bâtiment. Un poursuivant garde la dernière position aperçue pendant 2,3 secondes. Évitez de vous arrêter sur vos propres traces.
2. Restez immobile en **visée** pendant environ deux secondes. Le clic droit est la commande initiale. **Camouflage** monte jusqu’à 60 % à découvert, 100 % près d’un couvert, sous une forte pluie ou dans la nuit du mode Horde. Une voiture garée peut servir de couvert. La valeur indique votre degré de discrétion. Même à 100 %, un infecté proche peut vous voir.
3. Continuez à viser pour avancer lentement. Le camouflage diminue à mesure que vous progressez. Relâcher la visée, courir, sauter, recharger, frapper ou tirer vous expose. Après un tir ou un coup de mêlée, il faut attendre 2,2 secondes avant de recommencer à se dissimuler. Une hémorragie empêche le camouflage.
4. Si plusieurs rues sont encombrées, lancez un leurre sonore. Une fois la voie dégagée, éloignez-vous du bruit. Les ennemis au contact restent dangereux.

Une visée immobile réduit surtout la portée d’acquisition visuelle. Un marcheur qui voit habituellement à 17 m peut encore repérer un survivant entièrement dissimulé à environ 4,4 m par temps sec. Un nocturne distingue mieux les silhouettes dans l’obscurité et la pluie. En équipe, un membre exposé peut détourner l’attention d’un équipier caché.

## Interpréter les alertes

| Indication | Cause | Action utile |
| --- | --- | --- |
| Odeur forte | Course, portage, saignement ou infection à partir de 45 % | Pansez la blessure avec **H**, réduisez l’effort, buvez puis changez d’itinéraire. |
| Fatigue | Course prolongée avec du poids ou transport d’un blessé | Arrêtez-vous à couvert, montez à bord ou consommez une provision avec **C**. |
| Tremblements | Fatigue, bras touché, fièvre ou santé critique | Visez pour réduire le mouvement de 66 %. Soignez la cause avant un tir lointain. |
| Éclair · Repérable | Éclair pendant une approche discrète | Restez derrière un obstacle le temps du flash. L’effet du camouflage revient ensuite. |

Le sac chargé à 15 kg accroît le coût en fatigue de 69 %. La récupération de l’endurance peut ralentir de 44 % au maximum. Le repos à bord est plus efficace qu’à pied. Les tremblements déplacent le canon et le point d’impact sans imposer de mouvement de caméra. Avec les mouvements visuels désactivés, un point de visée indique la déviation lorsque le tremblement est sensible.

**C** utilise de l’eau si l’endurance est à 60 ou moins et qu’il reste une bouteille, ou si vous n’avez plus de nourriture. Une bouteille réduit la fatigue de 45 points et l’odeur de 45 %. Une ration réduit la fatigue de 64 points. Les provisions peuvent servir en cas de fatigue même si santé et endurance sont pleines.

## Comprendre l’odorat des infectés

Une piste est une suite de positions datées. Un dormant peut se réveiller sur votre passage et un poursuivant peut retrouver votre itinéraire. L’odeur des pas décroît, reste à l’étage où elle a été déposée et ne traverse pas les cloisons pleines. Les rivaux humains ne la perçoivent pas. En véhicule vous ne déposez plus de piste.

Une trace dure jusqu’à neuf secondes au sec et trois sous une pluie maximale. Les précipitations réduisent aussi la portée des appels et des tirs entendus par les infectés. La pluie freine les colonnes dans les rues, surtout dans les zones inondées. Les effets de l’orage ne s’appliquent pas dans le métro.

## Lire les mouvements sur la carte

À la deuxième vague, six colonnes commencent à traverser le port depuis le Fort, les quais ouest et est, les Docks, le commissariat et Saint-Roch. Les cercles indiquent leur position, les flèches leur direction et les chiffres la réserve encore en marche. Le radar réduit l’affichage aux groupes proches. Ces indications sont masquées en mode Hardcore.

À partir de la troisième vague, les renforts ordinaires proviennent de ces colonnes. Elles se dirigent vers les secteurs occupés en tenant compte du camouflage des équipiers. Un bruit, un leurre et l’appel d’une évacuation peuvent les faire bifurquer. Elles contournent les bâtiments, les véhicules garés et les incendies. À partir de 90 secondes au port, deux infectés peuvent quitter les colonnes à chaque cycle de 0,4 seconde au lieu d’un. Une colonne lointaine risque donc d’arriver après l’annonce d’une vague.

**Seuls des adversaires présents physiquement peuvent vous attaquer.** Les groupes en marche ne retirent aucun point de vie et ne ferment aucun secteur. La réserve initiale de ces six colonnes est de 324 en solo et 408 en escouade. Ce décompte exclut les ennemis déjà présents, les attaques de mission et les renforts spéciaux. Siège conserve sa propre simulation. Le mode infini continue ses vagues après épuisement de la réserve.

## Vérification

Depuis la racine du dépôt, lancez `node --test tests/survival-front.test.mjs`. Les contrôles utilisent des positions et des vues connues.

- Un exercice à 30, 60 et 120 Hz compare le coût du portage. La visée, le repos, les provisions et les blessures sont testés dans la simulation.
- Deux équipiers dos à dos surveillent pendant 120 secondes simulées six groupes en approche. Le test demande 96 apparitions, élimine chaque nouvel arrivant et contrôle la réserve à chaque pas. Les positions d’arrivée doivent être masquées pour tous les équipiers et distantes d’au moins 16 m.
- Le retour d’un infecté éloigné dans sa colonne conserve son identité et sa vitesse. Le relais d’hôte est vérifié pendant une marche en cours, avec les traces, la fatigue et sept renforts attendus.

Les essais contrôlent des trajectoires et les règles de détection. Ils ne mesurent pas la difficulté perçue ni les performances du réseau sous forte latence. Pour le transport sanitaire et les itinéraires souterrains, consultez [Sortir ensemble](ESCOUADE.md).
