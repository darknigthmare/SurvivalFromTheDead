# Port de Massilia · Canal 16

Le coffret **V** près du garde-corps du ponton nord lance une mission facultative en vedette. Rapportez la balise orange, choisissez la rive la moins exposée et évacuez ensuite avec le fret. Le **B** reste disponible pour l’évacuation. Le mode [Dernière vedette](DERNIERE-VEDETTE.md) garde ses deux camps et ses propres règles.

## Prendre la mer

En solo, jouez en Survie classique, Zéro, Signal, Hardcore ou Horde. En escouade, choisissez l’expédition au port pour deux à quatre personnes. Rendez-vous à pied au coffret V, dix mètres à l’est du ponton, en (10, −78).

En solo, **E** lance la traversée. En équipe, chaque personne confirme avec **E** à moins de 3,4 m du coffret. L’écran du coffret indique les postes. L’ordre de confirmation décide du rôle. Pour changer, annulez avec **E** ou éloignez-vous puis reprenez une place. Un membre de l’équipage à terre, en véhicule, en plein soin ou resté hors ligne empêche le départ. Le patient d’Aster peut embarquer avec ses porteurs. La vedette part après confirmation du dernier membre.

| Poste | Agir à bord |
| --- | --- |
| Pilote | Avancez et virez avec les commandes de déplacement. Reculez pour freiner plus vite. Récupérez et livrez le fret avec **E**. |
| Mécanicien | Avec **E**, passez du plein régime au régime discret et inversement. En panne, lancez le réamorçage avec **E** une fois la vedette ralentie. |
| Vigies bâbord et tribord | Chaque vigie peut tirer une fusée avec **E** vers la rive la plus proche. Les infectés proches peuvent la suivre. Les deux fusées doivent être espacées de dix secondes. |
| Tout l’équipage | Deux pressions sur **Saut** par la même personne en moins de 3,5 s appellent le remorqueur. Après six secondes, retour à V sans la balise. Les sacs restent intacts et le groupe peut repartir. |

Sur écran tactile, utilisez le stick, **Utiliser** et **Saut**. Sur clavier, les libellés de barre et de secours suivent la configuration. Les touches indiquées ici sont celles d’origine. Fermez le terminal avec **I** avant de presser **E**.

## 0.18 · Transporter un blessé

Après avoir sauvé un patient du **vol Aster 07**, retrouvez son bracelet au repère SOS du port. La traversée reste facultative. Vous pouvez aussi rejoindre Saint-Roch directement par la route.

- **Solo** en Survie classique, Signal ou Horde. Approchez le patient et utilisez **E** pour qu’il vous suive. À l’arrière d’une ambulance arrêtée, **K** le charge ou le décharge. **E** reste disponible pour monter dans le véhicule. Avant de partir du coffret V, attendez que le patient soit à pied, à moins de 3,4 m de vous et sans obstacle entre vous. Sinon, il reste à terre. À l’arrivée, il recommence à vous suivre.
- **Escouade** en expédition au port. **K** soulève le blessé sur l’épaule. Un deuxième joueur peut le rejoindre avec **K** pour déployer le brancard. **K** près de l’ambulance permet de le charger. À l’arrêt, placez-vous derrière les portes et utilisez **K** pour le reprendre. Approchez-vous de V en le portant. Chaque porteur, y compris celui de l’arrière, confirme ensuite son poste avec **E**. Une perte de prise avant le départ invalide la confirmation des porteurs.
- **À bord** le patient est arrimé sur le pont avant et les porteurs assurent leurs postes. Le manifeste conserve leur identité et le bracelet du patient. Au ponton, au quai est ou après remorquage, les porteurs reprennent leur prise dès l’arrivée. Si un porteur manque ou si le passage est obstrué, le blessé reste au sol près de vous. Reprenez-le avec **K**. La perte d’un porteur à terre permet aussi de le reprendre. Une ambulance consomme un soin au chargement. La traversée, le débarquement et la reconnexion n’en consomment aucun.
- **Équipier blessé en mer** sans patient d’Aster à bord. Pendant les six secondes de remorquage, un ou deux membres valides peuvent presser **K** pour se proposer. Une deuxième pression annule la candidature. À quai, un volontaire porte sur l’épaule, deux déploient le brancard. Sans volontaire, le geste visible sur la passerelle se termine au sol. Le délai de réanimation continue de s’écouler. S’il y a plusieurs blessés, cette prise en charge concerne le premier du manifeste.

Le déplacement sur la passerelle reste automatique. La simulation place immédiatement les survivants au quai. La prise, les dégâts et les commandes y sont actifs même si vous interrompez la caméra.

Pour contrôler ces passages, exécutez `node --test tests/crossing-medic.test.mjs tests/crossing-landing.test.mjs`, puis `node scripts/crossing-smoke.mjs --medic`. Le premier contrôle simule le sauvetage et la marche depuis une ambulance prépositionnée. Il place ensuite la vedette directement à chacun des deux quais et vérifie aussi la perte d’un porteur avant, pendant et après la traversée, la reprise par fichier, le SOS et le partage des crédits. Le contrôle WebGL injecte le bracelet dans une trame d’escouade et vérifie qu’une seule civière est visible à bord, sur la passerelle et au quai.

## Du chenal au quai

1. Visez le flotteur orange en (120, −156). La flèche indique le changement de cap. À 62 m du ponton, la propulsion cale. Attendez la fin de la dérive. La remise en service dure quatre secondes. En solo ou si seul le pilote reste à bord, il assure aussi la remise en service.
2. Revenez sous environ quatre nœuds à moins de dix mètres du flotteur. Le pilote presse **E**. La caisse orange apparaît à bord. Aucun crédit n’est encore attribué.
3. Choisissez entre le **ponton V** et le **quai est**, du côté du radoub. La carte et le compas indiquent le quai le plus proche. Les deux destinations restent possibles. Contournez l’hydravion par le large.
4. Le son du moteur se propage à la côte. À plein régime, la vedette atteint 27 nœuds et s’entend jusqu’à 121 m. Le régime discret limite la vitesse à 14 nœuds et la portée à environ 45 m. Une coupure du moteur supprime sa contribution au bruit. Un contact déjà en route peut continuer sa recherche.
5. Le compteur de chaque rive indique les infectés en vue depuis le point de débarquement et le total dans un rayon de 27 m. Le message d’interception se déclenche au retour à moins de 66 m d’un quai occupé. Freinez en avance ou détournez la colonne avec une fusée. Le point lumineux sur la carte indique la rive visée. Le remorqueur émet lui aussi du bruit.
6. Accostez sous quatre nœuds avec **E**. Reprenez aussitôt la défense du quai. Les infectés, les attaques entre groupes et les colonnes de réserve continuent d’évoluer pendant la traversée. L’interception utilise les corps déjà présents et l’ordonnanceur des vagues du port.

## Coupure, blessure et partage

Le serveur décide de chaque changement de place, de cap et d’état du moteur. À l’écran, la caméra et la coque interpolent les poses reçues. En cas de retard du réseau, le mouvement s’arrête au dernier état confirmé. Une coupure réserve le poste pendant le délai normal de reprise du salon, en général **12 secondes**. Si le pilote manque, la vedette ralentit. Une interruption du mécanicien annule le réamorçage en cours. Tant qu’un équipier manque, le pilote ne peut ni charger ni livrer.

Le billet de reprise rend son poste au joueur. Après un départ définitif, les suivants prennent les postes libres dans l’ordre du manifeste. L’identité de la personne ayant lancé une fusée est conservée. Le manifeste d’origine et la liste des survivants ayant débarqué restent consultables dans la sauvegarde après livraison. Une mise à terre en mer provoque le remorquage. Le délai de réanimation continue de s’écouler pendant le trajet.

Sur un serveur hébergé par un joueur, la [procédure de reprise du salon](ESCOUADE.md) conserve aussi la file, le manifeste, la panne, les fusées, la balise et le remorquage. En cas de transfert manuel du fichier de relais, rejoignez dans l’ordre initial des places du salon. La reprise par fichier exige au moins deux personnes.

Les **95 CR** de la balise vont une seule fois dans les sacs des équipiers restants. À quatre, les parts sont de 24, 24, 24 et 23 CR par numéro de joueur croissant. À deux, elles sont de 48 et 47 CR. Le remorquage n’accorde aucune part. Une livraison réussie ferme V pour la partie. Il faut encore évacuer pour déposer le butin. Après cette évacuation, le serveur garde un reçu individuel rejouable pendant 30 secondes. Le même identifiant de partie protège les comptes contre un second dépôt.

## Contrôles de la version 0.16

```sh
node --test tests/crossing.test.mjs tests/crossing-team.test.mjs
node scripts/crossing-smoke.mjs
```

Le contrôle WebGL utilise Chromium et les états transmis par le serveur. Définissez `CHROMIUM_PATH` si nécessaire et `SHOT_DIR` sur un dossier existant pour enregistrer les vues du coffret, de l’aller, du réamorçage, de la diversion et du retour avec leurs cartes.

- Les deux trajets à quatre utilisent les commandes normales depuis le coffret avec une interruption du mécanicien et une reprise par fichier. La simulation a parcouru 251 m en 40 s jusqu’au ponton et 192 m en 34 s jusqu’au quai est. Ces temps isolent la navigation des combats.
- Un scénario distinct laisse circuler les colonnes, lance un SOS puis reprend un relais en cours de remorquage. Le total de 408 infectés de secteur reste stable entre réserve, individus actifs et éliminés. Les identifiants revenus en réserve ne sont jamais actifs en même temps.
- Deux connexions WebSocket locales reprennent une partie avec la balise déjà chargée. La seconde coupe au quai puis revient avec son billet. La livraison attend son retour. Après évacuation et relecture du reçu, les profils neufs conservent 98 et 97 CR, prime ordinaire de 50 CR comprise.
- Le [banc WSS à deux hôtes](HEBERGEMENT-PAIRE.md) mesure les grands salons de Dernière vedette. Cette épreuve est distincte du pilotage coopératif à quatre et ne mesure pas sa qualité sur Internet.

## 0.17 · De la proue au quai

Au ponton ou au quai est, ralentissez sous **4 nœuds** puis utilisez l’action d’accostage. Laissez les commandes au repos pour suivre la manœuvre. La coque s’aligne sur la passerelle, la caméra suit l’équipage puis retrouve votre vue normale en **3,8 secondes**. La reprise du mouvement ou de la visée, le tir et la proximité d’un assaillant à moins de 5,5 m écourtent le plan. Le réglage sans mouvements de caméra le désactive.

Après un SOS sans volontaires, deux coéquipiers valides peuvent apparaître aux extrémités du brancard pendant le débarquement d’un blessé. Ce geste fait partie de la mise en scène. Une fois au sol, reprenez le portage avec les commandes habituelles. Aucun équipier ne s’engage automatiquement à porter et aucun soin n’est offert.

L’hôte attribue le fret et place les joueurs à terre dès l’accostage. Il transmet l’heure, la pose finale et les places confirmées. Les clients animent le trajet sur la passerelle sans la rendre pilotable. Les positions de collision sont déjà celles du quai. Les assaillants poursuivent leur simulation, les blessures et les dégâts restent actifs. En cas de retour réseau tardif, seul le temps restant du plan peut être affiché. Les tests de raccord dans `tests/crossing-landing.test.mjs` mesurent la continuité sur les deux quais, la reprise de visée et les rôles d’un équipage de secours à trois.
