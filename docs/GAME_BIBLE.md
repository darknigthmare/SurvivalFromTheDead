# Survival From The Dead — Bible de jeu 0.5

## La promesse

Un cargo se dépressurise au-dessus de Massilia. La caisse de secours est encore à portée. Le premier infecté s’interpose entre le joueur et la rampe. Plus tard, le même dilemme revient sur le quai. Faut-il tirer pour garder la route ouverte, risquer une ruelle silencieuse ou appeler un bateau que la horde entendra aussi ?

Le projet vise un FPS/TPS photoréaliste mêlant survie, extraction et battle royale. Les trois décisions qui portent le jeu sont le moment du saut, la manière d’orienter la horde et le moment de partir. Chaque option doit avoir une conséquence visible dans le monde.

**Version jouable** — Massilia 0.5 propose un secteur fictif de 220 × 190 m, un refuge évolutif, six modes solo et une sortie coopérative à deux, trois ou quatre joueurs. Le fichier autonome permet de jouer en solo. Une escouade requiert un serveur Node.js. Les valeurs de cette page décrivent ce client sauf indication contraire. L’objectif réseau de 100 participants, en solo, duo ou escouade, sur 25 à 45 minutes reste à éprouver.

## Un départ, deux formes de réussite

1. **Préparer.** On peut repartir gratuitement, prendre un lot dans l’entrepôt, acheter une protection ou lire au refuge une bande sauvée à la sortie précédente.
2. **Dead Flight.** Le cargo est jouable dès le départ. On traverse la soute, on peut fouiller à gauche et une seconde contamination survient à 11 s. La rampe permet un saut volontaire. À 24 s, le largage intervient automatiquement. Le parachute protège la descente pendant 6 s. Une correction de trajectoire à basse altitude évite les toits impraticables.
3. **Choisir un quartier.** L’axe central dessert vite le Quai Nord. Les entrepôts à l’est offrent des couloirs entre les conteneurs. À l’ouest, le couvert des rues étroites facilite aussi les embuscades. Au nord-ouest, l’épave M-217 attire les chasseurs d’archives.
4. **Décider de sortir.** Un joueur qui évacue conserve le butin et gagne 50 crédits. Dans un mode compétitif, la disparition du dernier rival provoque la victoire et rapporte 200 crédits. Une seule issue règle la partie. Les crédits et les objets déjà déposés au refuge survivent à la mort.
5. **Revenir.** Le bilan présente pertes, gains, assurance et bande récupérée. Les quinze primes de contrat se retirent une fois chacune. Un objet engagé ne peut pas servir en même temps au refuge.

### Règles des sept modes

| Mode actuel | Menace | Condition de réussite |
| --- | --- | --- |
| Survie classique | Sept rivaux IA et les infectés | Sortir ou finir dernier en vie. |
| Signal perdu | Infectés sous l’orage | Transmettre la boîte noire puis sortir. |
| Dernier survivant | Sept rivaux IA et les infectés | Finir dernier en vie. Toutes les extractions sont fermées. |
| Nuit des hordes | Infectés et nocturnes | Éliminer douze infectés puis sortir. |
| Survie extrême | Sept rivaux IA et les infectés | Même choix qu’en classique, avec un seul chargeur de réserve, un soin et zéro plaque au départ. Les renforts et le lot restent au refuge. La mini-carte, le réticule et les contacts de proximité sont masqués. |
| Siège de Massilia | Trois vagues de vingt secondes sans rivaux | Tenir une minute puis réussir une extraction. Le temps écoulé ouvre la sortie. |
| Escouade | Infectés, ressources communes et blessés à secourir | Réunir les membres encore en partie à la même balise et tenir huit secondes debout. |

### Les trois types de sortie

| Signal sur la carte | Engagement | Risque |
| --- | --- | --- |
| H — Quai Nord, Digue Est, Place du Fort | Appel d’hélicoptère | Jusqu’à sept infectés supplémentaires tentent de rejoindre la balise. |
| B — Embarcadère | Appel depuis le ponton nord | Jusqu’à trois arrivées supplémentaires. Le quai réduit les possibilités de repli. |
| S — Douanes | Transmettre une bande et actionner la porte | L’alarme attire la population proche et la façade condamne une direction. |

L’appel lance une défense de 8 s dans un rayon de 5 m. Sortir annule l’appel. La transmission déjà acquise reste valable pour cette partie. Le sas s’ouvre par étapes. L’intérieur du bunker reste hors du secteur jouable.

## Signal perdu — les bandes de Massilia

Le NEX-13 est un syndrome neurologique fictif. La chronologie contradictoire du vol M-217 fournit une piste sur la disparition des équipes d’évacuation. Le joueur ne connaît que les témoignages effectivement rapportés.

**Trajet.** Suivre le losange ambre jusqu’au boîtier orange de l’épave. Interagir à portée et en vue, puis rejoindre le relais assigné. Lancer l’envoi et rester à moins de 4 m de la console, sans obstacle coupant la liaison, pendant 6 s. Une interruption oblige à relancer l’envoi. Tirer, utiliser un soin ou jeter un leurre pendant la transmission reste possible.

| Heure locale | Témoignage | Relais | Doute introduit |
| --- | --- | --- | --- |
| 05 h 42 | Last Horizon, *Le manifeste* | Fret ouest | Pourquoi le pilote est-il aussi sur la liste des évacués ? |
| 06 h 17 | Continuity, *La consigne* | Traverse du Fort | Qui a ordonné la fermeture du port avant le premier appel ? |
| 07 h 03 | Les Remnants, *Deux vols* | Poste central | Deux appareils portent le même matricule. Lequel a décollé ce matin ? |

Une sortie réussie après envoi valide une seule bande. La mort efface la progression de la sortie en cours. Les témoignages se consultent dans **Refuge → Archives NEX-13**. Après le troisième, les trois trajets se rejouent dans l’ordre. Le détour reste facultatif dans les autres modes et ne contourne jamais leurs règles de victoire.

## Les choix sur le terrain

### Quitter le quai

Le port laisse le choix entre une sortie rapide et une expédition plus rentable. Les nouveaux sites ont quatre accès et offrent un abri contre la pluie. Les portiques, cloisons et comptoirs coupent les lignes de vue. En solo, une caisse spécialisée récompense le déplacement jusqu’au cœur du bâtiment.

| Lieu | Ressource | Décision en chemin |
| --- | --- | --- |
| Hôpital Saint-Roch au sud-ouest | Soins | Suivre les lits jusqu’au scanner ou contourner la salle par l’accueil. |
| Commissariat du Port au sud-est | Munitions | Prendre le temps de fouiller les casiers avant le retour vers les quais. |
| Métro du Fort à l’ouest | Trésor | Traverser la billetterie pour éviter la rue. Les quais souterrains sont fermés. |
| Marché des Docks à l’est | Vivres | Exploiter les étals comme couvert ou briser une vitre pour sortir plus vite. |

Le contrat **Reconnaissance** rapporte 320 crédits pour quatre sites visités avec retour en vie, en une ou plusieurs sorties. **Carburant précieux** rémunère 150 m parcourus au volant à hauteur de 240 crédits.

### Conduire ou rester discret

Jusqu’à six véhicules sont disponibles en solo. Le break Rive se faufile sur l’avenue. La moto Sillage tourne court au prix d’une protection réduite. Le blindé Bastide ouvre les barricades plus facilement. L’état de la coque et la réserve de carburant sont indépendants. Faire le plein ou réparer impose un arrêt et deux pièces par intervention, sauf prise en charge par l’atelier. L’impact peut renverser un infecté. Le bruit du moteur en attire d’autres.

Avec trois pièces, on peut poser une barricade par **X** ou depuis le sac. La limite de quatre barricades actives oblige à choisir les voies à défendre. Les vitres cèdent sous les tirs, les barils explosent en chaîne et les infectés peuvent utiliser une brèche dès son ouverture. Les murs porteurs restent intacts.

### Financer une spécialité

Le premier choix engage presque tout le capital initial de 250 crédits. Chaque niveau du groupe électrogène coûte 110 et alimente une installation, dans la limite de trois. Une fois son poste ouvert, un spécialiste rejoint le refuge pour 85 crédits. Une seule personne est de garde à la fois. Le changement de garde est gratuit. Les postes restent acquis après une mort.

| Poste | Coût | À chaque sortie solo standard | Personne de garde |
| --- | --- | --- | --- |
| Laboratoire NEX-13 | 130 | Un soin supplémentaire | Aïcha retire 15 points d’infection de plus par soin. |
| Atelier mécanique | 90 | Un plein et une réparation gratuits | Yanis réduit d’un tiers la dépense de carburant. |
| Armurerie renforcée | 125 | Un chargeur de réserve | Lina prépare quatre pièces si le sac le permet. |

### Ne laisser personne à terre

Le serveur regroupe les joueurs qui ont choisi la même taille d’équipe et le même code. Un champ vide lance une recherche automatique. Le premier volontaire qui saute entraîne toute l’escouade. Chaque caisse ne peut être fouillée qu’une fois. L’équipement initial est fourni et les achats du refuge sont préservés.

Un blessé peut être relevé en deux secondes. Un partenaire déclenche l’action, se maintient à moins de 2,5 m et garde le blessé en vue. Le retour se fait avec 55 points de vie. Si tous les membres tombent ou si l’un expire après 25 secondes, la sortie échoue. Une perte de connexion involontaire réserve la place pendant 12 secondes. Le menu laisse tourner la simulation. **Tous à bord** rapporte 240 crédits à la première évacuation réussie. La sauvegarde des gains reste locale.

## Living Horde — la menace a un corps

Les infectés convergent par les rues praticables. Les tirs, les cris, un leurre, un relais et les secours modifient leurs priorités. Plusieurs corps au contact freinent le joueur. Les obstacles protègent des tirs et modifient les trajets. Aucun cercle ne retire de points de vie. Hors Siège, le premier renfort arrive après 10 s au sol, puis l’intervalle entre les vagues diminue jusqu’à 6 s. Ces modes admettent 40 acteurs locaux, rivaux et corps encore animés compris.

**Siège de Massilia** suit une réserve de 720 infectés répartis sur 18 groupes. Six axes se réveillent à chaque vague. Les groupes éloignés convergent vers le bruit. Les corps proches apparaissent hors des lignes de vue dégagées et sont les seuls à attaquer. Le plafond monte progressivement à 72 acteurs individuels, ou 48 avec le rendu économique. Appeler les secours accélère les renforts. Le contrat **Dernier rempart** rapporte 460 crédits après une extraction réussie.

| Infecté | Signe distinctif et comportement | Réponse du joueur |
| --- | --- | --- |
| Marcheur | Avance lentement et encombre les voies étroites. | L’attirer hors de la rue avant de la traverser. |
| Coureur | Réduit vite l’écart en terrain ouvert. | Garder un chargeur disponible pendant les traversées. |
| Brute | Gabarit massif, 235 points de vie, frappe puissante. | Exploiter sa lenteur et éviter le corps à corps. |
| Blindé | Plaque cassable au torse. | Viser la tête ou concentrer les tirs sur la plaque. |
| Dormeur | Recroquevillé, absent du radar tant qu’il dort. Le sprint le réveille de plus loin. | Marcher ou déclencher son réveil à distance. |
| Hurleur | Lève les bras. Après 0,8 s, son cri rallie pendant 6 s les infectés à 38 m ou moins. | Interrompre la préparation. Après le cri, déplacer le combat. |
| Grimpeur | Prend appui sur des obstacles atteignant 1,55 m si la réception est libre. | Chercher un mur haut ou couvrir la réception. |
| Nocturne | Grogne puis accélère de nuit à moyenne distance. | Se décaler et exploiter l’intervalle entre deux charges. |

Le sac de 15 kg impose des choix entre munitions, soins, vivres, plaques et pièces. Deux pièces donnent un leurre sonore de 6 s. Le soin réduit aussi l’infection. Les plaques de départ coûtent 80 crédits et la trousse 60. Pour 45 crédits, l’assurance restitue un seul renfort après une mort, en priorité les plaques. Le butin trouvé sur place reste exposé. La progression vise des alternatives tactiques et exclut le paiement réel pour gagner ou garantir une fuite.

## Direction visuelle, son et lecture

Les indices essentiels doivent être compréhensibles en mouvement. On reconnaît la silhouette du cargo entre les bâtiments, le reflet du feu sur le quai, le voyant de la boîte noire puis les antennes du relais. La pluie et la brume rapprochent l’horizon. L’éclair précède le tonnerre. La météo de la version actuelle agit sur la présentation et la visibilité du joueur. Son influence sur la perception des IA reste à concevoir.

Les personnages partagent des articulations entre leurs deux niveaux de détail. Les vêtements, les harnais et les armes réagissent différemment à la lumière. Une main accompagne le changement de chargeur, les jambes prennent appui et une blessure modifie la pose. Les chutes suivent une animation articulée. Les modèles du scanner et des véhicules sont exportés de Blender. Les ombres, la pluie occultée par les toits et l’asphalte humide renforcent la lecture des volumes. Les visages et les effets de poussière restent à affiner.

La montre, la radio, la carte, le sac et les postes du refuge ancrent l’interface dans le monde. Le HUD complète ces repères avec du texte et des symboles. Les réglages couvrent champ de vision, sensibilité, mouvement de caméra, contrastes, flashs, radar, aide et touches. Les sous-titres directionnels et les profils de daltonisme dédiés restent à tester.

## Suite de la conception

Ce tableau décrit la suite des systèmes déjà jouables et les fonctions encore à créer. Les critères permettent de décider si elles améliorent la partie avant d’agrandir la carte.

| Chantier | Expérience à construire | Critère de validation |
| --- | --- | --- |
| Dead Flight | Vol civil et transport humanitaire, foyer aléatoire en cabine, soute ou équipage, issues bloquées et perte d’altitude. | Chaque disposition laisse une sortie et un parachute de secours. Le PvP reste coupé à bord. |
| Pression régionale | Étendre les groupes du Siège aux autres sorties avec un front guidé par le relief, la météo et les incendies. Toits, tunnels et refuges temporaires. | La population se conserve à l’entrée du champ de vision. La convergence finale est annoncée et les dégâts restent attribuables. |
| Autres évacuations | Train à horaire fixe, convoi routier, avion léger à réparer. Fenêtres, capacité, départs contestables et extraction finale du vainqueur. | La fermeture d’une voie annonce une alternative. Un extrait quitte le classement et garde ses acquis. |
| Survie et coopération | Blessures localisées, odeur, fatigue, tremblements, camouflage, transport des blessés, alliances et voix de proximité. Étendre véhicules et barricades aux escouades. | Un équipier comprend l’état et le besoin d’un blessé par l’image et le son. Une rue bloquée provoque un détour crédible. |
| Refuge | Étendre l’armurerie, le stand, les communications et la réserve avec infirmerie, dortoir, commandement, marché, hangar et trophées. Faire évoluer les trois spécialistes actuels. | Chaque poste change une décision au départ. Un retour à vide conserve un équipement gratuit. |
| Persistance et réseau | Inventaire unique, assurance, économie, rapprochement des transactions, sauvegarde côté serveur, réplication limitée aux entités pertinentes et reprise après redémarrage. | Rejouer deux fois le même résultat ne duplique rien. Valider successivement 8, 32, 64 et 100 connexions. |
| Identité et histoire | *Dead Identity*, personnage précédent devenu infecté, récupération d’équipement perdu, PNJ, évolution des cartes, réseau d’urgence et opérations mondiales. | Un indice persistant mène à un choix de parcours. La transformation jouable reste réservée au mode dédié pour éviter la transmission d’informations aux survivants. |

**Factions.** Last Horizon coordonne les évacuations. Continuity revendique l’autorité gouvernementale. Les Remnants protègent les civils. Les prochains dossiers exploreront Black Meridian, groupe militaire privé, Genesis et ses scientifiques, le culte Hollow et les indépendants Free Runners.

**Événements envisagés.** Migration, panne électrique, ravitaillement, effondrement, mutant rare, appel de détresse, convoi abandonné, laboratoire, sirène, extraction envahie, train, inondation et fermeture de secteur compléteraient le crash et les tempêtes.

**Territoires.** Massilia s’inspire de Marseille. Les autres régions visées sont Ground Zero à New York, Neon Graveyard à Tokyo, Last Republic à Paris, White Death dans les Alpes, Paradise Lost sur une île tropicale, Dead Vegas et la zone industrielle Exclusion. Toute reconstruction 1:1 dépend des droits géographiques, de l’attribution des données et des budgets de diffusion.

**Formats à évaluer.** Classic 100, Hardcore 40–60, Last Man Standing 100, Mega Horde 150–200, Ground Zero 60 sans équipement, Nightfall 60, Infected 100, Outbreak PvE 1–4, Endless 1–8, Rescue 4–16, Faction War 100 et jeu hors ligne contre l’IA. Les nombres sont des hypothèses de conception.

**Références de conception.** Warzone, Tarkov, Hunt Showdown et ARC Raiders nourrissent la réflexion sur le risque de rester. World War Z, Days Gone et Left 4 Dead servent à étudier les foules et les silhouettes. The Division, DayZ, Dying Light, Resident Evil, The Walking Dead et Project Zomboid éclairent la survie urbaine. Le monde, les personnages et les ressources visuelles de Massilia ont leur identité propre. Voir les [notes de production et de test](MASSILIA.md) et la [feuille de route](ROADMAP.md).
