# Corps, équipement et gestes en opération

## Essai à la Madrague

1. Lancez une sortie classique, regardez le sol puis accroupissez-vous. Les chaussures et les poches suivent les jambes et le torse. La visée depuis la caméra extérieure ramène aux yeux du joueur.
2. Placez-vous devant une caisse. **E** prend ce qui tient dans le sac. **B** ouvre la [fouille sélective](BUTIN.md). Sur le terrain au port, l’ouverture directe du sac en solo fait accroupir le personnage. Le temps, l’infection et les combats continuent. Lisez le compteur de vie avant de vous attarder. Pour interrompre la partie solo, utilisez la pause.
3. Dans la vue 3D de la caisse, touchez un objet pour préparer une prise. Les boutons de quantité fonctionnent aussi. **Voir mes poches** ouvre le sac avec sa fermeture et son rabat. Sélectionnez un article pour le soulever et lire son usage. Seul **Valider** applique l’échange préparé. Choisissez une seule trousse, validez, puis regardez le geste du gant et le contenu restant.
4. Pour changer la caisse de place, ouvrez **B**, puis **Transporter la caisse**. La marche ralentit, les mains tiennent le contenant et le tir devient indisponible. Déposez avec **E** ou depuis le sac. Le même contenant revient au sol avec son inventaire. Les colis de mission, les anciens sacs et les sacs des adversaires restent sur place.
5. Pour essayer l’établi, récupérez trois pièces et placez-vous au poste O1 ou O2. Dans **B → Fabrication et entretien**, choisissez **Plaque de fortune** et restez immobile. Vous gagnez 25 points de protection. Cet assemblage coexiste avec le diagnostic O1 et la remise en service du relais à O2.

## Arme et réserves

**B → Arme → Examiner** présente le flanc et l’état du mécanisme. Si l’arme dispose d’un laser, le même panneau commande son interrupteur. La visée, le tir ou le rechargement reprennent la priorité sur l’inspection.

Les chargeurs de réserve portent une quantité propre. Après quelques tirs, sélectionnez **N° 1** dans le sac. La fin du rechargement remet le chargeur entamé dans la réserve. Le même emplacement peut ensuite reprendre du service. **R** choisit le plus fourni et complète le chargeur en place si aucun autre n’est plus plein. **Regrouper les cartouches** redistribue les munitions des chargeurs partiels. Le total des cartouches en place, en réserve et dans les poches reste vérifiable. Les armes à chargement individuel de la famille *scatter* conservent leur tube.

Une arme entretenue commence à 100 %. Sur le terrain, chaque coup retire un point de propreté, 0,58 pour une arme d’appui et 2,5 pour un fusil de précision. À zéro, le mécanisme se bloque. Appuyez sur **R** pour l’ouvrir et dégager la culasse, puis rechargez si nécessaire. L’intervention prend 0,83 s ou 1,27 s quand le bras est touché. Elle rend 36 points de propreté. Un nettoyage complet consomme une pièce. L’usure concerne l’arme de la partie. Le stand, la cabine, les duels et les factions sont exemptés.

## Gestes d’équipe

En expédition coopérative, tenez-vous à moins de 1,94 m d’un partenaire valide, avec un passage dégagé. Choisissez **B → Passer à J…** puis la ressource. Une unité change de sac, ou jusqu’à douze cartouches depuis les poches. Les munitions déjà engagées dans l’arme et les crédits ne sont pas proposés. La place restante du destinataire est vérifiée par l’hôte. Le serveur transfère le matériel une seule fois à la confirmation. Le geste met ensuite en scène la remise. Un tir peut l’interrompre sans annuler le transfert.

Près d’une barricade, placez deux équipiers du même côté. Le premier choisit **Pousser à deux**. Le second dispose de six secondes pour confirmer avec la même commande. Si la destination est libre, l’obstacle et sa collision avancent de 1,25 m. Les bancs du port peuvent être poussés seul. **Démonter** une barricade construite récupère une pièce sur les trois engagées. Les commandes de portage et de soin d’un blessé gardent leurs propres règles.

## Assemblages

| Intervention | Ressources | Durée | Condition |
| --- | --- | ---: | --- |
| Attelle | 1 pièce | 1,75 s | Fracture active |
| Compresse | 1 eau et 1 pièce | 1,35 s | Saignement actif |
| Nettoyage | 1 pièce | 2,10 s | Arme encrassée |
| Plaque de fortune | 3 pièces | 2,60 s | Établi, protection à 75 ou moins |
| Regrouper les cartouches | Aucun retrait du sac | 1,40 s | Deux chargeurs entamés |

Le déplacement, un tir, un soin ou une interaction interrompent le travail. La simulation contrôle de nouveau la recette et l’emplacement au moment de terminer. Les pièces ne sont consommées qu’à cette étape. L’attelle et la compresse traitent une lésion précise. Elles ne rendent aucun point de vie et ne soignent pas l’infection.

## Bilan de la tranche

| Repère | Ce qui est jouable | Limite actuelle |
| --- | --- | --- |
| H1 | Même squelette pour les jambes, le torse, les épaules et le passage en vue extérieure. La tête reste dans la passe d’ombre quand les ombres dynamiques sont actives. | Le profil économique conserve l’ombre de contact. Certaines actions, dont la chute libre, le franchissement et la conduite, utilisent leur propre vue. |
| H2 | Les doigts se referment selon la famille d’objet. Une déformation locale comprime le gant sous la prise. La montre suit le poignet. | Déformation par poses, sans simulation textile complète. |
| H3 | Le geste suit le rideau, la fermeture du sac, le couvercle et le compartiment choisi. Les deux mains reçoivent la caisse en portage. | Un prélèvement groupé anime un article représentatif. Le cadrage des mains est adapté à la focale de l’arme. |
| H7 | Plaque, étui, porte-chargeurs, eau, soins et pièces apparaissent sur le porteur selon le contenu. La profondeur du sac suit le chargement. | Trois porte-chargeurs visibles au maximum. Sur les alliés proches, le signal indique les familles portées. |
| H8 | Fracture, boiterie, essoufflement, tremblement de visée et saignement ont des retours visuels et des soins distincts. | La caméra limite ses mouvements si l’option d’animation est désactivée. |
| H9 | Don de proximité, portage de blessé existant et déplacement de barricade à deux. | Pas de courte échelle. Le changement de position de l’obstacle est immédiat après accord. |
| G2 | Sac 3D orientable, tirette, poches sélectionnables, objets en main et fouille directe en temps réel au port. | Le sac reste un panneau manipulable. En solo, la pause conserve sa fonction et les autres secteurs gardent leur fonctionnement initial. |
| G3 | Réserves partielles, inspection, usure, incident réversible, nettoyage et commande du laser monté. | L’usure est déterministe. Aucun démontage libre de l’arme en mission. |
| G7 | Cinq interventions, travail à l’établi, annulation et récupération d’un composant. | Les recettes utilisent les six ressources existantes. L’assemblage est chronométré. |

## Contrôles reproductibles

```sh
node --test tests/operator.test.mjs tests/salvage.test.mjs tests/work-orders.test.mjs tests/models-weapon-action.test.mjs
```

Le contrôle de la prise échantillonne le gant à 30, 60 et 120 Hz et mesure le contact avec la trousse. Les scénarios couvrent le poids du sac receveur, les commandes rejouées, la reprise de l’hôte, les chargeurs partiels, le nettoyage, le déplacement de la barricade et la fabrication interrompue. Les vues de contrôle utilisent Chromium, WebGL et un rendu logiciel local. Ces essais ne mesurent ni la latence publique entre deux machines ni le débit d’une carte graphique dédiée.
