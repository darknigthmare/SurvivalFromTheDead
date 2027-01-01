# Vol 07 · Le deuxième pilote

## Retrouver la bande

Terminez les trois dossiers du journal dans l’ordre. Évacuez Noor des Alpes, enregistrez les deux fréquences de Paris et rapportez C depuis Monaco. Une sauvegarde antérieure avec ces trois archives reprend directement à la suite.

1. En Survie classique solo, descendez au métro du Fort, à l’ouest du port. Sur M2, le magnétophone **P** repose sur une armoire à 7,5 m à l’est de l’ascenseur. Une pression sur l’action lance la lecture. Restez à portée pendant 1,55 s. Les bobines tournent et la diode clignote.
2. Écoutez le témoignage écrit de Samia. Si le réseau est hors tension, réarmez les pompes au milieu du quai. Les deux itinéraires de service à gauche et à droite du poste rejoignent Joliette-Basse. Le générateur auxiliaire convient aussi.
3. Au fond de Joliette-Basse, choisissez entre les deux appareils signalés par des lettres. Lancez l’action et restez près du meuble pendant 2,1 s. S’éloigner interrompt la tâche. Une fois la transmission ou la mise sous scellé achevée, l’autre choix attendra une nouvelle sortie.
4. Rentrez vivant, par exemple avec la rame de Saint-Roch. L’enquête ne retire aucune condition de sortie du mode joué.

## Retrouver le témoignage au refuge

| Action | Réponse | Objet exposé |
| --- | --- | --- |
| **R** à l’ouest, transmettre le nom | Noor reprend contact avec le groupe. La transmission attire les infectés pendant six secondes. | Un poste VHF sur la fréquence de détresse. |
| **S** à l’est, garder le nom confidentiel | Lina transmet uniquement les coordonnées à la clinique. | Le registre dans sa mallette plombée. |

Dans la visite du refuge, approchez la caisse sur la gauche en regardant le stand pour consulter le journal. Le dernier choix réussi détermine l’objet exposé. Les deux réponses peuvent rester au journal, une seule fois chacune. Un échec ne remplace jamais le dernier objet rapporté. Cette histoire est individuelle et les répliques sont sous-titrées sans voix enregistrée.

## Contrôle reproductible

`node --test tests/pilot.test.mjs tests/metro*.test.mjs tests/careers.test.mjs`

Le test dépose le joueur à l’entrée du Fort, retire les infectés pour isoler le parcours, emprunte chaque liaison à pied avec les commandes de jeu et termine par le train. Sur la graine 1151, les deux parcours ont pris 49 secondes chacun, attente de la rame comprise. La relecture du profil entre les deux sorties et l’interaction avec la caisse du refuge sont contrôlées. Le temps en combat dépend de la partie.
