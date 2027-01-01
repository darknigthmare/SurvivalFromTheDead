# Corps à terre et retour des rivaux · 0.19

## Reconnaître le danger

Après un combat, regardez le corps au sol et visez directement la partie touchée. Une balle peut encore sectionner un avant-bras ou une jambe sous le genou, détacher la tête ou ouvrir le tronc. À moins de 2,45 m, une frappe au corps à corps dirigée vers le bas peut aussi atteindre le corps. Un couvert ou un véhicule interposé garde la priorité. Les plaques intactes continuent de protéger la tête et la poitrine des infectés blindés.

Un rival humain tué sans blessure mortelle à la tête peut se relever. La morsure d’un infecté accélère le processus. Un râle, puis de petites contractions du poignet et de la mâchoire, annoncent le réveil environ 1,6 seconde à l’avance. La destruction de la tête avant le réveil empêche le retour. Les jambes manquantes modifient la démarche et la perte des deux jambes oblige le revenant à ramper.

Le réglage **Démembrements et projections de sang** masque les plaies, les membres séparés, les projections et les altérations de peau ajoutées. Chaque client choisit son affichage. Les blessures et le risque de réveil restent identiques pour les autres joueurs.

## Règles de simulation

- Le serveur conserve l’identifiant du rival, son orientation et l’état de ses blessures. Il valide la mort humaine, le sac et les points une seule fois. La transformation ne réinscrit personne parmi les concurrents vivants et ne rend ni arme ni équipement au revenant.
- Le retour commence entre 4,2 et 7,84 secondes après une mort infligée par un infecté, entre 8,4 et 12,04 secondes sinon. La durée dépend de l’identifiant. Le revenant est vulnérable pendant le redressement. Il ne recommence à poursuivre qu’après 2,08 secondes, ou 1,25 seconde pour un rampant.
- Un retour se fait avec 55 points de vie ou 36 si le tronc est ouvert. Chaque avant-bras manquant réduit la puissance de frappe. Un revenant ne se transforme qu’une fois et sa seconde mort ne donne pas de récompense supplémentaire.
- Les dégâts sur les restes se cumulent par zone. Les seuils sont de 24 pour une extrémité, 31 pour la poitrine ou le ventre et 47 pour une brute. La balle conserve sa puissance résiduelle après traversée d’un obstacle.
- Les corps inertes restent au moins 2,6 secondes. La simulation en garde ensuite jusqu’à douze dans un rayon de 64 m autour des joueurs actifs, pendant 46 secondes au maximum. Elle libère de la place pour les vagues et préserve les rivaux en cours de transformation. La défense du refuge applique une durée propre de 16 secondes.

## Rendu, réseau et limites

Le solveur de chute partagé utilise 19 points, 84 pas à 72 Hz et des contraintes de distance entre articulations. La simulation reconstitue à la demande les volumes de tir sur les segments. Le rendu conserve l’impulsion initiale de chute même si une seconde balle touche un corps déjà au sol. La reprise de contrôle des os au réveil part de cette même pose.

Le serveur transmet la description de la chute, les pertes de membres, les ouvertures du tronc et le retour. Les trajectoires des fragments, les taches de sang et les détails de surface sont calculés localement. Un client qui rejoint tard récupère les blessures persistantes. Les fragments détachés sont décoratifs et leur position finale ne fait pas partie de la sauvegarde.

Les volumes d’impact approchent la silhouette. Les vêtements, sacs et petites pièces d’équipement peuvent traverser localement le sol ou le décor, notamment pendant le passage entre animation et chute. Les surfaces organiques suivent le thorax et utilisent des maillages partagés, des traces de décomposition et un matériau procédural. Les côtes, les tissus et les anses intestinales apparaissent en gros plan, jusqu’à 16 m ou 10 m en profil économique. Les lésions préexistantes de certains infectés varient avec leur identité. La décomposition ne simule pas le vieillissement biologique des corps.

La conversion vise les rivaux contrôlés par le jeu. Les coéquipiers à terre restent secourables, les civils gardent leurs règles de mission et la mort du joueur conserve son déroulement propre. Les corps disparaissent avec le secteur quitté.

## Vérification

Depuis la racine du dépôt avec Node 22 et les dépendances installées, exécuter les commandes suivantes.

```sh
node --test tests/body19.test.mjs tests/ballistics.test.mjs tests/models-dynamics.test.mjs tests/models-rescue.test.mjs
SFTD_CORPS_VIEWS=/tmp/sftd-corps19 node scripts/remains-smoke.mjs --software
```

Le contrôle WebGL utilise Chromium. Il produit huit vues sur un plateau de contrôle, avec un rival avant et après transformation ainsi qu’un infecté vu de près avec et sans effets. La variable `CHROMIUM_PATH` permet d’indiquer un autre exécutable. Sans `SFTD_CORPS_VIEWS`, le test vérifie les rendus en mémoire.
