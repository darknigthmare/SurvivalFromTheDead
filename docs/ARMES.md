# Armurerie de Massilia 0.10

## Choisir une arme

**Armurerie** présente huit familles de trois armes chacune. Parcourez les onglets, cliquez sur une fiche pour l’équiper, puis choisissez **Personnaliser** ou **Valider le paquetage**. Les images du catalogue montrent les armes de série. Les chiffres de chaque fiche tiennent compte de ses accessoires sauvegardés.

Dans **Atelier d’armes**, changer de famille équipe la première arme de cette famille. Sélectionnez ensuite une arme, un emplacement et sa pièce. Le profil mémorise chaque changement. L’aperçu affiche l’assemblage en cours. Faites glisser la souris ou le doigt pour le tourner. Avec le focus sur le modèle, les flèches permettent la rotation et la touche Début le recentrage. Les boutons + et − modifient le grossissement de l’aperçu.

Les cinq configurations servent de points de départ. Elles remplacent le réglage de l’arme affichée. Les emplacements incompatibles reprennent leur pièce d’origine.

| Configuration | Usage | Compromis |
| --- | --- | --- |
| Série | Retrouver la version du catalogue | Réinitialise les neuf emplacements de cette arme |
| Infiltration | Traverser une rue sans éveiller tous les dormeurs | Le silencieux et le canon court limitent la portée |
| Défense | Tenir un couloir éclairé à la lampe | Capacité accrue, rechargement plus lent |
| Assaut | Tir au jugé entre deux courses | Mise en joue rapide, recul accru |
| Distance | Observer et tirer depuis une position fixe | Lent à épauler, encombrant à transporter |

## Commandes et effets

- **Automatique et pompe** — maintenez le tir pour enchaîner les coups. Sur le fusil à pompe, le cycle du garde-main sépare les tirs.
- **Semi-automatique et verrou** — relâchez puis appuyez pour chaque tir. Le verrou impose son temps de manœuvre.
- **Rafale** — une pression lance trois tirs espacés. Relâcher laisse finir la rafale. Recharger, passer au corps à corps ou épuiser le chargeur l’interrompt.
- **Visée** — le grossissement modifie le champ de vision de la caméra. Le réticule conserve le même axe. L’indication **APPUI** apparaît sur ordinateur quand le bipied stabilise la visée immobile. Il réduit alors le tremblement et la dispersion résiduelle. L’appui est simulé, sans recherche d’un rebord à proximité.
- **Lampe** — la commande configurée, T par défaut, active le faisceau en jeu. Les modules changent son angle, sa couleur, sa portée et son intensité.
- **Laser** — une fois équipé, le module réduit la dispersion et projette un faisceau depuis sa lentille. Le point marque la première surface atteinte, y compris les vitres encore intactes. Il suit les tremblements et disparaît si la visée ne rencontre rien à portée. Le rayon peut être arrêté par le bord d’un abri devant la lentille alors que le canon est dégagé. La dispersion et la traversée de matériaux peuvent décaler l’impact final du projectile.
- **Visibilité** — les palettes d’accessibilité adaptent les couleurs du faisceau. L’option de contraste renforce le point. En vue subjective ou à l’épaule, le faisceau reste local au joueur. Il s’éteint pendant le sprint, les rechargements, les attaques au corps à corps, le portage, les trajets en véhicule et les phases de vol. Il reste masqué dans les menus, au refuge et en Hardcore.
- **Tir soutenu** — mouvement et tirs rapprochés augmentent la dispersion. La première balle à l’arrêt conserve l’axe du viseur en l’absence de tremblement. Les projectiles périphériques des fusils lisses ont leur propre dispersion. Les canons modifient aussi le budget de traversée des surfaces légères.

## Catalogue de série

Les valeurs ci-dessous sont celles de la simulation. Les dégâts sont indiqués par projectile, avant armure et multiplicateur de tête. La cadence indique le rythme mécanique entre deux coups. Elle exclut le temps de relâchement, les pauses entre rafales et les rechargements.

| Famille | Arme | Tir | Dégâts | Coups/min | Capacité | Recharge (s) | Portée (m) | Optique (×) |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Assaut | FA-47 | Automatique | 37 | 600 | 30 | 1,8 | 95 | 1 |
| Assaut | Tamaris A2 | Automatique | 32 | 720 | 36 | 2,13 | 82 | 1 |
| Assaut | Molène 62 | Automatique | 45 | 480 | 20 | 2,48 | 92 | 1 |
| Pistolets-mitrailleurs | Vesper 9 | Automatique | 25 | 900 | 40 | 1,45 | 54 | 1 |
| Pistolets-mitrailleurs | Nacre 18 | Automatique | 21 | 1050 | 32 | 1,31 | 43 | 1 |
| Pistolets-mitrailleurs | Tramont 45 | Automatique | 32 | 690 | 25 | 1,59 | 61 | 1 |
| Fusils lisses | Bastion 12 | Pompe | 22 × 8 | 90 | 8 | 2,3 | 33 | 1 |
| Fusils lisses | Casside 16 | Semi-auto | 17 × 7 | 155 | 6 | 2,08 | 28 | 1 |
| Fusils lisses | Ganivelle S | Pompe | 19 × 10 | 75 | 10 | 2,81 | 38 | 1 |
| Pistolets | Silex P9 | Semi-auto | 34 | 450 | 16 | 1,19 | 47 | 1 |
| Pistolets | Fario C | Semi-auto | 29 | 510 | 12 | 0,98 | 37 | 1 |
| Pistolets | Maures 50 | Semi-auto | 66 | 210 | 7 | 1,74 | 58 | 1 |
| Carabines | Cairn 14 | Semi-auto | 55 | 330 | 18 | 2,04 | 91 | 1,76 |
| Carabines | Cormoran K | Semi-auto | 48 | 405 | 24 | 1,93 | 85 | 1,76 |
| Carabines | Figueras 80 | Semi-auto | 73 | 235 | 10 | 2,51 | 95 | 1,76 |
| Précision | Belvédère M | Verrou | 109 | 45 | 5 | 2,75 | 95 | 3,2 |
| Précision | Narval 11 | Verrou | 128 | 36 | 4 | 3,48 | 95 | 3,2 |
| Précision | Alcyon 7 | Verrou | 95 | 64 | 8 | 2,38 | 92 | 3,2 |
| Mitrailleuses | Vigie 56 | Automatique | 29 | 705 | 75 | 4,59 | 72 | 1 |
| Mitrailleuses | Émeraude L | Automatique | 25 | 840 | 100 | 5,63 | 67 | 1 |
| Mitrailleuses | Balaruc 60 | Automatique | 42 | 495 | 50 | 4,95 | 87 | 1 |
| Rafales | Caïre B3 | Rafale ×3 | 35 | 825 | 27 | 2,05 | 80 | 1 |
| Rafales | Goéland C | Rafale ×3 | 29 | 975 | 33 | 1,64 | 65 | 1 |
| Rafales | Arsin 72 | Rafale ×3 | 41 | 630 | 21 | 2,37 | 91 | 1 |

## Neuf emplacements

Le catalogue propose **48 choix hors série**, soit **42 accessoires fonctionnels et six finitions**. En comptant la position de série de chacun des neuf emplacements, l’atelier contient 57 options. La ligne des crosses devient un choix de dosserets sur les pistolets. Ceux-ci acceptent les sangles et manchons, avec une sélection d’optiques courtes. Le bipied est également indisponible sur les fusils lisses.

| Position | Emplacement | Choix hors série | Références, par ordre du code |
| ---: | --- | ---: | --- |
| 1 | Optique | 7 | Prisme, Anneau, Lunette 2,4×, Reflex 1,16×, Lunette 4×, Lunette 6×, Hausse et guidon |
| 2 | Bouche | 6 | Silencieux, Frein, Cache-flamme, Silencieux court, Compensateur, Embout serré |
| 3 | Alimentation | 4 | Courte, Étendue, Prise rapide, Polymère |
| 4 | Crosse | 5 | Appui, Légère, Busc réglable, Pleine, Amortisseur |
| 5 | Finition | 6 | Pinède, Schiste, Glacier, Sable, Anthracite, Oxyde |
| 6 | Poignée | 6 | Verticale, Inclinée, Butée, Bipied, Sangle tissée, Manchon |
| 7 | Équipement | 6 | Laser rouge, Laser vert, Lampe large, Lampe longue, Laser + lampe, Laser latéral |
| 8 | Montage | 4 | Pontet haut, Verrou rapide, Double bride, Monobloc |
| 9 | Canon | 4 | Court, Long, Cannelé, Lourd |

Les coefficients des pièces se multiplient. Les écarts affichés comparent l’arme équipée à son modèle de série. Le rayon sonore utilise 52 m de référence par temps sec. Les dormeurs, les patrouilles, les groupes du siège et le front ont des seuils différents. Les infectés peuvent aussi repérer un joueur par la vue ou à l’odeur.

Le mode classique fournit cinq chargeurs de série au total. Le mode Hardcore en fournit deux. Départ à zéro conserve les accessoires et retire les cartouches. L’alimentation choisie déplace des munitions depuis ou vers la réserve. Le stand du refuge prête toujours son FA-47 de série. Le poste d’armurerie de l’escouade passe en revue les 24 armes. Au départ du groupe, chacun retrouve ses accessoires sur l’arme choisie, avec ses provisions éventuelles.

## Sauvegarde et réseau

`src/weapon-catalog.mjs` et `src/armory.mjs` sont partagés entre client et serveur. Les trois identifiants historiques `rifle`, `smg` et `shotgun` sont conservés. Les anciens codes à cinq chiffres conservent leur sens et les quatre emplacements supplémentaires reviennent à zéro. Un changement de pièce étend le code à neuf chiffres si nécessaire. Les positions suivent le tableau ci-dessus, avec zéro pour la série.

`readMods` ignore les armes inconnues et les codes invalides, incompatibles ou de série. Les autres réglages restent intacts. `tuned` calcule les performances, avec un cache limité à 512 assemblages. La portée maximale reste de 95 m et les trames de jeu conservent les cibles jusqu’à 112 m. Le serveur reçoit les codes du profil à l’entrée. Les trames diffusent uniquement les pièces de l’arme équipée. La reprise utilise le fichier du serveur pour restaurer l’arme, les cartouches et les accessoires de chaque place.

## Modèles et contrôles

Les corps, garde-mains, pièces mobiles et accessoires sont construits dans Three.js à partir des surfaces et matériaux originaux de Massilia. L’atelier et le rendu FPS partagent ces assemblages. Le rechargement en vue subjective anime notamment la glissière du pistolet vide, la main sur le levier des fusils à verrou et l’ouverture du capot, la bande et la caisse des mitrailleuses. Le rechargement des fusils lisses illustre jusqu’à trois insertions par fenêtre de recharge. La troisième personne utilise les attaches du squelette proche, puis une silhouette générique à distance. Le détail des gestes est supérieur en première personne.

Le laser utilise le tracé du tir et les volumes de collision du secteur. Les contacts sur les personnages sont approximés au bord de leur volume. Le test de profondeur masque le faisceau derrière les objets visibles. Le rendu ajoute au maximum deux appels de dessin et aucune lumière dynamique. Un trajet obstrué demande jusqu’à quinze subdivisions pour trouver la première surface. Le jeu vérifie au plus trois segments, de l’œil à la cible, de l’œil au module et du module à la cible.

Les 24 vignettes WebP sont des rendus locaux des modèles d’origine. Pour les régénérer, lancer `node scripts/render-armory.mjs` avec Chromium installé. La variable `CHROMIUM_PATH` permet de choisir son chemin. La génération n’est pas nécessaire au lancement du jeu.

```sh
node --test tests/armory*.test.mjs tests/laser.test.mjs tests/models*.test.mjs tests/simulation.test.mjs tests/team-hub.test.mjs
node scripts/relay-smoke.mjs
npm run smoke:audio
```

L’essai audio compare le signal du Narval avec et sans silencieux et la réverbération du Silex P9 dans le graphe Web Audio hors ligne de Chromium.

Le test de reprise ouvre deux serveurs HTTPS locaux successifs et deux clients WebSocket de test. L’un utilise un ancien code, l’autre un code étendu. Les clients demandent une autre arme à la reconnexion pour vérifier que l’état sauvegardé garde la priorité.
