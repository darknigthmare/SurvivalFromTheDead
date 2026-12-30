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
await writeFile(folder + '/Jouer.cmd', '@echo off\r\ncd /d "%~dp0"\r\nnode scripts\\serve.mjs\r\npause\r\n')
await writeFile(
  folder + '/LIRE-MOI.txt',
  `SURVIVAL FROM THE DEAD    /    MASSILIA 0.5    /    ESCOUADE

Un seul ordinateur héberge la partie. Il lui faut Node.js 22.12 ou plus récent.
Tous les joueurs utilisent un navigateur compatible WebGL 2 sur le même réseau privé.

1. Décompressez l’archive sur l’ordinateur hôte.
2. Sous Windows, lancez Jouer.cmd. Sur macOS ou Linux, ouvrez un terminal
   dans ce dossier puis exécutez node scripts/serve.mjs
3. Gardez cette fenêtre ouverte. L’hôte joue sur http://127.0.0.1:3000/
   Les autres rejoignent l’adresse du réseau local affichée dans la fenêtre.
   Limitez les connexions au réseau de confiance. Aucun compte n’est requis.
4. Cliquez sur le mode de jeu puis Escouade et Se déployer. Choisissez tous
   la même taille de groupe (2, 3 ou 4) et le même code, par exemple QUAI7.
   Un champ vide lance la recherche automatique. Le code regroupe les joueurs
   et ne constitue pas un mot de passe.
5. Le premier saut entraîne toute l’équipe. Approchez à moins de 2,5 m
   d’un blessé, appuyez sur E puis gardez-le en vue pendant 2 s pour le relever.
   Rejoignez une même balise et tenez 8 s. Le menu ne suspend pas la partie.

Ctrl+C arrête le serveur et clôt les parties en cours. Les progrès sont enregistrés
dans le navigateur de chaque joueur. Le serveur ne conserve aucun profil.
La licence du serveur WebSocket est fournie dans node_modules/ws/LICENSE.
`,
)
