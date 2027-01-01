# Appuis du corps et empreintes sur l’Aiguille Blanche

## Virages et changements de posture

Une chaussure pouvait rester fixée au sol jusqu’à un demi-tour complet du corps. Ses axes finissaient par s’inverser et les chevilles par se croiser. Le joueur en vue subjective ou extérieure, les humains et les infectés partagent maintenant une reprise d’appui en deux temps. Le pied intérieur ouvre le virage puis le second suit. La plante quitte le sol sur un arc de 5,8 cm au maximum. Pendant l’appui, sa position est conservée dans le repère du décor, y compris si le corps recule ou reçoit un choc latéral.

La cuisse entraîne le genou dans le sens de la chaussure. La cheville tient compte de l’inclinaison initiale du tibia. Le genou fléchit de 0 à 142° sur un seul axe. La plage du pied par rapport au tibia est comprise entre −44,7° et +32,1°. La rotation latérale et le dévers se partagent une enveloppe elliptique de demi-axes 19,5° et 15,4°, qui se réduit en forte flexion. Ces valeurs sont les limites du squelette du jeu.

La hauteur du bassin suit les deux appuis. En butée, le talon ou la pointe peuvent se soulever. Le calcul du relief Terre tient compte des pentes longitudinale et transversale. À Bellevue, chaque semelle prend la hauteur de la marche sous le pied et la foulée se raccourcit. Au sol, le poignet d’un infecté rampant se lève avant d’avancer, davantage sur les marches. Les poses de transport et de chute conservent les butées des genoux et des chevilles.

## Mesure des écarts

Le test de pivot dure six secondes. Il fait tourner le joueur puis inverse le sens à 3,16 rad/s, regard dirigé vers ses pieds. L’écart latéral entre les deux chevilles et le cap de la chaussure sont exprimés relativement à l’orientation du personnage.

| Fréquence | Écart minimum debout | Écart minimum accroupi | Cap maximum debout | Cap maximum accroupi |
| --- | ---: | ---: | ---: | ---: |
| 30 Hz | 19,58 cm | 21,17 cm | 37,51° | 36,43° |
| 60 Hz | 19,22 cm | 21,17 cm | 40,36° | 38,65° |
| 120 Hz | 19,23 cm | 21,23 cm | 41,42° | 39,47° |

Sur un second trajet de cinq secondes, un infecté marche à 1,31 m/s puis, dans un essai indépendant, rampe à 0,53 m/s. Le mouvement comporte un lacet oscillant, une poussée latérale de 6,8 cm et un recul de 11,2 cm. La rampe du cargo change d’inclinaison. Le dernier parcours suit les marches de Bellevue.

La dérive est la plus grande distance horizontale depuis le **premier** point de chaque appui continu. Le marqueur est l’articulation de la cheville à 11,7 cm du sol, ou le talon de la paume à 4 mm. Le premier contrôle isole l’appui stabilisé à 0,01 mm près pour la cheville et à 0,00001 mm pour la main. Le second accepte un écart vertical de ±3 mm pour inclure la prise et la perte d’appui. Les seuils de dérive horizontale sont respectivement de 1 et 5 mm.

| Surface | Fréquence | Cheville, écart maximal en cm | Paume, écart maximal en cm | Mesures cheville / paume |
| --- | ---: | ---: | ---: | ---: |
| Sol | 30 Hz | 0,000 | 0,085 | 139 / 36 |
| Sol | 60 Hz | 0,000 | 0,215 | 295 / 76 |
| Sol | 120 Hz | 0,406 | 0,211 | 616 / 153 |
| Cargo | 30 Hz | 0,000 | 0,117 | 142 / 49 |
| Cargo | 60 Hz | 0,000 | 0,143 | 301 / 101 |
| Cargo | 120 Hz | 0,407 | 0,225 | 625 / 205 |
| Bellevue | 30 Hz | 0,000 | 0,085 | 165 / 36 |
| Bellevue | 60 Hz | 0,000 | 0,215 | 350 / 72 |
| Bellevue | 120 Hz | 0,412 | 0,211 | 730 / 150 |

Ce tableau donne les écarts du second contrôle, arrondis à 0,001 cm. Les mesures d’appui stabilisé passent sous 0,001 cm sur ces parcours. Ces mesures concernent les os et le point de contact de la main. La déformation du cuir, les frottements des vêtements et les intersections entre les volumes de collision restent hors mesure. Les réapparitions, les téléportations et les rotations instantanées de plus de 71° par rapport à l’appui peuvent provoquer un recentrage de la jambe.

## Traces et météo alpine

Les semelles du joueur, de Noor, de ses équipiers et des infectés animés près de la caméra marquent la neige lorsque le pied reprend son appui. La pose finale de la cheville donne la position de la semelle, sa taille et son orientation. Les deux chaussures ont des rainures en miroir. Les personnages immobiles, dans les airs, portés ou rampants ne génèrent aucune nouvelle trace de pas. Les marques restent locales au rendu de chaque joueur et ne sont pas sauvegardées.

La neige comble les traces selon le temps simulé et l’intensité du blizzard. Avec une météo constante, une empreinte s’estompe en 72 secondes par temps calme ou en 12 secondes au plus fort de la tempête. La neige fraîche atténue aussi les ornières. Un seul maillage garde les 128 dernières marques en qualité réduite ou 384 en qualité normale. L’empreinte la plus ancienne cède sa place si la réserve est pleine.

Les deux plateaux acceptent les marques. Les passerelles, les bâtiments et leurs avant-toits, le sol de la gare, la dalle de l’héliport et les abords immédiats des foyers sont exclus. Les flocons s’arrêtent sur la pente des toits, sur les tabliers des ponts et sur le sol. Depuis les abris, la neige reste visible à l’extérieur. L’accumulation reste un effet de surface, sans modification de l’altitude navigable, de la chaleur ou des trajectoires des projectiles.

## Vérification

```sh
node --test tests/footwork18.test.mjs tests/models-contacts.test.mjs tests/models-dynamics.test.mjs tests/infected17.test.mjs
node --test tests/alps-tracks.test.mjs tests/alps.test.mjs
```
