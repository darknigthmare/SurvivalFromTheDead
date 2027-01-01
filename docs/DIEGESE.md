# Instruments et gestes de terrain

## Première sortie

En entrant dans le cargo, repérez le récepteur fixé en bas à gauche. La flèche ambre indique le cap vers la rampe et la distance à vol d’oiseau. Si la flèche pointe vers le bas, faites demi-tour. Un obstacle entre vous et la destination peut imposer un détour. Au seuil, le bandeau change de couleur. Appuyez sur **Espace** pour sauter puis à nouveau pour ouvrir le parachute. L’altitude, la vitesse verticale et l’état de la voile se lisent sur le même écran.

| Situation | Geste | Conséquence |
| --- | --- | --- |
| Préparer un trajet | **I** ou la touche tactile Radio | Déplier le récepteur sans suspendre la partie. Les armes s’abaissent. |
| Choisir une fréquence | **E**, terminal ouvert | Parcourir les destinations disponibles. Une impulsion stéréo signale le côté. Au port, choisir une extraction. Sur Terre, choisir un poste. À Tokyo, arbitrer entre diesel et fusible. En équipe, suivre un allié. |
| Agir | **I** pour rabattre, puis **E** | Utiliser l’objet indiqué sur la ligne ambre. Tirer, viser ou recharger permet aussi de quitter la consultation. |
| Avancer à couvert | **L** ou flèche vers le bas sur écran tactile | Fléchir les jambes. Le tir, le laser et la caméra passent de 1,60 à 1,18 m. Appuyer à nouveau, courir ou sauter pour se relever. |
| Fouiller | Orienter le regard puis **E** | Lorsque les caisses se touchent, le regard et la distance déterminent laquelle s’ouvre. Une caisse isolée reste accessible de côté. |
| Soigner | **H** | En cas de soin, le personnage présente un pansement. Le tir reprend la priorité. Le geste accompagne le soin déjà appliqué. |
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
