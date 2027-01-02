# Massilia 0.20 — conception validée

**Pourquoi.** Le jeu a beaucoup de contenu. Il manque de rythme, l'extraction immédiate coûte trop peu et le décor paraît polygonal. Accord donné dans la conversation du 2 janvier 2027, avec la demande ajoutée « augmente les graphismes car c'est encore trop polygonaux ».

## Objectifs

1. **Horde qui réagit** en Survie classique solo. Montée, pic, accalmie. Bruit, blessures, munitions et butin porté comptent.
2. **Port à trois pistes.** Le Quai Nord reste rapide, exposé et peu payant. Trois pistes plus longues paient mieux, avec repères visibles, abris et repli.
3. **Dilemme du départ.** Le récepteur donne la valeur du sac et le niveau de menace.
4. **Bible restructurée.** Piliers vérifiables, boucle, tension, règles de niveau, économie, limites. L'historique part ailleurs.
5. **Technique.** Parties simulées en série, modules de prototype isolés, budget de poids en CI.
6. **Graphismes.** Arêtes adoucies, courbes continues, silhouettes plus rondes, image plus nette.

## Ce qui ne change pas

Avion contaminé jouable, infectés physiques, extraction persistante ou victoire. Aucun cercle de dégâts. Direction artistique, sauvegardes, autres modes, volumes de collision. Aucune ressource sans licence. Le profil économique garde son coût.

## Approches

| Sujet | Retenu | Écarté |
| --- | --- | --- |
| Arêtes du décor | Chanfrein métrique dans le shader des lots instanciés, sans sommet supplémentaire | Remodeler chaque objet (des milliers), ou un filtre d'image qui brouille sans changer les formes |
| Courbes | Normales lissées par angle de pli, sections interpolées | Tout lisser, ce qui gonfle les boîtes |
| Rythme | Directeur déterministe qui choisit l'heure et la taille des renforts physiques | Dégâts ou apparitions à vue |
| Pistes | Caches et prime de sortie sur les rues existantes | Nouvelle carte, qui casserait les trajets déjà vérifiés |

## Limites assumées

Pas de mesure sur GPU physique ici. Pas de partie Internet à 100. Un équilibrage par robots ne remplace pas des joueurs.
