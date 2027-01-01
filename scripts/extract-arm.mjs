// node scripts/extract-arm.mjs [local folder containing the two source files]
// Pinned MIT FAIR 1 motion excerpts. See src/art/fair-motion.txt.
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { BVHLoader } from 'three/addons/loaders/BVHLoader.js'
import { AnimationMixer, Vector3, Quaternion } from 'three'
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
  const { clip, skeleton } = new BVHLoader().parse(data.toString('utf8'))
  const root = skeleton.bones[0],
    get = (key) => skeleton.getBoneByName(key)
  const mixer = new AnimationMixer(root)
  mixer.clipAction(clip).play()
  const frames = []
  const wrist = (side) => {
    const arm = get(side + 'Arm'),
      elbow = get(side + 'ForeArm'),
      hand = get(side + 'Hand')
    const span = hand.position.length() + elbow.position.length()
    const local = (b) =>
      b
        .getWorldPosition(new Vector3())
        .sub(arm.getWorldPosition(new Vector3()))
        .applyQuaternion(get('Spine3').getWorldQuaternion(new Quaternion()).invert())
        .divideScalar(span)
    return [
      ...local(hand).toArray(),
      ...local(elbow).toArray(),
      hand.rotation.x,
      hand.rotation.y,
      hand.rotation.z,
    ]
  }
  for (const time of clip.tracks[0].times) {
    mixer.setTime(time)
    root.updateMatrixWorld(true)
    frames.push([
      ...wrist('Left'),
      ...wrist('Right'),
      get('Spine2').rotation.x,
      get('Spine2').rotation.y,
      get('Spine2').rotation.z,
    ])
  }
  return frames
}
const dab = await capture('dab'),
  wave = await capture('wave_hello')

// Subtract the chord between endpoints. Animation constraints supply the
// two physical contacts, the source supplies lateral arc and articulation.
function segment(series, start, end, channels) {
  return series.slice(start, end + 1).map((row, index) =>
    channels.map((i) => {
      const t = index / (end - start)
      return Math.round(10000 * (row[i] - series[start][i] * (1 - t) - series[end][i] * t))
    }),
  )
}
const data = {
  mag: segment(dab, 129, 155, [0, 1, 2, 4, 5, 7, 18, 19]),
  reach: segment(wave, 546, 610, [9, 10, 11, 12, 13, 16, 18, 19]),
  weight: segment(wave, 392, 494, [0, 1, 2, 4, 5, 7, 18, 19, 20]),
}
await writeFile(new URL('../src/art/gesture.json', import.meta.url), JSON.stringify(data) + '\n')
