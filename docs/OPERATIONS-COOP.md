
# Les quatre destinations de l’expédition

Dans le salon coopératif, choisissez un vol et une destination. Chaque membre vote. La majorité relative l’emporte pour chaque choix et une égalité favorise la première des options à égalité qui a reçu un vote. Les duels restent au port. Si le serveur reprend un raid enregistré, le groupe retrouve sa destination en cours.

Chaque joueur reste propriétaire de son arme, de ses soins, de ses munitions et du contenu de son sac. La première personne à ouvrir une caisse en reçoit le contenu. Les primes d’objectif se partagent en crédits entiers entre les membres encore dans la partie. Les crédits restants vont aux premiers emplacements occupés. Une action simultanée sur le même objet ne rapporte la prime qu’une fois.

## Port de Massilia

Le port, la M2 et les Hautes-Terres forment un seul itinéraire avec plusieurs sorties. Votez pour [Aster 07](ESCOUADE.md) afin de transférer un patient au sol. Le brancard peut passer de deux équipiers à une ambulance puis revenir à une seule personne pour l’admission.

## [Last Republic](PARIS.md)

Les signaux O et E, la coordination R et la vedette sont des objectifs communs. Un équipier peut reprendre la copie d’un autre ou fouiller une caisse pendant l’opération. Le groupe rejoint la même trappe pour les souterrains ou la même entrée P ou S pour traverser la Seine. Si le pont ouest ferme, utilisez la passerelle est. Le retour au quai B reste possible. L’évacuation nord N nécessite R. Attendez l’ensemble des survivants avant de tenir huit secondes.

## [Dernière consigne](BUNKER.md)

- Un membre prend la boîte noire et un autre peut transmettre au relais. Rassemblez-vous près du sas S des douanes. Comptez huit secondes sur place et laissez les véhicules à la surface. Un équipier porté peut descendre.
- Deux personnes peuvent couvrir l’accès au laboratoire pendant que les autres réarment G et cherchent P. La remise sous tension ouvre les deux portes pour tous. La prise du dossier L déclenche une seule alarme et un délai commun.
- Après L, comptez **38 secondes** avant la fermeture de X, ou **62 secondes** avec P. Les huit secondes de défense sont comprises dans ce délai. Si le passage nord s’effondre ou si la relève tarde, regagnez le déversoir Y par la quarantaine.
- Restez à moins de 3,05 m de la borne. Un infecté engagé à portée et en vue suspend le départ. La perte d’un équipier dans le cercle remet la défense à zéro. Un membre valide et connecté doit rester à la borne pour conserver l’appel.

## [White Death](ALPES.md)

- Le courant de la télécabine peut être rétabli pendant que le reste du groupe cherche Noor. Surveillez votre propre jauge de chaleur. La tempête arrive pour tout le monde, le réchauffement dépend de votre abri.
- Noor suit la personne qui l’a recrutée. Un autre équipier peut reprendre l’escorte avec **Interagir** à proximité. Si le guide tombe ou se déconnecte, Noor suit le joueur valide le plus proche. Relevez-la si elle tombe.
- À l’observatoire, un équipier libre peut prendre la suite de la copie si le premier quitte le terminal. Gardez Noor à moins de 5 m et un lecteur à moins de 2,45 m pendant quatre secondes.
- Pour la télécabine ou l’héliport, réunissez tout le groupe et Noor dans les 4,8 m du cercle. Le compteur de huit secondes repart à zéro s’il manque un équipier. L’appel est annulé si Noor tombe ou quitte la zone.

## Blessure, déconnexion et relève

Relevez le blessé ou transportez-le à l’épaule ou sur un brancard. Un blessé porté compte pour l’évacuation. Un membre dont la connexion est coupée bloque le départ pendant la réservation de sa place. Une perte de connexion d’un porteur pose le patient au sol. Après reconnexion, reprenez le portage avant de repartir.

Le serveur de partie réserve la place pendant douze secondes après détection de la déconnexion. Le ticket de reprise récupère le même joueur. La relève du poste local reconstitue les grilles, les appuis des travées, les fermetures, l’état de Noor et les vagues déjà déclenchées. Elle conserve les inventaires et la progression des actions.

## Mesures

Les essais de marche réunissent quatre joueurs, chacun avec son propre itinéraire calculé à partir des obstacles. La simulation à 60 Hz utilise les commandes normales de déplacement et d’interaction. Les infectés sont retirés pour mesurer les trajets. Les essais de combat, de rupture et de reconnexion sont distincts.

| Départ et passage des quatre joueurs | Trajet individuel | Durée jusqu’à validation |
| --- | ---: | ---: |
| Sas souterrain → G → P → L → X | 337 à 340 m | 83,68 s |
| Atterrissage express → F → N → R → T | 439 à 443 m | 110,45 s |

Les tests de relève restaurent une sauvegarde dans un serveur WebSocket local. Quatre clients se connectent, J2 perd le réseau et reprend sa place avec son ticket. J3 évacue J4 à l’épaule. Le dernier décompte est accéléré dans le test. Ces essais ne mesurent pas la latence d’une partie sur Internet.

```sh
node --test tests/team-operations.test.mjs tests/heights-fracture.test.mjs tests/seine.test.mjs tests/team-aster.test.mjs
```
