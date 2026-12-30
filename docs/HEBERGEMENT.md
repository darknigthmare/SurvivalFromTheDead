# Héberger une escouade 0.7

## Sur le réseau local

Ouvrir `Jouer.cmd` dans le dossier décompressé, ou `sh Jouer.command` sous macOS ou Linux. Le paquet Windows x64 inclut son propre Node.js 22.24.0. Les autres hôtes utilisent Node.js 22.12 ou plus récent. Les invités ont uniquement besoin d’un navigateur compatible WebGL 2.

Sélectionner deux à quatre personnes, puis partager le lien complet du réseau local. Le lanceur ouvre le jeu sur le PC hôte. Sur les ordinateurs qui ont plusieurs interfaces, choisir l’adresse du réseau commun. Garder la fenêtre du serveur ouverte. Utiliser uniquement un réseau de confiance pour HTTP. Le port local par défaut est 3000.

L’invitation privée réserve la taille et le code du salon. Elle contient une clé aléatoire de 24 octets après le dièse. Conserver cette adresse entre les invités. Le serveur demande la clé pour afficher le poste et rejoindre la partie. Les nouvelles connexions après un redémarrage utilisent un nouveau lien. La saisie d’un autre code et la recherche automatique restent disponibles depuis la racine du serveur local. Ces groupes n’ont pas accès au poste persistant ni au fichier de relais.

## Changer de machine ou reprendre

1. Pendant le jeu, taper **S** puis Entrée dans la console du serveur. L’hôte écrit la partie puis s’arrête. Le dernier point automatique est actualisé toutes les cinq secondes simulées quand le groupe compte au moins deux participants et un survivant. Un siège déconnecté reste réservé douze secondes.
2. Sur le même PC, utiliser `Reprendre.cmd` ou `sh Reprendre.command`. Pour changer de machine, copier uniquement `Relais.massilia` à côté de ces lanceurs dans une nouvelle extraction du paquet 0.7. Utiliser le fichier d’un hôte de confiance. Les bilans individuels restent dans le dossier privé `.massilia` de l’ordinateur d’origine.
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

Avec un proxy HTTPS local, renseigner uniquement `MASSILIA_ORIGIN` et le port interne, sans certificat côté Node. Par défaut, Node écoute alors sur `127.0.0.1`. Le proxy doit acheminer le site, `/poste` avec son en-tête d’autorisation et la mise à niveau WebSocket sur `/escouade`. Conserver l’origine du navigateur. Les paramètres publics restreignent l’admission à cette origine et au salon invité. Si le proxy est sur une autre machine, protéger la liaison interne.

Vercel distribue séparément le site statique. Pour un salon privé sur invitation, les joueurs ouvrent directement l’adresse de l’hôte sécurisé. L’option `VITE_COOP_URL` du site Vercel permet de viser un serveur de recherche de groupe classique avec `COOP_ORIGIN`. Elle ne redirige pas les invitations privées.

## Reproduire les contrôles

```sh
npm ci
npm run build:coop
COOP_PACKAGE=dist-coop npm run smoke:relay
COOP_PACKAGE=dist-coop npm run smoke:coop
```

Le premier test requiert OpenSSL. Il crée un certificat éphémère pour la boucle locale, le passe uniquement aux deux clients de test et vérifie l’accès avec et sans invitation. Il transfère la partie entre deux serveurs sur des ports différents. Le second contrôle le vote puis le saut en duo dans Chromium. Ces essais locaux ne mesurent pas la latence Internet, la traversée de routeurs ou le comportement d’un fournisseur externe.
