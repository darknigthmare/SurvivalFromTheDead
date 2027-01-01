# État de l’intégration

## Massilia 0.11

Le [guide du jeu](../README.md) et les [contrôles reproductibles](MASSILIA.md) concernent le client livré depuis `index.html`. Il utilise `src/simulation.mjs` pour la soute, le largage, les combats et les issues. Le mode Siège fait le lien avec les groupes de `src/horde-aggregate.mjs`. La progression et la réserve sont conservées dans le navigateur.

En Escouade, le serveur `scripts/squad-server.mjs` utilise `src/team.mjs` et la simulation commune pour arbitrer les commandes, les caisses partagées, les blessés et l’évacuation. L’hôte peut jouer sur le même ordinateur. Les comptes d’escouade conservent les statistiques et crédits des parties terminées sur le serveur. Le salon lancé sur invitation conserve les projets du Poste Nord et un relais transférable. Le fichier manuel redonne les places selon l’ordre d’arrivée. Un secours jumelé à l’avance peut aussi conserver les places automatiquement par ticket. Le casier facultatif et ses reçus restent sur le serveur qui les a créés. Il reste à vérifier les coupures réseau réelles, les comptes fédérés et le comportement sous forte charge pendant une partie complète.

La ligne M2 fonctionne en groupe et en solo. Les Hautes-Terres sont accessibles au groupe entier, à pied ou en véhicule. Les bâtiments du nouveau secteur cumulent douze volées d’escaliers. Les serveurs HTTPS et WSS ont été éprouvés sur la boucle locale. Le site Vercel public reste à sa dernière version confirmée, la 0.5. Le quota quotidien de déploiements a bloqué la publication précédente.

Les modules `identity` et `outpost` gèrent respectivement l’ancien sac perdu dans les trois secteurs et l’économie coopérative. Le module `acoustics` filtre les sons du moteur Web Audio. Les guides [Hautes-Terres](HAUTEURS.md), [Escouade](ESCOUADE.md), [Personnages](PERSONNAGES.md) et [Hébergement](HEBERGEMENT.md) permettent de reproduire les contrôles.

Les quinze modes solo proposent trois vols. Le [saut HALO](VOL.md), l’[armurerie](ARMES.md), les [opérations à quatre](OPERATIONS-COOP.md) et [Last Republic](PARIS.md) sont intégrés dans le client. Les anciens essais répartissaient les 100 connexions en 25 parties indépendantes. [Dernière vedette](DERNIERE-VEDETTE.md) ajoute des paliers de 16 à 100 connexions simulées dans un seul salon. Le format reste expérimental.

[Terre 1:1](TERRE.md) relie le SDK Earth Centralisations et les extraits OSM à la préparation des données. La géométrie, les collisions, le globe et les cartes restent disponibles hors ligne. Le SDK privé reste externe. Le [journal](CARRIERES.md) conserve carrières, dépôts et indices entre les opérations.

## Prototype historique

Le module `operation` et la démo `unified.html` restent consultables pour les essais initiaux. Leur boucle et leur règlement de partie sont indépendants du serveur d’Escouade. La fonction de règlement direct du prototype est réservée aux appels locaux de confiance.
