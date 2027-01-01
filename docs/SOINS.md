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

## Vérification

```sh
node --test tests/treatment.test.mjs tests/medical-hazards.test.mjs tests/ambulance.test.mjs
node scripts/manhattan-smoke.mjs
```

Le test WebGL utilise deux impacts opposés dans le dispensaire. Il contrôle le choix proposé, le bras effectivement comprimé et l’affichage du pourcentage. Définissez `SHOT_DIR` sur un répertoire existant pour conserver les vues.
