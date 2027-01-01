// Convert local upper-body motion, independent of capture frequency and limb length.
import { BVHLoader } from 'three/addons/loaders/BVHLoader.js'
import { AnimationMixer, Vector3, Quaternion } from 'three'
export function skeletonFrames(data) {
  const { clip, skeleton } = new BVHLoader().parse(data.toString('utf8'))
  const root = skeleton.bones[0],
    get = (key) => skeleton.getBoneByName(key)
  for (const key of [
    'Spine2',
    'Spine3',
    ...['Left', 'Right'].flatMap((s) => ['Arm', 'ForeArm', 'Hand'].map((part) => s + part)),
  ]) {
    if (!get(key)) throw Error('Articulation BVH manquante ' + key)
  }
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
// Subtract the chord between endpoints. Animation constraints supply the
// two physical contacts, the source supplies lateral arc and articulation.
export function segment(series, start, end, channels) {
  if (
    !Number.isInteger(start) ||
    !Number.isInteger(end) ||
    start < 0 ||
    end > series.length - 1 ||
    end - start < 3
  )
    throw Error('Intervalle de prise invalide')
  return series.slice(start, end + 1).map((row, index) =>
    channels.map((i) => {
      if (!Number.isFinite(row[i])) throw Error('Pose non finie')
      const t = index / (end - start)
      return Math.round(10000 * (row[i] - series[start][i] * (1 - t) - series[end][i] * t))
    }),
  )
}
