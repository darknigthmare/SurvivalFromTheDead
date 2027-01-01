# Marché et casiers entre deux hôtes

## Retrouver son casier

Sur le premier serveur, ouvrez **Marché et compte**, puis **Obtenir un code privé**. Dans l’invitation du second serveur, vérifiez la mention **Registre partagé**, entrez les douze caractères et choisissez **Utiliser ce compte ici**. Le code est utilisable une seule fois pendant deux minutes. Le même numéro de casier doit apparaître sur les deux écrans. Ne communiquez le code à personne. L’appareil principal peut révoquer tous les accès secondaires.

Un lot mis en vente quitte immédiatement votre casier. Un retrait vous rend le lot. Un achat débite l’acheteur, crédite le vendeur et livre les objets en une seule transaction. Ouvrez **Mes derniers reçus** pour retrouver les huit opérations les plus récentes. Comparez la référence du lot et le montant sur les deux appareils. Le bouton **Actualiser** recharge les ordres. La progression solo reste propre à chaque navigateur.

Une relève entre deux serveurs branchés sur le même registre conserve le casier et la destination du butin. Le bilan est enregistré une fois par profil et par partie. Si les serveurs ne partagent pas le registre, la relève reprend seulement la partie et le poste commun. Chaque serveur conserve son invitation privée. Le profil de chaque domaine est distinct jusqu’à son association.

## Préparer le registre partagé

Cette option demande deux hôtes de confiance et **un volume POSIX privé monté en lecture et écriture sur les deux hôtes**. Le jeu ne fournit pas de montage réseau. Les deux processus doivent pouvoir lire les mêmes fichiers privés, par exemple sous un même identifiant Unix. Le volume doit assurer une visibilité cohérente des écritures, la création exclusive de liens physiques dans le même répertoire et la synchronisation des répertoires sur disque. Un dossier répliqué en différé peut valider deux achats incompatibles et ne convient pas. Limitez l’accès au volume aux seuls administrateurs de confiance. La liaison avec le stockage doit être privée et protégée.

Chaque serveur a son **propre** dossier `MASSILIA_DATA` et son propre point de reprise. Le journal `MASSILIA_LEDGER` doit être extérieur à ces deux dossiers. N’utilisez pas les trois chemins dans un site web ou un dossier statique. Un seul processus de jeu à la fois doit ouvrir chaque dossier local.

### Sur le premier hôte

Arrêtez les deux serveurs. Sauvegardez leurs dossiers locaux. Choisissez le premier poste comme source des profils, des appareils déjà associés et des annonces en cours. Le répertoire partagé est déjà monté et doit être vide. Avec Node.js 22, depuis le paquet multijoueur ou le dépôt construit avec `npm run build:coop`, exécutez l’initialisation **une seule fois**.

```sh
export MASSILIA_DATA=/srv/massilia/port
export MASSILIA_LEDGER=/mnt/registre-massilia
node scripts/serve.mjs --init-ledger
HOST=127.0.0.1 PORT=3000 node scripts/serve.mjs --service 4
```

L’initialisation ne démarre pas le serveur. Elle importe le registre du premier poste et crée sa réplique. Les anciennes copies locales ne sont plus alimentées. La dernière commande illustre un hôte privé en boucle locale. Le [guide d’hébergement](HEBERGEMENT.md) décrit le partage LAN, l’accès HTTPS et les invitations.

### Sur le second hôte

Le second poste doit partir sans profils ni ordres locaux antérieurs. Si deux marchés ont déjà eu une activité indépendante, conservez leurs sauvegardes. L’initialisation ne fusionne pas leurs historiques. Montez le même journal privé.

```sh
export MASSILIA_DATA=/srv/massilia/fort
export MASSILIA_LEDGER=/mnt/registre-massilia
HOST=127.0.0.1 PORT=3001 node scripts/serve.mjs --service 4
```

Pour une relève automatique, utilisez les mêmes variables pour le serveur `--standby` au lieu de sa commande `--service`, puis suivez le [jumelage de secours](HEBERGEMENT.md#préparer-la-relève-automatique). Les serveurs vérifient l’identifiant commun du registre avant de transmettre les références internes des casiers. Les clés des joueurs ne sont pas incluses dans l’état relayé.

## Rattrapage et incidents

Chaque transaction validée ajoute une page numérotée immuable. Les deux candidats à la même page ne peuvent pas l’installer ensemble. Le second recharge le nouvel état avant de réexaminer l’ordre. Le contenu d’une page est synchronisé avant de devenir visible. La réplique locale `replique-marche.json` est remplacée atomiquement après lecture des pages manquantes. La remise à niveau est effectuée à chaque consultation, au redémarrage et toutes les 1,5 seconde tant que le serveur fonctionne.

- **Coupure pendant une vente.** Si l’ordre a été publié, les deux serveurs le reprennent. Sinon le lot reste disponible. Actualisez le registre avant toute nouvelle opération. En cas de perte de réponse, l’onglet réutilise la même référence pour une tentative identique tant que son stockage de session est disponible. Les 64 derniers ordres du compte permettent de reconnaître un renvoi. Un lot déjà retiré ou vendu ne peut plus être acheté, même après ce délai.
- **Volume momentanément absent.** Les transactions et les nouveaux retraits sont suspendus. Les bilans de fin de partie déjà gagnés sont conservés dans `bilans-en-attente` sur l’hôte concerné. Après rétablissement du montage, chaque reçu est présenté à nouveau. Un second dépôt du même bilan reste sans effet. Un serveur qui démarre sans son registre ou avec un autre identifiant refuse cette configuration.
- **Sauvegarde.** Arrêtez les deux processus après synchronisation et conservez ensemble le journal complet et les deux dossiers privés. Ne supprimez aucune page. Les numéros doivent rester continus. Les journaux et les répliques contiennent des données de compte et doivent rester privés.

Le volume commun est un point de dépendance. Un montage qui suspend les appels système peut aussi bloquer la simulation. Les installations de production doivent mesurer la latence et la disponibilité de ce stockage. Les deux hôtes de test utilisaient des processus et des volumes locaux distincts sur la même machine Linux. Les tests ne couvrent pas les défaillances physiques d’une baie distante, les écritures malveillantes d’un administrateur ni les divergences manuelles de deux copies du journal.

## Reproduire les essais

```sh
node --test tests/market.test.mjs tests/ledger.test.mjs
node scripts/ledger-smoke.mjs
node scripts/standby-smoke.mjs --ledger
```

Le premier ensemble interrompt un processus après publication d’un achat mais avant copie locale. Il vérifie la reprise, deux achats simultanés du même lot, l’arrêt du volume, le rejeu des dépôts, les identifiants de registre et la révocation. Le second lance deux vrais services de jeu sur des ports éphémères, arrête l’hôte du vendeur, achète depuis l’autre serveur puis compare les répliques après redémarrage. Le dernier vérifie la relève après arrêt brutal et transfert volontaire.
