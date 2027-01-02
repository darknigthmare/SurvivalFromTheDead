# Massilia 0.16 · Sortir ensemble

Les expéditions incluent [Manhattan](MANHATTAN.md) et [Tokyo](TOKYO.md). Consultez le [récepteur](DIEGESE.md) avec **I** et parcourez les balises avec **E** pour guider votre escouade. Refermez-le avant de relever un équipier. **L** abaisse la posture. Au ponton, les deux camps peuvent proposer une [trêve](DERNIERE-VEDETTE.md). Les permissions et les reçus du [registre partagé](REGISTRE.md) nécessitent une configuration sur les deux serveurs.

Le salon propose une **expédition** de deux à quatre joueurs ou deux opérations adverses. **Carrefour** accueille de un à quatre équipiers par camp. [Dernière vedette](DERNIERE-VEDETTE.md) sépare les camps dans deux cargos puis ouvre un embarquement individuel à capacité limitée. Des salons expérimentaux de 16 à 100 joueurs y sont aussi accessibles. En expédition, [choisissez le vol](VOL.md) et répartissez les opérations en cabine. Pour les trois formats, le [guide d’hébergement](HEBERGEMENT.md) couvre la connexion, la reprise, le marché et la liaison de compte.

## Le port à deux, trois ou quatre

Au ponton, chaque membre confirme à **V**. L’ordre d’embarquement détermine les rôles. Le pilote manœuvre et livre le fret, le mécanicien réduit le régime ou relance le moteur, les vigies détournent les infectés avec leurs fusées. Le [guide de traversée](TRAVERSEE.md) décrit le partage du fret et le remorquage. Les [caisses et ateliers](BUTIN.md) sont partagés. Une caisse déjà modifiée par un équipier demande de vérifier le contenu avant de confirmer l’échange.

### Pistes et caches

Depuis la 0.22, les pistes **O**, **E** et **N** sont ouvertes au port pour deux à quatre joueurs. Les crédits d’une cache sont partagés une seule fois entre les membres qui n’ont pas quitté la partie, même à terre ou déconnectés. Les objets vont à la personne qui ouvre. Chaque évadé reçoit en entier la prime de 30 CR par cache ouverte. Une reprise du serveur conserve les caches déjà vidées.

## Tokyo à deux, trois ou quatre

Choisissez **Tokyo · Ligne de nuit** en expédition. Le salon indique la destination en tête pendant que les autres arrivent. À égalité au salon, la première proposition l’emporte. Le vote du vol reste indépendant de celui de la destination.

1. Rejoignez **I**, alimentez la gare par le diesel **G** ou la clinique **F** puis **B**. Orientez **A**, réarmez **L** si nécessaire. Au quai **X**, lancez le regroupement avec **E**. La radio indique qui manque. Relevez les blessés et présentez-vous tous à pied.
2. En rame, ne laissez personne derrière la cloison rouge **D**. Verrouillez, puis chacun vote au boîtier **R** ou **S** avec **E**. La seconde pression retire votre choix. Le boîtier opposé permet de changer de voie. Le refuge **R** départage les égalités. Après deux secondes de confirmation, la voie est verrouillée.
3. Sortez ensemble en **Y**. Rejoignez l’hôpital de Kiri **H** ou la douane de Shio **J**. Passez en **V** pour forcer le barrage ou en **N** pour rester discrets. Livrez en **T**, déclenchez **Z** et tenez la zone huit secondes. Un blessé peut être porté à l’arrivée.
4. Si un équipier perd la connexion, la rame, le vote et la sortie attendent son retour pendant le délai de reprise. Après son départ définitif, ses votes ne comptent plus. Le [guide de la ligne](TOKYO.md#jouer-en-escouade) détaille les primes et les reçus de fin de partie.

## Paris à quatre

Votez pour **Paris · Last Republic** dans le salon d’expédition. Les postes et les enregistrements se partagent. Pour franchir une trappe, une porte de la Seine ou quitter le quartier, rassemblez les survivants au même passage. Un équipier peut reprendre une copie en restant près du poste. Le [guide de Paris](PARIS.md) décrit les deux ponts, la vanne et les issues de repli.

## Chargement des scènes

Depuis la version 0.12, les navigateurs confirment l’affichage du refuge, puis de la cabine. Tant que l’écran indique « Synchronisation de l’escouade », les infectés et le compte à rebours attendent. Le serveur laisse jusqu’à trente secondes à chaque changement de scène. Une déconnexion libère l’attente et une reconnexion en cours de vol ne remet pas le chrono à zéro.

En réseau, le navigateur lit les commandes indépendamment du rendu de l’image, avec au plus trente envois par seconde. Sans nouvelle commande pendant 450 ms, le serveur arrête le mouvement pour éviter qu’un joueur déconnecté poursuive sa course.

## Choisir qui entendre

Dans un salon privé sur invitation, cochez **Voix de l’escouade**. La voix reste désactivée tant que vous ne la cochez pas. **Écouter uniquement** n’ouvre jamais le micro. Pour émettre, sélectionnez **Parler et écouter** sur HTTPS ou localhost. Maintenez **Y** pour parler aux alliés à moins de 26 mètres ou **U** pour appeler toute l’équipe par radio. Relâchez pour fermer le micro.

En partie, appuyez sur **P**, puis ouvrez **Voix et coéquipiers**. Sélectionnez **Radio**, **Proximité** ou **Les deux** dans la ligne de la personne concernée. Les mêmes boutons fonctionnent pour toute l’équipe. Le libellé indique si le canal est actif, partiellement coupé ou coupé. Avec le clavier, utilisez **Tab** puis **Entrée** ou **Espace**. À partir de neuf membres dans le même camp, le sélecteur **Coéquipier** donne directement accès au dernier émetteur reçu ou au numéro de votre choix. Pendant cette opération la partie continue.

Le réglage change uniquement ce que vous entendez. Le navigateur coupe aussi les sons déjà en file. Le serveur cesse de vous transmettre les canaux concernés. Les exclusions personnelles restent en place après la réactivation du groupe. Elles suivent les numéros de place de cette partie, y compris pendant une reconnexion automatique. Si le navigateur autorise le stockage de session, l’onglet retient les choix de la dernière partie modifiée pour une reprise manuelle avec les mêmes places. Les choix ne sont ni des sanctions sur un compte ni des bannissements.

Le test `npm run smoke:voice` vérifie les deux modes dans deux profils Chromium avec micro synthétique. Il contrôle la coupure de la radio au clavier, le maintien de la proximité, la reconnexion, puis le retour du son.

## Vol et déploiement

Les quatre places au maximum de l’expédition permettent de voter pour [le port, les douanes, les Alpes ou Paris](OPERATIONS-COOP.md). Le premier membre du salon détermine le type de saut. En HALO, le premier à sauter lance le largage collectif. Chaque survivant choisit ensuite son ouverture. Les blessés descendent avec le guide. La mission démarre une fois toute l’équipe au sol. En Express, la voile s’ouvre automatiquement à la sortie.

## Aster 07 · le brancard de Saint-Roch

En **Expédition**, choisissez ensemble **Aster 07** et **Port de Massilia**. Secourez un patient, puis attendez qu’il ait franchi la porte. Au sol, le point SOS désigne le premier patient évacué. Le numéro du lit et le nom du patient sont conservés jusqu’à l’admission ou l’abandon du transfert. Cette mission facultative reste compatible avec l’extraction ordinaire.

1. Appuyez sur **K** à moins de 2,5 m de la personne. Un équipier peut reprendre la seconde poignée avec **K** en se tenant derrière le porteur. Si un porteur se déconnecte, la civière est posée au sol.
2. Marchez directement jusqu’à Saint-Roch ou approchez le flanc arrière d’une ambulance arrêtée. À l’invite **Charger**, appuyez sur **K**. La cellule consomme un soin et sa civière est occupée. Utilisez **E** pour monter et conduire.
3. Immobilisez le véhicule devant l’hôpital. Descendez et placez-vous à l’arrière, puis appuyez sur **K** pour reprendre le patient. Si l’ambulance est détruite, le blessé reste récupérable à pied. Déchargez-le avant de quitter le port par l’A7.
4. Transportez la personne au hall de Saint-Roch en (−54, 91). Pendant cinq secondes, le blessé et un accompagnant à pied doivent se trouver à moins de cinq mètres du point d’admission, sans cloison entre eux et le hall. Le premier appel attire cinq infectés. Une interruption remet le temps de garde à zéro. Un seul accompagnant reçoit les 95 crédits du transfert et un soin. Ce gain s’ajoute à son sac et les règles de sortie s’appliquent.

Le test `node --test tests/team-aster.test.mjs` contrôle l’animation du brancard, le chargement, une séquence de conduite et des reprises pendant le portage, à bord, au hall et après admission. Le trajet en véhicule utilise des positions de contrôle entre ces étapes. Le trajet de secours à pied est continu depuis l’arrivée du vol sanitaire jusqu’à l’admission. Le pilote de test, sans combats, l’a parcouru en 68,62 secondes de simulation à 60 Hz. Le patient est stable au sol et ne se défend pas. Le moniteur de réanimation des équipiers reste réservé aux équipiers.

## Carrefour

Les places impaires vont aux Remnants et les places paires à Meridian. Montez à bord dans l’ordre alterné de votre choix. Après le saut, la simulation dépose chaque camp séparément dans le port. Le disque du poste se trouve en (0, −5). Faites le dernier trajet à pied. La carte et l’indicateur de distance désignent le poste. Si des membres des deux camps occupent la zone, le contrôle se bloque.

Le serveur calcule les tirs sans dommages entre alliés. Le poste vaut un point par seconde pour un camp seul dans le rayon de six mètres. Mettre un adversaire à terre vaut trois points. **E** permet à un allié proche de le relever en deux secondes. Après huit secondes à terre, il réapparaît avec une protection de 2,5 secondes qui cesse à l’attaque. Premier à 35, meilleur score entier à 150 secondes ou départage sur 30 secondes au maximum. Le départ définitif d’un camp termine la partie. Les armes personnalisées restent disponibles. Les véhicules, le casier de départ et les sorties ordinaires sont désactivés pour la manche.

## Expédition

Une escouade de deux à quatre personnes partage les caisses, les portes et les décisions de trajet. Le premier saut entraîne tout le groupe. Chaque joueur garde ses propres munitions, soins, blessures et objets. Les touches ci-dessous sont celles de la configuration initiale.

## Secourir un équipier

Si votre partenaire tient debout avec un bras blessé, placez-vous face à lui à 2 m maximum et appuyez sur **N** pour [comprimer sa plaie](SOINS.md#comprimer-le-bras-dun-partenaire). Restez immobiles. Avec deux bras atteints, **R** change le côté traité. Vous pouvez tous deux annuler avec **N**. En cas de coupure du soignant, un autre équipier peut reprendre la compression en cours. Seule la trousse du soignant qui termine est consommée.

Dans la soute, en ville ou dans le métro, approchez-vous à moins de 2,5 m de votre équipier à terre. Gardez-le en vue et appuyez une fois sur **E**. La réanimation prend deux secondes. Un second appui l’interrompt. L’équipier se relève avec 55 PV, sans infection ni saignement. Une seule réanimation est comptée, même si deux joueurs interviennent ensemble.

Au sol et dans le métro, vous pouvez aussi le mettre à l’abri avant de le soigner.

| Action | Commande | Effet |
| --- | --- | --- |
| Porter seul | **K** près du blessé | Il passe sur votre épaule. Vous marchez à 2,55 m/s avant fatigue ou blessure. |
| Aider le porteur | Un autre équipier appuie sur **K** près du porteur, de préférence derrière lui | Le brancard se déplie. Le premier porteur dirige la marche, le second suit automatiquement. La vitesse normale passe à 4,05 m/s. |
| Déposer | Un des porteurs appuie sur **K** | Les mains sont libres. Appuyez sur **E** près du blessé pour commencer les soins. |
| Évacuer en surface | **E** près de la balise, puis huit secondes tous ensemble à pied | Un blessé porté peut sortir avec le groupe. Il compte comme un sauvetage pour le contrat *Frères d’armes*. |

Sur écran tactile, utilisez le menu du sac pour porter ou déposer. Le transport occupe les mains et interdit tir, sprint, saut, conduite et construction. Laissez de la place derrière le premier porteur. Le serveur vérifie les 2,30 m entre les poignées et limite le pivot. Si le brancard coince, reculez ou déposez le blessé pour franchir le passage à l’épaule. Un porteur qui tombe ou perd la connexion lâche le blessé.

Le compteur de secours indique **le temps restant au rythme normal**. Il part de 25 secondes. Deux secondes de portage sur l’épaule ou cinq secondes sur le brancard lui retirent une seconde. Poser et reprendre un blessé conserve le temps restant. Si tous les membres tombent ou si l’un expire, la sortie échoue.

## Ambulance Calanque

Sur la carte du port, cherchez les **+ turquoise** près du point de largage et sur la voie devant l’hôpital. Les deux ambulances ont chacune quatre places, un moniteur, une civière et trois soins communs. La place à côté du conducteur est celle de l’accompagnant. Il n’y a pas de poste de tir.

1. Immobilisez l’ambulance. Portez votre équipier jusqu’aux portes arrière ou contre le flanc de la cellule. Quand **Charger** apparaît, appuyez sur **K**. La manœuvre libère les deux porteurs, stabilise le blessé et engage un soin. Si la civière est occupée, la coque détruite ou la réserve vide, **K** dépose le blessé au sol.
2. Montez avec **E** et roulez pendant la réanimation. Le moniteur fonctionne aussi à l’arrêt. Il ramène le blessé à **80 PV** en six secondes, quatre si un accompagnant conscient et connecté l’aide depuis une autre place. L’infection et les traumatismes sont traités. Le blessé redevient passager. Arrêtez-vous et utilisez **E** pour descendre avant l’évacuation.
3. En solo comme en équipe, **H** à bord emploie d’abord une charge de la cellule. Elle rétablit toute la santé et traite les blessures et l’infection. Quand la réserve est vide, **H** puise dans votre paquetage.

Un membre mis à terre à bord passe automatiquement sur la civière si elle est disponible. Un passager valide prend les commandes quand le pilote tombe. Si la coque cède, le blessé est déposé près du véhicule. Relevez-le à pied. La perte simultanée de tous les membres reste fatale. Le relais d’hôte conserve le siège, les charges et la progression du soin.

## De la billetterie à la rame

1. Repérez **M** sur la carte du port. Les accès du Fort à l’ouest et de Saint-Roch au sud desservent la même galerie. Garez les véhicules sans bloquer la porte. Approchez à pied du même ascenseur. Le compteur indique combien d’équipiers sont à portée.
2. Appuyez sur **E** près des portes quand toute l’équipe est réunie. Le groupe change de niveau ensemble. Un blessé porté est déposé au même palier. Le temps de la surface se suspend. Les stocks, véhicules, barricades, incendies et infectés de surface restent en place.
3. Rejoignez les pompes au centre de la ligne. Les deux flaques au bord des voies sont périodiquement sous tension. Prenez la galerie abritée ou sautez au bon moment. Une seule personne réarme les pompes avec **E**. Elles coupent le danger électrique et alimentent le quai Saint-Roch.
4. Vous pouvez remonter à l’autre bout, fouiller les deux réserves ou rejoindre **T**. Pour partir en train, appuyez sur **E** dans le marquage bleu de Saint-Roch. Restez à moins de 3,32 m du repère. La navette arrive toutes les 30 secondes et reste 13 secondes à quai. Si le groupe manque le créneau, il conserve sa réservation tant qu’au moins un membre reste dans la zone. Si toute l’équipe quitte le marquage, la demande est annulée. S’il reste au moins onze secondes d’attente, l’alarme peut attirer jusqu’à quatre infectés depuis la galerie, une fois par sortie. Ils approchent à pied depuis un point hors de vue.
5. Le serveur embarque le groupe quand les portes sont ouvertes et que tous les membres sont présents, debout ou portés. **Couvrez les deux extrémités de la première voiture pendant huit secondes.** La défense se joue entre les cloisons, les bancs et les barres d’appui. À deux, attendez-vous à un marcheur de chaque côté. À trois ou quatre, deux dormeurs supplémentaires se réveillent. Relevez les blessés avant la validation de la sortie. Un équipier encore à terre ou en attente de reconnexion empêche le départ.

**Voiture 02.** En solo aussi, la défense se joue désormais dans la rame. Depuis la voiture de tête, suivez le panneau **02 FRET**. Appuyez sur **E** près du sas pour ouvrir le passage à toute l’équipe. Un coureur protège le coffre. Passez le soufflet, fouillez la caisse avec **E** et évacuez depuis l’une ou l’autre voiture. L’ouverture du sas ne prolonge pas les huit secondes. Gardez du temps pour les soins. Les voies restent interdites.

### Détour par Joliette-Basse

Dans les dépôts A et B, les flèches orange mènent à deux tunnels qui débouchent aux extrémités d’un quai désaffecté. Fouillez les réserves latérales, contournez les bancs et surveillez les dormeurs. Une brute garde le groupe auxiliaire au centre, devant la motrice condamnée. **E** démarre le groupe, libère un coffre et des soins, coupe le courant des flaques et alimente Saint-Roch. Cela permet de contourner le poste central. Les règles d’évacuation propres à chaque mode restent en vigueur. Revenez par l’un ou l’autre tunnel. Les caisses et les infectés de Joliette-Basse restent dans le même état après une remontée.

## Tenir un accès

**X** consomme trois pièces pour construire une barricade devant soi en surface. L’escouade peut en maintenir quatre. Les accès au métro et aux secours doivent rester libres. Si deux membres visent le même emplacement, seul le premier placement valide dépense les pièces.

Deux dormeurs guettent dans la cour derrière chaque rideau de l’hôpital, du commissariat, du marché et du métro du Fort. Le bruit ou une approche trop proche peut les réveiller. Quand au moins deux infectés détectent une cible derrière une barricade ou un rideau, ils se répartissent jusqu’à trois points de frappe. Les brutes ont priorité au centre. Les coureurs peuvent prendre les côtés dégagés. Une porte ouverte interrompt les coups. Un leurre lancé à temps peut détourner les attaquants. **Un rideau est un répit temporaire.** Surveillez aussi ses côtés.

## Contrôles reproductibles

Depuis la racine du dépôt, lancez `node --test tests/team-rescue.test.mjs tests/team-metro.test.mjs tests/metro-extension.test.mjs tests/ambulance.test.mjs tests/breach.test.mjs`. La commande `node --test` inclut les régressions solo et réseau.

| Scénario | Version antérieure | Critère vérifié en 0.8 | Résultat simulé à 60 Hz |
| --- | --- | --- | --- |
| Transfert en ambulance | Secours à pied | Conserver le patient après conduite, freinage et reprise de l’hôte | 6 s sur batterie, 4 s avec accompagnant, 80 PV |
| Double accès à Joliette-Basse | Réserves fermées au fond | Entrer par chaque tunnel, activer le groupe et revenir par l’autre | Deux itinéraires parcourus à pied, coffre utilisable une seule fois |
| Fret à bord | Seconde voiture fermée | Ouvrir le sas, rejoindre le fret et évacuer | Trajet solo avec deux éliminations, reprise serveur côté fret en équipe |
| Accès M2 à quatre | Réservé au solo | Changer de niveau une seule fois sans perdre les stocks | Deux ascenseurs, retour par l’autre accès, quatre positions distinctes |
| Soute → Saint-Roch → pompes → rame à deux, graine 19 | Indisponible en équipe | Réservation puis défense de 8 s dans la voiture | Appel à 39,82 s, attente 1,83 s, sortie à 49,65 s |
| Même trajet à quatre, graine 17 | Indisponible en équipe | Combat réel dans les deux sens de l’allée | Appel à 44,37 s, embarquement immédiat, sortie à 52,37 s |
| Deux secondes de transport sur sol sec | Réanimation sur place | Le deuxième porteur améliore vitesse et stabilisation | 5,10 m sur l’épaule ou 8,10 m au brancard |
| Une brute et deux marcheurs face aux quatre rideaux, graine 123 | Frappes individuelles au contact | Trois points de frappe distincts, aucun dégât au joueur à travers le rideau | Chaque rideau cède à 2,83 s dans cette configuration |

Les trajets automatisés utilisent des commandes de déplacement et de tir sur un itinéraire connu. Les temps comprennent le largage et le combat. Ils ne mesurent ni la découverte à l’aveugle ni les effets d’une mauvaise liaison. Un essai local supplémentaire sur deux connexions WebSocket a confirmé une même issue `extracted` par `train` à 49,65 s. La reprise du portage et du combat dans la rame après sérialisation est contrôlée séparément.

Le contrôle des départs, créneaux, replis et confrontations s’appuie sur [Level Design Master, révision 9152722](https://github.com/darknigthmare/Skills-LevelDesignMaster/tree/9152722b1e9949e9b0beed80fcf79d127e9e0e2e). Les temps proviennent du moteur du jeu. Le confort des actions tactiles et des pivots du brancard sous latence reste à évaluer avec des joueurs.
