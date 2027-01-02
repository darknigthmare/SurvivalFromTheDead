# Massilia 0.27 · Les étages s’ouvrent, les voitures garées roulent

[Bible](GAME_BIBLE.md) · [Terre 1:1](TERRE.md) · [Feuille de route](ROADMAP.md)

## À essayer

1. Dans **Terre 1:1**, en solo, choisissez New York, Monaco ou Utrecht. Entrez dans un hall marqué **LOBBY**, **RÉSIDENCE** ou **WOONGEBOUW**, puis prenez l’escalier.
2. Arrivé au premier, revenez vers la rue pour prendre la volée suivante. Approchez-vous d’une fenêtre et tirez vers la chaussée.
3. Faites du bruit en haut et attendez : les infectés de la rue entrent et montent.
4. Devant une voiture garée, appuyez sur **E**.

## Étages

Trois usages ont des étages : immeubles d’habitation, bureaux et cabinets médicaux. Le nombre d’étages suit la hauteur réelle du bâtiment relevé, avec trois au plus.

| Secteur | Immeubles à étages | Étages | Places de butin |
| --- | ---: | ---: | ---: |
| New York | 8 | 16 | 97 |
| Monaco | 11 | 27 | 166 |
| Utrecht | 20 | 54 | 328 |
| Berlin | 1 | 1 | 5 |

- **Plans** : salon et cuisine, chambre et salle de bains, bureaux ouverts, salle de réunion ou salle de soins. Le même immeuble donne toujours le même plan.
- **Escalier** : 3,47 m pour la première volée, 3,05 m pour les suivantes, avec marches, rampe et garde-corps.
- **Façade** : les fenêtres sont de vraies ouvertures, avec briques, encadrements, volets et garde-corps selon la ville. Une place n’est garnie que dans une partie des cas.
- **Combat** : les planchers, les murs et les meubles arrêtent les balles. Un infecté ne voit et ne frappe pas à travers un plancher. Attiré par le bruit ou vos pas, il prend l’escalier. Certains attendent déjà à l’étage.
- **Sauvegarde** : à Utrecht, la traversée reprend à l’étage où vous étiez.

## Voitures garées

Les 356 véhicules stationnés ont chacun un état fixe :

| État | Véhicules | Ce qu’il faut faire |
| --- | ---: | --- |
| Clés sur le contact | 84 | **E**, et l’on part |
| Sans clés | 208 | **E**, puis quatre secondes pour relier les fils |
| Batterie morte | 64 | Deux pièces du sac |

Certaines ont une alarme, qui attire la horde. Vitesse, reprise et braquage dépendent du gabarit : 45 km/h pour un fourgon blindé, 76 km/h pour un coupé. Le coffre suit la voiture, ses dégâts aussi. À Utrecht, la sauvegarde retient sa place et son essence.

## Correction

Dans la 0.26, les infectés se servaient du plan du port pour vérifier qu’ils pouvaient frapper. À New York et à Berlin, ils ne mordaient pas dans un peu plus d’un quart des endroits essayés. C’est réparé, donc la Terre est plus dangereuse qu’avant.

## Mesures

1 004 essais automatisés passent, dont dix nouveaux. Ils montent et redescendent chaque escalier, vérifient qu’aucun recoin meublé n’est fermé, envoient un infecté de la rue jusqu’au joueur et reprennent une partie à l’étage. Dans une mesure à part, un infecté a rejoint le joueur sur chacun des étages essayés, puis l’a suivi dans la rue : 80 poursuites sur 80, en une quinzaine de secondes.

Les contrôles dans le navigateur passent : parcours général, rues, Terre, Manhattan, Tokyo, traversée, marché, relais, reprise et opérations.

Au banc, 40 parties de robot par piste à Massilia donnent les mêmes sorties réussies que la 0.26 : Quai 100 %, Ouest 60 %, Est 72,5 %, Nord 85 %, tour complet 67,5 %. Le banc ne joue pas sur la Terre.

Le fichier du jeu pèse 23,02 Mo (10,21 Mo compressé), contre 22,98 Mo pour la 0.26.

## Limites

- Étages et voitures garées : **solo seulement**. À plusieurs, l’escalier est barré par des planches.
- Un appartement ou un plateau par étage, derrière la façade qui porte l’entrée. Le reste du bâtiment est fermé, le toit aussi.
- Intérieurs, usages et états des voitures sont inventés. Seuls l’emprise, la hauteur et les rues viennent du relevé, et la hauteur est parfois estimée.
- Les fenêtres n’ont pas de vitre à briser. On ne saute pas par une fenêtre.
- On ne tire pas en conduisant. Une voiture coincée derrière un autre véhicule refuse de sortir.
- L’intérieur d’un étage se dessine à moins de 38 m. Plus loin, des vitres sombres le remplacent.
- Tenir un palier n’a pas été réglé au banc : c’est sans doute trop sûr contre peu d’infectés.
- Prototype : ni carte graphique physique, ni vrais joueurs, ni écoute des sons.
