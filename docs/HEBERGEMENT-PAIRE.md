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

Le premier essai demande une bascule volontaire. Le second interrompt brutalement le principal. Tous deux effectuent une première manche de charge complète. La manche suivante attribue une identité éphémère à chaque siège. Le principal envoie les billets de secours après réception de la sauvegarde par le second service. Dès que tous sont au sol, le banc provoque la relève. Il contrôle ensuite les places, la continuité de la manche et les bilans. Chaque participant se reconnecte avec son billet après la fin pour demander son reçu une seconde fois. Enfin, les deux registres locaux tentent à nouveau de régler chaque compte avec davantage de butin. Le bilan doit rester strictement identique.

### Résultats locaux de la relève 0.14

Ces quatre essais sous Linux ont utilisé deux processus Node.js par palier sur le même ordinateur. La durée inclut la manche de relève et la relecture des reçus. La manche de préparation et le contrôle ultérieur des disques sont exclus de ce chronométrage. La fermeture est détectée par sondage toutes les 25 ms. Certains essais ont partagé le processeur avec d’autres bancs et ces valeurs ne garantissent pas le délai d’une machine distante.

| Places | Arrêt du principal | Durée | Reconnexion de tous | Écart simulé maximal | Reçus relus | Profils réglés une fois |
| ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 16 | Transfert volontaire | 38,65 s | 231 ms | 117 ms | 16 | 16 |
| 32 | Arrêt brutal | 38,37 s | 271 ms | 67 ms | 32 | 32 |
| 64 | Transfert volontaire | 39,55 s | 584 ms | 150 ms | 64 | 64 |
| 100 | Arrêt brutal | 39,04 s | 317 ms | 183 ms | 100 | 100 |

Les **212 billets** ont rendu à chacun sa place dans sa manche. La nouvelle demande de règlement sur chacun des deux disques n’a modifié aucun solde. Les simulations à 32 et 64 se reproduisent respectivement avec `node scripts/ferry-pair.mjs 32` et `node scripts/ferry-pair.mjs 64 --transfert`.

### Deux machines de qualification distantes

1. Réservez deux hôtes de test de même version 0.14 aux noms DNS contrôlés, un registre de test dédié et des dossiers locaux neufs. Suivez [l’installation sur deux machines](#installation-sur-deux-machines-de-confiance). Aucun autre participant ne doit rejoindre les salons. Choisissez le même nombre de places sur les deux hôtes et gardez accès à la commande de relève du principal.
2. Sur un troisième poste équipé de Node.js, placez l’invitation complète du principal dans un fichier privé. Remplacez `secours.invalid` par l’origine HTTPS vérifiée du secours, avec le port si nécessaire, sans barre finale. Le programme contrôle les réponses HTTPS, les rôles, le jumelage et la disponibilité du registre. Seule l’origine attendue peut recevoir les billets.

```sh
node scripts/ferry-private.mjs /chemin/prive/invitation.txt 2700 --releve=https://secours.invalid
```

3. La durée est un minimum pour cet essai. Après 45 minutes, le banc termine la manche en cours puis commence celle de relève. À l’affichage de **RELÈVE PRÊTE**, dans les 22 secondes, tapez **B** puis Entrée sur la console du principal. Pour le service Docker jumelé sous Linux en version 0.14, envoyez à la place le signal de relève au seul conteneur principal depuis le répertoire de la configuration.

```sh
docker compose -f deploy/compose.peer.yaml -f deploy/compose.peer.public.yaml kill -s SIGQUIT massilia
```

4. Le serveur transfère un dernier état et ferme les connexions de jeu lorsque toutes les places connectées ont reçu leur billet. Le banc attend que le secours se déclare actif, vérifie le passage de chaque joueur et collecte les reçus de fin, puis les relit. La révocation du jumelage impose de préparer de nouveaux dossiers avant le palier suivant. Conservez les rapports JSON et relevez séparément les mémoires résidentes des deux serveurs. Recommencez à 16, 32, 64 et 100 places, avec un registre vierge par palier.

`reconnexionMs` mesure le délai réel entre la détection de la fermeture des anciennes connexions et la réception d’un premier état du secours par tous les participants. `ecartSimuleMs` donne le plus grand écart absolu d’horloge de jeu par place. `arretMs` inclut le temps de réaction de l’opérateur. Les commandes de règlement tardif sur les deux disques font uniquement partie du banc local. Le banc distant ne lit aucun disque des serveurs.
