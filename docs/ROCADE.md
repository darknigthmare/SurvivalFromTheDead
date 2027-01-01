# Massilia · Rallumer le Dépôt Sud

Dans Survie classique, ouvrez la carte avec **M**. La nouvelle chaussée suit les ateliers au-delà de l’hôpital, la zone de fret à l’est et les Arnavaux au sud. La route est praticable à pied et en véhicule. Les indications du terminal défilent avec **I** puis **E**. Une pression longue sur **O** fait entendre la direction de la balise sélectionnée.

| Repère | Accès | Réserve |
| --- | --- | --- |
| O · Ateliers de la Madrague | Passer à l’ouest de l’hôpital, longer les immeubles et entrer dans la cour | Soins |
| E · Forme de radoub | Suivre les portiques à l’est et passer entre les conteneurs | Munitions |
| S · Faisceau des Arnavaux | Dépasser le métro par le sud puis suivre le mur des ateliers | Matériel |

Approchez à pied du coffret entre les deux mâts et pressez **E**. La réserve apparaît à côté du coffret. Le démarrage attire les infectés pendant cinq secondes. Le bruit donne une raison de quitter la cour par l’autre passage. Un deuxième poste, au choix, alimente l’aire du Dépôt Sud. Sa balise rejoint la liste des sorties disponibles. Le troisième poste reste utilisable pour sa réserve.

La condition de victoire habituelle s’applique toujours. Terminez par exemple la transmission en mode Signal avant de pouvoir partir. Les postes restent éteints dans les Douanes, les modes compétitifs, Infecté et les Factions. En expédition classique, l’alimentation est commune à l’escouade.

## Essai à partir du centre

Les coordonnées des trois coffrets sont O (−135, 17), E (135, 17) et S (−58, 135). Le dépôt se trouve en (0, 179). La route centrale reste utilisable. On peut courir vers le Quai Nord en une trentaine de mètres ou franchir le périphérique et s’équiper en chemin.

Le test de mouvement du centre à O, S et au dépôt a couvert 423 m en 72,02 s sur la graine 543. La marche et la course utilisent les commandes de déplacement. Le test isole le trajet du combat et du temps de lecture. L’appel et l’extraction utilisent ensuite la simulation complète. Les entrées des cours sont vérifiées dans les deux sens et les axes routiers avec un rayon de 1,37 m. La route, les balises, la collision des rues et la descente HALO emploient la nouvelle emprise.

L’ancienne emprise terrestre mesurait 220 × 190 m. La nouvelle mesure 400 × 280 m entre les clôtures et le quai, soit 112 000 m² bruts contre 41 800. Le rapport de 2,68 concerne le rectangle, bâtiments compris. Les trois cours sont accessibles. Les nouveaux immeubles en bordure restent des façades.

## Contrôle de l’échelle

Les mesures incluent les éléments de décor saillants. La carrosserie reste alignée sur sa collision. Les rétroviseurs, plots et poignées peuvent dépasser du volume destiné au déplacement.

| Objet | Dimensions du rendu en mètres |
| --- | --- |
| Palette européenne | 1,200 × 0,800 × 0,144 par unité, huit unités par pile |
| Barrière en béton | 3,500 × 0,785 × 1,091, réflecteurs compris |
| Voiture et break | 4,501 × 2,076, hauteurs de 1,475 à 1,580 |
| Épave brûlée | 4,501 × 2,076 × 1,655 |
| Coffret et balises | 1,140 × 0,701, sommet des mâts à 4,305 |

Les [armes](ARMES.md), les [baies de cabine](AC130.md) et les [brancards](VOL.md) ont leurs propres contrôles. Les valeurs sont des mesures des modèles du jeu.

```sh
node --test tests/port-outer.test.mjs tests/regional-alerts.test.mjs tests/cockpit.test.mjs tests/weapon-scale.test.mjs
npm run routes
```
