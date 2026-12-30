# Massilia 0.7 · Sortir ensemble

Une escouade de deux à quatre personnes partage les caisses, les portes et les décisions de trajet. Le premier saut entraîne tout le groupe. Chaque joueur garde ses propres munitions, soins, blessures et objets. Les touches ci-dessous sont celles de la configuration initiale.

## Secourir un équipier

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

## De la billetterie à la rame

1. Repérez **M** sur la carte du port. Les accès du Fort à l’ouest et de Saint-Roch au sud desservent la même galerie. Garez les véhicules sans bloquer la porte. Approchez à pied du même ascenseur. Le compteur indique combien d’équipiers sont à portée.
2. Appuyez sur **E** près des portes quand toute l’équipe est réunie. Le groupe change de niveau ensemble. Un blessé porté est déposé au même palier. Le temps de la surface se suspend. Les stocks, véhicules, barricades, incendies et infectés de surface restent en place.
3. Rejoignez les pompes au centre de la ligne. Les deux flaques au bord des voies sont périodiquement sous tension. Prenez la galerie abritée ou sautez au bon moment. Une seule personne réarme les pompes avec **E**. Elles coupent le danger électrique et alimentent le quai Saint-Roch.
4. Vous pouvez remonter à l’autre bout, fouiller les deux réserves ou rejoindre **T**. Pour partir en train, appuyez sur **E** dans le marquage bleu de Saint-Roch. Restez à moins de 3,32 m du repère. La navette arrive toutes les 30 secondes et reste 13 secondes à quai. Si le groupe manque le créneau, il conserve sa réservation tant qu’au moins un membre reste dans la zone. Si toute l’équipe quitte le marquage, la demande est annulée. S’il reste au moins onze secondes d’attente, l’alarme peut attirer jusqu’à quatre infectés depuis la galerie, une fois par sortie. Ils approchent à pied depuis un point hors de vue.
5. Le serveur embarque le groupe quand les portes sont ouvertes et que tous les membres sont présents, debout ou portés. **Couvrez les deux extrémités de la première voiture pendant huit secondes.** La défense se joue entre les cloisons, les bancs et les barres d’appui. À deux, attendez-vous à un marcheur de chaque côté. À trois ou quatre, deux dormeurs supplémentaires se réveillent. Relevez les blessés avant la validation de la sortie. Un équipier encore à terre ou en attente de reconnexion empêche le départ.

L’embarquement est une transition groupée. La voiture de tête est le dernier espace jouable. La traversée des voies et le passage dans la deuxième voiture sont fermés. Une partie solo conserve sa défense de huit secondes sur le quai.

## Tenir un accès

**X** consomme trois pièces pour construire une barricade devant soi en surface. L’escouade peut en maintenir quatre. Les accès au métro et aux secours doivent rester libres. Si deux membres visent le même emplacement, seul le premier placement valide dépense les pièces.

Deux dormeurs guettent dans la cour derrière chaque rideau de l’hôpital, du commissariat, du marché et du métro du Fort. Le bruit ou une approche trop proche peut les réveiller. Quand au moins deux infectés détectent une cible derrière une barricade ou un rideau, ils se répartissent jusqu’à trois points de frappe. Les brutes ont priorité au centre. Les coureurs peuvent prendre les côtés dégagés. Une porte ouverte interrompt les coups. Un leurre lancé à temps peut détourner les attaquants. **Un rideau est un répit temporaire.** Surveillez aussi ses côtés.

## Contrôles reproductibles

Depuis la racine du dépôt, lancez `node --test tests/team-rescue.test.mjs tests/team-metro.test.mjs tests/breach.test.mjs`. La commande `node --test` inclut les régressions solo et réseau.

| Scénario | Avant la 0.7 | Critère vérifié en 0.7 | Résultat simulé à 60 Hz |
| --- | --- | --- | --- |
| Accès M2 à quatre | Réservé au solo | Changer de niveau une seule fois sans perdre les stocks | Deux ascenseurs, retour par l’autre accès, quatre positions distinctes |
| Soute → Saint-Roch → pompes → rame à deux, graine 19 | Indisponible en équipe | Réservation puis défense de 8 s dans la voiture | Appel à 39,82 s, attente 1,83 s, sortie à 49,65 s |
| Même trajet à quatre, graine 17 | Indisponible en équipe | Combat réel dans les deux sens de l’allée | Appel à 44,28 s, embarquement immédiat, sortie à 52,28 s |
| Deux secondes de transport sur sol sec | Réanimation sur place | Le deuxième porteur améliore vitesse et stabilisation | 5,10 m sur l’épaule ou 8,10 m au brancard |
| Une brute et deux marcheurs face aux quatre rideaux, graine 123 | Frappes individuelles au contact | Trois points de frappe distincts, aucun dégât au joueur à travers le rideau | Chaque rideau cède à 2,83 s dans cette configuration |

Les trajets automatisés utilisent des commandes de déplacement et de tir sur un itinéraire connu. Les temps comprennent le largage et le combat. Ils ne mesurent ni la découverte à l’aveugle ni les effets d’une mauvaise liaison. Un essai local supplémentaire sur deux connexions WebSocket a confirmé une même issue `extracted` par `train` à 49,65 s. La reprise du portage et du combat dans la rame après sérialisation est contrôlée séparément.

Le contrôle des départs, créneaux, replis et confrontations s’appuie sur [Level Design Master, révision 9152722](https://github.com/darknigthmare/Skills-LevelDesignMaster/tree/9152722b1e9949e9b0beed80fcf79d127e9e0e2e). Les temps proviennent du moteur du jeu. Le confort des actions tactiles et des pivots du brancard sous latence reste à évaluer avec des joueurs.
