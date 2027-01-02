// Budget de poids, vérifié à chaque PR : node scripts/weight.mjs [dist/index.html]
// Dépasser un plafond est possible, mais se décide ici et dans la PR.
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { pathToFileURL } from 'node:url'

// 0.21 : +1,45 Mo bruts et +1,2 Mo compressés de corps, de vêtements et de
// peaux. C'est le prix de vrais humains à la place des volumes modelés.
// 0.22 : +1,75 Mo bruts et +1,25 Mo compressés. Presque tout vient des
// nouveaux corps, tenues et coiffures ; les 139 véhicules et 110 objets du
// catalogue sont calculés par le code et n'ajoutent aucune image ni modèle.
export const budget = { raw: 24_400_000, gzip: 11_250_000 }
export function weigh(bytes, limits = budget) {
  const size = { raw: bytes.length, gzip: gzipSync(bytes).length }
  return { ...size, over: Object.keys(limits).filter((key) => size[key] > limits[key]) }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = process.argv[2] ?? 'dist/index.html'
  const result = weigh(readFileSync(file))
  const mb = (n) => (n / 1e6).toFixed(2) + ' Mo'
  for (const key of ['raw', 'gzip']) console.log(`${key} · ${mb(result[key])} sur ${mb(budget[key])}`)
  if (result.over.length) {
    console.error(`Budget dépassé (${result.over.join(', ')}) · ${file}`)
    process.exitCode = 1
  }
}
