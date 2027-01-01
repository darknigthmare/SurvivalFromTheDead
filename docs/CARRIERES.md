# Journal de service

Dans **Refuge → Carrières, quartiers et insignes**, consultez les étapes du vol fantôme et choisissez un spécialiste. Un recrutement se fait dans l’atelier du refuge une fois le poste associé alimenté. Une seule personne est de garde à la fois.

## Gagner des points

Un retour en vie par victoire ou extraction donne un point au spécialiste de garde. Son objectif personnel donne un second point pendant la même mission. Le rang maximal est 6. Les avantages s’ajoutent aux effets du bâtiment et du recrutement. Les parties en escouade, Survie extrême, Infecté et Ground Zero ne donnent ni points de carrière ni avantages de garde. Les nombres sauvegardés sont vérifiés à chaque ouverture du profil.

| Garde | Objectif personnel | Au rang 2 | Au rang 6 |
| --- | --- | --- | --- |
| Aïcha | Traiter une blessure, visiter Saint-Roch ou sauver un patient | Un antidote | Un soin supplémentaire |
| Yanis | Conduire au moins 100 m | Deux pièces | Deux pleins et deux réparations gratuits au total |
| Lina | Rapporter 120 crédits de butin ou visiter le marché | Une ration | Un chargeur de plus dans la réserve |

## Ravitaillement

Visitez l’hôpital, le commissariat, le marché et le métro du Fort. Le quartier doit être reconnu avant que vous quittiez la partie en vie. Deux sorties réussies par quartier débloquent une caisse permanente au sol, à proximité de la réserve ordinaire. Le plan du port indique les dépôts actifs. Les caisses se renouvellent au déploiement. Revenir trois fois dans le même secteur au cours d’une partie n’apporte qu’un seul point de ravitaillement.

## Le vol fantôme

1. **White Death** en solo ou en équipe. Ramenez Noor et le registre de l’observatoire.
2. **Last Republic** en solo ou en équipe. Faites une double copie O et E puis quittez Paris par B ou N.
3. **Terre 1:1 → Monaco**. Rapportez les archives C, activez au moins un autre poste et partez par X.

L’ordre importe. La mort et l’abandon ne valident aucun chapitre. Une archive déjà sauvée reste consultable après une défaite. Le journal réunit neuf insignes calculés à partir des résultats du profil. Les primes se récupèrent séparément dans **Contrats**. Le profil de campagne est local au navigateur. Les soldes du marché et les casiers d’escouade restent liés au serveur.

## Contrôle

`node --test tests/careers.test.mjs` vérifie la migration d’une sauvegarde, les personnes non recrutées, les compteurs hors limites, les effets des rangs, le deuxième dépôt, les modes exclus, les échecs et les trois archives dans l’ordre.
