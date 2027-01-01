# NEX-13 · Combattre à portée de bras

Dans la soute, attendez le râle et le mouvement d’épaule. Sortez de l’axe avant le contact. Un infecté engagé termine son geste dans la direction annoncée. Il ne peut pas transférer son coup à un second équipier. La horde reste physique et peut refermer l’espace d’esquive. Les tirs continuent d’attirer les autres groupes.

## Avant l’alerte

Un marcheur qui n’a rien repéré laisse retomber ses bras. À distance, approchez dans son dos en surveillant les flaques, votre vitesse et les sources de bruit. Une silhouette vue, une trace, un mouvement proche, une détonation ou une consigne de horde peuvent lancer la poursuite. Lorsque la dernière piste s’éteint, les isolés reviennent au repos. Les vagues envoyées contre un objectif conservent leur destination.

Au départ du cargo, surveillez la banquette et le sol de la rampe. Un infecté au repos ne pousse personne et ne frappe pas. Le réveil déplace le buste puis les appuis vers l’allée. À bord des deux autres vols, évacuer un voyageur avant sa transformation retire ce danger. La transformation conserve la personne, sa tenue et la trace de sa blessure. L’animation de la marche utilise deux passages enregistrés, synchronisés sur les appuis. En réseau, les jambes et le corps parcourent le même segment confirmé, sur 80 ms au plus.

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

## Impacts et appuis

Une plaque touchée conserve les six derniers points distincts par infecté, casque compris. L’empreinte tourne avec la protection et reste visible à courte portée. Une reconnexion recharge les repères depuis le serveur. Les tirs répétés au même endroit ne percent pas l’acier.

Sur le blindé et la brute, l’insert de face et celui du dos arrêtent les balles. Le casque protège la calotte et l’arrière du crâne. Un impact métallique émet des étincelles et un son sec. Aucune perte de vie, aucun cumul sur le membre, aucune blessure ou interruption de frappe. Le bruit peut toutefois attirer d’autres infectés. La visière relevée laisse une ouverture de face. Le cou, le bas du ventre, les flancs et les membres restent exposés. Les protections sont des volumes de jeu projetés dans l’axe du tir. Un gilet de joueur garde sa propre règle d’usure.

Un infecté qui survit à la perte de deux appuis inférieurs ou d’une jambe et d’un bras s’abaisse puis rampe. L’autre main peut chercher le côté d’un obstacle, et les coups restent possibles à portée. Le grimpeur cesse de franchir et le nocturne ne peut plus accélérer. Les traces se projettent sur les premiers volumes rencontrés et les plafonds modélisés dans les cabines et les bâtiments de quartier. Les panneaux ouverts et l’eau ne conservent pas les impacts. Les lots plafonnent à 256 gouttes et 128 traces, qui s’effacent en 18 secondes.

## Animation et intensité

La course et la marche suivent la distance parcourue. Les changements de direction du modèle empruntent le chemin angulaire court. Chaque attaque mélange le transfert du poids, la flexion des genoux, la rotation du tronc, la contre-rotation du regard, les coudes et les poignets. La marche FAIR 1 sous licence MIT sert aussi aux familles rapides. Les frappes sont réglées sur le squelette du jeu. Les tests à 30, 60 et 120 Hz portent sur les pas de simulation, indépendamment de la cadence affichée.

Les huit familles ont des lésions localisées, un changement de teint, des yeux troubles et une dentition endommagée. Les traces restent liées au corps pendant le mouvement. Les débris suivent leur trajectoire, les extrémités des articulations se ferment et le sang retombe puis s’étale. Deux lots suffisent pour 256 gouttes et 128 traces sur le sol. Les traces sèchent et disparaissent en 18 secondes ou au changement de secteur. Les effets ne consomment aucun tirage de la graine de partie.

Désactivez **Paramètres → Démembrements et projections de sang** pour masquer les séparations et les gerbes. Cette option conserve la peau infectée, les vêtements tachés et les blessures qui déterminent les déplacements et dégâts. La présentation simplifiée peut donc montrer un bras déjà neutralisé. Les taches au sol sont planes et suivent imparfaitement les fortes pentes et les marches.

## Rejouer les contrôles

```sh
node --test tests/alertness.test.mjs tests/cabin-wake.test.mjs tests/contact.test.mjs tests/ballistics.test.mjs tests/models.test.mjs
```

Le test de contact isole un seul ennemi à un mètre. Il sépare le réveil, le cri et le franchissement de leur attaque ordinaire. Chaque famille effectue une frappe au contact et une seconde contre une cible qui sort de l’axe, à chacune des trois cadences. Un essai place un volet après le début du geste. D’autres vérifient l’interruption, les articulations et le nettoyage du secteur. Ces tests ne mesurent ni le taux de survie humain dans une horde ni la fluidité sur une carte graphique physique.
