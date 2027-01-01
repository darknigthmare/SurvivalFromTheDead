// À passer sur l’entrée standard de Node dans le conteneur local Linux.
// Aucun nom d’hôte, jeton ou contenu de sauvegarde ne sort du conteneur.
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'

const port = Number(process.env.PORT ?? 3000)
const relay =
  process.env.MASSILIA_RELAY ?? resolve(process.env.MASSILIA_DATA || '.massilia', 'Relais.massilia')
function available() {
  const rows = ['tcp', 'tcp6']
    .map((name) => '/proc/net/' + name)
    .filter(existsSync)
    .flatMap((file) => readFileSync(file, 'utf8').trim().split('\n').slice(1))
    .map((s) => s.trim().split(/\s+/))
    .filter((c) => parseInt(c[1].split(':')[1], 16) === port)
  const listening = rows.some((c) => c[3] === '0A')
  // TIME_WAIT ne conserve aucune session applicative. Toutes les autres
  // connexions, même HTTP ou en cours de fermeture, font reporter la mise à jour.
  const connections = rows.filter((c) => !['06', '0A'].includes(c[3])).length
  const checkpoint = existsSync(relay)
  console.log(JSON.stringify({ port, listening, connections, checkpoint }))
  return listening && !connections && !checkpoint
}
for (let n = 0; n < 3; n++) {
  if (n) await wait(6500)
  if (!available()) {
    console.error('Service indisponible, connexion ou reprise détectée. Nouvelle vérification nécessaire.')
    process.exitCode = 1
    break
  }
}
