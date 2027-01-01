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

## Proposer une trêve au ponton

Cherchez les deux radios VHF fixées au garde-corps. La borne **01** à l’ouest est réservée aux Remnants. La borne **02** à l’est appartient à Meridian. Depuis le cercle d’embarquement, longez les bandes jaunes au sol vers l’extérieur du quai. Les radios se trouvent en (−6,45, −80,2) et (6,45, −80,2). Pour les atteindre à pied, quittez le cercle. Si vous aviez une réservation, elle est libérée.

- **Proposition.** À moins de 2,65 m de votre borne, appuyez sur **E**. La radio indique l’offre à l’autre camp pendant douze secondes. Le proposant peut la retirer en appuyant de nouveau. La perte du proposant avant la réponse annule l’offre.
- **Accord.** Un équipier adverse doit répondre avec **E** sur sa propre borne. Deux signatures distinctes enclenchent vingt-deux secondes de trêve. L’écran de la radio et l’objectif indiquent le temps restant. Le compte à rebours continue pendant les déplacements. Les tirs et le corps à corps ne blessent plus les joueurs de l’autre camp. Les infectés demeurent dangereux. La réservation reste individuelle.
- **Révocation.** Avant les trois dernières secondes de trêve, retournez à votre radio. Appuyez sur **E**, attendez au moins un tiers de seconde, puis confirmez avec **E** dans les quatre secondes, sans vous éloigner. La sirène annonce trois secondes de préavis. À la rupture, le bruit attire quatre infectés si le budget le permet. L’auteur de la rupture ne peut plus réserver pendant six secondes. Sans rupture, la trêve prend fin normalement. Après l’un ou l’autre dénouement, les radios restent indisponibles vingt secondes.

## Voir les embarqués

Dès que le serveur arrête la file, il règle les comptes et associe le résultat individuel à la référence de la partie et de la place. Dans l’onglet visible, le navigateur montre ensuite le départ pendant 5,4 secondes. Le manifeste contient les numéros embarqués, les couleurs des camps et votre propre numéro encadré si vous avez obtenu une place. Une coque embarque six personnes. Des vedettes supplémentaires accompagnent les grands groupes. Avec les mouvements de caméra désactivés, le cadrage reste fixe.

Pendant ce plan, aucune commande de combat n’est transmise. La coupure de la séquence, la relance de l’onglet ou le départ d’un autre joueur ne modifient pas le reçu conservé par le serveur. Le retour après coupure exige toujours le billet d’origine, présent en mémoire dans l’onglet.

Les tests `node --test tests/team-pact.test.mjs` contrôlent les signatures, les dommages, la révocation, la sauvegarde, le départ et le second usage des mêmes modèles. `node scripts/pact-smoke.mjs` vérifie la scène du quai et le manifeste dans Chromium. Pour enregistrer les deux vues, indiquez un dossier existant avec `SHOT_DIR`.

## Mesures de parcours

Le pilote de test utilise les commandes normales de sprint et de déplacement sur le graphe du port. Il part après un largage Express et contourne les collisions sans téléportation. La route ouest passe près du fret puis se rabat sur le quai. La route est traverse les accès du marché avant de rejoindre le centre. La traversée du bateau est comptée une seule fois par scénario.

| Approche | Arrivée au ponton | Embarquement achevé |
| --- | ---: | ---: |
| Remnants | 14,63 s | 30,62 s |
| Meridian | 13,98 s | 29,97 s |

Les tirs et infectés sont retirés pour mesurer ces trajets. La différence de 0,65 s n’établit pas l’équilibre en combat. Les contrôles de la file et du règlement, avec coupure et reconnexion WebSocket, sont séparés. Exécuter `node --test tests/team-ferry.test.mjs` pour reproduire les deux séries.

## Hôte permanent et essai de charge

Le service Node.js avec `--service` retrouve sur disque l’invitation, le poste, les profils et le dernier point de reprise. Après une reprise manuelle, les personnes rejoignent dans le même ordre. Le guide [Hébergement](HEBERGEMENT.md) décrit le lancement et les paramètres TLS. Les bilans de fin rejouables en mémoire disparaissent au redémarrage, tandis que le règlement effectué sur disque reste acquis. Avec un [registre partagé](REGISTRE.md), les comptes suivent la relève. Sans ce registre, les comptes privés restent sur l’hôte initial.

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

## Endurance accélérée de 45 minutes

Le test suivant utilise Node.js 22 et OpenSSL sur la boucle locale Linux. Chaque palier simule **2 700 secondes à 60 pas par seconde**. Les mêmes clients WSS restent connectés pendant la succession des manches. Tous occupent la même carte à chaque manche. Le banc crée un certificat éphémère accepté explicitement par les clients.

```sh
for joueurs in 16 32 64 100
do
  node scripts/ferry-duration.mjs "$joueurs" 2700 --wss
done
```

La commande utilise le protocole différentiel 2. Ajoutez `--legacy` pour l’ancien format 1. Le serveur appelle `teamStep` pour les vols, la marche, le sprint, les tirs, les soins, les infectés, la file et le décompte. Les clients reconstituent leur état différentiel privé et renvoient chacun dix commandes groupées par seconde simulée. La seconde suivante attend les réponses de tous les clients. Chaque fin de manche provoque aussi une diffusion. Le test vérifie l’identité de chaque place et le camp de ses équipiers.

### Première série de référence

| Postes | Temps réel | Manches terminées | États et réponses | Pas serveur p95 | Cycle WSS p95 | RSS maximale |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 16 | 60,42 s | 90 | 44 640 | 0,574 ms | 10,654 ms | 185,3 Mo |
| 32 | 117,67 s | 90 | 89 280 | 0,926 ms | 26,741 ms | 221,6 Mo |
| 64 | 242,49 s | 91 | 181 568 | 1,659 ms | 73,489 ms | 264,4 Mo |
| 100 | 357,78 s | 92 | 286 600 | 2,235 ms | 92,058 ms | 289,7 Mo |

Les 602 088 états attendus ont tous reçu un accusé. À 64 et 100, le banc réencode puis recharge neuf fois la simulation à intervalles de cinq minutes. À 16 et 32, ces échéances tombent exactement aux fins de manche et le banc crée la partie suivante directement. La ligne à cent postes représente 11,21 Go de données descendantes et 336,19 Mo de commandes, avant en-têtes.

Le pas serveur mesure seulement la simulation. Le cycle WSS inclut la préparation et la sérialisation des états, les échanges TLS, la reconstruction côté client et la réception du dernier lot de commandes. La mémoire résidente est échantillonnée après chaque diffusion et inclut le serveur et les clients dans le même processus. Le banc s’exécutait dans un environnement partagé avec d’autres tâches.

Ce protocole accéléré valide le jeu sur une longue durée simulée, à une cadence d’échange réduite. La section précédente mesure la cadence normale du service sur des séquences courtes. L’essai de 45 minutes en temps réel sur un domaine public, la perte de paquets sur un réseau distant et les temps de rendu sur trois GPU physiques restent à effectuer.

### Deuxième série avec le protocole 2 en 0.15

À la trentième minute simulée, un premier essai à 100 a mis en évidence une panne après sauvegarde. Lorsque l’attaque d’un infecté était déjà armée, la cible rechargée pouvait être une copie du porteur. Le dégât cherchait alors le mauvais sac pour remplacer une plaque. Le relais conserve désormais la place ou l’identité de la cible et rétablit sa référence dans la simulation. Un contrôle de régression vérifie cette identité au moment exact de l’impact.

Les mesures ci-dessous incluent les pauses dues aux autres tâches sur le même processeur. Les paliers ont tourné en parallèle, à priorité réduite, avec des rendus logiciels concurrents. Le cycle WSS inclut les commandes de tous les joueurs. Il ne correspond pas au ping d’une liaison Internet.

| Postes | Temps réel | Manches terminées | Reprises | États confirmés | Pas serveur p95 | Cycle WSS p95 | RSS maximale |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 16 | 158,57 s | 90 | 0 | 44 640 | 1,919 ms | 40,858 ms | 223,2 Mo |
| 32 | 193,12 s | 90 | 0 | 89 280 | 2,007 ms | 58,796 ms | 258,7 Mo |
| 64 | 321,06 s | 91 | 9 | 181 568 | 2,910 ms | 105,372 ms | 307,1 Mo |
| 100 | 1 108,06 s | 92 | 9 | 286 600 | 16,260 ms | 426,494 ms | 370,1 Mo |

Les quatre paliers ont atteint **45 minutes simulées chacun**, avec 363 manches terminées, 18 rechargements et **602 088 réponses sur 602 088 états**. Le second essai à 100 a franchi les neuf échéances de reprise sans nouvelle panne. Il a transmis 4 318 384 693 octets de données descendantes et 336 151 355 octets de commandes. Les tâches concurrentes et l’évolution des données du jeu entre les deux séries empêchent une comparaison isolée du coût des protocoles.

Les [essais avec deux hôtes WSS et profils persistants](HEBERGEMENT-PAIRE.md#endurance-locale-des-salons-privés-en-015) utilisent, eux, le service de jeu à cadence normale.

## Endurance WSS en temps réel

Avec `--wall`, le service Node s’exécute dans son propre processus à sa cadence normale. Les clients rejoignent tous la même partie WSS avec un certificat local vérifié. Chaque joueur reconstruit sa vue privée, envoie des commandes de marche, saut, course et tir, puis tente de monter à bord. Les survivants et les éliminés doivent recevoir un bilan individuel distinct à chaque fin de manche. Le banc ouvre alors la manche suivante. Les temps de connexion et les changements de manche comptent dans la durée réelle.

### Reproduire localement

```sh
npm run build:coop
COOP_PACKAGE=dist-coop node scripts/ferry-scale.mjs --wall=60
COOP_PACKAGE=dist-coop node scripts/ferry-scale.mjs 16 --wall=2700
```

La première commande de mesure dure une minute par palier. La suivante dure 45 minutes réelles pour seize joueurs. En retirant le nombre de joueurs, le banc enchaîne les quatre paliers, soit environ trois heures. Le paramètre accepte 15 à 2 700 secondes. Tous les services et certificats de cette variante sont temporaires. Les rapports JSON apparaissent chaque minute puis à la fin.

### Essai avec une invitation privée

Sur des machines de qualification autorisées, utilisez un salon **réservé au test**, avec un dossier local vierge, un certificat HTTPS valide, une invitation de service privée et aucun participant humain. Le banc remplit le salon, joue et règle les manches sur son poste. Une interruption peut laisser une sauvegarde active à la fin du test. Gardez ces données séparées de toute production.

Depuis le poste de mesure, avec les dépendances du dépôt installées, donnez le chemin du fichier privé contenant la seule invitation complète. La taille du salon est lue dans ce fichier. La commande vérifie la version HTTPS, l’invitation et l’absence de reprise en attente. Elle refuse les redirections HTTP. Elle n’écrit ni clé ni profil dans les rapports.

```sh
node scripts/ferry-private.mjs /chemin/prive/invitation.txt 2700
```

Cette variante utilise la même vérification de partie, de places et de bilans. Une invitation de test HTTPS en boucle locale a permis de vérifier son démarrage et 3 200 trames livrées en 20,01 secondes à 16 clients. La mémoire du processus serveur distant se relève sur la machine d’hébergement. Le [contrôle de relève](HEBERGEMENT-PAIRE.md) mesure séparément les profils, les achats, les gains et la continuité d’une partie.

### Mesures locales de développement

Le nombre d’écarts correspond aux trames de simulation attendues entre deux états effectivement livrés, selon la cadence du salon. Il ne mesure pas directement les pertes de paquets IP. Les pings sans réponse à la fermeture de la connexion peuvent être encore en transit. La colonne mémoire représente le maximum des relevés RSS du serveur Linux, effectués toutes les secondes. Le temps aller-retour et l’intervalle entre deux états sont mesurés en millisecondes avec des histogrammes de résolution 1 ms. Les clients fonctionnaient sans GPU, sur la même machine que le service. Plusieurs tâches partageaient le processeur.

| Clients | Temps réel | États reçus | Écarts | Pongs / pings émis | Ping p95 | Intervalle p95 | RSS serveur |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 16 | 60,01 s | 9 520 | 0 | 1 006 / 1 006 | 22 ms | 120 ms | 141 516 Kio |
| 32 | 60,02 s | 19 073 | 0 | 2 012 / 2 021 | 56 ms | 131 ms | 162 804 Kio |
| 64 | 60,01 s | 27 648 | 0 | 3 942 / 3 957 | 112 ms | 215 ms | 195 980 Kio |
| 100 | 60,37 s | 41 657 | 0 | 5 944 / 5 965 | 364 ms | 300 ms | 276 088 Kio |

Chaque palier a terminé une première manche avec un bilan par participant puis démarré la suivante. Les quatre essais totalisent 97 898 états livrés et 97 686 commandes. À cent clients, les retards deviennent sensibles même sur la boucle locale. Ces mesures d’une minute ne suffisent pas à qualifier des salons publics ou une session réelle de 45 minutes.

## Latence des grands salons en 0.14

Au-delà de huit places, les nouveaux clients demandent le protocole 2. Les clients précédents peuvent encore demander le protocole 1 ou des états complets. L’hôte partage le travail de sérialisation des silhouettes visibles puis envoie les propriétés modifiées pour chaque connexion. Les objets imbriqués comme les plaies et la pose de la main sont comparés à leur dernière valeur transmise. Une propriété qui disparaît, par exemple la pose assise d’un infecté qui se lève, est supprimée du modèle. Après une coupure ou une sortie du champ de visibilité, la prochaine vue de la silhouette repart d’un état complet.

Le serveur répartit les sièges en deux groupes à 16 et 32, quatre à 64 et 100. Chaque groupe comprend des joueurs des deux camps. Les événements sont mis de côté jusqu’au prochain envoi de leur groupe. L’hôte filtre ensuite les événements privés par destinataire. Une trame finale force la livraison à toutes les places, y compris les groupes servis au pas précédent. Les fréquences de simulation et d’envoi par personne restent les mêmes. En cas de retard, l’hôte laisse les entrées réseau s’exécuter entre deux lots de deux pas de simulation au maximum.

### Comparaison WSS en boucle locale

Mesures de développement avec deux versions compilées du service en processus séparés, même ordinateur Linux, Node.js 22.24.0, certificat local vérifié, sans rendu sur les postes simulés. Chaque ligne représente un essai d’une minute réelle dans un seul salon. Les deux essais à 100 ont été enchaînés pendant une période de faible activité des autres tâches. Les trois autres paliers partageaient le processeur avec des rendus logiciels et des tests. La génération de partie emploie la graine du serveur à l’ouverture. Les manches jouées peuvent donc différer.

| Version | Places | Durée | États | Réponses aux pings | Ping médian | Ping p95 | Intervalle p95 | Octets reçus | RSS serveur |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0.13 | 100 | 60,03 s | 44 612 | 6 400 / 6 400 | 18 ms | 58 ms | 156 ms | 1 962 023 425 | 251 984 Kio |
| 0.14 | 100 | 60,02 s | 44 650 | 6 400 / 6 400 | 4 ms | 11 ms | 144 ms | 624 506 006 | 269 368 Kio |
| 0.14 | 16 | 60,01 s | 9 560 | 1 008 / 1 008 | 2 ms | 38 ms | 115 ms | 52 803 014 | 153 640 Kio |
| 0.14 | 32 | 60,03 s | 19 104 | 2 011 / 2 011 | 2 ms | 28 ms | 125 ms | 135 979 608 | 184 520 Kio |
| 0.14 | 64 | 60,01 s | 28 624 | 4 128 / 4 128 | 3 ms | 15 ms | 160 ms | 291 269 616 | 191 696 Kio |

Les cinq essais ont livré une première manche complète et le début de la suivante, sans écart détecté dans les temps simulés. À cent places, le volume des états JSON reçus diminue de **68,2 %**, hors en-têtes et trafic TLS. Le maximum RSS relevé augmente de **6,9 %**. Les intervalles entre états reflètent la cadence et les délais de traitement. Le ping seul ne mesure pas le délai entre la commande et son affichage. Un autre essai avec quatre groupes sous charge simultanée a donné un ping p95 de 54 ms à 100. Ces valeurs ne prédisent ni la latence Internet ni le coût du rendu.

Pour comparer localement, conservez la distribution 0.13 dans un dossier séparé et lancez depuis les sources 0.14 avec OpenSSL disponible. L’option `--legacy` sélectionne la version 1 du protocole.

```sh
COOP_PACKAGE=/chemin/vers/paquet-0.13 node scripts/ferry-scale.mjs 100 --legacy --wall=60
COOP_PACKAGE=dist-coop node scripts/ferry-scale.mjs 100 --wall=60
node --test tests/team-delta.test.mjs tests/team-aid.test.mjs
```

Deux contrôles courts ont également relancé le service sur le même disque pendant d’autres essais. À seize places, `node scripts/ferry-scale.mjs 16 --retard` a simulé 74 entrées omises et en a retardé 1 449. Les 1 568 états livrés n’ont montré aucun trou dans la cadence simulée. À cent places sans perturbation ajoutée, le vol et l’arrivée ont livré 5 974 états puis la reprise 1 200, également sans trou. Le ping p95 a atteint 51 ms puis 162,6 ms pendant la courte reprise de 2,54 secondes. Prévoyez des délais plus élevés au rétablissement simultané de toutes les places.

Le [banc à deux services](HEBERGEMENT-PAIRE.md#qualification-de-dernière-vedette-à-grande-échelle) ajoute la relève d’hôte, les places, les bilans et la relecture des reçus. La campagne de quatre fois 45 minutes sur deux machines distantes reste à réaliser.
