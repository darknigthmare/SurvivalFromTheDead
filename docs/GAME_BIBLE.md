# Survival From The Dead — Bible de jeu 0.4

## La promesse

Un cargo se dépressurise au-dessus de Massilia. La caisse de secours est encore à portée. Le premier infecté s’interpose entre le joueur et la rampe. Plus tard, le même dilemme revient sur le quai. Faut-il tirer pour garder la route ouverte, risquer une ruelle silencieuse ou appeler un bateau que la horde entendra aussi ?

Le projet vise un FPS/TPS photoréaliste mêlant survie, extraction et battle royale. Les trois décisions qui portent le jeu sont le moment du saut, la manière d’orienter la horde et le moment de partir. Chaque option doit avoir une conséquence visible dans le monde.

**Version jouable** — Massilia 0.4 propose un secteur fictif de 160 × 160 m, un refuge et des parties courtes en solo contre l’IA. Les valeurs de cette page décrivent ce client sauf indication contraire. L’objectif réseau de 100 participants, en solo, duo ou escouade, sur 25 à 45 minutes reste à éprouver.

## Un départ, deux formes de réussite

1. **Préparer.** On peut repartir gratuitement, prendre un lot dans l’entrepôt, acheter une protection ou lire au refuge une bande sauvée à la sortie précédente.
2. **Dead Flight.** Le cargo est jouable dès le départ. On traverse la soute, on peut fouiller à gauche et une seconde contamination survient à 11 s. La rampe permet un saut volontaire. À 24 s, le largage intervient automatiquement. Le parachute protège la descente pendant 6 s. Une correction de trajectoire à basse altitude évite les toits impraticables.
3. **Choisir un quartier.** L’axe central dessert vite le Quai Nord. Les entrepôts à l’est offrent des couloirs entre les conteneurs. À l’ouest, le couvert des rues étroites facilite aussi les embuscades. Au nord-ouest, l’épave M-217 attire les chasseurs d’archives.
4. **Décider de sortir.** Un joueur qui évacue conserve le butin et gagne 50 crédits. Dans un mode compétitif, la disparition du dernier rival provoque la victoire et rapporte 200 crédits. Une seule issue règle la partie. Les crédits et les objets déjà déposés au refuge survivent à la mort.
5. **Revenir.** Le bilan présente pertes, gains, assurance et bande récupérée. Les onze primes de contrat se retirent une fois chacune. Un objet engagé ne peut pas servir en même temps au refuge.

### Règles des cinq modes

| Mode actuel | Menace | Condition de réussite |
| --- | --- | --- |
| Survie classique | Sept rivaux IA et les infectés | Sortir ou finir dernier en vie. |
| Signal perdu | Infectés sous l’orage | Transmettre la boîte noire puis sortir. |
| Dernier survivant | Sept rivaux IA et les infectés | Finir dernier en vie. Toutes les extractions sont fermées. |
| Nuit des hordes | Infectés et nocturnes | Éliminer douze infectés puis sortir. |
| Survie extrême | Sept rivaux IA et les infectés | Même choix qu’en classique, avec un seul chargeur de réserve, un soin et zéro plaque au départ. Les renforts et le lot restent au refuge. La mini-carte, le réticule et les contacts de proximité sont masqués. |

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

## Living Horde — la menace a un corps

Les infectés convergent par les rues praticables. Les tirs, les cris, un leurre, un relais et les secours modifient leurs priorités. Plusieurs corps au contact freinent le joueur. Les obstacles protègent des tirs et modifient les trajets. Aucun cercle ne retire de points de vie. Le premier renfort arrive après 10 s au sol, puis l’intervalle entre les vagues diminue jusqu’à 6 s. Le plafond de 40 acteurs locaux inclut les rivaux et les corps encore animés.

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

La montre, la radio, la carte, le sac et les postes du refuge ancrent l’interface dans le monde. Le HUD complète ces repères avec du texte et des symboles. Les réglages couvrent champ de vision, sensibilité, mouvement de caméra, contrastes, flashs, radar, aide et touches. Les sous-titres directionnels et les profils de daltonisme dédiés restent à tester.

## Suite de la conception

Ces pistes restent à réaliser. Les critères permettent de décider si elles améliorent la partie avant d’agrandir la carte.

| Chantier | Expérience à construire | Critère de validation |
| --- | --- | --- |
| Dead Flight | Vol civil et transport humanitaire, foyer aléatoire en cabine, soute ou équipage, issues bloquées et perte d’altitude. | Chaque disposition laisse une sortie et un parachute de secours. Le PvP reste coupé à bord. |
| Pression régionale | Groupes simulés hors écran, front irrégulier guidé par relief, bruit, météo et incendies. Toits, tunnels et refuges temporaires. | La population se conserve à l’entrée du champ de vision. La convergence finale est annoncée et les dégâts restent attribuables. |
| Autres évacuations | Train à horaire fixe, convoi routier, avion léger à réparer. Fenêtres, capacité, départs contestables et extraction finale du vainqueur. | La fermeture d’une voie annonce une alternative. Un extrait quitte le classement et garde ses acquis. |
| Survie et coopération | Blessures localisées, odeur, fatigue, tremblements, camouflage, réanimation, alliances et voix de proximité. Parkour, véhicules, barricades, artisanat, électricité et destruction. | Un équipier comprend l’état et le besoin d’un blessé par l’image et le son. Une rue bloquée provoque un détour crédible. |
| Refuge | Étendre l’armurerie, le stand, les communications et la réserve avec atelier, infirmerie, laboratoire, garage, dortoir, commandement, marché, hangar et trophées. | Chaque poste change une décision au départ. Un retour à vide conserve un équipement gratuit. |
| Persistance et réseau | Inventaire unique, assurance, économie, rapprochement des transactions, serveur autoritaire, réplication par intérêt, reconnexion. | Rejouer deux fois le même résultat ne duplique rien. Valider successivement 8, 32, 64 et 100 connexions. |
| Identité et histoire | *Dead Identity*, personnage précédent devenu infecté, récupération d’équipement perdu, PNJ, évolution des cartes, réseau d’urgence et opérations mondiales. | Un indice persistant mène à un choix de parcours. La transformation jouable reste réservée au mode dédié pour éviter la transmission d’informations aux survivants. |

**Factions.** Last Horizon coordonne les évacuations. Continuity revendique l’autorité gouvernementale. Les Remnants protègent les civils. Les prochains dossiers exploreront Black Meridian, groupe militaire privé, Genesis et ses scientifiques, le culte Hollow et les indépendants Free Runners.

**Événements envisagés.** Migration, panne électrique, ravitaillement, effondrement, mutant rare, appel de détresse, convoi abandonné, laboratoire, sirène, extraction envahie, train, inondation et fermeture de secteur compléteraient le crash et les tempêtes.

**Territoires.** Massilia s’inspire de Marseille. Les autres régions visées sont Ground Zero à New York, Neon Graveyard à Tokyo, Last Republic à Paris, White Death dans les Alpes, Paradise Lost sur une île tropicale, Dead Vegas et la zone industrielle Exclusion. Toute reconstruction 1:1 dépend des droits géographiques, de l’attribution des données et des budgets de diffusion.

**Formats à évaluer.** Classic 100, Hardcore 40–60, Last Man Standing 100, Mega Horde 150–200, Ground Zero 60 sans équipement, Nightfall 60, Infected 100, Outbreak PvE 1–4, Endless 1–8, Rescue 4–16, Faction War 100 et jeu hors ligne contre l’IA. Les nombres sont des hypothèses de conception.

**Références de conception.** Warzone, Tarkov, Hunt Showdown et ARC Raiders nourrissent la réflexion sur le risque de rester. World War Z, Days Gone et Left 4 Dead servent à étudier les foules et les silhouettes. The Division, DayZ, Dying Light, Resident Evil, The Walking Dead et Project Zomboid éclairent la survie urbaine. Le monde, les personnages et les ressources visuelles de Massilia ont leur identité propre. Voir les [notes de production et de test](MASSILIA.md) et la [feuille de route](ROADMAP.md).
