# Feuille de route et critères de validation

## Bilan des dix chantiers de Massilia 0.6

Le [guide de validation](MASSILIA.md) précise les scénarios reproductibles et les limites observées.

| Chantier | Disponible pour essai en 0.6 | Prochaine preuve attendue |
| --- | --- | --- |
| Personnages | Peau, regard, expressions, cheveux et réactions aux blessures | Comparer les visages de jour et de nuit à 1 m et à 5 m, améliorer les mains et les vêtements. |
| Animation | Chutes articulées et franchissement des obstacles | Jouer les transitions sur des escaliers et corriger le glissement des appuis. |
| Métro | Deux stations, deux itinéraires et une évacuation ferroviaire en solo | Permettre à une escouade de se séparer entre la rue et les quais, puis de se retrouver. |
| Véhicules | Pilotage en groupe, poste de tir, pneus et groupes mécaniques endommageables | Garder les tirs et les sièges cohérents avec 150 ms de latence. |
| Santé | Hémorragies, fractures, bras atteint et antidote | Permettre de transporter et soigner un équipier à couvert. |
| Destruction | Rideaux, bancs, auvents et feux propagés | Relier la destruction aux couverts acoustiques. |
| Météo | Cinq zones inondables, freinage, dérive et extinction des feux | Mettre en service des pompes de surface et vérifier les détours sous la pluie. |
| Refuge | Recrutement par mission, dialogues et veille de nuit | Faire intervenir les spécialistes dans la défense des différents accès. |
| Escouade | Hébergement sur le poste d’un joueur et sauvegarde des bilans | Vérifier une session distante via HTTPS et WSS, puis tester la reprise sur un hébergement permanent. |
| Performances | Filtrage des détails, occlusion, cadence des poses et compteur d’images | Mesurer le 95e centile du temps d’image sur ordinateur et téléphone physiques. |

## Grandes étapes
- P0: prototype déterministe de boucle avion/saut/horde/extraction, tests de transitions.
- P1: vertical slice FPS, collisions, armes, inventaire, 1 secteur fictif, IA locale, extraction physique, refuge.
- P2: hordes hiérarchiques, navigation dynamique, densité par cellule, simulation hors écran, GPU instancing, budgets mesurés.
- P3: serveur autoritaire, réplication par intérêt, validation des entrées, matchmaking, reconnexion, anti-cheat, tests de charge progressifs 8/32/64/100.
- P4: persistance transactionnelle, inventaire unique, règlement idempotent, économie, assurance, protection contre duplication.
- P5: Earth Centralisation, streaming géospatial, HLOD/LOD, frustum/occlusion culling, attribution et licences; carte Massilia pilote.
- P6: factions, contrats, modes, véhicules, météo, audio, animation, UI diégétique.
- P7: optimisation, accessibilité, QA, sécurité, déploiement.
## Mutualisation à auditer
https://github.com/darknigthmare/earth-centralisations : cartographie 1:1 et composants génériques. Dead World: assets et survie; Jurassic Arsenal: population/destruction; Yautja Hive Warriors: foules; SPEE: streaming. Vérifier branches, PR, licences, interfaces et versions avant import. Aucun import réalisé.
## Mesures
Ne déclarer une fonctionnalité terminée qu'après tests et preuve jouable. Cibles AAA et nombres de joueurs non validés. Séparer couverture documentaire, implémentation, tests et déploiement.
