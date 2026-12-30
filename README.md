# Survival From The Dead — Opération Massilia

Jeu de survie et d’extraction en 3D, en français. Préparez votre équipement au refuge, traversez la soute d’un cargo contaminé par le NEX-13 et sautez sur le port de Massilia. Les tirs attirent des hordes qui circulent entre les obstacles. Vous pouvez les détourner, les combattre ou prendre une autre rue. Aucun cercle de dégâts ne vous force à avancer.

Cette première version jouable couvre un secteur fictif de 160 × 160 m en solo contre l’IA. Les parties sont courtes. Le jeu en ligne à 100 joueurs, les escouades, les autres régions et le rendu photoréaliste restent des objectifs de la [bible du jeu](docs/GAME_BIBLE.md).

## Jouer

Utilisez un navigateur récent compatible **WebGL 2**, avec l’accélération graphique activée. Si vous avez téléchargé la distribution, décompressez l’archive et ouvrez `index.html`. Si le navigateur limite les fichiers locaux ou la sauvegarde, lancez la commande suivante dans le dossier décompressé, puis ouvrez [le jeu local](http://127.0.0.1:4173).

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

Pour une première partie, choisissez **Survie classique** puis **Se déployer**. Avancez jusqu’à la rampe et sautez avec **Espace**. Le largage automatique intervient au bout de 24 secondes. Orientez la descente pendant 6 secondes. Si vous atterrissez au centre sans tourner, la balise du **Quai Nord** se trouve droit devant vous, à 34 m. Fouillez en chemin avec **E**, appelez l’hélicoptère avec **E** dans le cercle vert et tenez 8 secondes sans en sortir. **H** soigne aussi l’infection.

| Mode | Objectif |
| --- | --- |
| Survie classique | S’extraire par l’une des trois balises ou survivre aux sept rivaux IA. |
| Dernier survivant | Survivre aux sept rivaux et aux infectés. Les balises sont désactivées. |
| Nuit des hordes | Éliminer douze infectés pour débloquer l’évacuation de nuit. Aucun rival. |

### Commandes

| Action | Par défaut |
| --- | --- |
| Bouger, courir, sauter | ZQSD ou WASD, Maj gauche, Espace |
| Regarder, tirer, viser | Souris, clic gauche, clic droit |
| Interagir, fouiller, appeler l’hélicoptère | E |
| Recharger, frapper | R, F |
| Se soigner, manger ou boire | H, C |
| Fabriquer et lancer un leurre sonore de 6 s | G, consomme 2 pièces |
| Sac, carte, changement de vue au sol | B, M, V |
| Pause | P ou Échap |

Reconfigurez les touches dans **Paramètres → Commandes et raccourcis**. Sur écran tactile, faites glisser le pouce gauche pour vous déplacer et le droit pour regarder. Poussez davantage vers le haut à gauche pour courir. Les actions de ravitaillement et de diversion se trouvent dans le sac. Le format paysage laisse davantage de place pour viser.

### Refuge et sauvegarde

L’armurerie propose le FA-47, le Vesper 9 et le Bastion 12. Visitez le refuge pour tester le FA-47 au stand de tir. Les plaques et trousses achetées servent une seule sortie. Vous pouvez aussi emporter un lot de la réserve. Le sac accepte 15 kg. La mort ou l’abandon fait perdre le matériel engagé et le butin de la sortie. Une extraction rapporte 50 crédits de prime et une victoire en dernier survivant en rapporte 200. Pensez à retirer les récompenses des six contrats.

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

## Repères du dépôt

- [Notes techniques et validation de Massilia](docs/MASSILIA.md)
- [Feuille de route](docs/ROADMAP.md)
- [Récupération et extraction](docs/SCAVENGER_RAIDS.md)

Les essais précédents restent accessibles sous `prototype.html`, `fps.html`, `unified.html` et `world3d.html`. Servez la racine du dépôt avec `python3 -m http.server 8080 --bind 127.0.0.1` pour les consulter. Le prototype `world3d.html` charge Three.js depuis un CDN et ses commandes diffèrent de celles de Massilia.
