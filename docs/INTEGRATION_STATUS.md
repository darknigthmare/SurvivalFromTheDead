# État de l’intégration

## Massilia 0.7

Le [guide du jeu](../README.md) et les [contrôles reproductibles](MASSILIA.md) concernent le client livré depuis `index.html`. Il utilise `src/simulation.mjs` pour la soute, le largage, les combats et les issues. Le mode Siège fait le lien avec les groupes de `src/horde-aggregate.mjs`. La progression et la réserve sont conservées dans le navigateur.

En Escouade, le serveur `scripts/squad-server.mjs` utilise `src/team.mjs` et la simulation commune pour arbitrer les commandes, les caisses partagées, les blessés et l’évacuation. L’hôte peut jouer sur le même ordinateur. Les comptes d’escouade conservent les statistiques et crédits des parties terminées sur le serveur. Le salon lancé sur invitation conserve les projets du Poste Nord et un relais transférable. Un nouvel hôte reprend la simulation avec un nouveau lien, les joueurs retrouvent leur place par ordre d’arrivée. Les transactions de réserve, l’authentification publique, le transfert sans interruption et les essais sur Internet restent à développer ou à valider.

La ligne M2 fonctionne en groupe et en solo. Les Hautes-Terres sont accessibles en solo. Les bâtiments du nouveau secteur cumulent douze volées d’escaliers. Les serveurs HTTPS et WSS ont été éprouvés sur la boucle locale. Le site Vercel public reste à sa dernière version confirmée, la 0.5. Le quota quotidien de déploiements a bloqué la publication précédente.

Les modules `identity` et `outpost` gèrent respectivement l’ancien sac perdu au port et l’économie coopérative. Le module `acoustics` filtre les sons du moteur Web Audio. Les guides [Hautes-Terres](HAUTEURS.md), [Escouade](ESCOUADE.md), [Personnages](PERSONNAGES.md) et [Hébergement](HEBERGEMENT.md) permettent de reproduire les contrôles.

## Prototype historique

Le module `operation` et la démo `unified.html` restent consultables pour les essais initiaux. Leur boucle et leur règlement de partie sont indépendants du serveur d’Escouade. La fonction de règlement direct du prototype est réservée aux appels locaux de confiance.
