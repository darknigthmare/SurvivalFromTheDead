# Vol 07 · Le deuxième pilote

## Retrouver la bande

Terminez les trois dossiers du journal dans l’ordre. Évacuez Noor des Alpes, enregistrez les deux fréquences de Paris et rapportez C depuis Monaco. Une sauvegarde antérieure avec ces trois archives reprend directement à la suite.

1. En Survie classique solo, descendez au métro du Fort, à l’ouest du port. Sur M2, le magnétophone **P** repose sur une armoire à 7,5 m à l’est de l’ascenseur. Une pression sur l’action lance la lecture. Restez à portée pendant 1,55 s. Les bobines tournent et la diode clignote.
2. Écoutez le témoignage écrit de Samia. Si le réseau est hors tension, réarmez les pompes au milieu du quai. Les deux itinéraires de service à gauche et à droite du poste rejoignent Joliette-Basse. Le générateur auxiliaire convient aussi.
3. Au fond de Joliette-Basse, choisissez entre les deux appareils signalés par des lettres. Lancez l’action et restez près du meuble pendant 2,1 s. S’éloigner interrompt la tâche. Une fois la transmission ou la mise sous scellé achevée, l’autre choix attendra une nouvelle sortie.
4. Rentrez vivant, par exemple avec la rame de Saint-Roch. L’enquête ne retire aucune condition de sortie du mode joué.

## Retrouver le témoignage au refuge

| Action | Réponse | Objet exposé |
| --- | --- | --- |
| **R** à l’ouest, transmettre le nom | Noor reprend contact avec le groupe. La transmission attire les infectés pendant six secondes. | Un poste VHF sur la fréquence de détresse. |
| **S** à l’est, garder le nom confidentiel | Lina transmet uniquement les coordonnées à la clinique. | Le registre dans sa mallette plombée. |

Dans la visite du refuge, approchez la caisse sur la gauche en regardant le stand pour consulter le journal. Le dernier choix réussi détermine l’objet exposé. Les deux réponses peuvent rester au journal, une seule fois chacune. Un échec ne remplace jamais le dernier objet rapporté. Cette histoire est individuelle et les répliques sont sous-titrées sans voix enregistrée.

## À bord du vol suivant

Le journal annonce le prochain contact dès la relecture du profil. Démarrez un vol en solo dans l’un des modes de survie compatibles avec l’enquête. En Survie classique, les trois appareils et les deux types de descente conviennent.

- Après **R**, Samia annonce avoir retrouvé sa sœur. Dans l’AC-130J, son nom s’affiche en turquoise sur le poste à droite du départ. Au saut, elle vous indique la poche rouge du harnais. Une capacité de chargeur s’ajoute à la réserve de l’arme à l’atterrissage.
- Après **S**, Lina confirme avoir protégé l’identité de la pilote. Dans l’AC-130J, le poste affiche son nom en ambre. Elle signale un pli scellé à la sortie. Deux doses d’antidote rejoignent le matériel médical au sol.

Le rapport de vol confirme la livraison. Le départ reste disponible après une mort en cabine. Si le personnage touche terre, la livraison est consommée à l’enregistrement de la partie même s’il meurt ensuite. Une nouvelle extraction réussie avec une décision au Fort prépare un nouveau contact. Les anciens profils 0.12 reprennent le dernier témoignage une fois. Le multijoueur, les modes compétitifs et les départs sans ressources ne consomment pas le contact. Le profil est local. La fermeture de l’onglet sans enregistrement ne valide pas la partie.

## Guerre de factions · Poste central

Après une extraction avec **R** ou **S**, ouvrez le journal du refuge pour connaître votre contact. En **Guerre de factions solo**, gagnez le Poste central (x −33, z −6). Restez au sol, à pied, à moins de 6 m du relais pendant **deux secondes consécutives**. La radio vous guide et l’objectif affiche le compte à rebours. Les patrouilles seules ne peuvent pas appeler le contact. Si vous quittez le périmètre, montez dans un véhicule ou sautez, le décompte repart de zéro.

- **R · Samia** envoie un leurre sonore dans une rue dégagée à 9–17 m du relais. La radio annonce sa direction. Après 0,6 s de vol, la balise sonne six secondes. Les infectés présents peuvent s’en approcher. La cible dépend de leurs positions et de celles de vos alliés. Le dispositif ne coûte aucune pièce. Si un leurre fonctionne déjà, restez au poste jusqu’à son extinction. Si la rue est obstruée, Samia recherche une ouverture toutes les demi-secondes.
- **S · Lina** rend 25 points de vie à chaque Remnant blessé, vous compris, jusqu’à 100. Il faut être vivant, à moins de 8 m du relais et visible depuis celui-ci. Si personne ne remplit ces conditions, restez au poste pour attendre un blessé. Le soin ne réanime personne et ne traite pas l’infection.

L’appui peut intervenir pendant une contestation. Il ne donne aucun point de capture. Pour gagner, cumulez 25 secondes de contrôle sans adversaire dans le périmètre ou éliminez la faction adverse. Chaque bataille autorise un seul appui. Le dernier témoignage valide du dossier détermine le contact même après la livraison à bord. La bataille préserve le paquet du vol suivant. Sans dossier validé, en escouade ou en réseau, aucun appui ne s’active.

## Contrôle reproductible

`node --test tests/pilot.test.mjs tests/flight-pilot.test.mjs tests/factions-pilot.test.mjs tests/metro*.test.mjs tests/careers.test.mjs`

Le test dépose le joueur à l’entrée du Fort, retire les infectés pour isoler le parcours, emprunte chaque liaison à pied avec les commandes de jeu et termine par le train. Sur la graine 1151, les deux parcours ont pris 49 secondes chacun, attente de la rame comprise. La relecture du profil entre les deux sorties et l’interaction avec la caisse du refuge sont contrôlées. Le temps en combat dépend de la partie.

Les essais Factions utilisent les graines 0, 3 et 17. Ils déposent le joueur au relais dans la simulation après atterrissage et conservent les infectés générés par la partie. À 60 Hz, la balise apparaît au 120ᵉ pas et au moins un infecté vivant s’en rapproche de plus de 70 cm pendant les 140 pas suivants. Les cas isolés vérifient les soins en zone contestée, les interruptions, la coexistence des leurres, le profil sauvegardé et l’absence d’avantage sans dossier.
