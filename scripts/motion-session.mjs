// Usage: node scripts/motion-session.mjs session.json /tmp/gesture.json
// Only derived channels leave the session. Do not copy raw files or forms.
import { readFile, writeFile } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'
import { createHash } from 'node:crypto'
import { skeletonFrames, segment } from './motion-frames.mjs'
const [source, output] = process.argv.slice(2)
if (!source || !output) throw Error('Indiquer la fiche de session et une nouvelle destination')
const session = JSON.parse(await readFile(source, 'utf8'))
const channels = {
  mag: [0, 1, 2, 4, 5, 7, 18, 19],
  reach: [9, 10, 11, 12, 13, 16, 18, 19],
  weight: [0, 1, 2, 4, 5, 7, 18, 19, 20],
}
const cache = new Map(),
  curves = {}
for (const [gesture, order] of Object.entries(channels)) {
  const take = session[gesture]
  if (!take?.authorization?.trim() || !take.file?.endsWith('.bvh'))
    throw Error('Prise ou justificatif absent pour ' + gesture)
  const file = resolve(dirname(source), take.file)
  let frames = cache.get(file)
  if (!frames) {
    const data = await readFile(file)
    const hash = createHash('sha256').update(data).digest('hex')
    if (hash !== take.sha256) throw Error('Empreinte de la prise incorrecte')
    frames = { poses: skeletonFrames(data), hash }
    cache.set(file, frames)
  }
  if (take.sha256 !== frames.hash) throw Error('Prise incohérente')
  curves[gesture] = segment(frames.poses, take.first, take.last, order)
  console.log(gesture, curves[gesture].length, 'poses', frames.hash)
}
await writeFile(output, JSON.stringify(curves) + '\n', { flag: 'wx' })
