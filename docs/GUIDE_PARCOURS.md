# Survival From The Dead — Guide des parcours

Ce guide réunit les règles de chaque mode, lieu et mission jusqu’à la version 0.19. Les nouveautés suivantes sont dans les notes [0.20](MASSILIA20.md) et [0.21](MASSILIA21.md). Les principes du jeu, le rythme et les règles de niveau se trouvent dans la [bible](GAME_BIBLE.md). En cas d’écart sur la Survie classique en solo, la bible et les [notes de la 0.20](MASSILIA20.md) font foi : les vagues à intervalle fixe décrites plus bas ne s’y appliquent plus.

## La promesse

Un cargo se dépressurise au-dessus de Massilia. La caisse de secours est encore à portée. Le premier infecté s’interpose entre le joueur et la rampe. Plus tard, le même dilemme revient sur le quai. Faut-il tirer pour garder la route ouverte, risquer une ruelle silencieuse ou appeler un bateau que la horde entendra aussi ?

Le projet vise un FPS/TPS photoréaliste mêlant survie, extraction et battle royale. Les trois décisions qui portent le jeu sont le moment du saut, la manière d’orienter la horde et le moment de partir. Chaque option doit avoir une conséquence visible dans le monde.

**À jouer en 0.19** — [Première sortie](MASSILIA19.md) · [Corps et retour des rivaux](CORPS19.md) · [Soins et Aster 07](SOINS19.md) · [Coursiers en équipe](COURSIERS19.md) · [Monaco et horizons](HORIZONS19.md) · [Tirs](MASSILIA18.md) · [Saut HALO](HALO18.md) · [Appuis et neige](APPUIS18.md) · [Éclairage](LUMIERES18.md) · [Retour au refuge](REFUGE18.md) · [Traversée sanitaire](TRAVERSEE.md)

**Autres parcours** — [L’incident à bord et les infectés](INFECTION17.md) · [Corps et poches](CORPS17.md) · [Convoi SEC-13](SECOURS17.md) · [Quarante chantiers et limites](MASSILIA17.md)

**Version jouable** — Massilia 0.19 propose 16 modes solo et des expéditions en équipe. Le port, les Hautes-Terres, le métro, les douanes, l’Aiguille Blanche, Tokyo, les deux rives de Paris, Manhattan et le port Hercule accueillent des expéditions de deux à quatre. Le Carrefour et Dernière vedette opposent deux camps. Terre 1:1 ajoute quatre secteurs solo sur le globe. Le fichier autonome permet de jouer en solo. Les parties réseau utilisent le serveur Node.js. Les essais locaux de 45 minutes accélérées ont couvert 16, 32, 64 et 100 connexions WSS. La cible de 25 à 45 minutes sur Internet avec des joueurs en solo, duo ou escouade reste à éprouver.

## Un départ, deux formes de réussite

1. **Préparer.** On peut repartir gratuitement, prendre un lot dans l’entrepôt, acheter une protection ou lire au refuge une bande sauvée à la sortie précédente.
2. **Dead Flight.** Le cargo est jouable dès le départ. Le malade assis et celui de la rampe sont présents avant le début du jeu. Le siège et l’emplacement au sol varient entre les parties. Se rapprocher, marcher au mauvais moment, tirer ou renverser un bagage peut les réveiller. Le moteur couvre une partie du bruit des pas. Dans les deux appareils civils, les passagers infectés gardent leur tenue et leurs blessures pendant la transformation. On peut fouiller à gauche et remonter au cockpit pour demander des soins au sol ou le guidage en vol. La rampe permet un saut volontaire. À 24 s, le largage intervient automatiquement. Le départ HALO montre le secteur depuis l’avion, laisse le choix de l’ouverture après le saut et déclenche [la sécurité](HALO18.md) à 75 m par défaut (100 ou 135 m au choix de chaque équipier). La descente Express dure 6 s. Une correction de trajectoire à basse altitude évite les toits impraticables.
3. **Choisir un quartier.** L’axe central dessert vite le Quai Nord. Les entrepôts à l’est offrent des couloirs entre les conteneurs. À l’ouest, le couvert des rues étroites facilite aussi les embuscades. Au nord-ouest, l’épave M-217 attire les chasseurs d’archives. Au-delà des quatre premiers quartiers, [la rocade](ROCADE.md) donne accès à trois postes. Deux postes alimentés ouvrent une extraction au sud si le mode permet déjà le départ.
4. **Décider de sortir.** Un joueur qui évacue conserve le butin et gagne 50 crédits. Dans un mode compétitif, la disparition du dernier rival provoque la victoire et rapporte 200 crédits. Une seule issue règle la partie. Les crédits et les objets déjà déposés au refuge survivent à la mort.
5. **Revenir.** Le bilan présente pertes, gains, assurance et bande récupérée. Les 54 primes de contrat se retirent une fois chacune. Un objet engagé ne peut pas servir en même temps au refuge.

### Choisir son vol

Le cargo est le premier choix et le départ du Carrefour. Les autres sorties permettent de monter à bord du **ML 218** ou d’**Aster 07**. En expédition, chaque membre vote avant le départ. À égalité, le premier vote parmi les vols en tête décide. Le premier saut entraîne tout le groupe. Le plan de cabine s’ouvre avec **M**. À bord du vol civil, détacher un passager rapporte 35 crédits de butin. La première issue reste utilisable si la seconde est condamnée. Dans le transport sanitaire, prenez le temps de libérer les blessés ou de larguer des colis à retrouver au sol. Les [règles des vols](VOL.md) décrivent les délais, la contagion et les secours.

Le survol est rendu en direct avec les rues, les quais et les reliefs de la destination. Le temps de jeu reprend à la fin de la séquence ou à la première action. L’altimètre et le bilan de vol distinguent les ouvertures manuelles et automatiques. Le modèle comprime le temps et la hauteur au-dessus de 75 m pour garder le quartier visible.

Sur **Aster 07**, le premier évacué conserve son bracelet. Il attend au point SOS dans trois modes solo du port, Survie classique, Signal perdu et Nuit des hordes. Appeler avec **E**, le relever si nécessaire et le défendre cinq secondes aux urgences de Saint-Roch rapporte 95 crédits de butin et un soin. Le registre conserve l’admission ou l’interruption. Une admission ajoute un soin à la prochaine sortie solo standard.

Les passagers de ML 218 et d’Aster 07 ralentissent en file, cèdent la priorité aux jonctions et peuvent changer de porte suivant les flammes et les infectés. La course jusqu’au seuil enchaîne avec le passage de deux couches nuageuses. Huit terrasses du port possèdent chacune deux descentes en rappel. Le [guide de vol](VOL.md) détaille les essais et la compression verticale. En [expédition](ESCOUADE.md), le bracelet d’Aster suit le patient jusqu’au brancard, à l’ambulance puis au hall des urgences.

### Règles des seize modes solo et des trois formats d’Escouade

| Mode actuel | Menace | Condition de réussite |
| --- | --- | --- |
| [Neon Graveyard](TOKYO.md) | Infectés, sirène, coupure de courant et quai découvert | Rallumer la gare et tenir le départ de la voie 3. |
| Survie classique | Sept rivaux IA et les infectés | Sortir ou finir dernier en vie. |
| Signal perdu | Infectés sous l’orage | Transmettre la boîte noire puis sortir. |
| Dernier survivant | Sept rivaux IA et les infectés | Finir dernier en vie. Toutes les extractions sont fermées. |
| Nuit des hordes | Infectés et nocturnes | Éliminer douze infectés puis sortir. |
| Survie extrême | Sept rivaux IA et les infectés | Même choix qu’en classique, avec un seul chargeur de réserve, un soin et zéro plaque au départ. Les renforts et le lot restent au refuge. La mini-carte, le réticule et les contacts de proximité sont masqués. |
| Siège de Massilia | Trois vagues de vingt secondes sans rivaux | Tenir une minute puis réussir une extraction. Le temps écoulé ouvre la sortie. |
| Sauvetage | Sept contacts au choix, escortes sous la pression des infectés | Rejoindre le SOS avec **E**, escorter, rester cinq secondes au rendez-vous puis évacuer. Relever un contact tombé avec **E**. |
| Guerre de factions | Trois IA alliées, quatre ennemis IA et une horde | Avec les Remnants, tenir le Poste central 25 secondes cumulées ou éliminer les quatre adversaires. Les deux équipes présentes bloquent la progression. Les tirs directs alliés sont neutralisés. |
| Infecté | Sept survivants IA | Devenir coureur à l’atterrissage, toucher au moins un rival et les éliminer tous avec la horde en 150 s. Clic gauche pour les griffes, clic droit pour rallier la horde pendant 6 s, toutes les 9 s. |
| Ground Zero | Épreuve de dénuement sur le port | Chercher des munitions, des soins et de l’armure à partir de zéro. Sortir ou vaincre les rivaux. |
| Sans répit | Pression continue, renfort lourd toutes les cinq vagues | Évacuer à partir de la vague 4 ou améliorer le record personnel. Le ravitaillement revient toutes les trois vagues. |
| Dernière consigne | Gardes infectés, dalles instables et alarme | Transmettre la boîte noire. Passer par S, prendre le dossier NEX-13 et sortir par X ou Y. |
| Terre 1:1 | Infectés en ville, sirène et alarme des archives | Relier deux postes et tenir X huit secondes. |
| Last Republic | Rues, galeries, ponts et quais | Recaler une fréquence puis extraire à B ou activer R avant de défendre N. |
| White Death | Froid, tirs en terrain découvert et escorte | Revenir avec Noor et le registre de l’observatoire. |
| Escouade · Dernière vedette | Deux camps sur deux cargos et des infectés au port | Conserver sa place au ponton jusqu’au départ. |
| Escouade · Carrefour | Équipe adverse et infectés | Marquer 35 points ou mener au terme du temps de jeu. |
| Escouade · Expédition | Infectés, ressources communes et blessés à secourir | Défendre une sortie commune en surface ou embarquer ensemble à Saint-Roch. Les équipiers portés peuvent sortir au port. |

### Six sorties du port

| Signal sur la carte | Engagement | Risque |
| --- | --- | --- |
| H — Quai Nord, Digue Est, Place du Fort | Appel d’hélicoptère | Jusqu’à sept infectés supplémentaires tentent de rejoindre la balise. |
| B — Embarcadère | Appel depuis le ponton nord | Jusqu’à trois arrivées supplémentaires. Le quai réduit les possibilités de repli. |
| S — Douanes | Transmettre une bande et actionner la porte | L’alarme attire la population proche et la façade condamne une direction. |
| C — Convoi | Rejoindre l’arrêt à l’est entre la douzième et la trente-deuxième seconde de chaque minute | Prévoir huit secondes pour défendre l’embarquement. |
| K puis A — Hydravion | Fouiller le kit, rejoindre le quai de l’hydravion et réparer pendant cinq secondes | Le bruit expose le mécanicien avant la défense du quai. |
| M — Ligne M2 | Descendre, rétablir les pompes, rejoindre Saint-Roch et réserver une rame | Deux fuites sous tension et une attente qui dépend de la prochaine rame. |

Les [horaires et trajets](SORTIES.md) détaillent les nouveaux départs. En surface, l’appel lance une défense de 8 s dans un rayon de 5 m. Sortir annule l’appel. La transmission déjà acquise reste valable pour cette partie. Le sas s’ouvre par étapes. L’intérieur du bunker reste hors du secteur jouable.

## Lire le monde en action

Dans le [cargo de secours](AC130.md), les poutres de la soute, les filets, les caisses et les premières silhouettes fournissent l’échelle. Une unité représente un mètre. Le seuil, les collisions et la caméra dépendent du même gabarit. La géométrie intérieure est propre à Massilia. Le [choix du Vol 07](PILOTE.md) revient dans l’avion suivant. Samia confie une réserve de munitions et Lina fournit deux doses d’antidote au sol.

Le poids qui bascule, les râles et le geste des [huit infectés](INFECTES.md) annoncent le danger. Le joueur peut esquiver, prendre un angle en se penchant, fermer un passage ou interrompre la frappe. Le [soin](SOINS.md) demande de rester à couvert. Changer de bras, couvrir un coéquipier ou sacrifier quelques secondes de progression sont des décisions visibles.

Dès la soute, le [récepteur](DIEGESE.md) porte le cap, les soins, les munitions et l’ordre en cours. **I** lève la carte pendant que la partie continue. **E** choisit une fréquence. **I** rabat la carte et rend l’usage des objets. **L** permet une marche basse et discrète. Le regard privilégie une caisse quand plusieurs sont accessibles. Les mains, les leviers, les portes et les signaux sonores confirment les gestes. L’interface classique demeure disponible pour la lisibilité.

À [Tokyo](TOKYO.md), le raccourci attire la horde et provoque une panne. Le détour par la clinique demande plus de marche, ouvre un second accès et évite la surcharge. La pluie, la pénombre et le dégagement du quai mettent à l’épreuve les deux approches. Le joueur peut s’orienter avec les lettres des appareils, le câble bleu, les feux ambre et le voyant vert.

## Terre 1:1

De jour, repérez les parcours et cherchez les coffres. Au crépuscule, observez les vitrines et les reflets des lampadaires pour repérer les rues praticables. Les pâles silhouettes dans les étages suggèrent une présence. Seuls les occupants au niveau de la rue peuvent confier un pli. Dans le West Village, les six réserves traversantes offrent un second passage aux joueurs et aux infectés.

En solo, **M** montre les trois contacts marqués **R**. Ils se déplacent, se retournent pour parler et se baissent à proximité d’une menace. **E** permet de prendre un pli. Une remise au poste associé rapporte 35 crédits à extraire. La prochaine rencontre après une extraction donne un soin, des cartouches ou de la protection. Les pigeons peuvent annoncer l’arrivée d’un infecté hors du champ de vision. Un coup de feu ou vos propres pas peuvent aussi les faire fuir.

À Utrecht, la tournée de T0 à T5 et le retour représentent plus de onze kilomètres de marche. Les colonnes de terrain se chargent localement à mesure que le joueur avance. Le globe propose de reprendre la tournée. À Monaco, les chemins en escalier s’appuient sur le relief radar. La galerie et le viaduc sont fictifs. L’[expédition à Manhattan](MANHATTAN.md) introduit trois intérieurs collectifs et deux sorties. Le mode solo du globe reste indépendant de cette opération.

La carte mondiale relie quatre lieux sur le globe du [mode Terre](TERRE.md). Explorez les rues du West Village à New York, les îlots de Monte-Carlo à Monaco, Wittevrouwen à Utrecht et le carrefour du Großer Stern à Berlin. Une unité représente un mètre au sol dans chaque secteur. Les emprises et les rues sont dérivées d’OpenStreetMap et projetées avec Earth Centralisations. Les objectifs, les façades et la menace relèvent de la fiction. Le choix du globe charge une zone locale et ses marges. La surface entre deux secteurs ne se traverse pas à pied.

L’équipe radio demande deux liaisons. **A** donne deux soins, **B** réduit les renforts à l’extraction et **C** donne plus de crédits au prix d’une alerte. On peut en prendre trois. Chaque extraction réussie par **X** allume la liaison de la ville dans le profil. Le quatrième secteur clôt le contrat **La Terre répond**.

## La voix de Jules à Paris

Après le SOS du port, [Last Republic](PARIS.md) permet de retrouver le récepteur sous l’horloge. Le boulevard ouest expose l’équipe radio aux infectés pendant cinq secondes. Le passage est exige une remise sous tension mais réduit le temps d’émission à 2,5 secondes. Chaque fréquence donne accès au départ. En recherchant les deux, on peut passer par les galeries U et écouter le standard L pour réduire les renforts à la vedette. Le poste de coordination **R** sur la rive opposée ouvre une seconde sortie, **N**. L’écoute à L avant la fermeture protège la route ouest. La passerelle est permet de revenir par le sud si la vanne coupe le pont.

L’enquête [Le vol fantôme](CARRIERES.md) relie le registre de Noor, les deux fréquences de Jules et les archives C à Monaco. Les documents se lisent au refuge dans l’ordre des trois extractions.

## Le choix de Samia

Une fois les trois dossiers du vol fantôme rapportés, le métro du Fort donne accès au [deuxième pilote](PILOTE.md). Le signal public ou la confidentialité du registre modifie l’objet présenté au refuge. Le journal conserve les conclusions obtenues.

## Deux pistes ouvertes par Signal perdu

**Dernière consigne** reprend le trajet de l’enregistreur. Le sas S des douanes devient une transition après huit secondes de défense. Les réserves, les blessures et le butin suivent le joueur sous terre. Les neuf salles du [bunker](BUNKER.md) communiquent par douze liaisons. Une dalle fissurée peut condamner un raccourci et écraser ceux qui restent dessous. Tirer sur un appui peut aussi freiner une poursuite. Deux auvents du port utilisent cette mécanique.

Alimenter le groupe G ouvre la voie au laboratoire L. Prendre le dossier déclenche les sirènes. Il reste 38 secondes pour finir l’extraction au monte-charge X. Le registre des archives P ajoute 90 crédits de butin et 24 secondes si X est encore accessible. Une fois la grille fermée, le déversoir Y reste une issue. Le sas de la mission Signal perdu initiale reste une extraction directe.

**White Death** commence par un saut sur [l’Aiguille Blanche](ALPES.md). Noor, à l’infirmerie N, reconnaît des bracelets datés de deux jours après l’impression de la liste. Il faut l’escorter jusqu’au registre R et défendre la copie pendant quatre secondes. Les braseros permettent de reprendre des forces. Si elle tombe, on peut la relever. Le détour par l’atelier F remet en marche la télécabine T. Le terrain plus ouvert de l’héliport H évite cette opération. Dans les deux cas, l’équipe doit tenir huit secondes. Ces deux missions sont accessibles directement dans le menu solo.

## Signal perdu — les bandes de Massilia

Le NEX-13 est un syndrome neurologique fictif. La chronologie contradictoire du vol M-217 fournit une piste sur la disparition des équipes d’évacuation. Le joueur ne connaît que les témoignages effectivement rapportés.

**Trajet.** Suivre le losange ambre jusqu’au boîtier orange de l’épave. Interagir à portée et en vue, puis rejoindre le relais assigné. Lancer l’envoi et rester à moins de 4 m de la console, sans obstacle coupant la liaison, pendant 6 s. Une interruption oblige à relancer l’envoi. Tirer, utiliser un soin ou jeter un leurre pendant la transmission reste possible.

| Heure locale | Témoignage | Relais | Doute introduit |
| --- | --- | --- | --- |
| 05 h 42 | Last Horizon, *Le manifeste* | Fret ouest | Pourquoi le pilote est-il aussi sur la liste des évacués ? |
| 06 h 17 | Continuity, *La consigne* | Traverse du Fort | Qui a ordonné la fermeture du port avant le premier appel ? |
| 07 h 03 | Les Remnants, *Deux vols* | Poste central | Deux appareils portent le même matricule. Lequel a décollé ce matin ? |

Une sortie réussie après envoi valide une seule bande. La mort efface la progression de la sortie en cours. Les témoignages se consultent dans **Refuge → Archives NEX-13**. Après le troisième, les trois trajets se rejouent dans l’ordre. Le détour reste facultatif dans les autres modes et ne contourne jamais leurs règles de victoire.

### Le réseau d’urgence

Les trois bandes de l’épave racontent une même matinée. Sept opérations indépendantes complètent l’enquête depuis **Refuge → Réseau d’urgence**. Chaque témoin vivant donne une raison de rejoindre un autre quai. Le témoignage ne rejoint le journal qu’après une extraction réussie. Les sept liaisons sont des récits à distance, toutes les escortes ont lieu à Massilia.

| Contact | Organisation | Liaison | Destination à Massilia |
| --- | --- | --- | --- |
| Jules | Last Horizon | Paris | Quai Nord |
| Noor | Les Remnants | Alpes | Place du Fort |
| Rose | Continuity | New York | Digue Est |
| Ilan | Black Meridian | Las Vegas | Embarcadère |
| June | Genesis | Exclusion | Place du Fort |
| Tao | Hollow | Tokyo | Digue Est |
| Ana | Free Runners | Paradise Lost | Embarcadère |

## Les choix sur le terrain

Les [26 ateliers de la rocade](BUTIN.md) ont deux accès. La caisse peut être fouillée pièce par pièce. Le diagnostic et la réparation se font à deux postes du même métier. L’équipe doit attribuer le kit à la remise en état d’un véhicule ou à la seconde ligne d’un coffret. Deux secteurs distincts doivent alimenter le Dépôt Sud. Les pièces peuvent aussi servir à détourner la horde ou à fermer un passage.

Au ponton, le repère V donne accès à la [vedette](TRAVERSEE.md) en solo ou avec un équipage de deux à quatre personnes. La panne interrompt le trajet vers la balise. Moteur et fusées modifient la position des infectés au retour. Après livraison, les occupants partagent 95 crédits au total. Il faut encore évacuer pour les conserver.

La décision au Fort influe sur le [Poste central en Factions solo](PILOTE.md). Le leurre de Samia dévie les infectés vers une rue libre. Lina soigne les Remnants proches du poste. Ce soutien exige de s’exposer deux secondes à pied et ne rapporte aucun point de capture.

### Quitter le quai

Le port laisse le choix entre une sortie rapide et une expédition plus rentable. Les nouveaux sites ont quatre accès et offrent un abri contre la pluie. Les portiques, cloisons et comptoirs coupent les lignes de vue. En solo, une caisse spécialisée récompense le déplacement jusqu’au cœur du bâtiment.

| Lieu | Ressource | Décision en chemin |
| --- | --- | --- |
| Hôpital Saint-Roch au sud-ouest | Soins | Suivre les lits jusqu’au scanner ou contourner la salle par l’accueil. |
| Commissariat du Port au sud-est | Munitions | Prendre le temps de fouiller les casiers avant le retour vers les quais. |
| Métro du Fort à l’ouest | Trésor | Traverser la billetterie pour éviter la rue. L’ascenseur dessert le quai de la ligne M2. |
| Marché des Docks à l’est | Vivres | Exploiter les étals comme couvert ou briser une vitre pour sortir plus vite. |

Le contrat **Reconnaissance** rapporte 320 crédits pour quatre sites visités avec retour en vie, en une ou plusieurs sorties. **Carburant précieux** rémunère 150 m parcourus au volant à hauteur de 240 crédits.

### Rejoindre les Hautes-Terres

Les accès A7 au sud et à l’est du port ouvrent la région aux marcheurs et aux véhicules. En équipe, tous se regroupent à moins de 9 m de la même barrière. Le pilote ralentit sous 2 m/s, relâche le frein puis valide avec **E**. La variante courte passe par Bellevue, sa radio au deuxième étage et son toit. Le détour par les bois fait traverser l’autoroute vers le fort. Les fenêtres ouvertes offrent des lignes de tir en contrebas. Des infectés empruntent les escaliers. Les grimpeurs peuvent aussi passer par certaines fenêtres. Une des quatre radios suffit pour débloquer les deux pistes. Les conditions du mode continuent de s’appliquer.

Un changement de zone suspend la simulation du secteur quitté, avec ses infectés, ses ressources et ses dangers. Le contenu du sac et les blessures voyagent avec le joueur. Le port reste accessible depuis les deux entrées. Le [guide des Hautes-Terres](HAUTEURS.md) décrit les escaliers, le mas et les deux sorties.

### Retrouver son ancien personnage

*Dead Identity* commence avec la perte d’un sac ou de crédits lors d’une mort au port, sur la ligne M2 ou dans les Hautes-Terres. La trace conserve le secteur et, sur les hauteurs, l’étage. En classique, Signal perdu, Dernier survivant, Nuit des hordes, Sauvetage ou Sans répit, la prochaine sortie compatible reprend cette trace. Le joueur retrouve sur le plan le **D** de son ancien personnage devenu un infecté blindé. Si la zone est occupée, le jeu cherche un emplacement à proximité. Une fois cet infecté abattu, le repère suit le sac qui contient les objets perdus et jusqu’à 120 crédits. Le joueur doit le fouiller puis survivre.

La trace est consommée au départ de la prochaine sortie compatible, après le chargement du monde. Une nouvelle mort ne crée qu’une trace. Le mode en équipe, le siège et l’extrême la conservent pour une autre fois. Les armes prêtées et plaques déjà équipées sont exclues. L’abandon volontaire ne crée aucune trace. Le contrat **Dead Identity** rapporte 390 crédits.

### Descendre dans le métro

Le joueur qui atteint la billetterie du Fort peut gagner Saint-Roch en souterrain, fouiller des réserves ou quitter Massilia. L’ascenseur sépare deux simulations. Les objectifs de la surface attendent le retour. Les patrouilles continuent à se déplacer. Les inventaires, blessures et armes restent ceux de la même sortie. En Siège, les portes du métro restent fermées pendant les trois vagues.

La galerie principale de 134 m comporte deux fuites électrifiées. Depuis les réserves, deux tunnels desservent Joliette-Basse. Son groupe auxiliaire gardé par une brute offre une solution de rechange aux pompes. Les flaques et la signalisation mettent en garde contre le passage direct. Le poste central permet de remettre les pompes en route et d’alimenter le quai. La cadence des rames impose de choisir entre un détour pour du butin et une évacuation immédiate.

Le train dessert Saint-Roch toutes les 30 s et y reste 13 s. En solo, on utilise **E** sur le marquage bleu pour embarquer. En escouade, le groupe entre dans l’ascenseur ensemble puis embarque automatiquement quand tout le monde est présent dans la zone réservée. Pendant les huit secondes à bord, surveillez les deux extrémités de la première voiture et relevez tout blessé. Dans les deux formats, **E** ouvre le sas vers la voiture de fret. Son coffre est gardé par un coureur. Le contrat **Correspondance** vaut 380 crédits. Si le départ est trop proche, l’équipe de conduite annonce la rame suivante. Le premier départ réussi débloque *Dernière rame* pour 330 crédits. Le joueur peut aussi regagner la surface. Les règles du mode priment, y compris la fermeture des évacuations en Dernier survivant.

Un [frein d’urgence](M2.md) en voiture 01 donne accès à un tunnel et au local de fret. Au freinage, se tenir en visée évite le choc. Le conducteur peut aussi réarmer puis repartir. Le détour s’échange contre du temps et une exposition supplémentaire.

### Couvert, blessures et crues

À Bellevue, la façade est et la première volée d’escalier sont destructibles. Après effondrement, le treuil T rend les étages accessibles même avec un blessé. Les [trajets de repli](HAUTEURS.md) sont vérifiés étage par étage.

Un joueur peut chercher le toit d’un conteneur ou passer au-dessus d’une voiture en appuyant sur **Espace** devant l’obstacle. La réception libre et l’endurance déterminent les possibilités. Les infectés qui tombent réagissent à l’impact. Les corps n’obstruent pas les passages après la mort.

Une fracture empêche de courir et ralentit la marche. Un bras atteint allonge le rechargement. Une hémorragie retire un point de vie par seconde pendant douze secondes. Le soin traite ces lésions. Les caisses médicales contiennent aussi une dose d’antidote. Si le joueur n’en a plus, il peut consommer un soin et deux pièces. **J** ou le sac déclenche l’injection. L’infection retombe à zéro avec 45 secondes d’immunité. Une extraction après injection débloque *Une seconde chance* pour 160 crédits.

Les rideaux métalliques constituent des accès bruyants. On peut les manœuvrer avec **E** ou les détruire. Un étal touché peut s’effondrer sur un passant. L’incendie d’un baril se propage aux obstacles combustibles proches. La pluie abrège la combustion et alimente cinq points bas sur la voirie. L’eau ralentit les déplacements et réduit l’adhérence des pneus.

### Conduire ou rester discret

Huit véhicules sont stationnés au port, dont deux ambulances Calanque avec trois soins chacune. À bord, **H** utilise d’abord le stock de l’ambulance. Un blessé porté se charge à l’arrière à l’arrêt avec **K**. La réanimation ramène à 80 PV en six secondes ou quatre avec un accompagnant. Chaque pneu peut céder. Une panne moteur ralentit le véhicule et un réservoir endommagé perd du carburant. Le premier équipier qui monte prend le volant, le deuxième accède au poste de tir si le véhicule en possède un. Le break et le blindé disposent de deux sièges arrière. La moto est monoplace. Un pilote qui perd la liaison freine automatiquement. Les équipiers peuvent échanger leur place à l’arrêt. L’évacuation exige de remettre pied à terre. Le break Rive se faufile sur l’avenue. La moto Sillage tourne court au prix d’une protection réduite. Le blindé Bastide ouvre les barricades plus facilement. L’état de la coque et la réserve de carburant sont indépendants. Faire le plein ou réparer impose un arrêt et deux pièces par intervention, sauf prise en charge par l’atelier. L’impact peut renverser un infecté. Le bruit du moteur en attire d’autres.

Avec trois pièces, on peut poser une barricade par **X** ou depuis le sac. La limite de quatre barricades actives oblige à choisir les voies à défendre. Les vitres cèdent sous les tirs, les barils explosent en chaîne et les infectés peuvent utiliser une brèche dès son ouverture. Les murs porteurs restent intacts.

### Financer une spécialité

Le [journal de service](CARRIERES.md) suit les rangs de garde d’Aïcha, Yanis et Lina. Un retour vivant apporte un point et la mission personnelle peut en ajouter un second. Les rangs 2 et 6 ajoutent des ressources ou des interventions au départ. Deux retours du même quartier ouvrent un dépôt. Le journal réunit neuf insignes.

Le premier choix engage presque tout le capital initial de 250 crédits. Chaque niveau du groupe électrogène coûte 110 et alimente une installation, dans la limite de trois. Une fois son poste ouvert, un spécialiste rejoint le refuge pour 85 crédits. Une seule personne est de garde à la fois. Le changement de garde est gratuit. Les postes restent acquis après une mort.

| Poste | Coût | À chaque sortie solo standard | Personne de garde |
| --- | --- | --- | --- |
| Laboratoire NEX-13 | 130 | Un soin supplémentaire | Aïcha retire 15 points d’infection de plus par soin. |
| Atelier mécanique | 90 | Un plein et une réparation gratuits | Yanis réduit d’un tiers la dépense de carburant. |
| Armurerie renforcée | 125 | Un chargeur de réserve | Lina prépare quatre pièces si le sac le permet. |

### Les appels du refuge

Chaque recrutement permet deux approches. Le joueur affecte 85 crédits à l’arrivée du spécialiste ou accepte une mission depuis le refuge une fois le poste alimenté. Aïcha réclame une visite de Saint-Roch, Yanis un essai de 100 m en véhicule et Lina une reconnaissance conjointe du marché et du commissariat. La sortie doit se terminer en vie. La personne recrutée prend la garde et rejoint son poste dans la visite 3D.

La **Veille de nuit** expose la grille du stand à quinze infectés. La première défense réussie rapporte 220 crédits via *Le dernier verrou*. Cette activité facultative ne consomme pas le lot prévu pour la prochaine sortie.

### Ne laisser personne à terre

Un membre mobile peut panser le bras d’un partenaire. **N** engage ou abandonne le geste, **R** propose l’autre bras si les deux sont atteints. Le serveur arbitre l’identité du soignant et le stock au terme de la compression. La coopération reste indépendante des soins que le porteur effectue sur lui-même avec **H**.

En [expédition](OPERATIONS-COOP.md), le vote de destination est indépendant du choix du vol. Les douanes et les Alpes acceptent deux à quatre personnes, y compris au retour d’une reconnexion. La prime d’objectif est partagée et chaque sac reste individuel.

Le serveur regroupe les joueurs qui ont choisi la même taille d’équipe et le même code. Un champ vide lance une recherche automatique. Le premier volontaire qui saute entraîne toute l’escouade. Chaque caisse ne peut être fouillée qu’une fois. L’équipement initial est fourni et les achats du refuge sont préservés.

Un blessé peut être relevé en deux secondes. Un partenaire déclenche l’action, se maintient à moins de 2,5 m et garde le blessé en vue. Le retour se fait avec 55 points de vie. Si tous les membres tombent ou si l’un expire après 25 secondes, la sortie échoue. Une perte de connexion involontaire réserve la place pendant 12 secondes. Le menu laisse tourner la simulation. **Tous à bord** rapporte 240 crédits à la première évacuation réussie. Un ordinateur peut héberger les parties et jouer en même temps. Le serveur conserve le bilan de l’escouade par profil de navigateur. Sur invitation, le casier de l’hôte peut recevoir les objets extraits à la place du navigateur. La relève automatique garde les places et le poste si un deuxième serveur de confiance a été jumelé. La reprise manuelle demeure possible. Les [instructions d’hébergement](HEBERGEMENT.md) expliquent les différences entre ces deux procédures et la portée des comptes.

La voix est facultative. Maintenir **Y** transmet jusqu’à 26 m et les murs atténuent le son. Maintenir **U** ouvre la radio d’équipe. Le micro requiert HTTPS ou localhost. En HTTP sur un autre PC, seule l’écoute est disponible.

**K** hisse le blessé sur une épaule ou le dépose. Un second porteur déplie un brancard. Le délai de secours s’écoule deux fois moins vite sur une épaule et cinq fois moins vite sur le brancard. Le portage mobilise les deux mains. Le contrat **Frères d’armes** vaut 250 crédits à la première évacuation réussie après un sauvetage. Les [règles d’escouade](ESCOUADE.md) détaillent le comportement dans les couloirs.

### Bâtir et défendre un poste partagé

Une invitation ouverte depuis le lanceur donne accès au **Poste Nord**, au nord-est de la balise du Quai Nord. Les participants votent avant le départ. Ils peuvent conserver les trois matériaux initiaux ou construire un premier niveau. L’option la plus demandée l’emporte, le premier vote concerné tranche une égalité. Chaque joueur reçoit au minimum trois pièces pour construire une barricade par **X**. Le plafond de quatre barricades est commun. Les niveaux 1, 2 et 3 coûtent respectivement trois, cinq et sept matériaux.

| Installation | Effet de chaque niveau |
| --- | --- |
| Fortifications | 35 points de résistance de la radio et une pièce de fabrication par personne |
| Infirmerie | Un soin par personne |
| Atelier | 24 munitions par personne et un matériau produit par sortie |

À pied à moins de 4,8 m du repère **R**, l’équipe déclenche deux vagues. La défense prend 22 secondes et exige la présence d’un survivant à la radio à la fin. La destruction du poste laisse les évacuations disponibles. Le succès rapporte 24 munitions aux survivants et cinq matériaux. La production de base est d’un matériau, même après un échec, et une évacuation en apporte deux de plus. Le règlement de fin de partie enregistre les installations et le stock sur le serveur. La première défense suivie d’une évacuation ouvre le contrat **Radio libre** à 320 crédits.

### Se préparer en groupe

Sur invitation privée, un membre peut demander la préparation commune. Au refuge, essayez les armes au stand et choisissez votre lot aux postes avec **E**. Le dernier lot sélectionné remplace le précédent. Le stand donne douze munitions à partir de quinze points. Explorez l’annexe derrière le stand et retrouvez les autres au panneau de départ. Quand tous les membres sont prêts, la simulation passe au vol élu.

### Disputer le carrefour

Dans **Escouade → PvP · Carrefour**, deux, quatre, six ou huit joueurs embarquent. Les arrivées alternent entre les Remnants et Meridian. Après le saut, les deux camps se déploient à pied de part et d’autre du poste. Les équipiers peuvent se parler sur invitation. Ni la proximité ni la radio ne transmettent de voix à l’adversaire.

Tenir seul avec son camp le disque de six mètres rapporte un point par seconde. Une présence adverse bloque cette progression. Mettre un adversaire à terre rapporte trois points. Le coéquipier a huit secondes pour intervenir avant le retour automatique. La protection de retour dure 2,5 secondes au maximum et cesse à l’attaque. La manche s’arrête à 35 points ou au meilleur score entier à 150 secondes. Une égalité ouvre jusqu’à 30 secondes supplémentaires. Ce combat ne retire aucun lot du casier. Les infectés restent des combattants physiques.

### Se disputer la vedette

Dans [Dernière vedette](DERNIERE-VEDETTE.md), les deux cargos partent séparément. Chaque survivant doit réserver sa place puis tenir le ponton jusqu’au départ. Le verdict est individuel. À huit joueurs, trois places sont disponibles. La proximité et la radio peuvent être coupées séparément par joueur et par équipe dans le menu Pause.

### Armes, casiers et échanges

L’[armurerie](ARMES.md) regroupe 36 armes dans douze familles, neuf armes blanches et cinq grenades. **F** frappe, **3** lance, **2** change d’arme et **5** allume une fusée. L’atelier propose neuf emplacements, 42 accessoires fonctionnels et six finitions supplémentaires. Cinq préréglages facilitent les essais. Chaque arme possède aussi trois configurations personnelles nommées. Le stand solo affiche le groupement des dix derniers tirs. L’infiltration limite le rayon sonore au prix de la portée. À distance, le bipied stabilise le tir quand le joueur reste immobile en visant. Chaque arme conserve ses réglages dans le profil. Le serveur lit les anciens codes à cinq chiffres comme les nouveaux à neuf chiffres et recalcule les statistiques.

Le [marché privé](HEBERGEMENT.md) utilise les crédits et les objets rapportés sur ce serveur. Les six ressources du casier se vendent par lots. Le vendeur dépose jusqu’à quatre lots, chacun de 1 à 100 unités, à un prix total de 1 à 10 000 crédits. Il peut les retirer avant la vente. Le premier achat valide transfère le prix et la marchandise. La liaison de deux appareils est facultative. Le refuge solo, les contrats et ses crédits restent propres au navigateur.

## Living Horde — la menace a un corps

Les [patrouilles hors champ](PATROUILLES.md) poursuivent leur déplacement à un pas par seconde dans les zones visitées. Les étages de Bellevue et les scènes de Paris, galeries et Seine comprises, gardent leurs propres acteurs. La pluie atténue les sons et les odeurs en extérieur. Les caves restent protégées.

Sur l’A7, des poursuivants visibles à moins de 26 m de la porte changent de secteur avec leurs blessures. Le bruit attire aussi des individus prélevés sur la réserve des colonnes. Jusqu’à quatre passages en solo ou six en équipe sont lancés à chaque traversée, avec huit en attente au maximum. L’arrivée se fait par la route lorsque le secteur a une place libre. Il n’y a aucun dégât à distance pendant le transfert.

Les infectés convergent par les rues praticables. Les tirs, les cris, un leurre, un relais et les secours modifient leurs priorités. Plusieurs corps au contact freinent le joueur. Les obstacles protègent des tirs et modifient les trajets. Aucun cercle ne retire de points de vie. Hors Siège, le premier renfort arrive après 10 s au sol, puis l’intervalle entre les vagues diminue jusqu’à 6 s. Ces modes admettent 40 acteurs locaux, rivaux et corps encore animés compris.

Hors Siège, six colonnes sillonnent le port à partir de la deuxième vague. À partir de la troisième, la réserve alimente les renforts. Elle contient 324 individus en solo ou 408 en équipe. Les flèches sur la carte signalent leur mouvement. La convergence à 90 secondes est annoncée par radio. Les corps sortent des rues adjacentes en dehors de la vue des survivants. Le mode Sans répit continue à produire des vagues après épuisement de sa réserve.

**Siège de Massilia** suit une réserve de 720 infectés répartis sur 18 groupes. Six axes se réveillent à chaque vague. Les groupes éloignés convergent vers le bruit. Les corps proches apparaissent hors des lignes de vue dégagées et sont les seuls à attaquer. Le plafond monte progressivement à 72 acteurs individuels, ou 48 avec le rendu économique. Appeler les secours accélère les renforts. Le contrat **Dernier rempart** rapporte 460 crédits après une extraction réussie.

| Infecté | Signe distinctif et comportement | Réponse du joueur |
| --- | --- | --- |
| Marcheur | Avance lentement et encombre les voies étroites. | L’attirer hors de la rue avant de la traverser. |
| Coureur | Réduit vite l’écart en terrain ouvert. | Garder un chargeur disponible pendant les traversées. |
| Brute | Gabarit massif, 235 points de vie, frappe puissante. | Exploiter sa lenteur et éviter le corps à corps. |
| Blindé | Plaques thoraciques, dorsales et casque sans usure balistique. | Viser la fenêtre du visage, les flancs ou les jambes. La brute militaire partage ces protections. |
| Dormeur | Recroquevillé, absent du radar tant qu’il dort. Le sprint le réveille de plus loin. | Marcher ou déclencher son réveil à distance. |
| Hurleur | Lève les bras. Après 0,8 s, son cri rallie pendant 6 s les infectés à 38 m ou moins. | Interrompre la préparation. Après le cri, déplacer le combat. |
| Grimpeur | Prend appui sur des obstacles atteignant 1,55 m si la réception est libre. | Chercher un mur haut ou couvrir la réception. |
| Nocturne | Grogne puis accélère de nuit à moyenne distance. | Se décaler et exploiter l’intervalle entre deux charges. |

Le sac de 15 kg impose des choix entre munitions, soins, vivres, plaques et pièces. Deux pièces donnent un leurre sonore de 6 s. Le soin réduit aussi l’infection. Les plaques de départ coûtent 80 crédits et la trousse 60. Pour 45 crédits, l’assurance restitue un seul renfort après une mort, en priorité les plaques. Le butin trouvé sur place reste exposé. La progression vise des alternatives tactiques et exclut le paiement réel pour gagner ou garantir une fuite.

Une horde peut se répartir les points d’impact d’un rideau ou d’une barricade et exploiter la brèche. Tirer en visée permet de traverser jusqu’à deux panneaux légers. Les matériaux, l’angle, la distance et l’arme déterminent les dégâts restants. La perte d’un membre modifie les capacités d’un infecté. Les [règles de combat](PERSONNAGES.md) distinguent les données simulées des effets visuels.

## Direction visuelle, son et lecture

Le [rendu](RENDU.md) associe au tissu et au métal des normales tangentes et des cartes de matière distinctes de la couleur. La pluie rend les reflets lisibles au sol. Le choix du profil graphique conserve les mêmes contacts, les mêmes volumes de tir et le même danger. Dans la soute, regarder les semelles et les épaules doit suffire pour distinguer une prise d’appui d’une attaque. Un tir arrêté laisse une marque solidaire du gilet ou du casque, même après reconnexion.

Les indices essentiels doivent être compréhensibles en mouvement. On reconnaît la silhouette du cargo entre les bâtiments, le reflet du feu sur le quai, le voyant de la boîte noire puis les antennes du relais. La pluie et la brume rapprochent l’horizon. L’éclair précède le tonnerre. La météo agit sur la visibilité, les incendies, la marche et la conduite. La pluie amortit les sons, les éclairs trahissent le mouvement. Deux secondes en visée immobile favorisent le camouflage. Les blessures et les efforts laissent une piste. Se reposer ou prendre une ration réduit la fatigue et les tremblements. Voir [Approche discrète et migrations](SURVIE.md).

Deux extraits FAIR 1 fournissent des arcs de poignet et des variations de charge pour les rechargements et le brancard. Deux autres extraits pilotent la marche des infectés et le saut humain. Les personnages partagent des articulations entre leurs deux niveaux de détail. Les vêtements, les harnais et les armes réagissent différemment à la lumière. Une main accompagne le changement de chargeur, les jambes prennent appui et une blessure modifie la pose. Les chutes suivent une animation articulée. Les modèles du scanner et des véhicules sont exportés de Blender. Les ombres, la pluie occultée par les toits et l’asphalte humide renforcent la lecture des volumes. Les visages et les effets de poussière restent à affiner.

La montre, la radio, la carte, le sac et les postes du refuge ancrent l’interface dans le monde. Le HUD complète ces repères avec du texte et des symboles. Les réglages couvrent champ de vision, sensibilité, mouvement de caméra, contrastes, flashs, radar, aide et touches. Les sous-titres indiquent où les pas, les tirs et les chocs ont été entendus, même avec le son coupé. Les trois palettes tactiques ciblent la protanopie, la deutéranopie et la tritanopie. La séparation directionnelle, les réflexions et le filtrage des obstacles sont testés dans le moteur Web Audio. Leur lisibilité pour les personnes concernées reste à évaluer.

À Tokyo, après la sortie Y, le choix R ouvre le canal de Kiri et l’hôpital H. S donne accès au fret de Shio et à la douane J. Le passage V expose le groupe à une alarme. Le détour N laisse du temps pour les réserves M et C. Livraison en T et huit secondes en Z donnent un seul bilan. Ces deux trajets sont disponibles en solo et en expédition. Les coéquipiers votent dans la rame.

À [Tokyo](TOKYO.md), l’embarquement à la voie 3 fait entrer dans trois voitures. Les survivants qui ont économisé leurs munitions pendant l’approche disposent de plus de marge pour contenir l’infection avant la bifurcation. Le choix du refuge ou du triage détermine la sortie en Y. Le règlement a lieu après le dernier tronçon à pied.

À [Manhattan](MANHATTAN.md), les Remnants laissent au prochain groupe une trace du repli effectué en équipe sur invitation. À [Utrecht](TERRE.md), les ponts sur les canaux rendent la continuité d’un parcours de onze kilomètres dépendante de la position du vélo, de la rive atteinte et de l’état du tablier.

## Périmètre actuel et suite de la conception

| Chantier | Jouable ou vérifié dans Massilia 0.19 | Travail restant |
| --- | --- | --- |
| Vol contaminé | Raccord du regard et des mains en fin de film, cargo métrique, trois cabines jouables, ventilation et contagion par compartiment sur deux vols, appuis au réveil, turbulences et bagages, écoute directionnelle, suspentes attachées et seuil de secours individuel, huit toits. | Affiner l’évitement aux portes, les visages et la turbulence en conditions extrêmes. |
| Pression régionale | Six axes, odeurs, météo, escaliers, débris, étages et galeries. [Patrouilles](PATROUILLES.md) d’une heure, deux reprises, crue et échanges hors champ. | Étendre les objectifs aux autres décors. Les conflits hors champ préservent les blessures sans dégâts à distance. |
| Évacuations | Trois voitures puis Kiri ou Shio à pied à Tokyo, vedette de un à quatre et sept issues au port, deux déviations du convoi SEC-13, deux patients d’Aster jusqu’à l’infirmerie, Dernière vedette à deux camps et Paris à deux rives. | Coordonner le convoi à terre et relier les soins du refuge aux sorties suivantes. |
| Survie et coopération | Corps en vue subjective, prise de caisse, chargeurs partiels, attelle, don en équipe, pansement latéralisé, compression en binôme, ambulance, civière, écoute seule et filtres individuels ou par camp. | Élargir les trêves du ponton et tester la modération en environnement distant. |
| Refuge | Neuf insignes, trois carrières et quatre dépôts, marché privé, stand, école d’esquive et services d’Inès et Malik après extraction. | Partager les effets de quartier entre postes. |
| Persistance | Rideaux des ateliers, derniers pas du porteur, accès de Manhattan, sauvegarde du vélo et des ponts, réserve locale, casier sur l’hôte, reçus de partie et assurance solo. | Tester le [registre POSIX](REGISTRE.md) sur hôtes distants et restaurer après perte du volume. |
| Réseau | [Relève WSS](HEBERGEMENT-PAIRE.md) et reprise du journal après coupure, mesures jusqu’à 100 connexions dans un salon. | Domaine public, certificat et partie Internet de 45 minutes sous charge. |
| Identité et histoire | Samia ou Lina au vol suivant et à la bataille du relais, ancien sac, sept témoins, trois bandes et trois chapitres sur Noor et Jules. | R7 relie les pertes au refuge et à une mission. Étendre ces réactions aux autres factions. |
| Géographie | Quatre secteurs métriques reliés à [Earth Centralisations](TERRE.md), Monaco sur 1 200 m de côté, douze commerces dont six traversants à New York, éclairage, coursiers, 258 véhicules stationnés et rendez-vous WGS84 en équipe. | Étendre le relief de Monaco, la traversée d’Utrecht et les intérieurs de Manhattan à d’autres secteurs. |
| Corps | Démembrement après la mort, blessures anatomiques et retour des rivaux IA avec séquelles. | Vérifier les contacts sur marches, les écarts entre clients et le vieillissement des restes. |
| Rue | Circuits de lampadaires, bornes à pression, pneus, vitrages, fuite, incendie, explosion et traces de semelles. Trois binômes traversent les réserves de Manhattan en groupe. | Étendre les interactions aux autres décors. Contrôler les reflets sur trois cartes graphiques. |
| Réalisme | Gestes de soin, attaques articulées, latence, rampement, protection localisée, appuis alternés en pivot, empreintes dans la neige, gants articulés, projectiles visibles, [brouillard volumétrique et surfaces humides](RENDU.md). | Capture dédiée du rechargement et du portage, détails de très près, éclairage et mesures sur trois GPU physiques. |

**Retour au Poste central.** Le refuge enregistre la victoire ou la défaite et le nombre de compagnons de patrouille encore debout, sur trois. En Survie classique, suivez le carré **R7**. Après une victoire, rouvrez le canal au Poste central et défendez huit secondes l’antenne du Fret ouest. La sirène attire les infectés. Après une défaite, cherchez le registre à la Traverse du Fort, puis recopiez les noms au Poste central. Un bruit proche interrompt les cinq secondes de silence. Appuyez sur **E** à chaque appareil. Quitter le périmètre annule le geste. Après une mort on peut retenter la mission. L’extraction remet le rapport et verse 75 crédits une seule fois. La prochaine bataille remplace ce bilan.

**Factions.** Last Horizon coordonne les évacuations. Continuity revendique l’autorité gouvernementale. Les Remnants protègent les civils et disputent le Poste central à Black Meridian. Genesis, Hollow et les Free Runners apportent trois points de vue sur le même signal.

**Événements.** La migration, l’alimentation du métro, les colis, les appels de détresse, le convoi, le train, les inondations et les tempêtes interviennent dans les sorties. Les effondrements, le laboratoire, les sirènes et le convoi abandonné sont jouables. Au repère F de la rocade ouest, forcer le fourgon déclenche une alarme et attire quatre assaillants. Rester cinq secondes sur place donne accès à deux caisses uniques. Le convoi Est C peut être dévié au nord ou au sud pendant SEC-13 et se perdre. Dernière vedette ajoute une course aux places entre deux équipes.

**Territoires.** Massilia s’inspire de Marseille. White Death ouvre un secteur fictif des Alpes et Last Republic deux rives d’un quartier parisien. Les campagnes à développer comprennent Ground Zero à New York au-delà de l’incursion de West Village, la suite de Neon Graveyard à Tokyo, Paradise Lost sur une île tropicale, Dead Vegas et la zone industrielle Exclusion. Toute reconstruction 1:1 dépend des droits géographiques, de l’attribution des données et des budgets de diffusion.

**Formats à évaluer.** Classic 100, Hardcore 40–60, Last Man Standing 100, Mega Horde 150–200, Ground Zero 60 sans équipement, Nightfall 60, Infected 100, Outbreak PvE 1–4, Endless 1–8, Rescue 4–16, Faction War 100 et jeu hors ligne contre l’IA. Les nombres sont des hypothèses de conception.

**Références de conception.** Warzone, Tarkov, Hunt Showdown et ARC Raiders nourrissent la réflexion sur le risque de rester. World War Z, Days Gone et Left 4 Dead servent à étudier les foules et les silhouettes. The Division, DayZ, Dying Light, Resident Evil, The Walking Dead et Project Zomboid éclairent la survie urbaine. Le monde, les personnages et les ressources visuelles de Massilia ont leur identité propre. Voir les [notes de production et de test](MASSILIA.md) et la [feuille de route](ROADMAP.md).
