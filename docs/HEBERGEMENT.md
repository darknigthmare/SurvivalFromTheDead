# Héberger une escouade 0.18

Pour deux serveurs HTTPS, consultez le [guide de jumelage Docker et de relève WSS](HEBERGEMENT-PAIRE.md). Il inclut un essai isolé de marché et d’extraction sans publication. Sur invitation, le [journal de Manhattan](MANHATTAN.md#le-passage-de-léquipe-suivante) accompagne le Poste Nord.

Les parties à 16, 32, 64 ou 100 places concernent uniquement [Dernière vedette](DERNIERE-VEDETTE.md). Utilisez `node scripts/serve.mjs --service 16` ou la taille souhaitée avec le paquet multijoueur. Dans Compose, renseignez `JOUEURS=16`. Les modes historiques et le lanceur graphique gardent leurs propres capacités.

## Sur le réseau local

Ouvrir `Jouer.cmd` dans le dossier décompressé, ou `sh Jouer.command` sous macOS ou Linux. Le paquet Windows x64 inclut son propre Node.js 22.24.0. Les autres hôtes utilisent Node.js 22.12 ou plus récent. Les invités ont uniquement besoin d’un navigateur compatible WebGL 2.

Sélectionner 2, 3 ou 4 personnes pour une expédition ou 2, 4, 6 ou 8 pour le Carrefour, puis partager le lien complet du réseau local. Le lanceur ouvre le jeu sur le PC hôte. Sur les ordinateurs qui ont plusieurs interfaces, choisir l’adresse du réseau commun. Garder la fenêtre du serveur ouverte. Utiliser uniquement un réseau de confiance pour HTTP. Le port local par défaut est 3000.

L’invitation privée réserve la taille et le code du salon. Elle contient une clé aléatoire de 24 octets après le dièse. Conserver cette adresse entre les invités. Le serveur demande la clé pour afficher le poste et rejoindre la partie. Les nouvelles connexions après un redémarrage utilisent un nouveau lien. La saisie d’un autre code et la recherche automatique restent disponibles depuis la racine du serveur local. Ces groupes n’ont pas accès au poste persistant ni au fichier de relais.

## Se préparer et choisir la destination des objets

Un joueur peut cocher **Se préparer au refuge ensemble** sur invitation. Une fois l’escouade complète, utilisez **E** près de l’armurerie pour changer d’arme. L’annexe est derrière le stand. Au dortoir, au marché, à l’infirmerie, au commandement et auprès des trois spécialistes, le dernier lot choisi remplace le précédent. Marquer 15 points au stand ajoute douze munitions. Chacun doit se déclarer prêt au panneau de départ sur la droite. Une nouvelle pression annule la confirmation tant que les autres se préparent encore.

Pour retrouver le casier, gardez le même navigateur, la même adresse et le même dossier serveur. Dans **Destination du butin**, choisissez la réserve solo du navigateur ou le casier personnel de cet hôte. En choisissant le casier, vous pouvez aussi retirer un lot au départ, dans la limite du premier lot disponible et du poids du sac. Un retrait engage jusqu’à 30 munitions, trois pièces ou une unité de l’autre ressource choisie. Toute perte pendant la partie s’applique au lot. Les objets extraits vont à une seule destination. Le poste commun et ses matériaux sont distincts de ce casier.

## Marché et accès depuis un deuxième appareil

Pour continuer sur un second poste de confiance, consultez le [guide du registre partagé](REGISTRE.md). Les deux hôtes utilisent un volume POSIX privé. Le marché refuse une transaction si le journal commun devient indisponible.

1. Dans l’invitation, ouvrez **Marché et compte**. Après une expédition avec dépôt dans le casier de cet hôte, choisissez une ressource, la quantité et le prix du lot. Mettre un lot en vente en réserve immédiatement les unités. Retirer restitue le lot. Un achat livre au casier et règle le vendeur même s’il est déconnecté. **Actualiser** recharge les annonces.
2. Sur l’appareil principal, **Obtenir un code privé** ouvre une fenêtre de deux minutes. Sur votre deuxième appareil, ouvrez l’invitation du même hôte, puis entrez les douze caractères sous **Code de l’autre appareil**. Choisissez **Utiliser ce compte ici**. Le code ne sert qu’une fois et donne accès au compte. Gardez-le privé.
3. Le casier, les crédits, les résultats et les annonces sont communs. Sur un même serveur, un profil ne peut pas occuper deux places simultanément. **Revenir à mon compte local** restaure le compte précédent. Sur le principal, **Révoquer les appareils associés** bloque les nouvelles connexions et les transactions de ces appareils. Une partie déjà connectée peut finir. Les profils solo restent propres au navigateur.

Le compte est une clé aléatoire du navigateur, sans adresse mail ni mot de passe. La perte du stockage principal sans autre appareil associé peut rendre le casier inaccessible. Le serveur conserve les empreintes des clés et les soldes sur le volume. Une transaction interrompue après écriture du journal est rejouée avec les mêmes soldes au redémarrage. Un seul processus doit écrire dans ce volume. La relève sur une autre machine emporte la simulation et le poste. Par défaut, les comptes et le marché restent sur l’hôte initial. Pour partager les casiers entre deux serveurs de confiance et conserver les bilans pendant une relève, installez le [registre partagé](REGISTRE.md). Chaque serveur garde son dossier local distinct.

## Utiliser la voix

Sur une invitation privée, chaque membre choisit d’activer **Voix de l’escouade**. Le mode **Écouter uniquement** bloque les envois au niveau du navigateur et du serveur. Dans **Pause** puis **Voix et coéquipiers**, [coupez un canal ou une personne pour vous seul](ESCOUADE.md#choisir-qui-entendre). En mode **Parler et écouter**, maintenez **Y** pour transmettre jusqu’à 26 m, **U** pour parler sur la radio de l’équipe. Les boutons tactiles remplissent le même rôle. L’accès au micro est demandé à la première émission. Le son s’arrête au relâchement ou à la perte de focus. Le serveur relaie les trames audio vers les membres inscrits sans les écrire dans le fichier de partie.

Le micro demande un contexte sécurisé. L’hôte peut utiliser localhost ou 127.0.0.1. Sur un autre appareil en HTTP, l’écoute reste possible. Pour utiliser tous les micros, servez le jeu en HTTPS avec un certificat reconnu sur chaque poste. Le son transite par le serveur de confiance. En HTTP local, les communications circulent en clair.

## Préparer la relève automatique

1. Sur un second PC de confiance, décompressez une copie neuve de la même version. Lancez **Secours.cmd** ou **sh Secours.command**. Vérifiez que les joueurs peuvent atteindre les deux PC sur le réseau privé.
2. Sur le premier PC, lancez la partie sur invitation avec **Jouer**. Dans la console du serveur principal, tapez **R** puis Entrée. Donnez uniquement au responsable de la relève le lien privé contenant `/veille#` pour le réseau commun. La clé expire au bout de deux minutes et sert une fois. Le lien de jeu habituel reste celui à partager aux joueurs.
3. Collez le lien de relève dans la console de secours. Attendez **Partie synchronisée** et le message de relève sur les clients. Il faut une partie active, y compris en préparation au refuge. Le serveur principal envoie jusqu’à quatre états par seconde. Chaque joueur reçoit un ticket de secours distinct.
4. Gardez les onglets de jeu ouverts. Pour passer la main volontairement, tapez **B** puis Entrée sur le principal. Un arrêt brutal peut aussi déclencher la relève. **S** et Ctrl+C sauvegardent et ferment normalement la session pour une reprise manuelle. Le second serveur accepte uniquement les tickets de cette partie. Le premier retour laisse jusqu’à 4,5 secondes au reste du groupe avant la reprise de l’horloge.

La relève peut provoquer une pause et un bref retour en arrière. Elle ne garantit pas une session unique si une coupure isole deux sous-réseaux encore actifs. La session et le Poste Nord suivent le groupe. Sans registre commun, le casier reste sur le premier serveur et les objets récupérés après une relève automatique reviennent dans le navigateur. Avec le même registre sur les deux serveurs, la relève conserve le casier et la destination du butin. Fermer l’onglet fait perdre le ticket de reprise en mémoire. Pour la partie suivante, relancez le serveur choisi avec **Jouer**.

## Changer de machine ou reprendre

1. Pendant le jeu, taper **S** puis Entrée dans la console du serveur. L’hôte écrit la partie puis s’arrête. Le dernier point automatique est actualisé toutes les cinq secondes simulées quand le groupe compte au moins deux participants et un survivant. Un siège déconnecté reste réservé douze secondes.
2. Sur le même PC, utiliser `Reprendre.cmd` ou `sh Reprendre.command`. Pour changer de machine, copier uniquement `Relais.massilia` à côté de ces lanceurs dans une nouvelle extraction du paquet 0.10. Utiliser le fichier d’un hôte de confiance. Les bilans individuels restent dans le dossier privé `.massilia` de l’ordinateur d’origine.
3. Partager le nouveau lien et revenir dans le même ordre de connexion pour retrouver les bonnes places. Le dernier arrivé relance la simulation. La reprise conserve les armes, les objets, les véhicules, les blessés, les ennemis, le métro et le poste partagé. Le commandement indiqué par une étoile peut être repris par un équipier disponible. Pendant la partie, le premier membre valide et connecté est prioritaire.
4. Si le poste de destination a déjà progressé dans une autre session, le serveur refuse de remplacer cette progression. Utiliser un dossier vierge. Une fois la partie terminée, les résultats sont réglés et le fichier de relais actif est retiré. Démarrer une nouvelle partie complète avec `Jouer` peut remplacer la sauvegarde précédente.

Le relais ne contient ni clé de compte, ni clé d’invitation, ni ticket de reconnexion. La reprise est un transfert manuel de la simulation entre hôtes de confiance. Elle nécessite une interruption. Le poste suit le groupe pendant le transfert. Le serveur ne fournit ni identité vérifiée entre machines, ni protection contre la modification volontaire d’un fichier local.

## Serveur accessible à distance

Utiliser une adresse HTTPS qui rejoint réellement la machine hôte. Le serveur ne crée pas de domaine, de tunnel ni de redirection automatique sur le routeur. Le serveur HTTP de confiance ne doit pas être exposé directement sur Internet. L’exemple ci-dessous suppose qu’un domaine et un certificat existent déjà. Dans le dossier du paquet, définir les valeurs adaptées à la machine.

```sh
export MASSILIA_ORIGIN=https://jeu.example.org
export MASSILIA_CERT=/chemin/prive/fullchain.pem
export MASSILIA_KEY=/chemin/prive/privkey.pem
export MASSILIA_DATA=/chemin/prive/comptes
export MASSILIA_RELAY=/chemin/prive/Relais.massilia
export PORT=443
node scripts/serve.mjs --listen --no-browser 3
```

Le serveur sert le jeu en HTTPS et accepte WSS sur `/escouade`. Le certificat doit être valide pour le nom annoncé. Le port et l’origine doivent correspondre. Pour utiliser 3443, préciser `https://jeu.example.org:3443` et `PORT=3443`. Garder clés, sauvegardes et comptes hors du site statique. Le chemin de relais peut être modifié, son dossier parent doit exister. Pour restaurer la partie, remplacer `--listen --no-browser 3` par `--resume --no-browser`.

Avec un proxy HTTPS local, renseigner uniquement `MASSILIA_ORIGIN` et le port interne, sans certificat côté Node. Par défaut, Node écoute alors sur `127.0.0.1`. Le proxy doit acheminer le site, `/poste` avec son en-tête d’autorisation et la mise à niveau WebSocket sur `/escouade`. La relève entre deux serveurs publics demande également une origine HTTPS distincte pour le second et le passage de `/veille` en WSS avec l’en-tête d’autorisation du pair. Conserver l’origine du navigateur. Les paramètres publics restreignent l’admission à cette origine et au salon invité. Si le proxy est sur une autre machine, protéger la liaison interne.

Vercel distribue séparément le site statique. Pour un salon privé sur invitation, les joueurs ouvrent directement l’adresse de l’hôte sécurisé. L’option `VITE_COOP_URL` du site Vercel permet de viser un serveur de recherche de groupe classique avec `COOP_ORIGIN`. Elle ne redirige pas les invitations privées.

## Service privé avec reprise automatique

Une machine qui reste allumée, Node.js 22.12+ ou Docker et, pour Internet, un domaine avec HTTPS et WSS sont nécessaires. Depuis la racine des sources, préparez le jeu. Le serveur et le navigateur doivent avoir la même version.

```sh
npm ci
npm run build:coop
docker compose -f deploy/compose.yaml up -d --build --wait
curl --fail http://127.0.0.1:3000/sante
docker compose -f deploy/compose.yaml logs --tail=15 massilia
```

Les journaux contiennent l’invitation privée. Consultez-les seulement dans votre terminal de confiance. Quatre places par défaut. Utilisez `JOUEURS=8` pour 4 contre 4. Le conteneur tourne sans privilèges, avec le code en lecture seule et un volume persistant pour les comptes, le poste, le journal, l’invitation et le dernier relais. Le service reprend ce dernier s’il existe. Rouvrez l’invitation dans le même ordre de joueurs. En mode service, seul le salon de l’invitation accepte les connexions. Avec Node.js seul, `npm run service -- 4` fournit le même mode. Pour le paquet décompressé, lancez `node scripts/serve.mjs --service 4`. L’arrêt et la relance du processus relèvent dans ce cas du gestionnaire de services du système.

Le port Docker est limité à la boucle locale. Pour Internet, placez le proxy HTTPS devant ce port, préservez les en-têtes Host et Origin et autorisez le passage en WebSocket sur /escouade et /veille. Donnez à `MASSILIA_ORIGIN` la valeur exacte de votre origine HTTPS avant de recréer le service. Changez `PORT_MASSILIA` si le port 3000 est déjà pris. Le contrôle /sante ne contient aucune donnée de compte. Pour sauvegarder, stoppez le service et copiez le volume entier dans un stockage privé. Pour renouveler une invitation divulguée, arrêtez-le et mettez de côté le seul fichier `service.json` avant la relance.

### Contrôler un service local avant mise à jour

Depuis la racine des sources, ouvrez le même projet Compose que celui du service Linux existant. Ajoutez son option `-p` si le projet porte un nom explicite. Le contrôle fonctionne avec les versions précédentes du conteneur Node. Il ne consulte aucune clé et n’arrête aucun processus.

```sh
docker compose -f deploy/compose.yaml exec -T massilia node --input-type=module < scripts/host-empty.mjs
```

Le code de sortie zéro exige trois observations réparties sur treize secondes au-delà du délai de reconnexion de douze secondes. Le port interne doit écouter, sans connexion active hors `TIME_WAIT` et sans point de reprise `Relais.massilia`. Un contrôle HTTP ou une connexion de supervision peut provoquer un refus temporaire. Si une partie reste sur disque, terminez-la ou préservez son relais avec le volume avant toute intervention. L’état `ready` de `/sante` indique seulement la disponibilité du serveur. Le contrôle ne réserve pas le salon et un nouveau joueur peut encore arriver entre deux observations.

## Variante Docker avec certificat automatique

Utilisez **deploy/compose.tls.yaml** seul sur un hôte où vous souhaitez publier le site. Caddy termine HTTPS, redirige HTTP vers HTTPS, demande et renouvelle le certificat du domaine. Les invitations restent nécessaires pour entrer dans le salon. Node écoute sur le réseau Docker privé en port 3000. Seul Caddy publie les ports TCP 80 et 443. Il relaie le site, le poste, le marché et les connexions WSS sur `/escouade` et `/veille`.

Depuis la racine du dépôt, après `npm ci` et `npm run build:coop`, vous pouvez contrôler la configuration sans démarrer de service. Compose refuse une valeur vide de `MASSILIA_HOST`.

```sh
MASSILIA_HOST=jeu.invalid docker compose -f deploy/compose.tls.yaml config --quiet
```

Pour une mise en ligne, utilisez un nom DNS public que vous contrôlez. Dirigez son enregistrement A et, le cas échéant, son AAAA vers l’hôte. Vérifiez que les ports TCP 80 et 443 sont libres et joignables depuis Internet et que Caddy peut joindre les autorités de certification. Renseignez le domaine en minuscules sans protocole, port, chemin ni barre finale à la place du domaine d’exemple. Compose fixe `MASSILIA_ORIGIN` à l’adresse HTTPS correspondante.

```sh
export MASSILIA_HOST=jeu.example.org
export JOUEURS=4
docker compose -f deploy/compose.tls.yaml up -d --wait --build
curl --fail "https://$MASSILIA_HOST/sante"
docker compose -f deploy/compose.tls.yaml logs --tail=15 massilia
```

Attendez la confirmation de `/sante` avec certificat valide avant de partager l’invitation HTTPS de Node. Si l’émission prend du temps, consultez `docker compose -f deploy/compose.tls.yaml logs --tail=30 caddy` et contrôlez le DNS et les ports. Les journaux du jeu contiennent le lien privé.

Le projet `massilia-tls` possède son propre registre. Une installation locale précédente garde son volume séparé. Pour conserver une progression existante, arrêtez les deux services et transférez une sauvegarde cohérente du registre avant la première partie. Gardez aussi les volumes `certificats` et `configuration` en lieu sûr. La commande `docker compose -f deploy/compose.tls.yaml down` conserve les volumes. L’option `-v` les supprimerait.

## Reproduire les contrôles

```sh
npm ci
npm run build:coop
COOP_PACKAGE=dist-coop npm run smoke:relay
COOP_PACKAGE=dist-coop npm run smoke:coop -- --hub
COOP_PACKAGE=dist-coop npm run smoke:standby
npm run smoke:voice
node scripts/pact-smoke.mjs
COOP_PACKAGE=dist-coop node scripts/ledger-smoke.mjs
COOP_PACKAGE=dist-coop node scripts/standby-smoke.mjs --ledger
node scripts/manhattan-smoke.mjs
npm run smoke:scale
COOP_PACKAGE=dist-coop npm run smoke:ferry
COOP_PACKAGE=dist-coop npm run smoke:ferry -- 16 --retard
COOP_PACKAGE=dist-coop node scripts/ferry-pair.mjs 16 --transfert
```

Le premier test requiert OpenSSL. Il crée un certificat éphémère pour la boucle locale, le passe uniquement aux deux clients de test et vérifie l’accès avec et sans invitation. Il transfère la partie entre deux serveurs sur des ports différents. Le second contrôle le vote puis le saut en duo dans Chromium. La relève est testée avec deux processus serveur, une coupure brutale et un transfert volontaire. Le micro est simulé dans Chromium. Le test `smoke:scale` répartit les connexions entre des salons de quatre. Avec OpenSSL, `smoke:ferry` réunit au contraire chaque effectif sur une carte unique en WSS. L’option `--retard` simule des délais et des omissions de commandes. Les [mesures 0.14](DERNIERE-VEDETTE.md#latence-des-grands-salons-en-014) précisent les conditions de chaque essai. La dernière commande vérifie la relève avec deux services WSS sur la même machine et un [registre temporaire](HEBERGEMENT-PAIRE.md#qualification-de-dernière-vedette-à-grande-échelle). Ces essais locaux ne mesurent pas la latence Internet, la traversée de routeurs ou le comportement d’un fournisseur externe.
