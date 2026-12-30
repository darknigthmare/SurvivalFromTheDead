# Survival From The Dead — Bible de jeu 0.7

## La promesse

Un cargo se dépressurise au-dessus de Massilia. La caisse de secours est encore à portée. Le premier infecté s’interpose entre le joueur et la rampe. Plus tard, le même dilemme revient sur le quai. Faut-il tirer pour garder la route ouverte, risquer une ruelle silencieuse ou appeler un bateau que la horde entendra aussi ?

Le projet vise un FPS/TPS photoréaliste mêlant survie, extraction et battle royale. Les trois décisions qui portent le jeu sont le moment du saut, la manière d’orienter la horde et le moment de partir. Chaque option doit avoir une conséquence visible dans le monde.

**Version jouable** — Massilia 0.7 propose le port de 220 × 190 m, les Hautes-Terres de 208 × 208 m et deux stations reliées par la ligne M2, un refuge évolutif, six modes solo et une sortie coopérative à deux, trois ou quatre joueurs. Le fichier autonome permet de jouer en solo. Une escouade requiert un serveur Node.js. Les valeurs de cette page décrivent ce client sauf indication contraire. L’objectif réseau de 100 participants, en solo, duo ou escouade, sur 25 à 45 minutes reste à éprouver.

## Un départ, deux formes de réussite

1. **Préparer.** On peut repartir gratuitement, prendre un lot dans l’entrepôt, acheter une protection ou lire au refuge une bande sauvée à la sortie précédente.
2. **Dead Flight.** Le cargo est jouable dès le départ. On traverse la soute, on peut fouiller à gauche et une seconde contamination survient à 11 s. La rampe permet un saut volontaire. À 24 s, le largage intervient automatiquement. Le parachute protège la descente pendant 6 s. Une correction de trajectoire à basse altitude évite les toits impraticables.
3. **Choisir un quartier.** L’axe central dessert vite le Quai Nord. Les entrepôts à l’est offrent des couloirs entre les conteneurs. À l’ouest, le couvert des rues étroites facilite aussi les embuscades. Au nord-ouest, l’épave M-217 attire les chasseurs d’archives.
4. **Décider de sortir.** Un joueur qui évacue conserve le butin et gagne 50 crédits. Dans un mode compétitif, la disparition du dernier rival provoque la victoire et rapporte 200 crédits. Une seule issue règle la partie. Les crédits et les objets déjà déposés au refuge survivent à la mort.
5. **Revenir.** Le bilan présente pertes, gains, assurance et bande récupérée. Les vingt-deux primes de contrat se retirent une fois chacune. Un objet engagé ne peut pas servir en même temps au refuge.

### Règles des sept modes

| Mode actuel | Menace | Condition de réussite |
| --- | --- | --- |
| Survie classique | Sept rivaux IA et les infectés | Sortir ou finir dernier en vie. |
| Signal perdu | Infectés sous l’orage | Transmettre la boîte noire puis sortir. |
| Dernier survivant | Sept rivaux IA et les infectés | Finir dernier en vie. Toutes les extractions sont fermées. |
| Nuit des hordes | Infectés et nocturnes | Éliminer douze infectés puis sortir. |
| Survie extrême | Sept rivaux IA et les infectés | Même choix qu’en classique, avec un seul chargeur de réserve, un soin et zéro plaque au départ. Les renforts et le lot restent au refuge. La mini-carte, le réticule et les contacts de proximité sont masqués. |
| Siège de Massilia | Trois vagues de vingt secondes sans rivaux | Tenir une minute puis réussir une extraction. Le temps écoulé ouvre la sortie. |
| Escouade | Infectés, ressources communes et blessés à secourir | Défendre une sortie commune en surface ou embarquer ensemble à Saint-Roch. Les équipiers portés peuvent sortir au port. |

### Les quatre types de sortie

| Signal sur la carte | Engagement | Risque |
| --- | --- | --- |
| H — Quai Nord, Digue Est, Place du Fort | Appel d’hélicoptère | Jusqu’à sept infectés supplémentaires tentent de rejoindre la balise. |
| B — Embarcadère | Appel depuis le ponton nord | Jusqu’à trois arrivées supplémentaires. Le quai réduit les possibilités de repli. |
| S — Douanes | Transmettre une bande et actionner la porte | L’alarme attire la population proche et la façade condamne une direction. |
| M — Ligne M2 | Descendre, rétablir les pompes, rejoindre Saint-Roch et réserver une rame | Deux fuites sous tension et une attente qui dépend de la prochaine rame. |

En surface, l’appel lance une défense de 8 s dans un rayon de 5 m. Sortir annule l’appel. La transmission déjà acquise reste valable pour cette partie. Le sas s’ouvre par étapes. L’intérieur du bunker reste hors du secteur jouable.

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
| Métro du Fort à l’ouest | Trésor | Traverser la billetterie pour éviter la rue. L’ascenseur dessert le quai de la ligne M2. |
| Marché des Docks à l’est | Vivres | Exploiter les étals comme couvert ou briser une vitre pour sortir plus vite. |

Le contrat **Reconnaissance** rapporte 320 crédits pour quatre sites visités avec retour en vie, en une ou plusieurs sorties. **Carburant précieux** rémunère 150 m parcourus au volant à hauteur de 240 crédits.

### Rejoindre les Hautes-Terres

Les accès A7 au sud et à l’est du port ouvrent une région solo. La variante courte passe par Bellevue, sa radio au deuxième étage et son toit. Le détour par les bois fait traverser l’autoroute vers le fort. Les fenêtres ouvertes offrent des lignes de tir en contrebas. Les infectés ne changent pas d’étage. Une des quatre radios suffit pour débloquer les deux pistes. Les conditions du mode continuent de s’appliquer.

Un changement de zone suspend la simulation du secteur quitté, avec ses infectés, ses ressources et ses dangers. Le contenu du sac et les blessures voyagent avec le joueur. Le port reste accessible depuis les deux entrées. Le [guide des Hautes-Terres](HAUTEURS.md) décrit les escaliers, le mas et les deux sorties.

### Retrouver son ancien personnage

*Dead Identity* commence avec la perte d’un sac ou de crédits lors d’une mort au sol dans le port. En classique, Signal perdu, Dernier survivant ou Nuit des hordes, la prochaine sortie compatible reprend cette trace. Le joueur retrouve sur le plan le **D** de son ancien personnage devenu un infecté blindé. Si la zone est occupée, le jeu cherche un emplacement à proximité. Une fois cet infecté abattu, le repère suit le sac qui contient les objets perdus et jusqu’à 120 crédits. Le joueur doit le fouiller puis survivre.

La trace est consommée au départ de la prochaine sortie compatible, après le chargement du monde. Une nouvelle mort ne crée qu’une trace. Le mode en équipe, le siège et l’extrême la conservent pour une autre fois. Les armes prêtées et plaques déjà équipées sont exclues. L’abandon volontaire ne crée aucune trace. Le contrat **Dead Identity** rapporte 390 crédits.

### Descendre dans le métro

Le joueur qui atteint la billetterie du Fort peut gagner Saint-Roch en souterrain, fouiller des réserves ou quitter Massilia. L’ascenseur sépare deux simulations. Le temps de la surface se suspend pendant la descente. Les inventaires, blessures et armes restent ceux de la même sortie. En Siège, les portes du métro restent fermées pendant les trois vagues.

La galerie de 134 m comprend deux réserves, dix caches, douze infectés et deux fuites électrifiées. Les flaques et la signalisation mettent en garde contre le passage direct. Le poste central permet de remettre les pompes en route et d’alimenter le quai. La cadence des rames impose de choisir entre un détour pour du butin et une évacuation immédiate.

Le train dessert Saint-Roch toutes les 30 s et y reste 13 s. En solo, on utilise **E** sur le marquage bleu et on défend l’accès pendant 8 s à quai. En escouade, le groupe entre dans l’ascenseur ensemble puis embarque automatiquement quand tout le monde est présent dans la zone réservée. Pendant les huit secondes à bord, surveillez les deux extrémités de la première voiture et relevez tout blessé. Le contrat **Correspondance** vaut 380 crédits. Si le départ est trop proche, l’équipe de conduite annonce la rame suivante. Le premier départ réussi débloque *Dernière rame* pour 330 crédits. Le joueur peut aussi regagner la surface. Les règles du mode priment, y compris la fermeture des évacuations en Dernier survivant.

### Couvert, blessures et crues

Un joueur peut chercher le toit d’un conteneur ou passer au-dessus d’une voiture en appuyant sur **Espace** devant l’obstacle. La réception libre et l’endurance déterminent les possibilités. Les infectés qui tombent réagissent à l’impact. Les corps n’obstruent pas les passages après la mort.

Une fracture empêche de courir et ralentit la marche. Un bras atteint allonge le rechargement. Une hémorragie retire un point de vie par seconde pendant douze secondes. Le soin traite ces lésions. Les caisses médicales contiennent aussi une dose d’antidote. Si le joueur n’en a plus, il peut consommer un soin et deux pièces. **J** ou le sac déclenche l’injection. L’infection retombe à zéro avec 45 secondes d’immunité. Une extraction après injection débloque *Une seconde chance* pour 160 crédits.

Les rideaux métalliques constituent des accès bruyants. On peut les manœuvrer avec **E** ou les détruire. Un étal touché peut s’effondrer sur un passant. L’incendie d’un baril se propage aux obstacles combustibles proches. La pluie abrège la combustion et alimente cinq points bas sur la voirie. L’eau ralentit les déplacements et réduit l’adhérence des pneus.

### Conduire ou rester discret

Jusqu’à six véhicules sont disponibles en solo et en Escouade. Chaque pneu peut céder. Une panne moteur ralentit le véhicule et un réservoir endommagé perd du carburant. Le premier équipier qui monte prend le volant, le deuxième accède au poste de tir. Le break et le blindé disposent de deux sièges arrière. La moto est monoplace. Un pilote qui perd la liaison freine automatiquement. Les équipiers peuvent échanger leur place à l’arrêt. L’évacuation exige de remettre pied à terre. Le break Rive se faufile sur l’avenue. La moto Sillage tourne court au prix d’une protection réduite. Le blindé Bastide ouvre les barricades plus facilement. L’état de la coque et la réserve de carburant sont indépendants. Faire le plein ou réparer impose un arrêt et deux pièces par intervention, sauf prise en charge par l’atelier. L’impact peut renverser un infecté. Le bruit du moteur en attire d’autres.

Avec trois pièces, on peut poser une barricade par **X** ou depuis le sac. La limite de quatre barricades actives oblige à choisir les voies à défendre. Les vitres cèdent sous les tirs, les barils explosent en chaîne et les infectés peuvent utiliser une brèche dès son ouverture. Les murs porteurs restent intacts.

### Financer une spécialité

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

Le serveur regroupe les joueurs qui ont choisi la même taille d’équipe et le même code. Un champ vide lance une recherche automatique. Le premier volontaire qui saute entraîne toute l’escouade. Chaque caisse ne peut être fouillée qu’une fois. L’équipement initial est fourni et les achats du refuge sont préservés.

Un blessé peut être relevé en deux secondes. Un partenaire déclenche l’action, se maintient à moins de 2,5 m et garde le blessé en vue. Le retour se fait avec 55 points de vie. Si tous les membres tombent ou si l’un expire après 25 secondes, la sortie échoue. Une perte de connexion involontaire réserve la place pendant 12 secondes. Le menu laisse tourner la simulation. **Tous à bord** rapporte 240 crédits à la première évacuation réussie. Un ordinateur peut héberger les parties et jouer en même temps. Le serveur conserve le bilan de l’escouade par profil de navigateur. Les stocks du refuge restent dans le navigateur. La fermeture du serveur suspend la sortie sur invitation si un point de reprise a été créé. Le nouvel hôte reprend le fichier de relais et communique une nouvelle invitation. Les invités rejoignent dans le même ordre. Les salons publics sans invitation ne bénéficient pas de ce transfert.

**K** hisse le blessé sur une épaule ou le dépose. Un second porteur déplie un brancard. Le délai de secours s’écoule deux fois moins vite sur une épaule et cinq fois moins vite sur le brancard. Le portage mobilise les deux mains. Le contrat **Frères d’armes** vaut 250 crédits à la première évacuation réussie après un sauvetage. Les [règles d’escouade](ESCOUADE.md) détaillent le comportement dans les couloirs.

### Bâtir et défendre un poste partagé

Une invitation ouverte depuis le lanceur donne accès au **Poste Nord**, au nord-est de la balise du Quai Nord. Les participants votent avant le départ. Ils peuvent conserver les trois matériaux initiaux ou construire un premier niveau. L’option la plus demandée l’emporte, le premier vote concerné tranche une égalité. Chaque joueur reçoit au minimum trois pièces pour construire une barricade par **X**. Le plafond de quatre barricades est commun. Les niveaux 1, 2 et 3 coûtent respectivement trois, cinq et sept matériaux.

| Installation | Effet de chaque niveau |
| --- | --- |
| Fortifications | 35 points de résistance de la radio et une pièce de fabrication par personne |
| Infirmerie | Un soin par personne |
| Atelier | 24 munitions par personne et un matériau produit par sortie |

À pied à moins de 4,8 m du repère **R**, l’équipe déclenche deux vagues. La défense prend 22 secondes et exige la présence d’un survivant à la radio à la fin. La destruction du poste laisse les évacuations disponibles. Le succès rapporte 24 munitions aux survivants et cinq matériaux. La production de base est d’un matériau, même après un échec, et une évacuation en apporte deux de plus. Le règlement de fin de partie enregistre les installations et le stock sur le serveur. La première défense suivie d’une évacuation ouvre le contrat **Radio libre** à 320 crédits.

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

Une horde peut se répartir les points d’impact d’un rideau ou d’une barricade et exploiter la brèche. Tirer en visée permet de traverser jusqu’à deux panneaux légers. Les matériaux, l’angle, la distance et l’arme déterminent les dégâts restants. La perte d’un membre modifie les capacités d’un infecté. Les [règles de combat](PERSONNAGES.md) distinguent les données simulées des effets visuels.

## Direction visuelle, son et lecture

Les indices essentiels doivent être compréhensibles en mouvement. On reconnaît la silhouette du cargo entre les bâtiments, le reflet du feu sur le quai, le voyant de la boîte noire puis les antennes du relais. La pluie et la brume rapprochent l’horizon. L’éclair précède le tonnerre. La météo agit sur la visibilité, les incendies, la marche et la conduite. Son influence sur la perception des IA reste à concevoir.

Les personnages partagent des articulations entre leurs deux niveaux de détail. Les vêtements, les harnais et les armes réagissent différemment à la lumière. Une main accompagne le changement de chargeur, les jambes prennent appui et une blessure modifie la pose. Les chutes suivent une animation articulée. Les modèles du scanner et des véhicules sont exportés de Blender. Les ombres, la pluie occultée par les toits et l’asphalte humide renforcent la lecture des volumes. Les visages et les effets de poussière restent à affiner.

La montre, la radio, la carte, le sac et les postes du refuge ancrent l’interface dans le monde. Le HUD complète ces repères avec du texte et des symboles. Les réglages couvrent champ de vision, sensibilité, mouvement de caméra, contrastes, flashs, radar, aide et touches. Les sous-titres indiquent où les pas, les tirs et les chocs ont été entendus, même avec le son coupé. Les trois palettes tactiques ciblent la protanopie, la deutéranopie et la tritanopie. La séparation directionnelle, les réflexions et le filtrage des obstacles sont testés dans le moteur Web Audio. Leur lisibilité pour les personnes concernées reste à évaluer.

## Suite de la conception

Ce tableau décrit la suite des systèmes déjà jouables et les fonctions encore à créer. Les critères permettent de décider si elles améliorent la partie avant d’agrandir la carte.

| Chantier | Expérience à construire | Critère de validation |
| --- | --- | --- |
| Dead Flight | Vol civil et transport humanitaire, foyer aléatoire en cabine, soute ou équipage, issues bloquées et perte d’altitude. | Chaque disposition laisse une sortie et un parachute de secours. Le PvP reste coupé à bord. |
| Pression régionale | Étendre les groupes du Siège aux autres sorties avec un front guidé par le relief, la météo et les incendies. Toits, tunnels et refuges temporaires. | La population se conserve à l’entrée du champ de vision. La convergence finale est annoncée et les dégâts restent attribuables. |
| Autres évacuations | Convoi routier, avion léger à réparer, ouverture de la deuxième voiture de la M2. Fenêtres, capacité, départs contestables et extraction finale du vainqueur. | La fermeture d’une voie annonce une alternative. Un extrait quitte le classement et garde ses acquis. |
| Survie et coopération | Odeur, fatigue, tremblements, camouflage, alliances et voix de proximité. Étendre le portage des blessés aux transports sanitaires. | Un équipier comprend l’état et le besoin d’un blessé par l’image et le son. Une rue bloquée provoque un détour crédible. |
| Refuge | Étendre l’armurerie, le stand, les communications et la réserve avec infirmerie, dortoir, commandement, marché, hangar et trophées. Faire évoluer les trois spécialistes actuels. | Chaque poste change une décision au départ. Un retour à vide conserve un équipement gratuit. |
| Persistance et réseau | Inventaire unique, assurance, économie, rapprochement des transactions, sauvegarde côté serveur, réplication limitée aux entités pertinentes et migration du serveur sans coupure. | Rejouer deux fois le même résultat ne duplique rien. Valider successivement 8, 32, 64 et 100 connexions. |
| Identité et histoire | Étendre *Dead Identity* aux souterrains et au secteur A7. PNJ, évolution des cartes, réseau d’urgence et opérations mondiales. | Un indice persistant mène à un choix de parcours. La transformation jouable reste réservée au mode dédié pour éviter la transmission d’informations aux survivants. |

**Factions.** Last Horizon coordonne les évacuations. Continuity revendique l’autorité gouvernementale. Les Remnants protègent les civils. Les prochains dossiers exploreront Black Meridian, groupe militaire privé, Genesis et ses scientifiques, le culte Hollow et les indépendants Free Runners.

**Événements envisagés.** Migration, panne électrique, ravitaillement, effondrement, mutant rare, appel de détresse, convoi abandonné, laboratoire, sirène, extraction envahie, train, inondation et fermeture de secteur compléteraient le crash et les tempêtes.

**Territoires.** Massilia s’inspire de Marseille. Les autres régions visées sont Ground Zero à New York, Neon Graveyard à Tokyo, Last Republic à Paris, White Death dans les Alpes, Paradise Lost sur une île tropicale, Dead Vegas et la zone industrielle Exclusion. Toute reconstruction 1:1 dépend des droits géographiques, de l’attribution des données et des budgets de diffusion.

**Formats à évaluer.** Classic 100, Hardcore 40–60, Last Man Standing 100, Mega Horde 150–200, Ground Zero 60 sans équipement, Nightfall 60, Infected 100, Outbreak PvE 1–4, Endless 1–8, Rescue 4–16, Faction War 100 et jeu hors ligne contre l’IA. Les nombres sont des hypothèses de conception.

**Références de conception.** Warzone, Tarkov, Hunt Showdown et ARC Raiders nourrissent la réflexion sur le risque de rester. World War Z, Days Gone et Left 4 Dead servent à étudier les foules et les silhouettes. The Division, DayZ, Dying Light, Resident Evil, The Walking Dead et Project Zomboid éclairent la survie urbaine. Le monde, les personnages et les ressources visuelles de Massilia ont leur identité propre. Voir les [notes de production et de test](MASSILIA.md) et la [feuille de route](ROADMAP.md).
