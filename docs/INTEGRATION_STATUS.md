# État de l’intégration

## Massilia 0.8

Le [guide du jeu](../README.md) et les [contrôles reproductibles](MASSILIA.md) concernent le client livré depuis `index.html`. Il utilise `src/simulation.mjs` pour la soute, le largage, les combats et les issues. Le mode Siège fait le lien avec les groupes de `src/horde-aggregate.mjs`. La progression et la réserve sont conservées dans le navigateur.

En Escouade, le serveur `scripts/squad-server.mjs` utilise `src/team.mjs` et la simulation commune pour arbitrer les commandes, les caisses partagées, les blessés et l’évacuation. L’hôte peut jouer sur le même ordinateur. Les comptes d’escouade conservent les statistiques et crédits des parties terminées sur le serveur. Le salon lancé sur invitation conserve les projets du Poste Nord et un relais transférable. Le fichier manuel redonne les places selon l’ordre d’arrivée. Un secours jumelé à l’avance peut aussi conserver les places automatiquement par ticket. Le casier facultatif et ses reçus restent sur le serveur qui les a créés. Il reste à vérifier les coupures réseau réelles, les comptes fédérés et le comportement sous forte charge pendant une partie complète.

La ligne M2 fonctionne en groupe et en solo. Les Hautes-Terres sont accessibles au groupe entier, à pied ou en véhicule. Les bâtiments du nouveau secteur cumulent douze volées d’escaliers. Les serveurs HTTPS et WSS ont été éprouvés sur la boucle locale. Le site Vercel public reste à sa dernière version confirmée, la 0.5. Le quota quotidien de déploiements a bloqué la publication précédente.

Les modules `identity` et `outpost` gèrent respectivement l’ancien sac perdu dans les trois secteurs et l’économie coopérative. Le module `acoustics` filtre les sons du moteur Web Audio. Les guides [Hautes-Terres](HAUTEURS.md), [Escouade](ESCOUADE.md), [Personnages](PERSONNAGES.md) et [Hébergement](HEBERGEMENT.md) permettent de reproduire les contrôles.

Le client solo propose trois avions et onze modes. Les [vols](VOL.md) alternatifs, les escortes du réseau d’urgence, l’Infecté et la Guerre de factions sont des opérations solo. Les [nouveaux transports](SORTIES.md) et les [migrations](SURVIE.md) servent également à la simulation réseau. Les 100 connexions du test de charge se répartissent en 25 parties indépendantes.

## Prototype historique

Le module `operation` et la démo `unified.html` restent consultables pour les essais initiaux. Leur boucle et leur règlement de partie sont indépendants du serveur d’Escouade. La fonction de règlement direct du prototype est réservée aux appels locaux de confiance.
