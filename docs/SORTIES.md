# Évacuations du port de Massilia

Dans la version 0.9, **C** et **A** offrent deux sorties supplémentaires en solo et en escouade de deux à quatre personnes. La carte et la minicarte indiquent les points de rendez-vous. La balise devient verte si les conditions de la mission et celles du transport sont réunies. La touche **Interagir** est **E** par défaut.

| Repère | Position dans le port (x, z) | Accès |
| --- | --- | --- |
| **F** · Fourgon ouest | −108, 66 | Piller le convoi abandonné. Cinq secondes sous alarme à moins de 3,2 m. Une interruption force à recommencer. Soins et valeurs sont à partager. |
| **C** · Convoi Est | 106, 78 | Longer la rocade sud vers l’est, jusqu’au grand portique. |
| **K** · Kit moteur | 42, −58 | Chercher la mallette orange sur le quai des conteneurs, près du bidon explosif. |
| **A** · Hydravion Cigale | 58, −76 | Depuis K, progresser de 24 m vers le nord-est, entre les piles de conteneurs. |

## C · Partir avec le convoi

Le détachement arrive par la route extérieure du port. Sur les trois porteurs à six roues, seul celui du milieu ouvre sa porte latérale. Le panneau affiche le temps restant avant son arrivée, puis avant son départ.

La première halte commence **12 secondes après l’atterrissage** et se termine à la 32e seconde. Le convoi revient toutes les 60 secondes de jeu au port. Il faut huit secondes pour embarquer. On peut donc lancer l’évacuation de la 12e à la 24e seconde incluse, puis de la 72e à la 84e, et ainsi de suite.

Rassemblez-vous dans le cercle, descendez de vos véhicules et utilisez **Interagir**. Dès qu’il devient impossible de finir à temps, le départ est annulé. Attendez la prochaine halte, cherchez un **H** ou préparez l’hydravion. Le temps passé dans le métro ou les Hautes-Terres suspend l’horloge du port.

## K puis A · Remettre l’hydravion en service

1. Prenez le kit avec **Interagir**, à moins de 2,7 m de la mallette. Un seul kit suffit à toute l’équipe. Le repère K disparaît de la carte.
2. Sur le quai A, utilisez **Interagir** pour lancer la réparation. Restez dans le cercle cinq secondes. Pendant ce temps, le bruit du moteur attire les infectés.
3. Si le mécanicien tombe, est déconnecté, quitte la zone, monte en voiture ou commence un portage, la réparation repart de zéro. Le groupe garde le kit et un autre membre peut prendre la relève.
4. Quand l’hélice tourne, utilisez de nouveau **Interagir**. L’appareil reste disponible pendant la partie, même si vous devez abandonner la première tentative.

## Défendre le départ

Chaque transport réserve **quatre places** aux survivants. L’escouade tient le cercle pendant **huit secondes consécutives**, à pied et en vue du centre, dans un rayon de 4,18 m. Un équipier sur l’épaule ou sur le brancard compte comme passager et comme sauvetage. L’équipe doit sortir de l’ambulance pour embarquer. Une place encore réservée à un équipier déconnecté exige son retour ou son départ définitif.

Un hostile actif à découvert à moins de 3,25 m du centre remet le compteur à zéro. Il en va de même si un membre sort du cercle. Si tout le monde s’éloigne, l’appel prend fin. L’embarquement fait du bruit et peut attirer deux nouveaux infectés selon les places disponibles dans la simulation. En siège, les renforts relèvent des groupes déjà mobilisés.

Les prérequis du mode restent en vigueur. Terminez la transmission, le siège, le quota de la horde ou le sauvetage du contact selon la mission. En survie sans fin, atteignez la quatrième vague au port. Les modes Royale, Guerre de factions et Infecté ferment ces issues. Une évacuation réussie passe par le bilan habituel de la partie et conserve le butin selon les règles du mode.

## Modèles et vérifications

Les modèles originaux du porteur **Calanques** et de l’hydravion **Cigale** proviennent de Blender. Le fichier `src/art/evac.glb` réunit les deux véhicules, la porte latérale, une roue réutilisée 18 fois et l’hélice. Les porteurs circulent, la porte coulisse, l’appareil flotte et le moteur démarre après la réparation. Le rendez-vous se joue dans le cercle du port. Les équipages assurent le transport hors carte et le jeu passe directement au bilan après les huit secondes. Ces véhicules de secours ne sont pas pilotables.

Depuis la racine du dépôt, cette commande régénère le modèle avec Blender 4.3.

```sh
blender -t 4 -b --factory-startup --python-exit-code 1 -P scripts/blender_evac.py
```

Ajoutez `-- --source` pour enregistrer également la scène `Massilia-Evacuation.blend` dans le dossier parent du dépôt et produire un rendu d’atelier.

- `src/evac-layout.mjs` indique les positions réservées. `src/evac-routes.mjs` gère les horaires et les actions au pas de 60 Hz. Le serveur décide de l’issue collective. Le rendu de `src/evac-art.mjs` utilise le même horaire.
- `node --test tests/evac-routes.test.mjs` vérifie les limites horaires au pas près, les interruptions, la capacité, les modes, les blessés, le relais d’hôte, les données du GLB et le bilan.
- Les deux parcours de défense isolent le trajet d’approche et activent les renforts au moment de l’appel. Sur la graine 113, le joueur simulé élimine deux infectés au fusil à chaque sortie et tient huit secondes. Ce test ne mesure pas la difficulté d’un raid complet.
- Les contrôles visuels dans Chromium utilisent le client WebGL et des instantanés de quatre équipiers au portique, à la mallette et au ponton.
