# NEX-13 · Combattre à portée de bras

Dans la soute, attendez le râle et le mouvement d’épaule. Sortez de l’axe avant le contact. Un infecté engagé termine son geste dans la direction annoncée. Il ne peut pas transférer son coup à un second équipier. La horde reste physique et peut refermer l’espace d’esquive. Les tirs continuent d’attirer les autres groupes.

## Reconnaître la menace

Mesures pour une cible immobile au même étage. La portée part du bord du cylindre de l’infecté et va jusqu’au centre de la cible. Ajoutez le rayon pour obtenir la distance entre les deux centres. La frappe est vérifiée au premier pas de simulation qui suit la préparation. La récupération indique le temps de retour de la pose. L’infecté reprend sa marche après 60 % de cette durée. Un délai supplémentaire sépare deux frappes.

| Famille | Préparation | Portée | Récupération | Réponse possible |
| --- | ---: | ---: | ---: | --- |
| Marcheur | 0,46 s | 1,18 m | 0,72 s | Laisser partir le bras dominant et passer de l’autre côté. |
| Coureur | 0,26 s | 1,27 m | 0,67 s | Préparer le pas de côté avant la fin de sa course. |
| Brute | 0,71 s | 1,48 m | 1,04 s | Reculer dès que les deux bras montent. Le balayage est large. |
| Blindé | 0,54 s | 1,24 m | 0,88 s | Repérer le choc métallique. Les plaques encaissent les coups au torse. |
| Dormeur | 0,33 s | 1,16 m | 0,59 s | Passer bas et loin. S’il se relève, surveiller ses deux mains. |
| Hurleur | 0,43 s | 1,09 m | 0,67 s | Interrompre son appel avant l’émission. Les renforts déjà avertis continuent. |
| Grimpeur | 0,37 s | 1,25 m | 0,76 s | Surveiller la réception après un franchissement. |
| Nocturne | 0,30 s | 1,36 m | 0,91 s | Éviter la course en ligne droite. Son cône de frappe est le plus étroit. |

Une cloison fermée, une cible sortie du cône ou devenue hors de portée annulent les dégâts à l’impact. Une blessure grave à la tête ou la perte d’un membre peut interrompre le geste. Le recul continue de passer par les collisions du secteur. La perte d’un avant-bras réduit la puissance. Celle d’une jambe réduit l’allure. Quand les deux tibias manquent, la hauteur visée descend avec le bassin.

## Animation et intensité

La course et la marche suivent la distance parcourue. Les changements de direction du modèle empruntent le chemin angulaire court. Chaque attaque mélange le transfert du poids, la flexion des genoux, la rotation du tronc, la contre-rotation du regard, les coudes et les poignets. La marche FAIR 1 sous licence MIT sert aussi aux familles rapides. Les frappes sont réglées sur le squelette du jeu. Les tests à 30, 60 et 120 Hz portent sur les pas de simulation, indépendamment de la cadence affichée.

Les huit familles ont des lésions localisées, un changement de teint, des yeux troubles et une dentition endommagée. Les traces restent liées au corps pendant le mouvement. Les débris suivent leur trajectoire, les extrémités des articulations se ferment et le sang retombe puis s’étale. Deux lots suffisent pour 256 gouttes et 128 traces sur le sol. Les traces sèchent et disparaissent en 18 secondes ou au changement de secteur. Les effets ne consomment aucun tirage de la graine de partie.

Désactivez **Paramètres → Démembrements et projections de sang** pour masquer les séparations et les gerbes. Cette option conserve la peau infectée, les vêtements tachés et les blessures qui déterminent les déplacements et dégâts. La présentation simplifiée peut donc montrer un bras déjà neutralisé. Les taches au sol sont planes et suivent imparfaitement les fortes pentes et les marches.

## Rejouer les contrôles

```sh
node --test tests/contact.test.mjs tests/ballistics.test.mjs tests/models.test.mjs
```

Le test de contact isole un seul ennemi à un mètre. Il sépare le réveil, le cri et le franchissement de leur attaque ordinaire. Chaque famille effectue une frappe au contact et une seconde contre une cible qui sort de l’axe, à chacune des trois cadences. Un essai place un volet après le début du geste. D’autres vérifient l’interruption, les articulations et le nettoyage du secteur. Ces tests ne mesurent ni le taux de survie humain dans une horde ni la fluidité sur une carte graphique physique.
