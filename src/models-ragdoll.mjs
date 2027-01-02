import { Vector3, Quaternion, Matrix4 } from 'three'
import { solveFall } from './body-collapse.mjs'
import { contactHeight, ramp, kneeRest, thighRest, maxBend, limitAnkle } from './models-motion.mjs'

const sides = [-1, 1]
const up = new Vector3(0, 1, 0),
  right = new Vector3(1, 0, 0),
  boot = new Vector3(0, -0.071, -0.161)
const xAxis = new Vector3(),
  yAxis = new Vector3(),
  zAxis = new Vector3(),
  axis = new Vector3()
const rotation = new Quaternion(),
  trunk = new Quaternion(),
  parent = new Quaternion()
const matrix = new Matrix4()
const still = new Quaternion()
const hipTilt = new Quaternion().setFromAxisAngle(right, Math.atan2(0.051, 0.529))
const thighTilt = new Quaternion().setFromAxisAngle(right, -thighRest)
const temp = new Vector3()

function frame(out, left, right, from, to) {
  xAxis.subVectors(right, left).normalize()
  yAxis.subVectors(to, from).normalize()
  zAxis.crossVectors(xAxis, yAxis).normalize()
  xAxis.crossVectors(yAxis, zAxis).normalize()
  return out.setFromRotationMatrix(matrix.makeBasis(xAxis, yAxis, zAxis))
}

function orient(bone, rest, start, end, basis) {
  axis.subVectors(end, start).normalize().applyQuaternion(rotation.copy(basis).invert())
  bone.quaternion.setFromUnitVectors(temp.copy(rest).normalize(), axis)
  basis.multiply(bone.quaternion)
}

// Une main qui touche le sol s'y couche : la paume ne porte pas le corps.
// Le poignet garde l'orientation de l'avant-bras quand il pointe ailleurs.
function rest(bone, s, basis, amount) {
  axis.set(-0.1 * s, -1, -0.24).normalize().applyQuaternion(basis)
  temp.copy(axis)
  temp.y = Math.max(-0.03, temp.y)
  if (temp.x * temp.x + temp.z * temp.z < 0.02) temp.set(0, 0, -1).applyQuaternion(basis).setY(0)
  rotation.setFromUnitVectors(axis, temp.normalize())
  bone.quaternion
    .copy(basis)
    .invert()
    .multiply(rotation)
    .multiply(basis)
    .slerp(still, 1 - amount)
}

// Build one knee plane from the three simulated points. Solving each
// segment with its shortest arc allowed a collapsing knee to bend sideways
// or backwards and left the ankle to absorb the residual twist.
function hinge(b, nodes, l, k, f) {
  yAxis.subVectors(nodes[l].at, nodes[k].at).normalize()
  axis.subVectors(nodes[f].at, nodes[k].at).normalize()
  const bend = Math.min(maxBend, Math.acos(Math.max(-1, Math.min(1, -axis.dot(yAxis)))))
  xAxis.crossVectors(yAxis, axis).normalize()
  if (bend < 0.31) {
    // At full extension the plane is underdetermined. Keep the pelvis
    // as reference instead of depending on the order of rendered frames.
    temp.copy(right).applyQuaternion(b.hips.quaternion)
    if (Math.abs(temp.dot(yAxis)) > 0.98) temp.copy(up).applyQuaternion(b.hips.quaternion)
    temp.addScaledVector(yAxis, -temp.dot(yAxis)).normalize()
    xAxis.lerp(temp, 1 - ramp(bend, 0.055, 0.31)).normalize()
  }
  zAxis.crossVectors(xAxis, yAxis).normalize()
  parent.setFromRotationMatrix(matrix.makeBasis(xAxis, yAxis, zAxis)).multiply(thighTilt)
  b[l].quaternion.copy(b.hips.quaternion).invert().multiply(parent)
  b[k].rotation.set(kneeRest - bend, 0, 0)
  parent.multiply(b[k].quaternion)
}

function startPoint(bone, offset) {
  const pos = new Vector3(...offset)
  while (bone?.isBone) {
    pos.applyQuaternion(bone.quaternion).add(bone.position)
    bone = bone.parent
  }
  return pos
}

export function createRagdoll(
  mesh,
  b,
  actor,
  { world, impact, side = 1, human = false, lateral = 0, forward = 0, speed = 0, fall } = {},
) {
  const omit = mesh.geometry.userData.omit
  const detached = new Set()
  if (omit)
    for (const [i, joint] of mesh.geometry.userData.joints.entries()) {
      if (!omit[i]) continue
      if (joint.name === 'head') detached.add('crown')
      if (joint.name.startsWith('hand')) detached.add(joint.name)
      if (joint.name.startsWith('ankle')) {
        detached.add(joint.name)
        detached.add(joint.name.replace('ankle', 'toe'))
      }
    }

  const solver = solveFall(
    actor,
    { world, impact, side, human, lateral, forward, speed, fall },
    (bone, offset) => startPoint(b[bone], offset),
    detached,
  )
  const { nodes } = solver
  const previous = fall ? Object.values(b).map((j) => [j, j.position.clone(), j.quaternion.clone()]) : null
  function pose(t) {
    if (solver.settled) return
    solver.advance(t)
    const n = nodes
    b.root.position.set(0, 0, 0)
    b.root.rotation.set(0, 0, 0)
    b.hips.position.copy(n.hips.at)
    frame(b.hips.quaternion, n['leg-1'].at, n.leg1.at, n.hips.at, n.chest.at)
    frame(trunk, n['arm-1'].at, n.arm1.at, n.chest.at, n.neck.at).multiply(hipTilt)
    b.chest.quaternion.copy(b.hips.quaternion).invert().multiply(trunk)
    orient(b.head, up, n.neck.at, n.crown.at, parent.copy(trunk))
    b.jaw.rotation.x = human ? 0 : -0.063 - 0.046 * ramp(t)
    for (const s of sides) {
      const l = 'leg' + s,
        k = 'knee' + s,
        f = 'ankle' + s
      hinge(b, n, l, k, f)
      orient(b[f], boot, n[f].at, n['toe' + s].at, parent)
      limitAnkle(b[f])
      const a = 'arm' + s,
        e = 'elbow' + s,
        h = 'hand' + s
      parent.copy(trunk)
      orient(b[a], b[e].position, n[a].at, n[e].at, parent)
      orient(b[e], b[h].position, n[e].at, n[h].at, parent)
      rest(b[h], s, parent, ramp(t, 0.1, 0.7))
    }
    if (human) {
      const flatten = ramp(t, 0.19, 0.68)
      b.pack.scale.z = 1 - (fall ? 0.69 : 0.46) * flatten
      if (fall) {
        b.pack.position.z = 0.154 - 0.043 * flatten
        // The weapon is now in the dropped equipment.
        if (t > 0.18) b.receiver.scale.setScalar(0.0001)
      }
      b.receiver.rotation.set(-1.32 * ramp(t, 0.16, 0.71), 0.37 * ramp(t), -0.271 * ramp(t))
    }
    if (previous && t < 0.24) {
      const step = 1 - ramp(t, 0, 0.24)
      for (const [bone, p, q] of previous) {
        bone.position.lerp(p, step)
        bone.quaternion.slerp(q, step)
      }
    }
    b.root.position.y = fall ? solver.lift : 0.001 - contactHeight(mesh)
  }

  solver.pose = pose
  return solver
}
