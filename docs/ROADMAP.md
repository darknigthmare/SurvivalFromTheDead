# Feuille de route et critères de validation

## Bilan des dix chantiers de Massilia 0.5

Le [guide de validation](MASSILIA.md) détaille les scénarios reproductibles et les limites observées. Les cibles ci-dessous précisent ce qui reste à vérifier ou à développer.

| Chantier | Disponible pour essai en 0.5 | Prochaine preuve attendue |
| --- | --- | --- |
| Personnages | Visages, cheveux, équipement, matériaux et deux niveaux de détail | Vérifier les silhouettes et les expressions à 1, 5 et 20 m de jour et de nuit. |
| Animation | Appuis, rechargement, blessures, chutes articulées et conduite de la moto | Mesurer glissement des pieds et pénétrations sur une pente et un escalier. |
| Ville | Quatre intérieurs et une rocade dans un secteur de 220 × 190 m | Relier la billetterie à un quai souterrain et proposer deux issues distinctes. |
| Horde | Trois vagues en Siège et 720 entités suivies par groupes ou individuellement | Mesurer le coût d’une convergence à l’écran et suivre les effectifs par rue. |
| Météo | Sol mouillé, abris, lumière intérieure et poussière | Évaluer les transitions de pluie et la visibilité sur une carte graphique intégrée. |
| Véhicules | Trois modèles, six emplacements, consommation, chocs et réparation en solo | Synchroniser un conducteur et un passager, y compris si le conducteur se déconnecte. |
| Refuge | Groupe électrogène, trois postes et trois spécialistes | Rendre une mission de recrutement jouable pour chaque poste. |
| Destruction | Vitres, barricades, barils et itinéraires recalculés | Vérifier que les portes articulées modifient les trajets et la propagation du bruit. |
| Escouade | Deux à quatre joueurs, autorité serveur, salons, réanimation et reconnexion courte | Tester la latence et les pertes de paquets sur un serveur distant. |
| Diffusion et performances | Clients HTML et web, serveur local transportable, publication Vercel | Mesurer les temps d’image sur téléphone et GPU physique. Valider le parcours depuis le domaine public. |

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
