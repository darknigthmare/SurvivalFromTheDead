# École d’esquive du refuge

Depuis le menu **Refuge**, choisissez **École d’esquive**. Pendant une visite solo, la même séance est accessible depuis la pause ou au poste marqué **Esquive**, sur la caisse à droite de l’allée centrale. Les séances se déroulent au refuge, en dehors de la veille de nuit et des préparatifs en équipe.

## Apprendre le geste

- **Une famille** donne cinq essais contre le même adversaire. Un cône projeté au sol indique sa portée. L’arc devient orange lorsqu’il arme son coup. Sur grand écran, la vue de dessus permet de repérer une sortie sur le côté.
- **Entraînement libre** enchaîne les huit familles en boucle avec les repères visuels. Utilisez la touche d’interaction pour terminer la séance à tout instant.
- **Épreuve** fait passer les huit familles une fois chacune. Le cône et la jauge de préparation disparaissent. Observez les épaules et écoutez le grognement avant de bouger.

Attendez l’attaque avant de sortir de sa trajectoire. L’infecté peut vous suivre pendant l’approche. Dès qu’il arme son coup, sa direction reste fixe. Un pas de côté peut suffire contre le Nocturne. La Brute balaie un angle large et le recul offre plus de marge. Un saut n’évite l’attaque que si les pieds dépassent 80 cm au moment du contact.

| Famille | Préparation | Portée depuis le centre | Récupération |
| --- | ---: | ---: | ---: |
| Rôdeur | 460 ms | 1,50 m | 720 ms |
| Coureur | 260 ms | 1,57 m | 670 ms |
| Brute | 710 ms | 1,94 m | 1 040 ms |
| Blindé | 540 ms | 1,60 m | 880 ms |
| Dormeur | 330 ms | 1,48 m | 590 ms |
| Hurleur | 430 ms | 1,41 m | 670 ms |
| Grimpeur | 370 ms | 1,55 m | 760 ms |
| Nocturne | 300 ms | 1,66 m | 910 ms |

Les frappes utilisent les angles, la portée, la préparation et le verrouillage de direction du combat en mission. L’école isole la frappe au contact en terrain libre. Le Dormeur est déjà réveillé. Les appels de horde, l’escalade, les obstacles et les dégâts sont désactivés.

## Comprendre le bilan

Chaque essai terminé compte une fois. Le résultat indique si le coup aurait touché et, selon le geste, la distance à la limite du coup, le saut ou la sortie du cône. Le délai de mouvement mesure le temps simulé entre la préparation et le premier déplacement supérieur à deux centimètres ou le premier instant en l’air. Une touche déjà maintenue peut donner un délai d’un seul pas de simulation.

Chaque famille conserve localement le nombre d’essais, les esquives réussies et la meilleure série d’esquives consécutives dans une séance. Interrompre avant le contact laisse l’essai en cours hors du bilan. Le bilan permet de rejouer, de choisir une autre séance ou de revenir au stand. Le profil de mission, la santé, le lot, les munitions et les résultats du stand restent intacts.

## Vérification

`node --test tests/dodge.test.mjs` reproduit les huit contacts, le retrait, le décalage, le saut, la répétition libre, les interruptions, la reprise du stand et la lecture des records après sauvegarde. Ces commandes simulées vérifient les règles à 60 Hz. Elles ne mesurent pas la difficulté pour un joueur humain.
