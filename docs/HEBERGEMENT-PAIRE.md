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
