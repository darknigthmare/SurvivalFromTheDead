# Survival From The Dead — Opération Massilia

Jeu de survie et d’extraction en 3D, en français. Préparez votre équipement au refuge, traversez la soute d’un cargo contaminé par le NEX-13 et sautez sur le port de Massilia. Les tirs attirent des hordes qui circulent entre les obstacles. Vous pouvez les détourner, les combattre ou prendre une autre rue. Aucun cercle de dégâts ne vous force à avancer.

Massilia 0.3 couvre un secteur fictif de 160 × 160 m en solo contre l’IA. Les parties sont courtes. Pour profiter des ombres dynamiques, des reflets du ciel sur les matériaux et du traitement de la lumière, choisissez **Paramètres → Qualité graphique → Haute**. Le jeu en ligne à 100 joueurs, les escouades, les autres régions et un rendu intégralement photoréaliste restent des objectifs de la [bible du jeu](docs/GAME_BIBLE.md).

## Jouer

Utilisez un navigateur récent compatible **WebGL 2**, avec l’accélération graphique activée. Si vous avez téléchargé la distribution, décompressez l’archive et ouvrez `index.html`. Si le navigateur limite les fichiers locaux ou la sauvegarde, lancez la commande suivante dans le dossier décompressé, puis ouvrez [le jeu local](http://127.0.0.1:4173).

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

Pour une première partie, choisissez **Survie classique** puis **Se déployer**. Avancez jusqu’à la rampe et sautez avec **Espace**. Le largage automatique intervient au bout de 24 secondes. Orientez la descente pendant 6 secondes. Si vous atterrissez au centre sans tourner, la balise du **Quai Nord** se trouve droit devant vous, à 34 m. Fouillez en chemin avec **E**, appelez l’hélicoptère avec **E** dans le cercle vert et tenez 8 secondes sans en sortir. **H** soigne aussi l’infection.

Pour appeler le bateau, dépassez le Quai Nord et poursuivez jusqu’à la balise bleue **B**, à 76 m du centre. Le trajet est plus long, mais l’appel attire moins d’infectés. Appuyez sur **E** et restez 8 secondes dans la zone. La première traversée réussie débloque la prime de **220 crédits** du contrat *Le dernier passeur*.

| Mode | Objectif |
| --- | --- |
| Survie classique | S’extraire par l’une des quatre balises ou survivre aux sept rivaux IA. |
| Dernier survivant | Survivre aux sept rivaux et aux infectés. Les balises sont désactivées. |
| Nuit des hordes | Éliminer douze infectés pour débloquer l’évacuation de nuit. Aucun rival. |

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
| Pause | P ou Échap |

Reconfigurez les touches dans **Paramètres → Commandes et raccourcis**. Sur écran tactile, faites glisser le pouce gauche pour vous déplacer et le droit pour regarder. Poussez davantage vers le haut à gauche pour courir. Les actions de ravitaillement et de diversion se trouvent dans le sac. Le format paysage laisse davantage de place pour viser.

### Refuge et sauvegarde

L’armurerie propose le FA-47, le Vesper 9 et le Bastion 12. Visitez le refuge pour tester le FA-47 au stand de tir. Les plaques et trousses achetées servent une seule sortie. Vous pouvez aussi emporter un lot de la réserve. Le sac accepte 15 kg. La mort ou l’abandon fait perdre le matériel engagé et le butin de la sortie. Une extraction rapporte 50 crédits de prime et une victoire en dernier survivant en rapporte 200. Pensez à retirer les récompenses des sept contrats.

La progression reste dans le navigateur, pour une même adresse et un même port. Gardez un seul onglet de jeu actif. Effacer les données du site supprime les sauvegardes. Une partie interrompue en cours de mission ne peut pas être reprise.

## Développer et vérifier

Utilisez Node.js 22.12 ou ultérieur et npm. L’installation suit le fichier `package-lock.json`. Le jeu ne requiert ni clé d’API ni compte.

```sh
npm ci
npm test
npm run dev
```

Ouvrez l’adresse affichée par Vite. Pour fabriquer et tester le fichier autonome `dist/index.html`, exécutez les commandes suivantes.

```sh
npm run build
npm run smoke
npm run preview
```

Le test de navigateur utilise Chromium à l’emplacement `/usr/bin/chromium`. Si nécessaire, définissez `CHROMIUM_PATH` avec le chemin de votre exécutable. Les polices, illustrations, modèles et scripts du jeu compilé sont intégrés au fichier HTML. Retrouvez les licences sous **Paramètres → Licences**.

## Publier sur Vercel

Importez le dépôt dans Vercel à sa racine. Sélectionnez une révision contenant Massilia. Tant que la PR n’est pas fusionnée, la version 0.3 se trouve sur la branche `feature/massilia-survie`. Le fichier `vercel.json` configure `npm ci`, la compilation Vite et le dossier public `dist-web`. Aucun secret ni serveur de jeu n’est nécessaire. Une nouvelle adresse de déploiement possède son propre stockage local.

Pour vérifier la version web avant publication, exécutez les deux commandes suivantes.

```sh
npm run build:web
npm run smoke -- --web
```

Le test sert le HTML et les fichiers de `dist-web/assets` avec leurs types MIME. La version web met en cache les ressources dont le nom contient une empreinte et conserve le HTML actualisable. Pour publier depuis une copie locale du dépôt avec un compte Vercel autorisé, lancez `npx vercel --prod` depuis sa racine.

## Repères du dépôt

- [Notes techniques et validation de Massilia](docs/MASSILIA.md)
- [Feuille de route](docs/ROADMAP.md)
- [Récupération et extraction](docs/SCAVENGER_RAIDS.md)

Les essais précédents restent accessibles sous `prototype.html`, `fps.html`, `unified.html` et `world3d.html`. Servez la racine du dépôt avec `python3 -m http.server 5174 --bind 127.0.0.1` pour les consulter. Le prototype `world3d.html` charge Three.js depuis un CDN et ses commandes diffèrent de celles de Massilia.
