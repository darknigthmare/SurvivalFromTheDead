import { foot } from './models-motion.mjs'
import {
  IcosahedronGeometry,
  MeshStandardMaterial,
  Color,
  Float32BufferAttribute,
  BufferGeometry,
  Mesh,
  Vector3,
  Quaternion,
  Matrix4,
} from 'three'
import { limbBit, headBit } from './combat-limbs.mjs'
import { clear } from './sim-space.mjs'

// A partition keeps the original buffers, UV islands, LOD skin and material.
// Only a new triangle index is allocated, once per encountered loss pattern.
// Geometry of a different walker sharing this rig must never be edited.
const tables = new WeakMap()
const parts = ['elbow-1', 'elbow1', 'knee-1', 'knee1', 'head']
// Close the exposed joint on the retained skeleton. Nested colours and
// an irregular outline share one indexed LOD-independent material.
const tissue = new MeshStandardMaterial({ roughness: 0.36, vertexColors: true })
let cap
function crossSection(joint, bit) {
  if (!cap) {
    cap = new IcosahedronGeometry(1, 2)
    const p = cap.attributes.position,
      colours = []
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i)
      const n = Math.sin(9 * x + 2 * z) * Math.cos(14 * z)
      const r = 1 + 0.083 * n
      p.setXYZ(i, x * r, p.getY(i) * (0.53 + 0.22 * n), z * r)
      colours.push(
        ...new Color(Math.hypot(x, z) < 0.24 ? 0xb48c6a : n > 0.23 ? 0x8c1f17 : 0x510906).toArray(),
      )
    }
    cap.setAttribute('color', new Float32BufferAttribute(colours, 3))
    cap.computeVertexNormals()
  }
  const end = new Mesh(cap, tissue)
  end.name = 'section-' + bit
  end.scale.setScalar(bit === 16 ? 0.066 : bit > 2 ? 0.063 : 0.048)
  joint.add(end)
  return end
}
function split(source, mask, only = false) {
  let table = tables.get(source)
  if (!table) tables.set(source, (table = new Map()))
  const key = only ? -mask : mask
  if (table.has(key)) return table.get(key)
  const { joints } = source.userData
  const omit = []
  for (const [i, b] of joints.entries()) {
    const bit = parts.indexOf(b.name)
    const hidden = bit < 0 ? omit[b.parent] : mask & (1 << bit)
    omit[i] = !!hidden
  }
  const out = new BufferGeometry()
  for (const [key, attr] of Object.entries(source.attributes)) out.setAttribute(key, attr)
  out.userData = { joints, omit }
  const index = [],
    owner = source.attributes.skinIndex
  const input = source.index.array
  for (let i = 0; i < input.length; i += 3) {
    // Un triangle à cheval part avec le membre : la section reste nette.
    const gone = omit[owner.getX(input[i])] || omit[owner.getX(input[i + 1])] || omit[owner.getX(input[i + 2])]
    if (gone === only) index.push(input[i], input[i + 1], input[i + 2])
  }
  out.setIndex(index)
  table.set(key, out)
  return out
}

function launch(actor, source, b, material, bit, time, impact, world) {
  const bone = parts[Math.log2(bit)]
  if (!bone) return
  const head = bit === headBit
  const leg = bit === 4 || bit === 8
  const side = bit === 1 || bit === 4 ? -1 : 1
  const centre = head
    ? new Vector3(0, 1.638, -0.066)
    : leg
      ? new Vector3(side * 0.091, 0.235, -0.018)
      : new Vector3(side * 0.252, 0.878, -0.062)
  if (!head && !leg) {
    const from = source.userData.joints.find((j) => j.name === bone)
    const to = source.userData.joints.find((j) => j.name === 'hand' + side)
    centre.copy(from).lerp(to, 0.63)
  }
  const geometry = split(source, bit, true)
  const part = new Mesh(geometry, material)
  part.name = 'fragment-' + bone
  part.matrixAutoUpdate = false
  part.castShadow = true
  // The fragment retains its orientation on the first frame, then tumbles
  // independently of the torso. Compute its trajectory in world space.
  actor.updateMatrix()
  let current = b[bone]
  const origin = centre.clone()
  const joint = source.userData.joints.find((j) => j.name === bone)
  const cut = crossSection(part, bit)
  cut.position.copy(joint)
  cut.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), centre.clone().sub(cut.position).normalize())
  origin.sub(cut.position)
  const start = new Quaternion()
  while (current.isBone) {
    origin.applyQuaternion(current.quaternion).add(current.position)
    start.premultiply(current.quaternion)
    current = current.parent
  }
  origin.applyMatrix4(actor.matrix)
  start.premultiply(actor.quaternion)
  const down = head ? 0.108 : leg ? 0.093 : 0.057
  const radius = down * actor.scale.y
  const axis = new Vector3(0.73, side * 0.37, -0.69).normalize()
  const flat = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), actor.rotation.y + side * 1.1)
  if (!head) flat.multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), (side * Math.PI) / 2))
  const rest = actor.position.y + radius
  const launch = head ? 0.69 : 0.96
  const landed = (launch + Math.sqrt(launch * launch + 19.62 * Math.max(0, origin.y - rest))) / 9.81
  const offset = new Matrix4().makeTranslation(-centre.x, -centre.y, -centre.z)
  const pose = new Matrix4(),
    spin = new Quaternion(),
    pos = new Vector3()
  const motion = new Vector3(impact?.x || 0, 0, impact?.z || 0).multiplyScalar(head ? 1.5 : 2.08)
  motion.x += side * 0.94 * Math.cos(actor.rotation.y)
  motion.z -= side * 0.94 * Math.sin(actor.rotation.y)
  // Stop before intersecting nearby cover. This is a visual effect only.
  let limit = landed + 0.24
  if (
    world?.phase === 'ground' ||
    (world?.phase === 'heights' && world.heights?.sight) ||
    (world?.phase === 'metro' && world.metro?.space)
  ) {
    for (let i = 0; i < 9; i++) {
      const t = (limit * (i + 1)) / 9
      pos.copy(origin).addScaledVector(motion, t)
      if (!clear(origin, pos, origin.y, rest, radius, world)) {
        limit = Math.max(0, t - limit / 9)
        break
      }
    }
  }
  actor.add(part)
  return {
    part,
    step(now, dead) {
      const t = Math.max(0, now - time)
      if (dead && t > landed + 0.33 && part.userData.resting) return true
      if (t > 2.12 && !dead) {
        actor.remove(part)
        return false
      }
      const bounce = Math.max(0, t - landed)
      pos
        .copy(origin)
        .addScaledVector(motion, Math.min(limit, t, landed + 0.19 * (1 - Math.exp(-7 * bounce))))
      pos.y =
        t < landed
          ? origin.y + t * (launch - 4.905 * t)
          : rest + Math.max(0, bounce * (1.15 - 4.905 * bounce))
      spin.setFromAxisAngle(axis, Math.min(t, landed + 0.15) * 8.34).multiply(start)
      spin.slerp(flat, Math.min(1, Math.max(0, (t - landed + 0.083) / 0.23)))
      pose.compose(pos, spin, actor.scale)
      part.matrix.copy(actor.matrix).invert().multiply(pose).multiply(offset)
      part.matrixWorldNeedsUpdate = true
      part.userData.resting = t > landed + 0.33
      return true
    },
  }
}

export function fragments(actor, mesh, far, b, lod) {
  const nearSource = mesh.geometry,
    farSource = far.geometry
  const active = [],
    ends = []
  let previous = 0
  return (time, lost, sever, severAt, impact, world, dead) => {
    if (!lost && !previous && !active.length) return
    if (lost !== previous) {
      for (let i = 0; i < parts.length; i++) {
        const bit = 1 << i
        if (lost & bit) ends[i] ??= crossSection(b[parts[i]], bit)
        if (ends[i]) ends[i].visible = !!(lost & bit)
      }
      if (lost & sever && !(previous & sever) && time - severAt < 0.45 && lod.getCurrentLevel() === 0) {
        const part = launch(actor, nearSource, b, far.material, sever, severAt, impact, world)
        if (part) active.push(part)
      }
      mesh.geometry = lost ? split(nearSource, lost) : nearSource
      far.geometry = lost ? split(farSource, lost) : farSource
      if (mesh.userData.caster) mesh.userData.caster.geometry = far.geometry
      if (!lost) {
        for (const entry of active) actor.remove(entry.part)
        active.length = 0
      }
      previous = lost
    }
    if (active.length) actor.updateMatrix()
    for (let i = active.length - 1; i >= 0; i--) if (!active[i].step(time, dead)) active.splice(i, 1)
  }
}

// Shift load onto the intact leg. Knees remain independent of boot meshes.
export function compensate(b, lost, time, pace) {
  const shins = lost & 12
  const both = shins === 12
  if (shins) {
    const sign = shins === 4 ? 1 : -1
    const sway = 0.42 + 0.52 * pace * Math.sin(time * 8.15)
    b.chest.rotation.z += both ? 0 : -sign * 0.131
    b.chest.rotation.x -= 0.128 + Math.max(0, sway) * 0.091
    b.head.rotation.x += 0.138
    b.hips.position.x = both ? 0 : sign * 0.092
    if (both) b.hips.position.y = 0.488 + 0.015 * pace * Math.sin(time * 9.1)
    else {
      // A shortened stride plants the remaining boot below the shifted hips.
      b.hips.position.y = Math.min(0.827, b.hips.position.y - 0.019)
      const dy = b.hips.position.y - 0.118 + sign * 0.091 * Math.sin(b.hips.rotation.z)
      const dz = 0.133 * pace * Math.sin(time * 8.15) + sign * 0.091 * Math.sin(b.hips.rotation.y)
      foot(b, sign, -sign * 0.067, dy, dz, -0.11 * Math.max(0, sway), -sign * 0.076, sign * 0.058)
    }
  }
  for (const s of [-1, 1]) {
    if (lost & limbBit('arm', s)) {
      b['arm' + s].rotation.x *= 0.46
      b['arm' + s].rotation.z += s * 0.281
    }
    if (shins & limbBit('leg', s)) {
      b['leg' + s].rotation.set(
        both ? 0.18 * s * pace * Math.sin(time * 9.1) : 0.28 + pace * 0.225,
        0,
        s * 0.153,
      )
    }
  }
}
