# Appuis et discrétion à bord

## Lire les sons

Sur les [trois vols](VOL.md), **L** permet de s’accroupir ou de se relever. Avancez lentement au milieu de l’allée. Une montée en régime du moteur réduit la portée des pas. Chaque pas entendu augmente l’alerte, qui diminue entre deux bruits. L’alarme de routine peut être franchie en silence tant que tous les membres actifs restent accroupis et discrets. Un choc de bagage, une présence trop proche ou un tir peuvent provoquer un réveil anticipé. Le signal final réveille les occupants encore immobiles.

| Vol | Cycle du moteur | Portée d’un pas au calme puis au régime maximal | Portée du choc au calme | Signaux de routine | Dernier signal |
| --- | ---: | ---: | ---: | ---: | ---: |
| Cargo | 5,7 s | 6,70 puis 2,55 m | 10,40 m | 2,45 et 11 s | 14 s |
| ML 218 | 6,3 s | 4,70 puis 2,54 m | 8,10 m | 2,80 s | 8 s |
| Aster 07 | 4,9 s | 5,65 puis 2,60 m | 9,10 m | 2,80 s | 8 s |

Le test acoustique garde le récepteur à 3 m des pas. Il simule une vitesse de marche de 4 m/s et une course à 6 m/s. Le choc du bagage est isolé à 4 m après un basculement de 0,32 s. Chaque cellule compare deux départs du stimulus, d’abord au régime minimal puis au régime maximal. Le moteur poursuit son cycle pendant la mesure. Les temps correspondent au nombre de pas de simulation écoulés à 60 Hz jusqu’à la première réaction.

| Vol | Marche | Course | Bagage |
| --- | ---: | ---: | ---: |
| Cargo | 0,53 puis 1,05 s | 0,27 puis 0,52 s | 0,35 puis 0,35 s |
| ML 218 | 0,78 puis 1,57 s | 0,52 puis 0,52 s | 0,35 puis 0,35 s |
| Aster 07 | 0,53 puis 1,05 s | 0,27 puis 0,52 s | 0,35 puis 0,35 s |

Les portées sont des réglages de jeu. Aucun niveau sonore physique en décibels n’est simulé. Le serveur arbitre les réactions, conserve le déplacement résiduel vers le pas suivant et transmet l’instant des chutes pour animer les bagages après une reconnexion.

## Suivre la même personne

La graine choisit la position du premier cas parmi des sièges installés ou des points au sol. Le passage d’un voyageur blessé à l’état infecté conserve le même objet de simulation. Le client le retrouve par son identifiant lorsque sa liste change. Le modèle garde le gilet, le visage et les blessures. La coloration de la peau et du regard évolue avec le redressement. Au début, le squelette mêle la pose du voyageur et celle de l’infecté, avec compensation des 72,4 cm de hauteur du brancard.

Le contrôle compare la tête, les deux poignets et les deux chevilles avant et juste après le changement d’état, à temps de simulation égal. La tolérance est de 1 mm sur les deux vols. La vérification visuelle suit un voyageur du ML 218 sous deux angles simultanés pendant 4,7 s. La scène de contrôle utilise la cabine et le personnage du jeu avec une transformation et une blessure mortelle déclenchées par script.

## Contrôler les appuis

Le rythme dépend du chemin parcouru par le personnage affiché. Au contact, la cheville conserve sa cible dans le repère du monde. Le bassin descend selon la portée disponible des deux jambes. Au retour, le pied se dégage avant de retrouver sa cible suivante. L’escalier utilise la face supérieure de chaque marche. La rampe suit le vérin du cargo. Une portière est accrochée par un rayon sur le maillage du véhicule. L’ancrage local suit la carrosserie tant que le bras peut atteindre la prise. La poignée de la porte 2 de l’avion tourne puis descend avec le panneau.

- La poursuite d’un marcheur en soute dure sept secondes à 30, 60 et 120 Hz. Le test exige au moins dix prises d’appui et compare chaque cheville à la première position de sa phase de charge. La dérive horizontale doit rester sous 1 mm.
- En escouade, la position affichée et la pose sont calculées ensemble. Le contrôle fait progresser un marcheur à 1,6 m/s en recevant dix messages par seconde pour un affichage à 60 Hz. À 5, 14 et 25 m, sur les deux profils et deux terrains, la cheville en charge reste sous le millimètre de dérive pendant les deux secondes de chaque essai. La position et le squelette des silhouettes lointaines à cadence réduite sont maintenant actualisés sur la même image. Le contrôle exécute la mise à jour 3D du client, sans dessiner les pixels.
- La rampe bouge pendant onze secondes. Le test compare la hauteur des semelles au panneau articulé. Il vérifie aussi la hauteur de toutes les marches et parcourt les dix-huit premières marches de Bellevue dans les deux sens.
- La voiture tourne et avance à 30, 60 et 120 Hz. Une fois la prise établie, le poignet doit rester à moins de 1 mm du même point dans le repère de la carrosserie. Devant la porte de l’avion à portée de bras, le contrôle compare le poignet du joueur à la poignée elle-même sur les versions gauche et droite, avec la même tolérance.

Le seuil de 1 mm concerne les positions des os aux instants testés. Les doigts et les semelles souples ne sont pas simulés individuellement. Les sauts, chutes, corps portés et membres arrachés gardent leurs propres poses. Les silhouettes éloignées en foule dense peuvent utiliser une représentation simplifiée.

```sh
node --test tests/cabin-silence.test.mjs tests/models-contacts.test.mjs tests/cabin-wake.test.mjs tests/flight-view.test.mjs
```
