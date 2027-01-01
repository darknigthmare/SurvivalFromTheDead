// node scripts/extract-arm.mjs [local folder containing the two source files]
// Pinned MIT FAIR 1 motion excerpts. See src/art/fair-motion.txt.
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { skeletonFrames, segment } from './motion-frames.mjs'
const source =
  'https://raw.githubusercontent.com/facebookresearch/AnimatedDrawings/b859684857519c7424da51a0b0862fbd1fd258f4/examples/bvh/fair1/'
const hashes = {
  dab: '99af1697a63b118fa2443c43e6fb533be7f162fdf78e4e7a2be693219da98fac',
  wave_hello: '653598b83ba9d88b836e2cee3c6f53c933adf068bee664750c4c13d4fee4ffe7',
}
async function capture(name) {
  const data = process.argv[2]
    ? await readFile(process.argv[2] + '/' + name + '.bvh')
    : Buffer.from(await (await fetch(source + name + '.bvh')).arrayBuffer())
  if (createHash('sha256').update(data).digest('hex') !== hashes[name])
    throw Error('Source changed · ' + name)
  return skeletonFrames(data)
}
const dab = await capture('dab'),
  wave = await capture('wave_hello')

const data = {
  mag: segment(dab, 129, 155, [0, 1, 2, 4, 5, 7, 18, 19]),
  reach: segment(wave, 546, 610, [9, 10, 11, 12, 13, 16, 18, 19]),
  weight: segment(wave, 392, 494, [0, 1, 2, 4, 5, 7, 18, 19, 20]),
}
await writeFile(new URL('../src/art/gesture.json', import.meta.url), JSON.stringify(data) + '\n')
