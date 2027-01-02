# Armurerie de Massilia 0.24

## Choisir une arme

**Armurerie** présente douze familles de trois armes chacune. Parcourez les onglets, cliquez sur une fiche pour l’équiper, puis choisissez **Personnaliser** ou **Valider le paquetage**. Les images du catalogue montrent les armes de série. La longueur de série accompagne chaque image. Les performances affichées tiennent compte des accessoires sauvegardés.

Dans **Atelier d’armes**, changer de famille équipe la première arme de cette famille. Sélectionnez ensuite une arme, un emplacement et sa pièce. Le profil mémorise chaque changement. L’aperçu affiche l’assemblage en cours. Faites glisser la souris ou le doigt pour le tourner. Avec le focus sur le modèle, les flèches permettent la rotation et la touche Début le recentrage. Les boutons + et − modifient le grossissement de l’aperçu.

Les cinq configurations servent de points de départ. Elles remplacent le réglage de l’arme affichée. Les emplacements incompatibles reprennent leur pièce d’origine.

| Configuration | Usage | Compromis |
| --- | --- | --- |
| Série | Retrouver la version du catalogue | Réinitialise les neuf emplacements de cette arme |
| Infiltration | Traverser une rue sans éveiller tous les dormeurs | Le silencieux et le canon court limitent la portée |
| Défense | Tenir un couloir éclairé à la lampe | Capacité accrue, rechargement plus lent |
| Assaut | Tir au jugé entre deux courses | Mise en joue rapide, recul accru |
| Distance | Observer et tirer depuis une position fixe | Lent à épauler, encombrant à transporter |

## Armes blanches et grenades

Les onglets **Armes blanches** et **Grenades** complètent le paquetage. **F** frappe avec l’arme choisie, **3** lance l’engin. Un bouton tactile existe aussi. Ces choix ne prennent pas d’accessoire. Les [tableaux de la 0.23](MASSILIA23.md) donnent les dégâts, l’allonge, les délais et les effets.

## Trouver, monter, fabriquer

En partie, les armes et accessoires trouvés dans la rue s’ajoutent au paquetage. **2** échange l’arme tenue et celle de la bretelle. À un établi, **E** ouvre la table de modification. Trois armes à assembler et sept armes de contact de fortune n’existent qu’en partie. Les [tableaux de la 0.24](MASSILIA24.md) donnent recettes et usure.

## Garder plusieurs montages

Dans l’atelier, ouvrez **Mes configurations**. Chaque arme dispose de trois emplacements, soit 108 au total. Donnez à votre montage un nom distinct de 24 caractères au maximum puis choisissez **Enregistrer l’arme équipée**. Vous pouvez aussi garder une version de série.

- **Voir les neuf réglages** détaille les pièces du montage enregistré.
- **Équiper** rappelle ces pièces. Les changements effectués ensuite dans l’atelier restent indépendants de la copie.
- **Renommer** conserve les pièces du montage enregistré, même si vous avez changé d’équipement depuis.
- **Modifier la sauvegarde** permet de remplacer ou de supprimer la copie. Supprimer la copie laisse l’arme équipée intacte.

Les copies et leurs noms restent dans le profil du navigateur. Les autres membres de l’escouade voient les pièces équipées en partie. Les noms des copies restent privés. Si le navigateur refuse l’enregistrement, un message signale que les changements risquent de disparaître en quittant la session.

## Mesurer un groupement

Choisissez **Essayer au stand** depuis l’atelier ou vos configurations. Au refuge solo, la cible centrale est fixe, à environ 17 m du point de départ. Les deux cartons latéraux se déplacent. La distance affichée varie avec votre position. Pour comparer deux montages, visez le centre à la même distance, à la même cadence et avec le même appui.

Le stand reproduit le tir, la dispersion, les accessoires et le rechargement du montage équipé avec une réserve de prêt illimitée. Chaque carton mesure 1,17 m de côté. Le meilleur impact de chaque cartouche vaut 10, 5 ou 1 point selon la zone touchée. Un trou en dehors du cercle rapporte zéro. Les résultats restent propres à la séance et ne consomment aucune provision.

Le diagramme reprend les impacts sur le carton central des **dix derniers tirs**, avec ceux du dernier tir en couleur. **ÉCART** mesure en centimètres la distance entre les deux impacts les plus éloignés, même hors du cercle. Le calcul inclut chaque projectile des fusils lisses qui touche le papier central. Les ratés et les tirs sur les cartons mobiles font avancer la série sans ajouter de point au diagramme. Un tiret indique qu’il manque un deuxième impact pour mesurer l’écart.

Dans le menu de pause du refuge, **Atelier d’armes** permet de changer de montage. Le changement remet les mesures à zéro. **Nouvelle série au stand** relance l’essai depuis le point de départ.

## Commandes et effets

- **Automatique et pompe** — maintenez le tir pour enchaîner les coups. Sur le fusil à pompe, le cycle du garde-main sépare les tirs.
- **Semi-automatique et verrou** — relâchez puis appuyez pour chaque tir. Le verrou impose son temps de manœuvre.
- **Revolver, levier, double canon, arbalète** — un appui par tir. Le levier impose son aller-retour. Le double canon tire ses deux coups à la suite, puis s’ouvre.
- **Arbalète** — presque aucun bruit et aucune flamme. En Survie extrême et en Escouade, le carreau vole à 92 m/s : visez nettement devant une cible qui court.
- **Incidents** — l’encrassement ne bloque ni les revolvers, ni les doubles canons, ni les arbalètes.
- **Rafale** — une pression lance trois tirs espacés. Relâcher laisse finir la rafale. Recharger, passer au corps à corps ou épuiser le chargeur l’interrompt.
- **Visée** — le grossissement modifie le champ de vision de la caméra. Le réticule conserve le même axe. L’indication **APPUI** apparaît sur ordinateur quand le bipied stabilise la visée immobile. Il réduit alors le tremblement et la dispersion résiduelle. L’appui est simulé, sans recherche d’un rebord à proximité.
- **Lampe** — la commande configurée, T par défaut, active le faisceau en jeu. Les modules changent son angle, sa couleur, sa portée et son intensité.
- **Laser** — une fois équipé, le module réduit la dispersion et projette un faisceau depuis sa lentille. Le point marque la première surface atteinte, y compris les vitres encore intactes. Il suit les tremblements et disparaît si la visée ne rencontre rien à portée. Le rayon peut être arrêté par le bord d’un abri devant la lentille alors que le canon est dégagé. La dispersion et la traversée de matériaux peuvent décaler l’impact final du projectile.
- **Visibilité** — les palettes d’accessibilité adaptent les couleurs du faisceau. L’option de contraste renforce le point. En vue subjective ou à l’épaule, le faisceau reste local au joueur. Il s’éteint pendant le sprint, les rechargements, les attaques au corps à corps, le portage, les trajets en véhicule et les phases de vol. Le laser fonctionne sur les cartons du stand solo et reste masqué dans les menus, dans le refuge partagé et en Hardcore.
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
| Revolvers | Gardian 6 | Coup par coup | 58 | 190 | 6 | 2,35 | 54 | 1 |
| Revolvers | Corail 5 | Coup par coup | 44 | 235 | 5 | 1,9 | 38 | 1 |
| Revolvers | Ventoux 44 | Coup par coup | 92 | 130 | 6 | 2,7 | 66 | 1 |
| Leviers | Camargue 73 | Levier | 62 | 112 | 12 | 3,1 | 82 | 1 |
| Leviers | Alpilles 30 | Levier | 88 | 84 | 7 | 2,9 | 94 | 1 |
| Leviers | Sansouire C | Levier | 56 | 138 | 9 | 2,5 | 64 | 1 |
| Doubles canons | Bartavelle 20 | Basculant | 19 × 10 | 240 | 2 | 1,95 | 40 | 1 |
| Doubles canons | Garrigue C | Basculant | 20 × 11 | 300 | 2 | 1,75 | 22 | 1 |
| Doubles canons | Sanglier 12 | Basculant | 23 × 9 | 200 | 2 | 2,15 | 46 | 1 |
| Arbalètes | Sirocco | Corde | 118 | 60 | 1 | 2,45 | 62 | 1 |
| Arbalètes | Martinet P | Corde | 72 | 75 | 1 | 1,55 | 34 | 1 |
| Arbalètes | Libeccio X | Corde | 156 | 50 | 1 | 3,2 | 78 | 1 |

## Neuf emplacements

Le catalogue propose **48 choix hors série**, soit **42 accessoires fonctionnels et six finitions**. En comptant la position de série de chacun des neuf emplacements, l’atelier contient 57 options. La ligne des crosses devient un choix de dosserets sur les pistolets. Ceux-ci acceptent les sangles et manchons, avec une sélection d’optiques courtes. Le bipied est également indisponible sur les fusils lisses. Les quatre familles de la 0.23 refusent les pièces sans objet : pas de silencieux sur un barillet, une bascule ou une corde, et pas de montage (emplacement 8).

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

Le mode classique fournit cinq chargeurs de série au total. Le mode Hardcore en fournit deux. Les doubles canons partent avec 28 cartouches et les arbalètes avec 24 carreaux, ou 12 et 10 en Hardcore. Départ à zéro conserve les accessoires et retire les cartouches. L’alimentation choisie déplace des munitions depuis ou vers la réserve. Le stand solo reprend votre montage. Le stand partagé conserve son FA-47 de prêt. Le poste d’armurerie de l’escouade passe en revue les 36 armes. Au départ du groupe, chacun retrouve ses accessoires sur l’arme choisie, avec ses provisions éventuelles.

## Sauvegarde et réseau

`src/weapon-catalog.mjs` et `src/armory.mjs` sont partagés entre client et serveur. Les trois identifiants historiques `rifle`, `smg` et `shotgun` sont conservés. Les anciens codes à cinq chiffres conservent leur sens et les quatre emplacements supplémentaires reviennent à zéro. Un changement de pièce étend le code à neuf chiffres si nécessaire. Les positions suivent le tableau ci-dessus, avec zéro pour la série.

`readMods` ignore les armes inconnues et les codes invalides, incompatibles ou de série. Les autres réglages restent intacts. `tuned` calcule les performances, avec un cache limité à 512 assemblages. La portée maximale reste de 95 m et les trames de jeu conservent les cibles jusqu’à 112 m. Le serveur reçoit les codes du profil à l’entrée. Les trames diffusent uniquement les pièces de l’arme équipée. La reprise utilise le fichier du serveur pour restaurer l’arme, les cartouches et les accessoires de chaque place.

## Longueur et encombrement

L’atelier mesure les sommets de l’assemblage 3D au repos, sur l’axe du canon, de l’extrémité arrière à la pièce la plus avancée. La valeur sous l’aperçu indique les mètres et, entre parenthèses, la variation en millimètres depuis la série. Ainsi le Fario C passe de **0,171 m** à **0,254 m** en configuration Infiltration. Une lampe ou un laser peut dépasser d’un canon court. Le grossissement de l’aperçu et le cadrage individuel des vignettes n’affectent jamais la mesure.

Les cotes concernent les modèles fictifs de Massilia. L’unité Three.js vaut un mètre. Ces dimensions de conception s’inspirent des gabarits de chaque famille, sans attribution à un constructeur réel.

| Famille | Modèle | Longueur | Modèle | Longueur | Modèle | Longueur |
| --- | --- | ---: | --- | ---: | --- | ---: |
| Assaut | FA-47 | 0,959 m | Tamaris A2 | 0,916 m | Molène 62 | 1,025 m |
| Pistolets-mitrailleurs | Vesper 9 | 0,822 m | Nacre 18 | 0,735 m | Tramont 45 | 0,858 m |
| Fusils lisses | Bastion 12 | 1,023 m | Casside 16 | 0,927 m | Ganivelle S | 1,088 m |
| Pistolets | Silex P9 | 0,200 m | Fario C | 0,171 m | Maures 50 | 0,275 m |
| Carabines | Cairn 14 | 1,031 m | Cormoran K | 0,949 m | Figueras 80 | 1,142 m |
| Précision | Belvédère M | 1,259 m | Narval 11 | 1,343 m | Alcyon 7 | 1,152 m |
| Mitrailleuses | Vigie 56 | 1,040 m | Émeraude L | 0,982 m | Balaruc 60 | 1,141 m |
| Rafales | Caïre B3 | 0,916 m | Goéland C | 0,820 m | Arsin 72 | 1,057 m |
| Revolvers | Gardian 6 | 0,281 m | Corail 5 | 0,181 m | Ventoux 44 | 0,371 m |
| Leviers | Camargue 73 | 0,977 m | Alpilles 30 | 1,027 m | Sansouire C | 0,847 m |
| Doubles canons | Bartavelle 20 | 1,046 m | Garrigue C | 0,466 m | Sanglier 12 | 1,087 m |
| Arbalètes | Sirocco | 0,920 m | Martinet P | 0,404 m | Libeccio X | 0,950 m |

En vue à l’épaule, la crosse repose contre l’épaule et les bras s’ajustent à la position de la poignée. La réduction globale à 82,5 % a été retirée. Les trois pistolets ont été recalibrés autour du point de prise. Leur optique, leur culasse et leurs accessoires suivent la même transformation, y compris les points d’émission du laser et de la flamme. Les mains gardent leur taille. Les dimensions visuelles ne modifient ni les dégâts ni la trajectoire des projectiles.

Le test `tests/weapon-scale.test.mjs` compare le modèle complet du banc et les sommets du corps de l’arme en vue subjective et à l’épaule pour les 36 références. Il exclut les gants intégrés au même maillage. Il vérifie aussi le poignet de tir, la visée et plusieurs montages avec crosse, canon, silencieux et laser. La silhouette lointaine simplifiée reste hors mesure, comme les poses transitoires de rechargement.

## Modèles et contrôles

Les corps, garde-mains, pièces mobiles et accessoires sont construits dans Three.js à partir des surfaces et matériaux originaux de Massilia. L’atelier et le rendu FPS partagent ces assemblages. Le rechargement en vue subjective anime notamment la glissière du pistolet vide, la main sur le levier des fusils à verrou et l’ouverture du capot, la bande et la caisse des mitrailleuses. Le rechargement des fusils lisses illustre jusqu’à trois insertions par fenêtre de recharge. La troisième personne utilise les attaches du squelette proche, puis une silhouette générique à distance. Le détail des gestes est supérieur en première personne.

En vue subjective, la main de soutien ajuste son poignet à la poignée verticale, à la poignée inclinée ou à la butée. Les doigts relâchent la prise pour aller au chargeur. Le bipied s’ouvre à l’appui et se replie lorsque vous reprenez la marche. L’animation des fusils lisses ajuste le nombre d’insertions visibles aux cartouches manquantes, dans la limite de trois. La simulation recharge en une seule fois à la fin du geste.

La marche réutilise la capture FAIR du dépôt sous licence MIT pour le transfert de poids, aussi bien au portage qu’à la marche avec l’arme en vue subjective. Le rechargement, les doigts, le bipied et la prise des poignées de brancard sont animés par calcul. Ces gestes peuvent encore présenter de légères intersections entre gants et accessoires.

Le laser utilise le tracé du tir et les volumes de collision du secteur. Les contacts sur les personnages sont approximés au bord de leur volume. Le test de profondeur masque le faisceau derrière les objets visibles. Le rendu ajoute au maximum deux appels de dessin et aucune lumière dynamique. Un trajet obstrué demande jusqu’à quinze subdivisions pour trouver la première surface. Le jeu vérifie au plus trois segments, de l’œil à la cible, de l’œil au module et du module à la cible.

Les 36 vignettes WebP sont des rendus locaux des modèles d’origine. Pour les régénérer, lancer `node scripts/render-armory.mjs` avec Chromium installé. Ajouter des identifiants, comme `gardian sirocco`, limite le rendu à ces armes. La variable `CHROMIUM_PATH` permet de choisir son chemin. La génération n’est pas nécessaire au lancement du jeu.

```sh
node --test tests/armory*.test.mjs tests/weapon*.test.mjs tests/laser.test.mjs tests/models*.test.mjs tests/simulation.test.mjs tests/team-hub.test.mjs
node scripts/relay-smoke.mjs
npm run smoke:audio
```

Pour vérifier l’atelier dans Chromium, lancez le serveur de développement puis `node scripts/armory-smoke.mjs http://127.0.0.1:3000` en adaptant le port à l’adresse affichée. Le contrôle couvre les trois copies, le renommage, la persistance après actualisation et le changement d’arme au stand.

L’essai audio compare le signal du Narval avec et sans silencieux et la réverbération du Silex P9 dans le graphe Web Audio hors ligne de Chromium.

Le test de reprise ouvre deux serveurs HTTPS locaux successifs et deux clients WebSocket de test. L’un utilise un ancien code, l’autre un code étendu. Les clients demandent une autre arme à la reconnexion pour vérifier que l’état sauvegardé garde la priorité.
