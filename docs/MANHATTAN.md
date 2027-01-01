# Manhattan · Expédition en équipe

## Rejoindre New York

Dans Escouade, choisissez une expédition à deux, trois ou quatre et votez pour **New York · Manhattan**. À égalité, le premier vote concerné l’emporte. En affrontement, la destination reste le port. Le choix du vol et du saut reste indépendant de la ville.

À la réception, consultez le plan tactique et les bornes lumineuses. Rejoignez une entrée et utilisez la commande d’action. Toute l’équipe doit atteindre le même accès à moins de 5 m, sans mur entre elle et la borne. Restez ensemble une seconde. Un membre à terre doit être porté ou réanimé. Une déconnexion suspend le regroupement.

| Lieu | Action à l’intérieur | Conséquence |
| --- | --- | --- |
| **A** · Dispensaire | Contournez l’accueil vert puis gagnez la chambre au nord-ouest. Restez auprès de la réserve pendant 1,55 s. | Un soin par équipier et 160 crédits partagés. |
| **B** · Immeuble | Longez les boîtes aux lettres, passez derrière les ascenseurs et rejoignez l’appartement nord-est. Chargez les indicatifs pendant 2,1 s. | 240 crédits partagés. |
| **C** · Station | Franchissez les tourniquets et réarmez le poste à gauche du quai pendant 1,8 s. | La rame arrive, l’alarme cesse et 100 crédits sont partagés. |

A et B se font dans les deux sens. La première interaction est réservée à l’équipier qui l’a commencée. Le ruban au-dessus de l’écran se remplit. Une interruption ne consomme rien. Terminer A ou B déclenche une alarme pendant 18 secondes et attire des infectés. La porte **0** ramène à la borne d’entrée. Les portes **1** et **2** aboutissent à deux autres rues accessibles sur la même grille urbaine. Le groupe peut revenir par l’entrée sans recréer les butins ni soigner les infectés blessés.

## Choisir son extraction

- **X** dans la rue au sud-est devient disponible dès que le sérum et les indicatifs sont en main. Un appel de secours attire des renforts.
- **Y** sur le quai nord-est de la station exige en plus le réarmement de C. La rame constitue une seconde sortie et évite l’appel dans la rue.

Tout le groupe doit tenir huit secondes à portée du même départ. En sortir interrompt la progression. Le nombre de présents s’affiche durant le regroupement. Les crédits indiqués sont les primes brutes des objectifs, réparties entre les membres encore en partie. Les caisses restent individuelles.

## Monde et progression

L’opération utilise la grille du secteur de New York fournie par Terre 1:1, centrée sur 40,7361° N et 74,0042° O. Les voies et les emprises de surface proviennent du fond OpenStreetMap sous ODbL 1.0, détaillé dans la documentation de Terre. Les trois intérieurs de 40 × 32 m sont des créations fictives. Le dispensaire, l’immeuble et la station ne représentent pas les établissements réels de ce quartier. Chaque passage rassemble les joueurs dans une scène distincte. L’immeuble présente son hall et ses pièces de plain-pied. La rame dessert une sortie de mission. La carte et les collisions utilisent le même plan de mobilier.

Les régions visitées gardent leur propre liste d’acteurs et de caisses pendant la partie. Les secteurs inactifs de Manhattan attendent le retour du groupe. Seul l’hôte enregistre les intérieurs inactifs lors de la relève. Les clients reçoivent le secteur courant et reconstruisent ses collisions. La validation de la liaison terrestre utilise le système habituel des extractions.

## Essais

`node --test tests/manhattan.test.mjs`

Sur la graine 79, les quatre joueurs automatisés emploient les commandes de marche, course, tir, recharge et soins. Leur visée est scriptée. Deux tours complets avec le vol cargo Express ont été mesurés à 60 pas par seconde, avec les infectés actifs. Les reprises du relais ont eu lieu pendant la lecture de B puis pendant l’extraction.

| Circuit | Temps de simulation | Infectés abattus | Membres extraits |
| --- | ---: | ---: | ---: |
| A, B, repli 1 à chaque alarme, rue X | 194,45 s | 35 | 4 |
| A, B, repli 2 à chaque alarme, station C, quai Y | 217,65 s | 36 | 4 |

Un autre essai couvre le HALO, l’attente du quatrième joueur et la reconstruction des collisions sur le client. Les contrôles d’interruption et de blessures utilisent un placement direct pour isoler l’action. Des vues de la rue et des trois intérieurs ont été contrôlées dans le moteur WebGL sous Chromium. Ces résultats ne mesurent ni le temps de découverte de joueurs humains ni la latence d’une partie sur Internet.

## Le passage de l’équipe suivante

Après une extraction réussie sur invitation, les Remnants consignent les dernières sorties latérales du dispensaire et de l’immeuble au Poste Nord. La carte montre les deux derniers comptes rendus, avec le nombre d’évacués, la voie X ou Y et les portes utilisées. Le poste conserve six comptes rendus. Les mentions A1 et B2 indiquent le repli ouest du dispensaire et le repli est de l’immeuble.

La prochaine escouade retrouve **3** à l’extérieur du dispensaire et **4** près de l’immeuble. Les deux accès apparaissent aussi comme fréquences du terminal dans la rue. Utilisez la porte avec l’équipe rassemblée. Au-delà des traits verts au sol, une ouverture de 2,84 m traverse la cloison du côté choisi. Les équipiers, infectés et projectiles utilisent la même ouverture. Les entrées principales A et B restent disponibles. Les objets et le courant sont à récupérer à chaque sortie.

Si une équipe évacue sans avoir emprunté de porte latérale dans un bâtiment, les Remnants privilégient A2 et B1 depuis la rue X, ou A1 et B2 depuis le train Y. La dernière issue réellement utilisée dans chaque bâtiment reste prioritaire. Une défaite conserve les anciens passages. La validation suit le règlement du poste. Une sauvegarde de la partie en cours transporte le plan, son journal et les portes déjà franchies.

### Essais de continuité

```sh
node --test tests/manhattan-journal.test.mjs
node scripts/manhattan-smoke.mjs
```

Un duo sort par X puis une équipe de quatre membres lit le même poste sur disque. Un équipier est déconnecté à chaque entrée de secours et la partie reprend depuis le relais. Les quatre atteignent le train Y. Une défaite ultérieure garde les nouvelles issues. Ce contrôle place l’équipe aux bornes et écarte les assaillants pour isoler le règlement.

Le second parcours mesure la marche et le sprint d’un joueur automatisé de la porte latérale jusqu’à la brèche, au poste puis à la même porte, sans adversaires. La différence permet de préparer une entrée plus rapide pour les renforts. Les mesures dépendent de la disposition des cloisons et du navigateur de la simulation.

| Circuit | Ouest · 1 | Est · 2 |
| --- | ---: | ---: |
| 3 · Dispensaire A | 4,78 s | 14,72 s |
| 4 · Immeuble B | 13,48 s | 4,27 s |

Le test Chromium contrôle le journal sur la carte, les deux passages et un [pansement bilatéral](SOINS.md) dans le dispensaire. Utilisez `SHOT_DIR` pour enregistrer les quatre vues dans un dossier existant.
