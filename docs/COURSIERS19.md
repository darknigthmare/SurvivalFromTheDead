# Les coursiers de Manhattan · 0.19

Dans l’opération Manhattan en escouade, les trois binômes suivent les allées des commerces traversants du quartier. Chacun dessert un poste.

| Pli | Binôme | Réserve | Remise |
| --- | --- | --- | --- |
| A | June et Isaac | Produits médicaux | Dispensaire, au sérum |
| B | Dev et Nadia | Munitions | Immeuble, aux indicatifs |
| C | Carmen et Milo | Fournitures | Station, à la commande électrique |

Sur la carte, cherchez R. Observez les deux portes de la même boutique. Les coursiers entrent depuis les rues opposées, se rejoignent dans la réserve, se passent la pochette et repartent vers leurs sorties. Le voyant et la pochette permettent de repérer le porteur. Approchez à moins de 2,48 m et appuyez sur E en vue directe.

Le serveur attribue le pli au premier joueur qui le retire. Le binôme continue à marcher. La pochette disparaît des deux sacs. Si le détenteur tombe, quitte la partie ou se déconnecte, le coéquipier valide le plus proche reprend le pli par radio. Le premier porteur ne récupère pas d’exemplaire à sa reconnexion.

Rejoignez le bâtiment indiqué. Après activation de l’objectif, le détenteur doit se trouver à moins de 2,22 m du poste, sans obstacle. La remise est automatique, y compris si un autre équipier a activé le poste ou si l’équipe l’avait déjà sécurisé. Les 35 CR sont répartis une seule fois entre les membres encore dans la partie. Les plis restent facultatifs.

Le serveur garde l’état du pli et le numéro du détenteur dans le registre de la mission. Les trajets des binômes sont suspendus lorsque toute l’escouade est à l’intérieur d’un bâtiment de mission. La relève retrouve le même pli, son état de remise et les positions des deux coursiers. Cette version vise les trois réserves de Manhattan. Les contrats du globe en solo conservent leurs règles propres.

## Vérification

```sh
node --test tests/manhattan-couriers.test.mjs tests/manhattan.test.mjs tests/manhattan-journal.test.mjs
```

Les scénarios suivent les binômes à 60 Hz en vérifiant les collisions et la position de chaque échange dans la réserve. Pour A, B et C, quatre équipiers essaient simultanément de retirer le pli. Le porteur perd sa connexion. Après relève, le test active le poste à distance du nouveau détenteur, le fait approcher puis recharge une deuxième fois le relais pour vérifier que la prime demeure unique.
