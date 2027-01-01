# Atelier d’armes de Massilia 0.9

Dans **Armurerie → Personnaliser**, choisissez le FA-47, le Vesper 9 ou le Bastion 12. Sélectionnez une pièce pour l’équiper et voir ses effets dans le tableau. La dernière arme sélectionnée devient l’arme de départ. Le profil garde un réglage distinct pour chacune. **Série** ne réinitialise que celle à l’écran.

Faites glisser le modèle avec la souris ou le doigt. Les flèches du clavier permettent la rotation lorsque le modèle a le focus. Les touches + et − à l’écran règlent le grossissement de l’aperçu. **Recentrer** ou la touche Début rétablit le cadrage. L’aperçu est calculé localement à la demande. Les boutons et les valeurs restent disponibles si le contexte WebGL est indisponible.

## Choisir pour une mission

| Configuration | Optique | Bouche | Alimentation | Crosse | Finition | Exemple |
| --- | --- | --- | --- | --- | --- | --- |
| Infiltration | Anneau | Silencieux | Série | Légère | Pinède | Traverser une rue en limitant le nombre d’infectés alertés |
| Défense | Prisme | Frein | Étendue | Appui | Schiste | Tenir un couloir malgré un rechargement plus long |
| Assaut | Anneau | Série | Courte | Légère | Glacier | Enchaîner des déplacements courts et des visées rapides |

Les cinq emplacements donnent 3 × 3 × 3 × 3 × 4 = 324 configurations par arme, dont 81 combinaisons mécaniques. La finition est cosmétique. Toutes les pièces sont disponibles immédiatement.

## Valeurs de départ

| Arme | Dégâts par projectile | Coups/min | Alimentation courte / série / étendue | Temps de série | Portée série / silencieux | Dotation classique |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| FA-47 | 37 | 600 | 22 / 30 / 42 | 1,80 s | 95 / 79 m | 150 |
| Vesper 9 | 25 | 900 | 30 / 40 / 54 | 1,45 s | 54 / 45 m | 200 |
| Bastion 12 | 22 × 8 | 90 | 6 / 8 / 10 | 2,30 s | 33 / 27 m | 40 |

Une alimentation étendue déplace des munitions depuis la réserve. Le mode Hardcore commence avec deux chargeurs de série au total. Départ à zéro conserve les accessoires mais retire toutes les munitions. Les provisions du refuge sont comptées séparément. Le stand du refuge prête toujours son FA-47 de série. Au départ du groupe, chacun retrouve ses accessoires sur l’arme choisie au refuge.

### Effets combinés

- Le prisme multiplie le grossissement en visée par 1,76 et la vitesse d’acquisition par 0,74. L’anneau applique respectivement 0,84 et 1,26. Le réticule conserve le même axe. Le zoom modifie le champ de vision de la caméra.
- L’alimentation courte multiplie le temps de rechargement par 0,75 et la vitesse de visée par 1,08. L’étendue applique 1,28 et 0,87. Une blessure au bras peut encore allonger ce temps.
- Le silencieux réduit à 47 % le rayon d’alerte et à 17 % l’intensité de l’éclair. Le signal dure 2,4 s au lieu de 6. La portée du tir est réduite de 17 % puis arrondie au mètre. Le recul visuel augmente de 3 % et la dispersion du Bastion de 5 %.
- Le frein multiplie le recul visuel par 0,69, la dispersion du Bastion par 0,91 et le rayon d’alerte par 1,18. Le signal dure 8 s.
- La crosse d’appui multiplie le recul visuel par 0,78, la dispersion par 0,83, la vitesse de visée par 0,89 et le coût de fatigue en course par 1,10. La légère applique respectivement 1,22, 1,15, 1,11 et 0,94.

Les coefficients se multiplient. Le recul anime la vue de l’arme. La dispersion dévie les sept plombs périphériques du Bastion. Les dégâts de base et la cadence restent identiques. Les 52 m de référence de l’atelier correspondent à l’audition ordinaire par temps sec. Les dormeurs, les patrouilles, les groupes du siège et le front ont leurs propres seuils. Une cible peut aussi repérer un joueur par la vue ou à l’odeur.

## Modèles et validation

L’atelier et le rendu FPS assemblent le même corps, les mêmes pièces et la même finition. Le prisme dispose d’une bonnette, de deux colliers, d’une tourelle, de graduations et d’une lentille. La troisième personne accroche l’ensemble au squelette proche, avec un chargeur mobile et une culasse ou une pompe. À partir du niveau de détail éloigné, la silhouette générique intégrée au corps prend le relais. Les tirs continuent d’utiliser les règles de la simulation.

Le profil et le message d’entrée transmettent uniquement cinq chiffres par arme, dans l’ordre optique, bouche, alimentation, crosse, finition. Dans `src/armory.mjs`, `readMods` ignore les codes invalides et les valeurs de série. `tuned` recalcule les statistiques à partir du catalogue partagé entre client et serveur. `fitMods` répartit les cartouches existantes. Les anciens profils gardent le modèle de série.

```sh
node --test tests/armory.test.mjs tests/models*.test.mjs tests/team-hub.test.mjs
```
