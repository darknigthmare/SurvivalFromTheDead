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
  'echo MASSILIA 0.6 - HEBERGER ET JOUER',
  'choice /c 234 /n /m "Nombre de joueurs [2,3,4] : "',
  'set /a N=%errorlevel%+1',
  'if exist "runtime\\node.exe" (',
  '  "runtime\\node.exe" scripts\\serve.mjs --listen %N%',
  ') else (',
  '  node scripts\\serve.mjs --listen %N%',
  ')',
  'pause',
  '',
]
await writeFile(folder + '/Jouer.cmd', windows.join('\r\n'))
const unix = `#!/bin/sh
cd "$(dirname "$0")" || exit 1
printf 'Nombre de joueurs [2, 3 ou 4] '
read -r size
case "$size" in 3|4) ;; *) size=2 ;; esac
exec node scripts/serve.mjs --listen "$size"
`
await writeFile(folder + '/Jouer.command', unix, { mode: 0o755 })
await writeFile(
  folder + '/LIRE-MOI.txt',
  `SURVIVAL FROM THE DEAD    /    MASSILIA 0.6    /    HÉBERGER ET JOUER

Un seul ordinateur héberge la partie et peut aussi jouer. Les autres rejoignent
le salon avec un navigateur compatible WebGL 2 sur le même réseau de confiance.

1. Décompressez l’archive. La distribution Windows x64 inclut son propre Node.js.
   Pour l’archive multiplateforme, installez Node.js 22.12 ou ultérieur sur l’hôte.
2. Sous Windows, lancez Jouer.cmd. Sur macOS ou Linux, ouvrez le terminal dans
   ce dossier et lancez sh Jouer.command. Choisissez 2, 3 ou 4 joueurs.
3. Le navigateur de l’hôte s’ouvre. Si nécessaire, utilisez le lien « Sur ce poste ».
   Gardez le terminal ouvert. Communiquez le lien du réseau local aux invités.
   Si plusieurs adresses apparaissent, prenez celle du réseau partagé.
4. Cliquez tous sur Rejoindre le salon. Une fois au complet, le groupe embarque.
   Le premier saut entraîne l’équipe. Pour jouer avec d’autres personnes, le code
   vide active la recherche automatique. Le code regroupe les joueurs.
5. Avec E, relevez un partenaire à moins de 2,5 m pendant deux secondes. Vous avez
   25 secondes. Montez avec E dans un véhicule. Le premier conduit, le deuxième tire.
   À l’arrêt, Espace permet de changer de place ou d’accepter un échange.
   Pour évacuer, descendez et tenez la même balise pendant huit secondes.

Le menu ne met pas la simulation réseau en pause. Ctrl+C dans le terminal ferme
le serveur. Une coupure courte réserve votre place pendant 12 s. Les bilans sont
enregistrés dans .massilia sur l’hôte et associés au navigateur de chaque joueur.
Conservez cette adresse et le même navigateur pour retrouver votre profil.
L’équipement solo reste dans le navigateur. Les parties interrompues ne sont pas
reprises après redémarrage du serveur.

Ce serveur HTTP écoute sur le réseau local, port 3000 par défaut. Gardez-le sur
un réseau privé de confiance. Pour un hébergement distant, utilisez HTTPS/WSS et
un stockage persistant. La licence WebSocket figure dans node_modules/ws/LICENSE.
Dans la distribution Windows, celle de Node.js figure dans runtime/LICENSE.
`,
)
