# Soins sous pression

## Gestes en jeu

Après un impact, le terminal signale le côté touché. Arrêtez-vous à couvert puis utilisez **Soin** (H par défaut). Le terminal indique le geste et son pourcentage. Le bouton tactile de soin lance et interrompt le même geste.

| Blessure | Durée | Avec le rôle ou le lot de secouriste |
| --- | ---: | ---: |
| Hémorragie seule | 1,8 s | 1,35 s |
| Bras blessé | 2,4 s | 1,8 s |
| Fracture | 3,2 s | 2,4 s |

- **Si les deux bras sont blessés**, le jeu propose d’abord le bras qui saigne ou le dernier atteint. Utilisez **Recharger** (R) pendant le pansement pour choisir l’autre bras. La progression repart de zéro et le chargeur ne bouge pas. Vous pouvez sauver le bras gauche et garder le droit blessé ou faire le choix inverse. Le temps de rechargement reste allongé tant qu’un bras est blessé.
- **Pour interrompre le geste**, appuyez à nouveau sur H ou déplacez-vous. Tirer, viser, prendre un coup, se pencher ou commencer un relevage arrête aussi le geste. Vous conservez le soin. Le saignement peut toujours vous mettre à terre.
- **À la fin du geste**, une seule trousse est retirée, d’abord dans l’équipement personnel, puis dans le sac. Le soin restaure jusqu’à 55 points de santé et réduit la contamination. Une fracture concomitante ou le bras opposé peut nécessiter un second geste. Si la blessure cesse naturellement avant la fin, le pansement s’arrête sans débit.
- **Les soins rapides** restaurent immédiatement la santé et réduisent la contamination en l’absence de blessure au bras, d’hémorragie ou de fracture. L’ambulance équipée assure un soin complet sur sa propre réserve.

En escouade, l’hôte calcule le côté et la durée. L’instantané restitue le bras choisi et la progression. Une coupure suspend le geste pendant que le personnage reste exposé. Après chargement d’un point de reprise, le compteur continue depuis la dernière progression enregistrée. Un personnage à terre ne termine jamais son ancien pansement après avoir été relevé.

## Comprimer le bras d’un partenaire

Après l’atterrissage, approchez-vous à pied d’un allié blessé au bras, encore debout. Placez-vous au même étage, à **2 m maximum**, sans cloison entre vous. Regardez la personne et restez tous deux immobiles. Votre terminal indique le numéro du partenaire disponible. Sur écran tactile, la croix apparaît à portée.

- Appuyez une fois sur **N** pour commencer. Les deux joueurs voient le même côté et le même pourcentage. Le geste prend 2,4 secondes ou 1,8 seconde avec le lot de secouriste. Le soignant peut appuyer sur **R** si les deux bras sont touchés. Changer de bras remet la progression à zéro.
- Le patient comme le soignant peut arrêter avec **N**. Marcher, viser, prendre un coup ou détourner le regard du soignant interrompt le geste. Après une interruption volontaire, recommencez depuis le début. **H** reste réservé à votre propre soin. Pour un allié déjà à terre, utilisez **E** pour le relever ou **K** pour le porter.
- Une perte de connexion suspend le geste. Les deux personnages restent exposés et le saignement continue. Au retour, le soin reprend si les conditions tiennent toujours. Si le soignant est déconnecté et sa place encore réservée, un autre équipier ayant une trousse peut le remplacer avec **N**. La progression et le côté restent acquis.
- La trousse du dernier soignant est dépensée à la fin, d’abord dans son équipement puis dans son sac. La personne soignée récupère jusqu’à 55 points de santé. La plaie du côté choisi se referme et la contamination baisse. Une fracture ou l’autre bras reste à traiter séparément.

L’hôte sélectionne la personne la plus proche dans la direction du regard et contrôle le geste à chaque pas de simulation. Une seule personne peut intervenir à la fois sur un blessé. En cas de demande simultanée, l’arrêt demandé par le patient a priorité sur une relève. Pendant une trêve, le soin reste réservé aux alliés.

## Vérification

```sh
node --test tests/team-aid.test.mjs tests/treatment.test.mjs tests/medical-hazards.test.mjs tests/ambulance.test.mjs
node scripts/manhattan-smoke.mjs
```

Le test à trois clients WebSocket coupe la connexion du soignant pendant une compression et vérifie la reprise sur la même place et le débit unique. D’autres cas couvrent le changement de bras, l’arrêt au dernier instant, une relève par un secouriste et le chargement du geste depuis le fichier de reprise.

Le test WebGL utilise deux impacts opposés dans le dispensaire. Il contrôle le choix proposé, le bras effectivement comprimé et l’affichage du pourcentage. Après interruption du pansement personnel, une vue supplémentaire vérifie les commandes du soin apporté à J2, au clavier et sur le terminal tactile. Définissez `SHOT_DIR` sur un répertoire existant pour conserver les vues.
