# Deux hôtes HTTPS et relève WSS

## Contrôle local sans publication

Depuis les sources, avec Node.js 22.12+, OpenSSL, Docker Engine et Compose V2 sur Linux, lancez le test avec un compte qui accède à Docker et peut partager un répertoire temporaire privé avec l’utilisateur 1000 des conteneurs.

```sh
npm run build:coop
node scripts/peer-smoke.mjs
```

Le test construit l’image depuis le paquet, crée une autorité de test et signe deux certificats distincts d’une journée. Il utilise un réseau Docker **interne** sans port publié. Deux serveurs différents portent les noms réservés `port.invalid` et `fort.invalid`. Ils ont chacun leur clé TLS, leur invitation, leurs propres données et un volume de marché commun. Une sonde Node dans un troisième conteneur ne reçoit que les invitations, deux identités de test et le certificat de l’autorité. Les contrôles de chaîne et de nom DNS restent actifs, y compris pendant la reprise.

1. Un point de reprise place deux membres à Manhattan devant X, avec les deux objectifs accomplis. Leurs profils de test possèdent chacun 150 crédits. Le premier détient 25 munitions.
2. Les clients rejoignent le même salon WSS. Le secours accepte le code de jumelage du second compte et refuse les achats et ventes pendant l’attente. Le premier compte vend dix munitions pour 64 crédits au second.
3. Le banc arrête brutalement le premier conteneur après confirmation de l’achat. Les deux clients retrouvent leur place avec des billets de relève distincts. La même référence d’achat est rejouée sur le secours. Les soldes restent à 214 et 86 crédits.
4. Un membre demande l’évacuation. Le second serveur règle les deux profils, dépose le butin et conserve la sortie X au journal des Remnants. Le premier disque tente ensuite de déposer les mêmes gains. Les soldes restent à **464 et 336 crédits**, les lots à **15 et 10 munitions**.

Deux essais de développement ont relevé respectivement 0,033 et 0,050 seconde simulée d’écart entre le dernier état du premier serveur et le premier état du secours. Cet écart mesure la variation d’horloge du jeu. La durée réelle de reconnexion dépend aussi du transport. Les trois conteneurs utilisaient le même ordinateur. Les essais sur deux machines distantes restent à effectuer.

## Installation sur deux machines de confiance

Cette variante est destinée à des administrateurs disposant de deux noms DNS contrôlés, de certificats valides, de deux hôtes Docker Linux, de canaux privés d’administration et du [volume POSIX partagé requis par le registre](REGISTRE.md). Elle utilise directement TLS dans Node et laisse à l’administrateur le renouvellement des certificats. Les installations Caddy autonomes restent décrites dans le [guide général](HEBERGEMENT.md).

Sur chaque machine, préparez le même paquet multijoueur et des chemins absolus, privés, accessibles au compte du conteneur, UID 1000. Placez les données locales sur des disques séparés. Le répertoire partagé doit être monté avant le démarrage. Le dossier TLS contient trois fichiers lisibles par le seul service et ses administrateurs.

| Fichier | Contenu |
| --- | --- |
| `fullchain.pem` | Certificat de ce nom DNS suivi des intermédiaires |
| `privkey.pem` | Clé privée correspondant au certificat de cette machine |
| `ca.pem` | Certificat de l’autorité du pair, ou bundle de confiance du système pour une chaîne publique |

Gardez ces fichiers hors du dépôt et du site web. Aucun certificat de laboratoire ne convient pour un accès Internet. Les exemples ci-dessous utilisent des noms de documentation à remplacer. Sur le premier hôte, définissez les variables depuis la racine des sources.

```sh
export MASSILIA_HOST=jeu.example.org
export MASSILIA_PARTNER=secours.example.org
export MASSILIA_LOCAL=/srv/massilia/poste
export MASSILIA_SHARED=/mnt/massilia/registre
export MASSILIA_TLS=/srv/massilia/tls
export MASSILIA_MODE=--service
export JOUEURS=4
docker compose -f deploy/compose.peer.yaml config --quiet
docker compose -f deploy/compose.peer.yaml build
```

Sur le second hôte, inversez les deux noms et utilisez `MASSILIA_MODE=--standby` avant la validation et la construction. Le dossier local du secours doit être neuf. Conservez une copie des deux installations avant toute migration. **Uniquement pour la première initialisation**, depuis le premier hôte avec le volume déjà monté, vide et privé, importez le marché local.

```sh
docker compose -f deploy/compose.peer.yaml run --rm --no-deps massilia --init-ledger
```

### Démarrage et jumelage

La configuration de base ne publie aucun port. Le second fichier **publie TCP 443** sur la machine. N'utilisez cette variante qu’après validation des noms, certificats, règles de pare-feu, autorisations et limites du fournisseur. Le port interne 3000 reste réservé au conteneur. Démarrez d'abord le principal.

```sh
docker compose -f deploy/compose.peer.yaml -f deploy/compose.peer.public.yaml up -d --wait
curl --fail "https://$MASSILIA_HOST/sante"
```

Transférez le seul fichier privé `$MASSILIA_LOCAL/releve.txt` par un canal administrateur protégé vers le dossier local du secours, avec lecture uniquement pour le compte du service. Dans les deux minutes, exécutez les mêmes commandes de démarrage et de contrôle sur le second hôte. Le secours consomme son fichier à l’ouverture. Le principal vérifie le domaine annoncé et l’identité du registre. Un nouveau lien peut être produit sur le principal en l’absence de secours connecté.

```sh
docker compose -f deploy/compose.peer.yaml -f deploy/compose.peer.public.yaml kill -s SIGUSR2 massilia
```

L’invitation à transmettre aux joueurs est dans `$MASSILIA_LOCAL/invitation.txt` sur le premier hôte. Les liens privés ne sont pas imprimés dans les journaux de ce mode. Avant de compter sur la relève, ouvrez le salon, attendez la confirmation en jeu et contrôlez les deux routes `/sante`. Le champ `role` vaut `primary` ou `standby`, puis `active` sur le secours après reprise. Le champ `paired` du secours devient vrai après réception d’une partie complète. Le champ `ledger` suit le contrôle périodique du registre. La santé du processus ne garantit pas la disponibilité du stockage.

### Après une coupure

Les onglets ouverts reprennent la partie avec leurs billets individuels. Le marché du secours permet la consultation et l’association dès le jumelage. Les transactions sont ouvertes après la relève. Pour retrouver le même profil sur un autre domaine, ouvrez l’invitation du secours dans un second onglet et associez les appareils avant l’incident avec le [code privé de casier](REGISTRE.md). La reprise de la partie elle-même conserve la destination des gains. Les clés personnelles restent sur les navigateurs.

Deux hôtes sans arbitre ne peuvent pas toujours distinguer une panne franche d’une liaison interrompue entre eux. Protégez le réseau privé et isolez l’ancien principal avant tout redémarrage. Le service jumelé laisse le redémarrage à l’administrateur. Une partition peut engendrer deux simulations divergentes. Les doublons d’un même reçu sont filtrés, et le premier règlement validé par le registre fait foi. Les postes de jeu ne fusionnent pas automatiquement.

Après la manche, arrêtez le secours, sauvegardez les données, puis utilisez le dossier du serveur qui a terminé la partie comme nouveau principal. Relancez-le avec `MASSILIA_MODE=--service`. Pour recréer une relève, préparez un dossier local vierge sur l’autre hôte sans supprimer son ancienne sauvegarde. Un arrêt propre du principal demande une reprise manuelle depuis son dernier relais. Ce mode de secours protège une partie en cours et exige un nouveau jumelage après une bascule.

## Qualification de Dernière vedette à grande échelle

### Deux services sur la boucle locale

Utilisez Node.js 22.12+, OpenSSL et les dépendances du dépôt. Le banc ouvre deux ports éphémères sur `127.0.0.1` et crée un certificat temporaire explicitement reconnu. Il crée son propre volume de registre et ses propres comptes. Il arrête uniquement les processus lancés pour cet essai.

```sh
npm run build:coop
COOP_PACKAGE=dist-coop node scripts/ferry-pair.mjs 16 --transfert
COOP_PACKAGE=dist-coop node scripts/ferry-pair.mjs 100
```

Le premier essai demande une bascule volontaire. Le second interrompt brutalement le principal. Tous deux terminent au moins une manche de charge avant la relève. Depuis la version 0.15, chaque client de la sonde utilise le même profil éphémère de la première connexion à la dernière relecture. Le numéro de place peut changer entre deux manches. Le compteur de parties doit rester associé à la bonne personne et augmenter exactement une fois par manche. Le principal envoie les billets de secours après réception de la sauvegarde par le second service. Dès que tous sont au sol, le banc provoque la relève. Il contrôle ensuite les places, la continuité de la manche et les bilans. Chaque participant se reconnecte avec son billet après la fin pour demander son reçu une seconde fois. Enfin, les deux registres locaux vérifient la présence de la même série complète et ordonnée de reçus sur chaque compte. Chaque disque tente à nouveau de régler la première et la dernière manche avec davantage de butin. Le bilan doit rester strictement identique.

### Résultats locaux de la relève 0.14

Ces quatre essais sous Linux ont utilisé deux processus Node.js par palier sur le même ordinateur. La durée inclut la manche de relève et la relecture des reçus. La manche de préparation et le contrôle ultérieur des disques sont exclus de ce chronométrage. La fermeture est détectée par sondage toutes les 25 ms. Certains essais ont partagé le processeur avec d’autres bancs et ces valeurs ne garantissent pas le délai d’une machine distante.

| Places | Arrêt du principal | Durée | Reconnexion de tous | Écart simulé maximal | Reçus relus | Profils réglés une fois |
| ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 16 | Transfert volontaire | 38,65 s | 231 ms | 117 ms | 16 | 16 |
| 32 | Arrêt brutal | 38,37 s | 271 ms | 67 ms | 32 | 32 |
| 64 | Transfert volontaire | 39,55 s | 584 ms | 150 ms | 64 | 64 |
| 100 | Arrêt brutal | 39,04 s | 317 ms | 183 ms | 100 | 100 |

Les **212 billets** ont rendu à chacun sa place dans sa manche. La nouvelle demande de règlement sur chacun des deux disques n’a modifié aucun solde. Les simulations à 32 et 64 se reproduisent respectivement avec `node scripts/ferry-pair.mjs 32` et `node scripts/ferry-pair.mjs 64 --transfert`.

### Endurance locale des salons privés en 0.15

Sur Linux avec Node.js 22, la valeur `--wall` donne la durée minimale en secondes avant la relève. Une manche en cours se termine naturellement. La manche de relève et les vérifications des disques viennent ensuite. Le banc local attend entre 15 et 2 700 secondes et publie le rapport JSON à la fin de la sonde. Il n’inscrit aucune clé de profil dans les mesures.

```sh
COOP_PACKAGE=dist-coop node scripts/ferry-pair.mjs 16 --wall=300
COOP_PACKAGE=dist-coop node scripts/ferry-pair.mjs 32 --wall=300
COOP_PACKAGE=dist-coop node scripts/ferry-pair.mjs 64 --transfert --wall=300
COOP_PACKAGE=dist-coop node scripts/ferry-pair.mjs 100 --transfert --wall=300
```

Le tableau donne les mesures de la boucle locale avec plusieurs paliers et des rendus logiciels concurrents. Le ping et l’intervalle entre deux états portent sur la phase de charge. Le délai de reprise et les reçus relus portent sur la manche suivante. À 16 et 32, le principal a été interrompu brutalement. À 64 et 100, le transfert a été demandé au principal. Les trois premières mesures ont créé les profils au début de la manche de relève. À 100, la nouvelle sonde a conservé les profils sur toute la durée de l’essai.

| Joueurs | Charge réelle | Manches complètes | États | Ping p95 | Intervalle p95 | Reconnexion de tous | Reçus relus |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 16 | 305,19 s | 8 | 48 664 | 54 ms | 141 ms | 145 ms | 16 |
| 32 | 305,09 s | 8 | 96 016 | 90 ms | 162 ms | 276 ms | 32 |
| 64 | 347,67 s | 7 | 127 856 | 315 ms | 465 ms | 2 298 ms | 64 |
| 100 | 328,73 s | 7 | 196 598 | 179 ms | 369 ms | 1 480 ms | 100 |

À 100, un essai à priorité réduite sous forte concurrence CPU s’est arrêté après **242,31 s** avec quatre manches complètes. Un client a perdu la connexion ou cessé de recevoir des états. Le ping p95 atteignait 1 048 ms. La sonde distingue désormais une fermeture de socket d’une absence de trames. La reprise de l’essai à priorité normale, reportée dans le tableau, a transmis 2 756 540 339 octets de trames descendantes, avant en-têtes. Sur les 30 911 pings, 30 889 réponses avaient été comptées à la fermeture des connexions. Les 22 pings en attente ne permettent pas de mesurer les pertes de paquets sur un réseau distant. Aucun trou dans l’horloge simulée des états successifs n’a été détecté. La charge concurrente varie entre les essais, ce qui empêche de déduire une courbe de capacité du seul ping.

#### Continuité des profils entre les manches

Une deuxième série impose une identité persistante dès le premier départ, contrôle son compteur au début et à la fin de chaque manche, puis vérifie la même série de règlements sur les deux disques. Pour reproduire la série à 16, 32 et 64 places, remplacez `--wall=300` par `--wall=90`. À 100, la même mesure de 328,73 s figure dans les deux tableaux. Le RSS correspond au maximum échantillonné toutes les secondes sur le principal pendant la charge. La colonne des règlements inclut la relève.

| Joueurs | Charge | Reprise après coupure | Parties par profil | Règlements uniques | RSS principal |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 16 | 100,22 s | 2 365 ms | 3 | 48 | 151 476 Kio |
| 32 | 123,51 s | 2 346 ms | 3 | 96 | 199 944 Kio |
| 64 | 111,79 s | 6 443 ms | 3 | 192 | 262 724 Kio |
| 100 | 328,73 s | 1 480 ms | 8 | 800 | 330 084 Kio |

Les deux registres ont conservé **1 136 règlements uniques** sur les 212 comptes. La relecture des reçus et les tentatives de crédit en double n’ont modifié aucun solde. À 100, la manche de relève a duré 60,66 s et le plus grand écart simulé entre la dernière vue du principal et la première vue du secours était de 117 ms. À 64, le délai de reprise supérieur à six secondes et l’intervalle p95 de 681 ms sous forte contention justifient un nouvel essai sur des machines dédiées avant d’ouvrir les grands salons.

Ces essais utilisent une seule machine physique, les serveurs et les sondes occupant des processus distincts. Aucune mesure sur Internet ni sur trois GPU physiques n’est déduite de ce laboratoire. Les [45 minutes accélérées](DERNIERE-VEDETTE.md#endurance-accélérée-de-45-minutes) portent sur l’horloge de jeu. La validation de 45 minutes réelles par palier sur deux machines distantes reste ouverte.

### Reconnexions individuelles et changement d’hôte en 0.16

Le banc ajoute deux interruptions pendant la manche de relève. Le quart des clients perd sa connexion au principal pendant au moins 350 ms, puis reprend le même siège avec son billet. La sonde attend un nouvel état et vérifie que le billet du secours reste valable avant de demander la relève. Après la perte du principal, tous les sièges basculent. Un autre quart des clients se déconnecte alors du secours pendant au moins 350 ms. Il reprend avec les billets **locaux du secours**. Le banc vérifie l’identité, l’horloge de chaque reprise individuelle, le compteur de parties et la relecture du même reçu.

Les quatre paliers ont tourné en parallèle sur une machine Linux, avec deux processus HTTPS par palier, un registre de test dédié et des clients WSS sans rendu. Le principal a été interrompu brutalement aux paliers 16, 32 et 100. À 64, il a reçu une demande de transfert. Les délais des deux vagues incluent l’interruption imposée. Le délai de bascule porte sur la totalité des places. Les relevés de ping concernent les manches de charge précédant la relève.

| Joueurs | Charge réelle | États | Ping p95 | Coupure au principal | Bascule de tous | Coupure au secours | Règlements uniques |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 16 | 114,91 s | 18 192 | 39 ms | 4 en 836 ms | 304 ms | 4 en 517 ms | 64 |
| 32 | 115,24 s | 36 048 | 53 ms | 8 en 673 ms | 468 ms | 8 en 1 280 ms | 128 |
| 64 | 118,39 s | 54 608 | 103 ms | 16 en 1 033 ms | 829 ms | 16 en 1 946 ms | 256 |
| 100 | 306,71 s | 195 750 | 180 ms | 25 en 736 ms | 777 ms | 25 en 779 ms | 800 |

Les deux registres ont confirmé **1 248 règlements uniques** sur 212 profils. La sonde a relu 212 reçus de fin de manche. À 100, elle a terminé sept manches de charge puis la manche de relève en 40,95 s supplémentaires. L’écart d’horloge maximal au changement d’hôte était de 183 ms. Sur les 29 345 requêtes de ping, 29 311 réponses étaient arrivées à la fermeture. Le RSS maximal échantillonné sur le principal était de 331 040 Kio. Les chiffres dépendent des travaux concurrents sur cette machine.

Un essai séparé à 100 places en transfert volontaire a terminé une manche de charge de 47,75 s puis la relève en 40,96 s. Les 100 connexions ont repris en 477 ms. Les 100 reçus ont été relus sans second dépôt. Les 25 coupures de la première vague ont été résolues en 597 ms et celles de la seconde en 1 012 ms.

La première version du contrôle a rejeté le règlement du deuxième groupe, faute de conserver l’identité de référence sur la nouvelle connexion. La sonde garde désormais l’identité initiale et exige toujours le bilan du serveur. L’essai initial de 624,52 s à 100 clients, interrompu à ce contrôle, est exclu des résultats. Aucune durée locale ne valide les 45 minutes sur deux machines distantes.

```sh
COOP_PACKAGE=dist-coop node scripts/ferry-pair.mjs 16 --wall=90
COOP_PACKAGE=dist-coop node scripts/ferry-pair.mjs 32 --wall=90
COOP_PACKAGE=dist-coop node scripts/ferry-pair.mjs 64 --transfert --wall=90
COOP_PACKAGE=dist-coop node scripts/ferry-pair.mjs 100 --wall=300
```

### Deux machines de qualification distantes

1. Réservez deux hôtes de test de même version 0.17 aux noms DNS contrôlés, un registre de test dédié et des dossiers locaux neufs. Suivez [l’installation sur deux machines](#installation-sur-deux-machines-de-confiance). Aucun autre participant ne doit rejoindre les salons. Choisissez le même nombre de places sur les deux hôtes et gardez accès à la commande de relève du principal.
2. Sur un troisième poste équipé de Node.js, placez l’invitation complète du principal dans un fichier privé. Remplacez `secours.invalid` par l’origine HTTPS vérifiée du secours, avec le port si nécessaire, sans barre finale. Le programme contrôle les réponses HTTPS, les rôles, le jumelage et la disponibilité du registre. Seule l’origine attendue peut recevoir les billets.

```sh
node scripts/ferry-private.mjs /chemin/prive/invitation.txt 2700 --releve=https://secours.invalid
```

3. La durée est un minimum pour cet essai. Après 45 minutes, le banc termine la manche en cours puis commence celle de relève. À l’affichage de **RELÈVE PRÊTE**, dans les 22 secondes, tapez **B** puis Entrée sur la console du principal. Pour le service Docker jumelé sous Linux en version 0.16, envoyez à la place le signal de relève au seul conteneur principal depuis le répertoire de la configuration.

```sh
docker compose -f deploy/compose.peer.yaml -f deploy/compose.peer.public.yaml kill -s SIGQUIT massilia
```

4. Le serveur transfère un dernier état et ferme les connexions de jeu lorsque toutes les places connectées ont reçu leur billet. Le banc attend que le secours se déclare actif, vérifie le passage de chaque joueur et collecte les reçus de fin, puis les relit. La révocation du jumelage impose de préparer de nouveaux dossiers avant le palier suivant. Conservez les rapports JSON et relevez séparément les mémoires résidentes des deux serveurs. Recommencez à 16, 32, 64 et 100 places, avec un registre vierge par palier.

`reconnexionMs` mesure le délai réel entre la détection de la fermeture des anciennes connexions et la réception d’un premier état du secours par tous les participants. `ecartSimuleMs` donne le plus grand écart absolu d’horloge de jeu par place. `arretMs` inclut le temps de réaction de l’opérateur. Les commandes de règlement tardif sur les deux disques font uniquement partie du banc local. Le banc distant ne lit aucun disque des serveurs. Sur les hôtes 0.16, `principal` et `secours` indiquent chacun le nombre de connexions interrompues et le délai de reprise de cette vague dans le rapport JSON.
