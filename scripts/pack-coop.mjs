import { build } from 'vite'
import { cp, writeFile } from 'node:fs/promises'

// Le dossier de sortie ne contient que le serveur, son client et la dépendance ws avec sa licence.
const folder = 'dist-coop'
await build({
  configFile: false,
  publicDir: false,
  build: {
    ssr: 'scripts/serve.mjs',
    target: 'node22',
    outDir: folder,
    rollupOptions: { output: { entryFileNames: 'scripts/serve.mjs' } },
  },
})
for (const path of ['dist-web', 'node_modules/ws']) {
  await cp(path, folder + '/' + path, { recursive: true })
}
const windows = [
  '@echo off',
  'cd /d "%~dp0"',
  'echo MASSILIA 0.16 - HEBERGER ET JOUER',
  'choice /c 23468 /n /m "Nombre de joueurs [2,3,4 ou 6,8 en PvP] : "',
  'set /a N=%errorlevel%+1',
  'if "%N%"=="6" set N=8',
  'if "%N%"=="5" set N=6',
  'if exist "runtime\\node.exe" (',
  '  "runtime\\node.exe" scripts\\serve.mjs --listen %N%',
  ') else (',
  '  node scripts\\serve.mjs --listen %N%',
  ')',
  'pause',
  '',
]
await writeFile(folder + '/Jouer.cmd', windows.join('\r\n'))
const resumeWindows = [
  windows[0],
  windows[1],
  'echo MASSILIA 0.16 - REPRISE',
  ...windows.slice(7).map((line) => line.replace('--listen %N%', '--resume')),
]
await writeFile(folder + '/Reprendre.cmd', resumeWindows.join('\r\n'))
await writeFile(
  folder + '/Reprendre.command',
  '#!/bin/sh\ncd "$(dirname "$0")" || exit 1\nexec node scripts/serve.mjs --resume\n',
  { mode: 0o755 },
)
await writeFile(
  folder + '/Secours.cmd',
  resumeWindows.map((s) => s.replace('REPRISE', 'SECOURS').replace('--resume', '--standby')).join('\r\n'),
)
await writeFile(
  folder + '/Secours.command',
  '#!/bin/sh\ncd "$(dirname "$0")" || exit 1\nexec node scripts/serve.mjs --standby\n',
  { mode: 0o755 },
)
const unix = `#!/bin/sh
cd "$(dirname "$0")" || exit 1
printf 'Nombre de joueurs [2, 3, 4 ou 6, 8 en PvP] '
read -r size
case "$size" in 3|4|6|8) ;; *) size=2 ;; esac
exec node scripts/serve.mjs --listen "$size"
`
await writeFile(folder + '/Jouer.command', unix, { mode: 0o755 })
await writeFile(
  folder + '/LIRE-MOI.txt',
  `SURVIVAL FROM THE DEAD    /    MASSILIA 0.16    /    HÉBERGER ET JOUER

I déplie le terminal. E change la balise sur le terminal ouvert.
Rabattez-le avec I puis utilisez E pour agir. L active la marche accroupie.
À New York, récupérez A et B puis rejoignez X ou Y ensemble.
M ouvre la carte, B ouvre le sac. En équipe, le temps continue dans les menus.
H vous soigne. N comprime la plaie au bras d’un allié à moins de 2 m.
R change de bras si les deux sont touchés, N interrompt le geste.
En cas de coupure du soignant, un autre équipier peut prendre la relève.
Seul celui qui termine la compression utilise une trousse.

Un seul ordinateur héberge la partie et peut aussi jouer. Les autres rejoignent
le salon avec un navigateur compatible WebGL 2 sur le même réseau de confiance.

1. Décompressez l’archive. La distribution Windows x64 inclut son propre Node.js.
   Pour l’archive multiplateforme, installez Node.js 22.12 ou ultérieur sur l’hôte.
2. Sous Windows, lancez Jouer.cmd. Sur macOS ou Linux, ouvrez le terminal dans
   ce dossier et lancez sh Jouer.command. Choisissez 2, 3 ou 4 joueurs pour une expédition,
   ou 2, 4, 6 ou 8 pour le Carrefour.
3. Le navigateur de l’hôte s’ouvre. Si nécessaire, utilisez le lien « Sur ce poste ».
   Gardez le terminal ouvert. Communiquez le lien du réseau local aux invités.
   Si plusieurs adresses apparaissent, prenez celle du réseau partagé.
4. Partagez le lien complet avec sa clé privée. Votez pour un projet du Poste Nord.
   Cliquez tous sur Rejoindre le salon. Une fois au complet, le groupe embarque.
   Le premier saut entraîne l’équipe. Pour jouer avec d’autres personnes, le code
   vide active la recherche automatique. Le code regroupe les joueurs.
5. Avec E, relevez un partenaire à moins de 2,5 m pendant deux secondes. Vous avez
   25 secondes. Montez avec E dans un véhicule. Le premier conduit, le deuxième tire.
   À l’arrêt, Espace permet de changer de place ou d’accepter un échange.
   Pour évacuer, descendez et tenez la même balise pendant huit secondes.
6. K permet de porter, aider un porteur ou déposer. E relève le blessé au sol.
   Une fois regroupés devant le même ascenseur M, lancez la descente avec E. Activez les
   pompes, réservez le train à Saint-Roch et défendez la rame pendant 8 s.
   Tout le groupe doit être vivant et connecté pour terminer à bord.
7. Sur la carte M, R signale le Poste Nord. Approchez à pied pour défendre la
   radio 22 s. X construit une barricade avec trois pièces. Le sac propose aussi
   la construction et le portage. La défense est facultative.

8. Sur invitation, cochez la préparation au refuge. Chaque joueur choisit son
   arme et un seul lot avec E puis valide au panneau de départ. Les objets
   extraits vont dans le navigateur ou le casier choisi sur le serveur hôte.
9. Voix facultative en écoute seule par défaut. En mode Parler et écouter,
   maintenez Y pour la proximité ou U pour la radio. Dans Pause puis Voix et
   coéquipiers, coupez une personne ou une équipe sur le canal de votre choix.
   Le micro nécessite HTTPS ou localhost. Sur un autre PC en HTTP, écoute seule.
10. Pour passer l’A7, rejoignez la même barrière, freinez, relâchez puis appuyez
    sur E. K permet de charger un blessé à l’arrière d’une ambulance à l’arrêt.
    Le convoi s’arrête au point C. Le kit K permet de réparer l’hydravion en A.

EXPÉDITION, CARREFOUR ET DERNIÈRE VEDETTE
Dans le salon, tous les membres choisissent le même format. En expédition,
votez pour le cargo, le vol civil ou le vol humanitaire. Le premier saut
entraîne le groupe. Au Carrefour, l’ordre d’arrivée alterne les deux camps.
Après le cargo, marquez 35 points. Tenez le poste sans adversaire dans le
cercle pour gagner 1 point par seconde. Chaque adversaire abattu vaut 3 points.
La réanimation reste possible pendant les 8 secondes avant le retour automatique.
Dans Tokyo, rejoignez X avant de monter dans le train. Verrouillez D. Avec E,
votez chacun en R (refuge) ou S (triage). Une nouvelle pression annule le vote.
À égalité, la rame dessert le refuge. Sortez ensemble en Y. Après la mission
du quartier choisi, rejoignez Z et tenez huit secondes pour sauver le butin.
Au port, l’aller-retour V rapporte une balise de 95 CR à partager avant évacuation.
Confirmez tous avec E au coffret V. Le premier pilote, le deuxième réamorce en
cas de panne avec E et peut réduire le bruit du moteur. Les deux vigies ont
chacune une fusée (E). Saut deux fois demande le remorquage sans prime.
Dans Dernière vedette, deux cargos survolent le port. E au ponton nord réserve
une place. Tenez 16 secondes, sans quitter le quai. Les places sont individuelles.
Avant de réserver, E sur la radio du garde-corps propose ou accepte 22 secondes
de trêve. Une double confirmation au même poste permet de rompre le pacte.
Le manifeste final montre les numéros des personnes embarquées.
En expédition depuis Aster 07, K permet de porter le patient puis de le charger
ou de le décharger derrière l’ambulance. Escortez-le jusqu’au hall Saint-Roch.

MARCHÉ ET COMPTE
Sur invitation, rapportez du butin dans le casier de cet hôte. Marché et compte
permet de vendre un lot ou d’acheter avec les crédits gagnés sur le serveur.
Pour associer un autre appareil, ouvrez la même invitation et entrez le code
privé de douze caractères généré par le premier. Le code expire en 2 minutes.
Ne l’envoyez à personne. Mes derniers reçus conserve les huit dernières actions.
Sur deux hôtes associés au même registre, le code fonctionne aussi sur l’autre
hôte. La progression solo reste sur le navigateur.

Le menu ne met pas la simulation réseau en pause. Ctrl+C dans le terminal ferme
le serveur. Une coupure courte réserve votre place pendant 12 s. Les bilans sont
enregistrés dans .massilia sur l’hôte et associés au navigateur de chaque joueur.
Conservez cette adresse et le même navigateur pour retrouver votre profil.
L’équipement solo reste dans le navigateur.

CHANGER DE PC HÔTE OU REPRENDRE
Pendant la partie sur invitation, dans la fenêtre du serveur, tapez S puis Entrée.
Le serveur s’arrête. Conservez le fichier Relais.massilia ou copiez-le à côté du
lanceur sur le nouveau PC, dans une nouvelle extraction du paquet 0.16. Lancez
Reprendre.cmd ou sh Reprendre.command et partagez la nouvelle invitation.
Rejoignez dans le même ordre pour retrouver vos places. Il faut au moins deux
joueurs. Le dernier point automatique date normalement de moins de 5 s de jeu.
Utilisez votre propre fichier de confiance. Les bilans individuels restent sur
l’hôte initial. Le poste partagé accompagne la partie. Le prochain lancement de
Jouer peut remplacer le point de reprise dès que le salon est complet.

RELÈVE AUTOMATIQUE
Sur le premier serveur, tapez R puis Entrée. Donnez le lien /veille du réseau à un
seul hôte de confiance. Sur le deuxième ordinateur, décompressez le jeu dans
un dossier vierge et ouvrez Secours.cmd ou sh Secours.command. Collez le lien
dans les deux minutes. Attendez la confirmation « Partie synchronisée ».
Si le premier hôte s’arrête brutalement, les navigateurs restés ouverts rejoignent
le second automatiquement. Pour le faire volontairement, tapez B puis Entrée sur le
premier. S arrête la partie pour une reprise manuelle. Sans registre partagé, les comptes restent locaux.

Ce serveur HTTP écoute sur le réseau local, port 3000 par défaut. Gardez-le sur
un réseau privé de confiance. Pour Internet, définissez MASSILIA_ORIGIN avec
l’adresse HTTPS sans barre finale et utilisez un proxy HTTPS/WSS sur le même PC
ou fournissez les chemins PEM MASSILIA_CERT et MASSILIA_KEY au serveur.
Ne partagez jamais la clé du certificat. Ne publiez pas le port HTTP tel quel. La licence WebSocket figure dans node_modules/ws/LICENSE.
Dans la distribution Windows, celle de Node.js figure dans runtime/LICENSE.
`,
)
