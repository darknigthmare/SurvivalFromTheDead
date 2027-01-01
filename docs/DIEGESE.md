# Instruments et gestes de terrain

## Nouveautés de la 0.16

- Sur la carte du mode [Terre](TERRE.md), placez un objectif personnel avec la souris, le doigt ou une paire de coordonnées WGS84. La fréquence **G** du récepteur suit ce point.
- Près d’une caisse, ouvrez le [sac](BUTIN.md) pour inspecter les objets en trois dimensions et arbitrer le poids de chaque prise.
- À bord de la [vedette](TRAVERSEE.md), la fonction de **E** dépend de votre rôle. Une vigie peut couvrir le débarquement avec une fusée.

## Nouveautés de la 0.15

À bord des [trois vols](APPUIS.md), appuyez sur **L** pour assourdir les pas. Avancez quand les moteurs montent en régime. Un bagage renversé peut réveiller un malade avant la prochaine alarme. Le récepteur indique la menace en cabine.

À pied, approchez d’un coffret de la [rocade](ROCADE.md) et regardez la ligne d’action. **E** envoie le courant au dépôt, à la rue ou aux soins. Pour l’évacuation sud, gardez deux voyants bleus. Au ponton, **V** sur le plan désigne la vedette de Survie classique. **E** permet de monter. Le compas donne le cap de la balise puis du quai de retour.

À [Tokyo en escouade](TOKYO.md), le boîtier affiche le premier équipier attendu en X et en Y. Dans la rame, chaque voix sur R ou S apparaît au pupitre et au poignet. Si un équipier se déconnecte, sa voix reste inscrite et la validation attend son retour ou la libération de la place.

## Nouveautés de la 0.14

Au départ du cargo, retournez-vous pour trouver le cockpit. Au port, **I** puis **E** font défiler les trois postes de la rocade. Deux alimentations rendent le Dépôt Sud disponible si le mode autorise l’évacuation. Dans le quartier de Tokyo, vérifiez la fréquence du prochain objectif après le terminus.

En escouade, la touche **N** ou le bouton tactile **Aide** lance ou annule la compression du bras d’un partenaire. Le récepteur nomme le partenaire, indique le côté et affiche la progression. **R** change le côté à soigner quand les deux bras sont atteints.

## Première sortie

Les codes clavier suivent les positions physiques QWERTY. Sur un AZERTY français courant, les deux appuis correspondent aux emplacements **A** et **W**. Vous pouvez réaffecter les touches. **Paramètres → Grands caractères sur le terminal** agrandit les chiffres et donne la priorité aux instructions essentielles. Avec le son coupé, maintenez **O** pour lire la direction, les obstacles et la distance sur le boîtier. Le mode Hardcore conserve ses restrictions de guidage.

En entrant dans le cargo, repérez le récepteur fixé en bas à gauche. La flèche ambre indique le cap vers la rampe et la distance à vol d’oiseau. Si la flèche pointe vers le bas, faites demi-tour. Un obstacle entre vous et la destination peut imposer un détour. Au seuil, le bandeau change de couleur. Appuyez sur **Espace** pour sauter puis à nouveau pour ouvrir le parachute. L’altitude, la vitesse verticale et l’état de la voile se lisent sur le même écran.

| Situation | Geste | Conséquence |
| --- | --- | --- |
| Préparer un trajet | **I** ou la touche tactile Radio | Déplier le récepteur sans suspendre la partie. Les armes s’abaissent. |
| Choisir une fréquence | **E**, terminal ouvert | Parcourir les destinations disponibles. Une impulsion stéréo signale le côté. Au port, choisir une extraction. Sur Terre, choisir un poste. À Tokyo, arbitrer entre diesel et fusible. En équipe, suivre un allié. |
| Suivre le son | Maintenir **O** ou l’icône du haut-parleur | Les impulsions accélèrent en approche. Le côté indique le cap, un clic grave marque l’arrière et le son s’assourdit derrière un obstacle. Les ascenseurs et les sorties émettent une double impulsion. Les repères disponibles sont limités aux fréquences publiques. |
| Se pencher | Maintenir **Q** ou **Z** aux positions QWERTY | Le déplacement latéral atteint 32 cm en 0,20 s. La caméra, le laser et le tir suivent la tête. Une cloison limite l’amplitude. Le sprint et le saut annulent l’appui. |
| Agir | **I** pour rabattre, puis **E** | Utiliser l’objet indiqué sur la ligne ambre. Tirer, viser ou recharger permet aussi de quitter la consultation. |
| Avancer à couvert | **L** ou flèche vers le bas sur écran tactile | Fléchir les jambes. Le tir, le laser et la caméra passent de 1,60 à 1,18 m. Appuyer à nouveau, courir ou sauter pour se relever. |
| Fouiller | Orienter le regard puis **E** | Lorsque les caisses se touchent, le regard et la distance déterminent laquelle s’ouvre. Une caisse isolée reste accessible de côté. |
| Soigner | **H** | **R** change de bras si les deux sont atteints. **H**, un déplacement ou un tir interrompent le geste. Voir [Soins sous pression](SOINS.md). |
| Conduire | Prendre le volant | Lire vitesse, carburant et état des pièces sur le récepteur. |
| Examiner la carte ou le paquetage | **M** ou **B** | Les deux panneaux détaillés suspendent le solo. Le serveur continue en équipe. |

Les touches sont réaffectables. Dans **Paramètres**, décochez **Instruments embarqués** pour retrouver la minicarte, les compteurs et le réticule d’aide. La visée à travers une optique conserve le point de l’arme. Le mode Survie extrême bloque le guidage du récepteur. L’option de réduction du balancement coupe aussi les oscillations de la radio et les gestes de prise.

## Écouter avant de courir

À plat, la marche accroupie atteint environ 1,85 m/s contre 4,5 m/s debout. Elle réduit le volume des pas et la distance d’éveil des dormeurs. La posture rend moins visible, mais les tirs, les éclairs et une odeur forte peuvent trahir la position. La horde reste physique. En mode Infecté, la radio disparaît après la transformation. Le bord rouge et les pulsations indiquent le côté de la proie. Le clic gauche frappe, le clic droit appelle la horde.

## Ce que le moteur dessine

- Le récepteur est une scène 3D orthographique. Les textes et la carte utilisent les axes de la dalle projetée, à la résolution de l’écran, même si le moteur réduit la résolution du monde. Le support suit la vue et ne reçoit pas les collisions des murs.
- Un seul calcul des ordres dessert l’affichage classique et le récepteur. Les indications résumées privilégient l’action locale. Certaines annonces longues sont condensées sur petit écran. Le rapport du stand de tir, les sous-titres, les boutons tactiles, les films, les menus et le diagnostic restent des couches d’interface.
- Les gestes de fouille et de soin utilisent les bras de l’arme. Les contraintes portent sur les poignées, le chargeur et le brancard. La main en vue subjective simule le geste sur un panneau, sans verrouillage géométrique de chaque doigt à toutes les distances.
- Les mouvements de poignet, de coude et de buste mêlent les extraits FAIR 1 sous licence MIT et l’animation procédurale. Les clips sources sont `dab` et `wave_hello`. Leurs arcs servent de variations entre deux prises contraintes. Une séance de capture dédiée au rechargement et au portage reste à faire.
- `node scripts/extract-arm.mjs` reproduit `src/art/gesture.json` depuis une révision épinglée et vérifie les empreintes des fichiers. On peut fournir en argument un répertoire local contenant les deux BVH. Voir [la licence](../src/art/fair-motion.txt).

## Contrôles reproductibles

```sh
node --test tests/receiver.test.mjs tests/models-weapon-action.test.mjs tests/models-rescue.test.mjs
npm run build
npm run smoke -- --field
npm run smoke -- --halo
```

Le scénario navigateur choisit Tokyo, manipule le récepteur dans l’avion, quitte la rampe, change de posture, décroche, change deux fois de balise et ouvre les panneaux détaillés. Il observe les textes effectivement tracés par le navigateur.
