# SurvivalFromTheDead

FPS/TPS PvPvE Battle Royale / extraction shooter zombie. Départ dans un avion contaminé, parachutage libre, hordes physiques remplaçant le gaz, extraction persistante ou victoire du dernier survivant.

Objectif AAA photoréaliste, interface diégétique, solo/co-op/compétitif. Le dépôt contient des prototypes locaux, pas de build AAA ni de multijoueur validé.

## Essayer les prototypes

```sh
python -m http.server 8000
```

Ouvrir http://localhost:8000/world3d.html (WebGL, Three.js depuis CDN, connexion requise), ou les prototypes antérieurs `index.html`, `fps.html` et `unified.html`.

ZQSD/WASD pour se déplacer, souris pour viser après clic sur la scène, espace pour tirer, R pour recharger, F pour fouiller, H pour soigner et E pour extraire.

```sh
npm test
```

- [Bible du jeu](docs/GAME_BIBLE.md)
- [Roadmap](docs/ROADMAP.md)
- [Boucle de récupération et extraction](docs/SCAVENGER_RAIDS.md)
