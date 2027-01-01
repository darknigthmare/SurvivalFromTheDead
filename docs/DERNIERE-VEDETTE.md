# Dernière vedette

Dans **Escouade**, choisissez la même taille, l’opération **PvP · Dernière vedette** et le même salon. Les impairs rejoignent les Remnants sur NEX-13 à l’ouest. Les pairs rejoignent Meridian sur NEX-19 à l’est. Le premier arrivé choisit HALO ou Express pour les deux camps. Un saut entraîne uniquement les autres membres du même vol. La soute, les infectés, la caisse et l’instant du saut sont indépendants sur chaque appareil.

## Du saut au ponton

Les deux couloirs sont espacés de 66 m avant la dérive. La première équipe au sol peut se déplacer, prendre les ressources et affronter les infectés. Les joueurs du second avion restent hors de portée et hors de vue jusqu’à leur contact avec le sol. La vedette peut être appelée dès que les deux vols sont terminés.

Repérez **VEDETTE** au nord, en (0, −76). Approchez à moins de cinq mètres, à pied et en vue du ponton. Appuyez sur **E** pour appeler le bateau et réserver une place. La traversée dure seize secondes. Le signal attire six assaillants dans la limite du budget disponible. Les renforts périodiques continuent d’arriver. Sans appel pendant quatre minutes, le capitaine entame sa dernière approche.

Chaque autre joueur doit aussi interagir. La file est commune aux deux camps. Une deuxième pression laisse la réservation intacte. Tout joueur mis à terre, déconnecté ou sorti du périmètre cède sa place. À son retour, il peut se réinscrire en fin de file. Le groupe peut encore relever ses blessés. Les retours automatiques après huit secondes cessent à l’appel. Un équipier à relever à proximité a priorité sur la réservation.

| Joueurs | Organisation des camps | Places |
| ---: | --- | ---: |
| 2 | 1 contre 1 | 1 |
| 4 | 2 contre 2 | 2 |
| 6 | 3 contre 3 | 3 |
| 8 | 4 contre 4 | 3 |
| 16 | 8 contre 8 | 6 |
| 32 | 16 contre 16 | 12 |
| 64 | 32 contre 32 | 24 |
| 100 | 50 contre 50 | 38 |

Le serveur garde les premiers de la file au moment du départ. Le verdict est individuel, y compris si des adversaires partagent la sortie. Les crédits et les évacuations suivent le même reçu de partie que les autres missions. Un client déconnecté juste avant le départ garde trente secondes pour récupérer son bilan avec son billet initial. Le serveur conserve au plus 256 bilans de ce type en mémoire. Les relectures ne recréditent pas le profil. Le billet demeure privé.

## Mesures de parcours

Le pilote de test utilise les commandes normales de sprint et de déplacement sur le graphe du port. Il part après un largage Express et contourne les collisions sans téléportation. La route ouest passe près du fret puis se rabat sur le quai. La route est traverse les accès du marché avant de rejoindre le centre. La traversée du bateau est comptée une seule fois par scénario.

| Approche | Arrivée au ponton | Embarquement achevé |
| --- | ---: | ---: |
| Remnants | 14,63 s | 30,62 s |
| Meridian | 13,98 s | 29,97 s |

Les tirs et infectés sont retirés pour mesurer ces trajets. La différence de 0,65 s n’établit pas l’équilibre en combat. Les contrôles de la file et du règlement, avec coupure et reconnexion WebSocket, sont séparés. Exécuter `node --test tests/team-ferry.test.mjs` pour reproduire les deux séries.

## Hôte permanent et essai de charge

Le service Node.js avec `--service` retrouve sur disque l’invitation, le poste, les profils et le dernier point de reprise. Après une reprise manuelle, les personnes rejoignent dans le même ordre. Le guide [Hébergement](HEBERGEMENT.md) décrit le lancement et les paramètres TLS. Les bilans de fin rejouables en mémoire disparaissent au redémarrage, tandis que le règlement effectué sur disque reste acquis. La copie de secours sur un autre ordinateur ne transfère pas les comptes privés.

Sur un salon de plus de huit joueurs, le serveur réutilise les objets publics déjà sérialisés pour une même diffusion. Des références remplacent les objets inchangés si le client accepte le protocole différentiel. Le filtrage des rivaux reste propre à chaque observateur. Une connexion neuve reçoit un état complet. L’interface montre les équipiers les plus proches et le nombre des autres. La simulation vise 60 Hz. Le serveur tente dix envois par seconde à 16 et 32, puis 7,5 à 64 et 100.

Avec Node.js 22 et OpenSSL sur la machine de test, depuis le dépôt, exécuter les commandes suivantes.

```sh
npm run build:coop
npm run smoke:ferry
```

Le test lance le serveur de production en mode service avec un certificat local éphémère accepté explicitement par les clients. Chaque palier joue **une seule partie**, en Express, avec les deux vols et leurs passagers. Les clients envoient des commandes de déplacement et de saut. Le pilote attend au moins douze trames au sol par client après la jonction des camps. À 16 et 100, il relance ensuite le service sur le même registre et vérifie que toutes les places de test reprennent directement au sol. Le répertoire isolé est supprimé après l’essai.

### Résultats sur la boucle locale

Session Linux sous Node.js 22, sans rendu 3D ni microphone. Les durées et les débits portent sur la séquence de connexion et de vol jusqu’aux douze trames au sol. Pour une reprise, le compteur redémarre avec la nouvelle connexion. Le débit représente le JSON descendant par client avant les en-têtes TLS et WebSocket. Le ping est l’aller-retour WebSocket. L’intervalle entre deux états reçus mesure la régularité des mises à jour.

| Clients | Durée | États reçus | Ping médian | Ping p95 | Intervalle p95 | ko/s par client |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 16 | 8,72 s | 1 392 | 5,3 ms | 12,7 ms | 114,5 ms | 60 |
| 16 en reprise | 1,31 s | 192 | 3,6 ms | 15,6 ms | 116,4 ms | 47 |
| 32 | 8,83 s | 2 688 | 15,2 ms | 36,1 ms | 117,5 ms | 98 |
| 64 | 9,08 s | 4 160 | 16,8 ms | 70,9 ms | 169,0 ms | 128 |
| 100 | 9,29 s | 6 100 | 44,9 ms | 233,2 ms | 239,2 ms | 178 |
| 100 en reprise | 2,15 s | 1 200 | 24,3 ms | 132,7 ms | 221,0 ms | 41 |

Sur ces six séquences, aucune trame intermédiaire ne manque selon le temps simulé. Le p95 élevé à cent joueurs reste sensible. Une reprise à cent a perdu une connexion lors d’un autre essai avec un rendu logiciel concurrent. Avant d’ouvrir un grand salon en ligne, il reste à mesurer une partie entière sous charge de combat, avec des clients distants et des machines graphiques réelles.

Pour répéter le palier à seize avec perturbation des entrées, lancer `npm run smoke:ferry -- 16 --retard`. Le client omet une commande de jeu sur vingt et attend au moins 100 ms pour les autres. Le délai s’applique avant l’envoi et laisse le transport, les pings et les trames descendantes intacts. Les derniers ordres en attente à la fin de la mesure sont exclus du compteur.

| Séquence | Commandes retardées envoyées | Omises | Délai médian ajouté | Délai ajouté p95 | États reçus |
| --- | ---: | ---: | ---: | ---: | ---: |
| Vol et arrivée | 1 325 | 68 | 101,1 ms | 156,7 ms | 1 408 |
| Reprise | 139 | 8 | 103,4 ms | 288,3 ms | 192 |

Les seize places ont rejoint le sol et repris la même partie sans trou dans les états simulés. Cet essai reproduit des retards et oublis de commandes au niveau de l’application. Les pertes de paquets sur un réseau distant demandent un autre banc de mesure.
