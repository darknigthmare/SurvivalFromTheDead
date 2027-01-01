# SEC-13 · Les deux places du convoi

Après une [évacuation sur la rocade](SECOURS17.md), ouvrez le refuge. Le manifeste SEC-13 indique la route suivie, le nom de chaque personne arrivée et l’état de son matériel. Pour qu’une place compte, le civil doit être vivant à bord au terme du sauvetage et votre sortie doit se conclure par une extraction.

Choisissez **Explorer le refuge**. Les caisses se trouvent devant les casiers, à gauche pour Inès et à droite pour Malik en entrant. Approchez à moins de 1,86 m et regardez le personnage pour lui parler avec **E** ou **Utiliser**. Chacun se tourne vers vous, garde ses blessures visibles et évoque le sort de l’autre. La caisse se vide quand vous acceptez l’offre.

| Arrivées | Service à réserver | Utilisation en Survie classique solo |
| --- | --- | --- |
| Aucune | Le manifeste indique que personne n’est rentré. | La prochaine tentative reste accessible. |
| Inès | Un bidon de secours | Au volant et à l’arrêt, **F** fournit jusqu’à 60 unités de carburant. |
| Malik | Deux gourdes d’eau potable | Gardez 2 kg disponibles dans le sac. Buvez ou partagez l’eau avec un civil paniqué. |
| Inès et Malik | Chaque offre se réserve séparément. | Vous pouvez emporter les deux au même départ. |

## De la réservation au départ

Le profil conserve la réservation si vous quittez le jeu. Le premier départ validé en Survie classique solo marque les fournitures acceptées comme remises. Si les deux gourdes ne tiennent pas dans le sac, Malik les conserve toutes les deux pour une prochaine sortie. Le bidon reste utilisable pendant la sortie en cours. Un réservoir plein ou une pompe **P** en service à portée laisse le bidon intact. Hors de la pompe, celui-ci passe avant les réserves du garage ou les pièces.

Un nouveau bilan SEC-13 remplace le manifeste et les réservations précédentes. Les offres proviennent de la dernière évacuation, y compris si vous l’avez effectuée en escouade. Elles restent personnelles, sans équipement ajouté aux opérations en réseau, aux défis ou à la garde. Les personnages reviennent pendant la visite libre du refuge.

## Contrôles reproductibles

```sh
node --test tests/refuge-return.test.mjs tests/dispatch.test.mjs tests/watch-accounts.test.mjs tests/field.test.mjs
```

Les tests couvrent les quatre manifestes par les deux routes, le dialogue à proximité, le geste vers la caisse, le rechargement du profil, le sac plein et le ravitaillement réel d’un véhicule. Ils vérifient aussi la restauration de deux équipiers pendant le trajet et pendant la défense finale, avec une place sauvée ou les deux. La reprise utilise les instantanés de l’escouade en local. Pour les essais de relève entre hôtes distants, voir [le protocole de transfert](HEBERGEMENT-PAIRE.md).
