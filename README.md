# Survival From The Dead — Opération Massilia

Jeu de survie et d’extraction en 3D, en français. Préparez votre équipement au refuge, traversez la soute d’un cargo contaminé par le NEX-13 et sautez sur le port de Massilia. Les tirs attirent des hordes qui circulent entre les obstacles. Vous pouvez les détourner, les combattre ou prendre une autre rue. Aucun cercle de dégâts ne vous force à avancer.

Massilia 0.5 couvre un secteur fictif de **220 × 190 m**. Six modes se jouent en solo et le mode **Escouade** réunit deux à quatre personnes sur un serveur Node.js. L’hôpital, le marché, le commissariat et le hall du métro sont accessibles. Pour activer les ombres dynamiques et les reflets du ciel sur les matériaux, choisissez **Paramètres → Qualité graphique → Haute**. Le jeu à 100 joueurs, les autres régions et le photoréalisme restent des objectifs de la [bible du jeu](docs/GAME_BIBLE.md).

## Jouer

[**Jouer à Massilia sur Vercel**](https://survival-from-the-dead.vercel.app) · Six modes solo. Pour le jeu en équipe, voir [le serveur local](#jouer-à-plusieurs-sur-le-réseau-local).

Utilisez un navigateur récent compatible **WebGL 2**, avec l’accélération graphique activée. Si vous avez téléchargé la distribution, décompressez l’archive et ouvrez `index.html`. Si le navigateur limite les fichiers locaux ou la sauvegarde, lancez la commande suivante dans le dossier décompressé, puis ouvrez [le jeu local](http://127.0.0.1:4173).

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

Pour une première partie, choisissez **Survie classique** puis **Se déployer**. Avancez jusqu’à la rampe et sautez avec **Espace**. Le largage automatique intervient au bout de 24 secondes. Orientez la descente pendant 6 secondes. Si vous atterrissez au centre sans tourner, la balise du **Quai Nord** se trouve droit devant vous, à 34 m. Fouillez en chemin avec **E**, appelez l’hélicoptère avec **E** dans le cercle vert et tenez 8 secondes sans en sortir. **H** soigne aussi l’infection.

Pour appeler le bateau, dépassez le Quai Nord et poursuivez jusqu’à la balise bleue **B**, à 76 m du centre. Le trajet est plus long, mais l’appel attire moins d’infectés. Appuyez sur **E** et restez 8 secondes dans la zone. La première traversée réussie débloque la prime de **220 crédits** du contrat *Le dernier passeur*.

| Mode | Objectif |
| --- | --- |
| Survie classique | Choisir l’évacuation ou survivre aux sept rivaux IA. |
| Signal perdu | Retrouver la boîte noire et défendre le relais sous l’orage avant de pouvoir sortir. |
| Dernier survivant | Survivre aux sept rivaux et aux infectés. Les balises sont désactivées. |
| Nuit des hordes | Éliminer douze infectés pour débloquer l’évacuation de nuit. Aucun rival. |
| Survie extrême | Faire face aux sept rivaux sans renforts, radar ni réticule, avec un seul soin et un chargeur de réserve. |
| Siège de Massilia | Résister à trois vagues de 20 secondes puis évacuer. |
| Escouade | Sauter ensemble et défendre la même sortie pendant 8 secondes. |

### Siège et conduite

Tenez une minute dans **Siège de Massilia**, puis faites venir les secours. Attirez la horde vers un baril et tirez dessus à distance. Les vitres et les barricades peuvent céder sous les coups. Les infectés empruntent les passages ouverts. Une barricade coûte trois pièces, contre deux pour un leurre.

En solo, repérez les **V** sur le plan. Approchez à pied, montez avec **E** puis utilisez les touches de déplacement pour conduire. Le moteur attire les infectés. Freinez avant de descendre. Une réparation ou un ravitaillement à l’arrêt coûte deux pièces, sauf si l’atelier peut encore vous dépanner.

### Signal perdu

Choisissez **Signal perdu** dans le sélecteur de mode. Orientez le parachute au nord-ouest. **M** affiche le plan. Le losange ambre marque la boîte noire orange près du fuselage déchiré. Prenez-la avec **E** puis rejoignez l’antenne indiquée. Appuyez sur **E** et défendez le relais à moins de 4 m pendant 6 secondes. Gardez la console en vue ou recommencez l’envoi.

Partez par une balise ou passez par le **S** des douanes. Actionnez le sas avec **E** puis tenez la zone 8 secondes. Lisez la bande au retour dans **Refuge → Archives NEX-13**. Une nouvelle sortie vous conduira à un autre relais. Les trois bandes sont aussi accessibles comme objectifs secondaires dans les autres modes. Les conditions de victoire du mode choisi restent prioritaires.

Face à un hurleur, arrêtez-le avant son cri. Visez la tête du blindé. Approchez à pied des dormeurs. Une voiture ralentit un grimpeur sans bloquer sa progression. La nuit, surveillez les charges des nocturnes. Le radar, l’aide et les flashs sont réglables dans les paramètres.

### Commandes

| Action | Par défaut |
| --- | --- |
| Bouger, courir, sauter | ZQSD ou WASD, Maj gauche, Espace |
| Regarder, tirer, viser | Souris, clic gauche, clic droit |
| Interagir, fouiller, appeler les secours | E |
| Recharger, frapper | R, F |
| Allumer ou éteindre la lampe, active au départ de nuit | T |
| Se soigner, manger ou boire | H, C |
| Fabriquer et lancer un leurre sonore de 6 s | G, consomme 2 pièces |
| Sac, carte, changement de vue au sol | B, M, V |
| Poser une barricade en solo | X ou menu du sac |
| Monter ou descendre, freiner | E, Espace ou clic droit |
| Réparer ou faire le plein à l’arrêt | R ou F |
| Pause en solo, menu en équipe | P ou Échap |

Reconfigurez les touches dans **Paramètres → Commandes et raccourcis**. Sur écran tactile, faites glisser le pouce gauche pour vous déplacer et le droit pour regarder. Poussez davantage vers le haut à gauche pour courir. Les actions de ravitaillement et de diversion se trouvent dans le sac. Le format paysage laisse davantage de place pour viser.

### Refuge et sauvegarde

L’armurerie propose le FA-47, le Vesper 9 et le Bastion 12. Visitez le refuge pour tester le FA-47 au stand de tir. Les plaques et trousses achetées servent une seule sortie. Vous pouvez aussi emporter un lot de la réserve. Le sac accepte 15 kg. La mort ou l’abandon fait perdre le matériel engagé et le butin de la sortie. L’assurance à 45 crédits ramène alors un renfort acheté, en priorité les plaques. En Survie extrême et en Escouade, toute la préparation reste disponible au refuge. Une extraction rapporte 50 crédits de prime et une victoire en dernier survivant en rapporte 200. Pensez à retirer les récompenses des quinze contrats.

Sous **Refuge → Développer le refuge**, les 250 crédits initiaux suffisent pour financer un niveau de générateur (110) et un premier poste. Choisissez entre le laboratoire (130), l’atelier (90) et l’armurerie renforcée (125). Un recrutement coûte 85 crédits. Vous pouvez ensuite affecter gratuitement l’un des spécialistes recrutés à la garde.

La progression reste dans le navigateur, pour une même adresse et un même port. Gardez un seul onglet de jeu actif. Effacer les données du site supprime les sauvegardes. Une partie interrompue en cours de mission ne peut pas être reprise.

## Jouer à plusieurs sur le réseau local

Avec le paquet Escouade décompressé, un seul poste équipé de Node.js 22.12 ou ultérieur lance `node scripts/serve.mjs` ou `Jouer.cmd` sous Windows. Les autres ouvrent l’adresse du réseau local affichée dans le terminal. Réservez ce serveur à un réseau de confiance.

Choisissez **Escouade → Se déployer** puis la même taille d’équipe sur chaque écran. Un même code de 4 à 10 lettres ou chiffres permet de se retrouver. Un code vide lance la recherche automatique. Le premier saut entraîne l’équipe. Appuyez sur **E** à moins de 2,5 m d’un blessé puis restez à proximité et en vue deux secondes. Vous avez 25 secondes pour le sauver. Le menu laisse la partie en cours.

## Développer et vérifier

Utilisez Node.js 22.12 ou ultérieur et npm. L’installation suit le fichier `package-lock.json`. Le jeu ne requiert ni clé d’API ni compte.

```sh
npm ci
npm test
npm run routes
npm run dev
```

Le développement et la prévisualisation utilisent par défaut le port **3000**, avec arrêt si le port est occupé. Lancez une seule de ces commandes à la fois sur ce port. Pour le serveur de développement du cloud, utilisez `npm run dev -- --host 0.0.0.0`. Si le service fournit un nom d’hôte HTTPS, `CODEX_PREVIEW_HOST` accepte le nom exact, sans protocole ni chemin. L’exposition HTTP se règle dans l’environnement cloud.

Ouvrez l’adresse affichée par Vite. Pour fabriquer et tester le fichier autonome `dist/index.html`, exécutez les commandes suivantes.

```sh
npm run build
npm run smoke
npm run preview
```

Le test de navigateur utilise Chromium à l’emplacement `/usr/bin/chromium`. Si nécessaire, définissez `CHROMIUM_PATH` avec le chemin de votre exécutable. Les polices, illustrations, modèles et scripts du jeu compilé sont intégrés au fichier HTML. Retrouvez les licences sous **Paramètres → Licences**.

Pour préparer le dossier autonome `dist-coop`, tester deux clients et servir la version web sur le port 3000, exécutez les commandes suivantes depuis le dépôt.

```sh
npm run build:coop
npm run smoke:coop
npm run serve:coop
```

Le serveur de développement accepte aussi les escouades. Le fichier HTML seul suffit pour les six modes solo.

## Publier sur Vercel

Pour un déploiement depuis Git, importez le dépôt dans Vercel à sa racine. Sélectionnez une révision contenant Massilia. Tant que la PR n’est pas fusionnée, la version 0.5 se trouve sur la branche `feature/massilia-survie`. Le fichier `vercel.json` configure `npm ci`, la compilation Vite et le dossier public `dist-web`. Le solo fonctionne en hébergement statique. Pour jouer en Escouade depuis Vercel, hébergez le serveur Node.js sur un service capable de maintenir les connexions WebSocket. Définissez `VITE_COOP_URL` avec son adresse complète `wss://…/escouade` avant de compiler le client et `COOP_ORIGIN` avec l’origine HTTPS exacte du site sur le serveur. Une nouvelle adresse de déploiement possède son propre stockage local.

Pour vérifier la version web avant publication, exécutez les deux commandes suivantes.

```sh
npm run build:web
npm run smoke -- --web
```

Le test sert le HTML et les fichiers de `dist-web/assets` avec leurs types MIME. La version web met en cache les ressources dont le nom contient une empreinte et conserve le HTML actualisable. Pour publier depuis une copie locale du dépôt avec un compte Vercel autorisé, lancez `npx vercel --prod` depuis sa racine.

## Repères du dépôt

- [Bible du jeu](docs/GAME_BIBLE.md)
- [Notes techniques et validation de Massilia](docs/MASSILIA.md)
- [Feuille de route](docs/ROADMAP.md)
- [Récupération et extraction](docs/SCAVENGER_RAIDS.md)

Les essais précédents restent accessibles sous `prototype.html`, `fps.html`, `unified.html` et `world3d.html`. Servez la racine du dépôt avec `python3 -m http.server 5174 --bind 127.0.0.1` pour les consulter. Le prototype `world3d.html` charge Three.js depuis un CDN et ses commandes diffèrent de celles de Massilia.
