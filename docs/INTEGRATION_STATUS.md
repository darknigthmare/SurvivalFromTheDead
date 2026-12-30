# État de l’intégration

## Massilia 0.6

Le [guide du jeu](../README.md) et les [contrôles reproductibles](MASSILIA.md) concernent le client livré depuis `index.html`. Il utilise `src/simulation.mjs` pour la soute, le largage, les combats et les issues. Le mode Siège fait le lien avec les groupes de `src/horde-aggregate.mjs`. La progression et la réserve sont conservées dans le navigateur.

En Escouade, le serveur `scripts/squad-server.mjs` utilise `src/team.mjs` et la simulation commune pour arbitrer les commandes, les caisses partagées, les blessés et l’évacuation. L’hôte peut jouer sur le même ordinateur. Les comptes d’escouade conservent les statistiques et crédits des parties terminées sur le serveur. Les salons actifs restent en mémoire. Les transactions d’inventaire côté serveur, une authentification publique et la reprise d’une partie après redémarrage restent à développer.

## Prototype historique

Le module `operation` et la démo `unified.html` restent consultables pour les essais initiaux. Leur boucle et leur règlement de partie sont indépendants du serveur d’Escouade. La fonction de règlement direct du prototype est réservée aux appels locaux de confiance.
