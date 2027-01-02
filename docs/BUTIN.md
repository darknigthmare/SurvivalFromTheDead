# Fouille et métiers de la rocade

## Ramasser dans la rue

Un éclat blanc signale un objet à prendre avec **E**. Armes, accessoires, soins, vivres, matériaux et outils se trouvent dans neuf scènes posées contre les murs. Un établi s’ouvre avec la même touche. Les [notes de la 0.24](MASSILIA24.md) détaillent les trouvailles et les recettes.

Les scènes arrêtent le joueur, qui les contourne par le flanc. Dans les appartements, le métro, le bunker, les bâtiments de Manhattan, les refuges des Alpes et les pièces de la Terre 1:1, le butin se pose sur les meubles. Les scènes arrêtent aussi les balles. Les notes de la [0.25](MASSILIA25.md) et de la [0.26](MASSILIA26.md) donnent les lieux.

## Vider une caisse ou partager le butin

À portée d’une caisse, **E** conserve la prise rapide. Cette commande récupère les crédits et les piles qui tiennent dans le sac. Quand une autre action locale passe devant la caisse, utilisez **B** ou le bouton **Sac**. Le second repère indique quel contenant sera ouvert. S’il y en a plusieurs, orientez le regard vers celui qui vous intéresse.

Dans le sac, **+** prend une unité et **−** en dépose une. **Max** prend la quantité qui tient. **Dépos.** remet toute une pile dans la caisse quand elle n’en contenait pas. **Remplir** complète le choix avec ce qui tient encore et coche les crédits. **Effacer** annule la sélection. Seul **Valider** applique l’échange. Vous pouvez libérer de la place et la réutiliser dans la même opération.

L’aperçu montre ce qui **restera** dans la caisse. Tournez-le au doigt, à la souris ou avec les flèches quand il est sélectionné. Chaque famille présente occupe un emplacement visuel. Les quantités exactes figurent sur les lignes. Les modèles des cartouches, des trousses, de l’eau, des vivres, des plaques, des pièces et des liasses sont construits dans le jeu. Le sac et les caisses ouvertes utilisent les mêmes géométries. Sans aperçu WebGL, les commandes restent disponibles.

| Objet | Masse unitaire | Valeur indicative | Usage |
| --- | ---: | ---: | --- |
| Cartouche | 0,02 kg | 2 CR | Alimenter la réserve |
| Trousse | 0,60 kg | 80 CR | Soigner |
| Eau | 1 kg | 15 CR | Récupérer de l’endurance |
| Ration | 0,40 kg | 20 CR | Récupérer des forces |
| Plaque | 5 kg | 200 CR | Ajouter 25 points d’armure si possible |
| Pièce | 0,30 kg | 30 CR | Réparer, construire ou lancer un leurre |

Le sac standard porte **15 kg**. Par exemple, avec 50 pièces, laissez deux pièces et prenez une trousse. Le poids final reste à 15 kg. Une plaque équipée immédiatement quitte le sac après validation. Les crédits ne pèsent rien. Dans une caisse médicale, le premier retrait des crédits emporte aussi la dose d’antidote.

Les valeurs indicatives du matériel servent à choisir quoi garder. Seule la ligne **Prendre … CR** ajoute des crédits au butin. Continuez jusqu’à une issue victorieuse ou une extraction pour mettre le matériel à l’abri selon les règles du mode. Une mort peut laisser une trace à récupérer dans les modes compatibles avec *Dead Identity*. Les caisses restantes appartiennent à cette partie. Le dépôt dans une caisse ne transfère rien au refuge.

## Qui peut vous entendre

Le métal des pièces, des plaques et des caisses d’outillage porte plus loin qu’un échange de vivres. Dans le port, les infectés peuvent retenir le lieu du bruit et rechercher un accès. Un établi actif signale votre position pendant cinq secondes. En cabine, les bagages et l’alarme suivent les règles du [vol](VOL.md).

En escouade, la simulation continue pendant le tri. Un allié peut prendre les vivres que vous déposez. Le serveur vérifie la portée, la visibilité, les quantités, la place dans les deux contenants et la version de la caisse. Si quelqu’un est passé avant vous, rouvrez le sac. Une sélection périmée ne débite rien. Le relais de partie conserve l’état des caisses et des postes. Les règles habituelles d’équipement et de sortie de chaque mode restent en vigueur.

## Trois pannes, deux postes et un choix par secteur

Dans la [rocade](ROCADE.md), les 26 ateliers se partagent trois métiers. Les enseignes indiquent le secteur et le numéro du poste. La carte et le GPS proposent l’étape la plus proche de chaque métier. Un voyant vert désigne un poste utile, ambre une intervention en cours et bleu le secours rétabli. Les équipements apparaissent aussi dans les hangars excentrés. Deux postes du même métier peuvent appartenir à des bâtiments différents.

| Secteur | Poste 1, diagnostic | Panne | Poste 2, réparation |
| --- | --- | --- | --- |
| O · Madrague | Tester la bobine | Contacteur brûlé | Rebobiner le relais |
| E · Forme de radoub | Contrôler le moyeu | Roulement grippé | Presser la bague |
| S · Arnavaux | Mettre en pression | Flexible percé | Sertir le flexible |

1. Approchez de l’établi 1. Appuyez sur **E** et restez près des instruments **2 secondes**.
2. Prélevez **2 pièces** dans la caisse de l’atelier ou utilisez celles de votre sac. Le poste de diagnostic contient aussi une trousse à l’ouest, des cartouches à l’est ou des vivres et de l’eau au sud. La caisse du second poste fournit quatre pièces.
3. Rejoignez un établi 2 du même métier. Appuyez sur **E** et restez **3 secondes**. S’éloigner interrompt le travail. Les pièces ne sont débitées qu’à la fin, dans le sac de la personne qui termine la réparation.
4. Le kit est partagé. Son emploi est définitif pour cette partie. Une autre panne du même secteur ne peut pas produire de deuxième kit.

**Choix du véhicule.** Au volant d’un véhicule endommagé, immobilisez-le puis utilisez **R**. La coque, le moteur, le réservoir et les roues reviennent à 100. Le niveau de carburant reste le même. Un véhicule intact ne consomme aucun kit. Si plusieurs kits sont prêts, la priorité va à O, puis E, puis S.

**Choix de la ligne électrique.** Activez le coffret principal. Utilisez ensuite **E** sur la trappe marquée **O+**, **E+** ou **S+** près de ce coffret. Le secteur fournit désormais une ligne permanente au dépôt. Le sélecteur reste libre pour l’éclairage ou les soins. Il faut toujours deux secteurs distincts pour alimenter le dépôt Sud. Un coffret et son secours comptent ensemble pour une seule ligne.

## Vérification du parcours

Le contrôle de la Madrague part de l’établi O1, prend les deux pièces, ressort par le rideau sud et rejoint l’établi O2 par la rue. Sur la partie de test, la marche avec collisions et les deux interventions prennent **19,37 s** à 60 pas par seconde. Cette mesure automatisée sans adversaires exclut le temps de lecture du sac et le retour au tableau. Le passage sud déjà ouvert raccourcit le trajet. Le rideau nord offre une autre sortie et son ouverture peut attirer les infectés.

```sh
node --test tests/salvage.test.mjs tests/work-orders.test.mjs tests/outer-workshops.test.mjs
```

Les contrôles incluent le dépôt et la reprise, le poids des deux contenants, le règlement unique, la concurrence entre deux joueurs, le rideau fermé, l’assemblage après reprise du relais et les deux usages du kit. Les vérifications locales de simulation et de rendu ne mesurent pas la latence d’une partie distante.
