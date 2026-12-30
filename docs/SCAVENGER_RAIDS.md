# Dead Man's Loot — boucle d'extraction 3D

Le prototype `world3d.html` utilise désormais le catalogue pondéré et partagé par le joueur et les survivants IA.

- Douze caisses déterministes réparties sur les axes praticables : six profils (munitions, soins, ravitaillement, pièces, protection et mixtes). Les caisses restantes ne disparaissent pas si le sac est plein.
- F à moins de 2 m : transfert des piles par capacité restante. Sac joueur 15 kg, bot 12 kg. Les bots choisissent les caisses dont ils peuvent réellement emporter quelque chose.
- H : utilise un soin (+25 PV, récupération de 8 s). Les bots soignent en sécurité sous 55 PV. R : transfère des munitions du sac vers la réserve avant de recharger.
- Un bot mort abandonne une seule cache, avec son matériel restant et les munitions encore dans son arme/réserve. Les bots extraits ne laissent pas de cache.
- Une extraction ou victoire règle le sac une seule fois dans la réserve locale v2. Mort/crash : perte du matériel engagé. L'ancien score numérique est conservé séparément ; aucune conversion artificielle en objets.
- Après une fin de partie, le bouton « Repartir avec matériel de réserve » retire un lot limité (jusqu'à 30 munitions, 2 soins, 1 eau, 1 ration, 1 protection, 2 pièces). Retrait sauvegardé avant l'engagement, refusé si le stockage échoue. Une nouvelle opération standard n'emporte rien de la réserve.
- Les objets de ravitaillement, protection et pièces ont une masse et une valeur, mais leurs effets de survie/armure/craft restent à intégrer. L'arme standard est encore gratuite au départ ; seules les munitions conservées dans le sac sont mises en réserve à la fin.
- Correction du tir sur les instances : matrices de foule synchronisées avant raycast, matrices caméra/scène à jour, survivants morts masqués.

## Validation & limites

`npm test` (42 tests, dont 8 nouveaux) et `node --check src/world3d.mjs` exécutés localement. Pas de test navigateur/WebGL réalisé dans cet environnement. Les modèles et caisses restent des volumes de prototype. Stockage local uniquement, non sécurisé pour le multijoueur : aucune garantie anti-triche, synchronisation entre appareils ou atomicité entre onglets. En cas d'échec d'écriture après extraction, le gain reste dans la session et un avertissement est affiché. Les données corrompues sont normalisées ou ignorées. La prochaine étape est une autorité de raid côté serveur avec identifiants stables, transactions, reconnection et inventaire visuel.
