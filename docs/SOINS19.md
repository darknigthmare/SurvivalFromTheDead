# Soins et transferts d’Aster 07 · 0.19

## Essayer les gestes

Dans une sortie, activez les animations et passez en vue subjective. Les touches ci-dessous sont celles du profil par défaut. Les consignes de soins apparaissent aussi sur la radio. La page du sac indique le stock d’antalgiques.

| Situation | Commande | Geste et résultat |
| --- | --- | --- |
| Perte de PV ou infection sans traumatisme | H | La main retire le film et pose un pansement. Une trousse restaure jusqu’à 55 PV et réduit l’infection. |
| Hémorragie ou bras touché | H | La bobine dépose une bande continue autour de la manche. Compression en 1,8 s, soin du bras en 2,4 s. R change de côté si les deux bras sont atteints et reprend le geste au début. |
| Fracture | H | Les mains présentent une attelle à deux sangles. Le geste de 3,2 s rend la course possible. |
| Index luxé | H | Une atteinte distale ou un second impact rapproché du même côté peut luxer l’index. Le gant change de forme, la seconde main stabilise le doigt, puis la fixation apparaît. Durée de 1,72 s, sans trousse ni gain de PV. La compression d’une hémorragie reste prioritaire. |
| Douleur | 4 | Sortir un comprimé de la plaquette et le porter à la bouche prend 1,42 s. La prise restaure jusqu’à 15 PV et atténue le tremblement et la pénalité de rechargement pendant 20 s. La blessure demeure. |
| NEX-13 | J | La seringue graduée approche le bras, le piston descend puis la main la retire. Une dose ou une trousse et deux pièces éliminent l’infection et procurent 45 s d’immunité. |
| Bras d’un coéquipier | N | Le soignant voit l’avant-bras du blessé arriver du côté opposé. Les deux clients suivent le même compteur. |

Une dose d’antalgique accompagne la sortie standard. Le mode Zéro commence sans comprimé. Récupérez un comprimé et une dose de NEX-13 avec les crédits d’une caisse médicale. La prise ne se cumule pas durant le soulagement.

Pour les gestes chronométrés, un déplacement, un impact ou un tir interrompt le soin avant consommation. Appuyer à nouveau sur H permet aussi de l’arrêter. Les infirmiers réduisent leur durée de 25 %. Le pansement simple et l’antidote conservent leur application immédiate. Interrompre leur animation ne rembourse rien. Les soins complets de l’ambulance restent disponibles.

Les gestes sont procéduraux. Le détail des instruments et du gant apparaît en première personne. Les autres joueurs voient la posture et les mains de leur équipier. L’attelle se prépare devant soi, sans simulation d’une pose sur le tibia. Le rendu peut présenter des contacts imparfaits entre les gants et les instruments. Désactiver les animations conserve les effets et la durée des soins.

## Du brancard au comptoir

1. Choisissez Aster 07 et le port. Détachez deux patients avec E avant de sauter et laissez-les atteindre la sortie de l’avion. La tour conserve les deux premiers bracelets sortis. Les autres évacuations gardent leur prime de vol.
2. Repérez les deux SOS sur la carte. En solo, E engage l’escorte à pied. En escouade, K permet le portage sur l’épaule et un second volontaire peut aider avec le brancard. Pour transporter les deux en même temps à deux joueurs, commencez près de deux patients différents.
3. À l’arrière d’une ambulance arrêtée, utilisez K pour charger ou décharger. Chaque véhicule accepte un patient et consomme un soin au chargement. Si une ambulance est détruite, seul son occupant est déposé.
4. Au ponton, embarquez avec les deux porteurs ou les deux escortés proches. Le pont avant accueille les deux brancards. Le débarquement retrouve chaque équipe par bracelet, même après relève. Si les porteurs sont indisponibles, reprenez le patient à quai.
5. Tenez le hall de Saint-Roch pendant cinq secondes par patient. Les compteurs et les admissions sont indépendants. Une admission rapporte 95 CR et un soin. Une sortie avec au moins une admission prépare aussi un soin pour la prochaine sortie solo standard.
6. Ouvrez la réserve du refuge ou approchez le comptoir sous la croix de l’infirmerie. Les fiches du dernier groupe admis indiquent le bracelet, le lit, la blessure et le contenu du sac scellé. Les effets personnels sont des éléments du dossier, sans ajout au butin du joueur.

Ces dossiers utilisent les quatre identités écrites pour le vol. Les données relues depuis le profil sont vérifiées par identifiant et numéro de lit. Le registre ne conserve que le dernier groupe admis. Le bilan cumulé conserve les admissions et transferts interrompus.

## Vérification

Les tests simulent les interruptions, la relève et les gestes. Le scénario d’Aster déplace les porteurs aux étapes clés, intervertit leurs rôles et les places des deux brancards en mer, recharge le relais et vérifie l’unicité des primes et des dossiers. La vérification WebGL fixe la progression des poses dans le refuge et produit huit images, dont les deux fiches du comptoir.

```sh
node --test tests/medical19.test.mjs tests/aster19.test.mjs tests/team-aster.test.mjs tests/crossing-medic.test.mjs
SHOT_DIR=/tmp/soins19 node scripts/healing-smoke.mjs --software
```

Voir aussi [la traversée](TRAVERSEE.md) et [les coursiers de Manhattan](COURSIERS19.md).
