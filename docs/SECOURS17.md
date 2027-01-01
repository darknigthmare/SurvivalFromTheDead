# SEC-13 · Une colonne à sauver

Massilia 0.17 relie le dépannage du convoi à deux personnes immobilisées sur la rocade. La conductrice Inès est blessée. Malik cherche de l’eau près du camion. Les sorties classiques restent accessibles si le détachement est perdu.

## Départ depuis le port

Choisissez Survie classique, Zéro, Hardcore ou Horde en solo, ou une expédition au port en escouade. Sur la carte, cherchez **13** à neuf mètres au nord du cercle du convoi C. La carte et la radio du terminal permettent de retrouver les postes. En Hardcore, le guidage reste limité.

| Repère | Coordonnées | Utilisation |
| --- | --- | --- |
| 13 | 106, 69 | Acceptez l’appel avec **E**. Une forte crue ou un incendie proche peut interrompre spontanément le service si le groupe se trouve dans le secteur. |
| E | 135, 17 | Mettez le coffret du radoub sous tension. |
| E1 et E2 | Ateliers de mécanique | Inspectez le moyeu puis utilisez deux pièces au poste de réparation. |
| D | 119, 17 | Basculez l’aiguillage vers le bassin nord. |
| P | 118, 28 | À l’arrêt, utilisez **F** au volant pour prendre du carburant si la ligne D est rétablie. |
| B | 110, 94 | Manœuvrez le treuil du passage sud, ou détruisez le support du barrage. |
| N ou S | 109, −2 ou 109, 115 | Rejoignez à pied le camion dévié au terme du trajet. |

L’antenne **13** et les boîtiers **B**, **D** et **P** sont reconnaissables à leurs écrans et leurs montants rayés. Les lettres des postes sont des repères géographiques. La commande d’action par défaut est **E**, ou **Utiliser** en tactile. Repliez le terminal avec **I** avant d’interagir.

### Rassembler les occupants

1. Approchez Inès à pied, mains libres. Avec **E**, posez le bandage du camion pendant trois secondes. Restez à portée. Le soin est annulé si vous vous éloignez, commencez un autre soin ou perdez la liaison.
2. Cherchez Malik près de la gourde ou de la conductrice. Il peut partager l’eau avec elle avant votre arrivée. Proposez de l’escorter avec **E**. Un civil qui panique demande d’abord à être rassuré. Une gourde personnelle accélère cette étape. Elle n’est consommée qu’à la fin du geste.
3. Protégez le retour des deux civils à la porte du camion. Les attaques, les bruits et la distance à l’escorte jouent sur leur stress. Un civil isolé peut se mettre à couvert, fuir le détachement ou mourir. Le terminal indique sa confiance et son stress. La radio fixe affiche combien de personnes ont atteint la cabine.

### Choisir une déviation

**Au nord**, raccordez E, diagnostiquez le moyeu en E1 pendant deux secondes puis réparez-le en E2 pendant trois secondes. Utilisez la pièce en D. Une ligne E déjà sécurisée au tableau peut aussi alimenter D. Un kit consommé sur un véhicule impose de passer par le sud. La remise sous tension draine la fuite locale, remet la pompe en service et alimente le quai du métro M2. La pompe distribue au total 65 unités de carburant. Les ravitaillements ordinaires restent disponibles ailleurs.

**Au sud**, utilisez le treuil B pendant cinq secondes. Vous pouvez aussi tirer sur le support ou la couverture de l’abri. Si la chaussée est libre à l’arrivée du détachement, le barrage associe une structure porteuse, une vitre et un auvent. La chute déclenche une réaction en chaîne et attire des infectés. La vitre seule peut être brisée sans ouvrir tout le passage. Sur chaussée déjà occupée, le treuil demeure utilisable sans faire apparaître un obstacle sur une personne ou une voiture. La fuite locale réduit l’adhérence.

Le premier choix validé fixe le trajet pour tout le groupe. Vous avez **185 secondes** de mission active pour préparer la voie et sauver au moins une personne. La colonne rejoint le nouveau point de prise en charge dès que chaque civil est à bord ou déclaré perdu. La carte suit sa progression. Une fois les véhicules arrêtés, vous disposez de **65 secondes** pour rejoindre le cercle avec l’escouade et le tenir **huit secondes**. Un ennemi à l’intérieur ou un équipier manquant remet le compteur à zéro. Les conditions propres au mode demeurent obligatoires.

Chaque civil évacué rapporte **65 CR** partagés. À deux joueurs et deux civils, chaque joueur reçoit 65 CR auxquels s’ajoute la prime ordinaire de sortie de 50 CR. Le profil local conserve le bilan du dernier appel. Les personnes précédemment sauvées reconnaissent le joueur lors d’une prochaine sortie solo. Les abandons rendent l’approche suivante plus difficile. La bande au bras, son usure et son état reflètent les soins et les blessures.

Pour rencontrer Inès et Malik après l’extraction et réserver leur matériel, consultez [les deux places du convoi au refuge](REFUGE18.md).

## Conduire et transporter des pièces

Dans un break, un blindé ou une ambulance, **V** alterne la vue de conduite et la caméra extérieure. Le tableau de bord suit le sens de marche, la vitesse, le carburant, le moteur et les sièges occupés. Le rétroviseur central utilise une seconde caméra tournée vers la route arrière. La fréquence de rafraîchissement baisse en rendu logiciel. Le volant et les poignets suivent le braquage. À l’arrêt, **R** demande une réparation et **F** un ravitaillement. Le frein reste au clic droit.

Au centre du hayon d’un break ou d’un blindé à l’arrêt, pressez **E** une fois pour ouvrir le coffre puis une seconde fois pour prendre ou déposer deux pièces. Un sac plein conserve les pièces dans le coffre. Le coffre se ferme au départ. Utilisez les côtés du véhicule pour monter. L’arrière des ambulances reste réservé à la prise en charge des patients.

## Vérifications reproductibles

Avec Node.js 22, les dépendances du dépôt et Chromium pour le contrôle visuel, lancez les vérifications depuis la racine.

```sh
node --test tests/dispatch.test.mjs tests/evac-routes.test.mjs tests/vehicle-art.test.mjs
node scripts/dispatch-smoke.mjs
node scripts/ferry-pair.mjs secours
node scripts/ferry-pair.mjs secours --transfert
```

Pour enregistrer les vues du coffret, des civils, du barrage, de la conduite et du point sud ainsi que les cartes correspondantes, définissez `SHOT_DIR` sur un dossier existant. Les scènes WebGL utilisent les états autoritaires de la partie. Les tests de simulation isolent les étapes critiques en replaçant les joueurs près des postes.

Le laboratoire WSS utilise OpenSSL, deux serveurs Node indépendants sur la boucle locale, un registre partagé de test et deux clients sans rendu. Le scénario prépare le départ du convoi avec les commandes du jeu, puis place les deux joueurs au rendez-vous avant de lancer les serveurs. La panne est provoquée quand les deux occupants sont en route. Le secours vérifie les billets et les places. La sonde compare les identifiants, les liens d’escorte, la confiance et la santé des deux civils. Après l’évacuation, elle relit les reçus et les deux disques tentent un nouveau règlement de la même partie.

| Scénario local | Reconnexion complète | Décalage de simulation | Résultat |
| --- | ---: | ---: | --- |
| Arrêt brutal du principal | 388 ms | 33 ms | 2 occupants, 2 reçus relus, 115 CR par profil |
| Relève volontaire | 520 ms | 100 ms | 2 occupants, 2 reçus relus, 115 CR par profil |

## Périmètre des neuf demandes

| Demande | Réalisé et limites |
| --- | --- |
| G4 · Extraction perturbée | Le convoi peut être bloqué par une crue ou un feu, dévié et perdu. Les autres appareils gardent leurs propres règles. |
| G5 · Destruction | Le barrage lie support, vitrage, auvent, bruit et ouverture réelle du passage. Les planchers, escaliers et façades ordinaires ne partagent pas tous ce système. |
| G6 · Véhicules | Vue intérieure commune, rétroviseur central, équipage arrière, coffre, réparation et carburant. Les commandes restent au clavier, à la manette ou au tactile selon les actions existantes. Les boutons du tableau de bord ne sont pas individuellement cliquables. |
| G8 · Réseaux | La ligne E affecte la route, une fuite, une pompe et M2. La logique reste locale à ce secteur. |
| G9 · Secours | L’appel est déclenché par le joueur ou par une perturbation proche. Un seul incident SEC-13 est géré par partie. |
| H5 · Autonomie | Les civils rejoignent un abri, cherchent et partagent une ressource, acceptent l’escorte ou quittent le groupe. La négociation porte sur cette situation. |
| H6 · Réactions | Stress, confiance, moral, lien avec l’escorte et souvenir d’abandon sont chiffrés. Le système est propre aux deux rescapés. |
| H10 · Mémoire | Le profil local se souvient du dernier secours. L’usure du pansement évolue. Le jeu ne simule pas encore l’usure indépendante de chaque vêtement. |
| T10 · Multijoueur | Les parties hébergées par un joueur conservent leur relais. La bascule automatique testée exige deux hôtes WSS préalablement jumelés et un registre partagé. Les [essais distants de 45 minutes](HEBERGEMENT-PAIRE.md) restent à réaliser sur des machines autorisées. |

Les acteurs embarqués sont conservés dans le manifeste pendant le trajet. Le passage par un autre secteur suspend l’incident de surface. Les camions de service suivent une voie prédéfinie et servent de repère de prise en charge. La conduite libre et les collisions physiques sont celles des véhicules jouables.
