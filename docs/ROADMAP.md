# Roadmap et critères de validation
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
