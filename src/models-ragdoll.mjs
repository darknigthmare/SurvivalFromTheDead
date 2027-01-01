import { Vector3, Quaternion, Matrix4 } from 'three'
import { obstacles } from './world-layout.mjs'
import { objects as uplandSolids } from './heights-layout.mjs'
import { metroSolids, coachSolids } from './metro-layout.mjs'
import { contactHeight, ramp, kneeRest, thighRest, maxBend, limitAnkle } from './models-motion.mjs'

// A position-based articulated body, local to the render instance. The
// authoritative actor, navigation grid and combat hitboxes remain untouched.
// Absolute tick indices let a delayed network packet skip intermediate poses
// without changing the amount of simulated gravity or the number of solves.
const hz = 72,
  total = 84,
  dt = 1 / hz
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

function barriers(world, actor) {
  const walls = []
  if (!world) return walls
  const { x, y, z } = actor.position
  const add = (box, base = 0) => {
    if (
      base + box.h <= y + 0.04 ||
      Math.abs(box.x - x) > box.w / 2 + 3 ||
      Math.abs(box.z - z) > box.d / 2 + 3
    )
      return
    walls.push({ x: box.x - x, z: box.z - z, halfX: box.w * 0.5, halfZ: box.d * 0.5, top: base + box.h - y })
  }
  if (world.flight?.space) {
    for (const { left, right, back, front, height } of world.flight.space.boxes)
      add({ x: (left + right) / 2, z: (back + front) / 2, w: right - left, d: front - back, h: height })
    return walls
  }
  if (world.phase === 'metro') {
    for (const box of world.metro?.aboard ? coachSolids : metroSolids) add(box)
    return walls
  }
  if (world.phase === 'heights') {
    // The local floor, including a cellar, is at actor Y. Objects on the
    // adjacent storey must never participate in a fall at these X/Z coords.
    for (const box of uplandSolids) if (Math.abs(box.y - y) < 0.15) add(box, box.y)
    return walls
  }
  if (world.phase !== 'ground') return walls
  for (const box of obstacles) add(box)
  for (const box of world.destructibles ?? []) if (box.hp > 0 && !box.open) add(box)
  return walls
}

function projectWall(p, w, sin, cos, sx, sy) {
  const q = p.at,
    r = p.radius * sy
  const dy = q.y * sy - w.top
  if (dy > r) return
  const ox = q.x * sx * cos + q.z * sy * sin - w.x
  const oz = q.z * sy * cos - q.x * sx * sin - w.z
  const px = w.halfX + r - Math.abs(ox),
    pz = w.halfZ + r - Math.abs(oz)
  if (px <= 0 || pz <= 0) return
  if (r - dy <= Math.min(px, pz)) {
    q.y = (w.top + r) / sy
    return
  }
  const dx = px < pz ? Math.sign(ox) * px : 0
  const dz = px < pz ? 0 : Math.sign(oz) * pz
  q.x += (dx * cos - dz * sin) / sx
  q.z += (dx * sin + dz * cos) / sy
}

// Each link has two limits. Equality links fix segment lengths, range
// links act as joint stops or keep opposing knees and elbows apart.
function satisfy(c) {
  const { a, b, min, max, wa, wb } = c
  const dx = b.x - a.x,
    dy = b.y - a.y,
    dz = b.z - a.z
  const d2 = dx * dx + dy * dy + dz * dz
  if (d2 < 1e-12 || (d2 >= min * min && d2 <= max * max)) return
  const d = Math.sqrt(d2)
  const k = 1 - (d < min ? min : max) / d
  a.x += dx * k * wa
  a.y += dy * k * wa
  a.z += dz * k * wa
  b.x -= dx * k * wb
  b.y -= dy * k * wb
  b.z -= dz * k * wb
}

export function createRagdoll(
  mesh,
  b,
  actor,
  { world, impact, side = 1, human = false, lateral = 0, forward = 0, speed = 0 } = {},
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
  const joints = [],
    links = []
  const nodes = Object.create(null)
  const sx = actor.scale.x,
    sy = actor.scale.y
  const sin = Math.sin(actor.rotation.y),
    cos = Math.cos(actor.rotation.y)
  const walls = barriers(world, actor)
  const hx = impact?.x ?? side * 0.28,
    hz0 = impact?.z ?? 1
  const norm = Math.max(0.35, Math.hypot(hx, hz0))
  const impulseX = impact ? (hx * cos - hz0 * sin) / norm : side * 0.21,
    impulseZ = impact ? (hz0 * cos + hx * sin) / norm : 0.977
  const hitSide = impact?.side === -1 ? -1 : impact?.side === 1 ? 1 : side
  const drift = Math.min(1.48, speed * 0.26)
  const region = impact?.region ?? 'torso'
  function node(id, bone, mass, radius, part, offset = []) {
    const pos = startPoint(b[bone], offset)
    const v = new Vector3(lateral * drift, -0.16, -forward * drift)
    const hit = part === region
    const sided = part === 'arm' || part === 'leg'
    const facing = hitSide === 1 ? !id.endsWith('-1') : id.endsWith('-1')
    const force = hit ? (sided ? (facing ? 4.8 : 0.35) : 3.7) : 0.21 + pos.y * 0.91
    v.x += impulseX * force - 0.24 * pos.z * side
    v.z += impulseZ * force + pos.x * side * 0.88
    v.y += force * Math.max(-0.55, Math.min(0.4, impact?.y ?? -0.13))
    // Loss of support bends the knees and lets the hips drop first.
    if (id.startsWith('knee')) v.z -= 1.46
    if (id === 'hips' || id.startsWith('leg')) v.y -= 1.24
    const p = { at: pos, last: pos.clone().addScaledVector(v, -dt), inv: 1 / mass, radius }
    nodes[id] = p
    if (!detached.has(id)) joints.push(p)
  }
  function link(l, r, min, max) {
    if (detached.has(l) || detached.has(r)) return
    const a = nodes[l],
      bb = nodes[r],
      weight = a.inv / (a.inv + bb.inv)
    min ??= a.at.distanceTo(bb.at)
    links.push({ a: a.at, b: bb.at, min, max: max ?? min, wa: weight, wb: 1 - weight })
  }
  node('hips', 'hips', 11, 0.134, 'torso')
  node('chest', 'chest', 9, 0.133, 'torso')
  node('neck', 'head', 5, 0.081, 'head')
  node('crown', 'head', 4, 0.119, 'head', [0, 0.114, 0])
  node('ribs', 'chest', 8, human ? 0.205 : 0.146, 'torso', [0, 0.25, 0.006])
  link('hips', 'chest')
  link('chest', 'neck')
  link('neck', 'crown')
  link('chest', 'ribs')
  link('ribs', 'neck')
  link('chest', 'crown', 0.603, 0.648)
  link('hips', 'neck', 0.586, 0.673)
  link('hips', 'ribs', 0.348, 0.399)
  for (const s of sides) {
    const a = 'arm' + s,
      e = 'elbow' + s,
      h = 'hand' + s
    const l = 'leg' + s,
      k = 'knee' + s,
      f = 'ankle' + s,
      o = 'toe' + s
    node(a, a, 3, 0.091, 'arm')
    node(e, e, 1.9, 0.067, 'arm')
    node(h, h, 0.78, 0.057, 'arm')
    node(l, l, 4.3, 0.092, 'leg')
    node(k, k, 3.8, 0.079, 'leg')
    node(f, f, 1.3, 0.089, 'leg')
    node(o, f, 0.55, 0.045, 'leg', [0, -0.071, -0.161])
    link(l, k)
    link(k, f)
    link(f, o)
    link(a, e)
    link(e, h)
    link('chest', a)
    link(a, 'neck')
    link('ribs', a)
    link('hips', l)
    link('chest', l)
    link(l, a, 0.42, 0.55)
    link(l, f, 0.237, 0.754)
    link(k, o, 0.29, 0.492)
    link(a, h, 0.161, nodes[a].at.distanceTo(nodes[e].at) + nodes[e].at.distanceTo(nodes[h].at) - 0.001)
    link(k, 'chest', 0.326, 0.556)
    link(e, 'ribs', 0.176, 0.58)
    link(h, 'ribs', 0.162, 0.885)
    link(h, 'crown', 0.144, 1.056)
    link(f, 'hips', 0.212, 0.839)
  }
  link('arm-1', 'arm1', 0.4)
  link('leg-1', 'leg1', 0.182)
  link('knee-1', 'knee1', 0.181, 0.717)
  link('ankle-1', 'ankle1', 0.135, 1.144)
  link('elbow-1', 'elbow1', 0.177, 0.954)
  link('leg-1', 'arm1', 0.504, 0.615)
  link('leg1', 'arm-1', 0.504, 0.615)
  const gravity = (9.81 * dt * dt) / sy
  let tick = 0
  function integrate() {
    for (const p of joints) {
      const q = p.at,
        v = p.last
      const contact = q.y <= p.radius + 0.001
      const factor = contact ? 0.718 : 0.993
      const dx = (q.x - v.x) * factor,
        dz = (q.z - v.z) * factor
      const dy = (q.y - v.y) * 0.994
      v.copy(q)
      q.x += dx
      q.z += dz
      q.y += dy - gravity
    }
    // Resolve the first large contact in extra passes. The head or a
    // shoulder often cover several centimetres on the tick of impact.
    let passes = 6
    for (let i = 0; i < passes; i++) {
      for (const c of links) satisfy(c)
      for (const p of joints) {
        if (p.at.y < p.radius) {
          if (p.at.y < p.radius - 0.009) passes = 13
          p.at.y = p.radius
        }
        for (const wall of walls) projectWall(p, wall, sin, cos, sx, sy)
      }
    }
    for (const p of joints) if (p.at.y <= p.radius + 0.0001) p.last.y = p.at.y
  }
  function pose(t) {
    if (tick === total) return
    const end = Math.round(Math.min(1, t) * total)
    for (; tick < end; tick++) integrate()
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
      b[h].rotation.z = s * 0.251 * ramp(t)
    }
    if (human) {
      b.pack.scale.z = 1 - 0.46 * ramp(t, 0.19, 0.68)
      b.receiver.rotation.set(-1.32 * ramp(t, 0.16, 0.71), 0.37 * ramp(t), -0.271 * ramp(t))
    }
    b.root.position.y = 0.001 - contactHeight(mesh)
  }
  return {
    nodes,
    pose,
    links,
    get tick() {
      return tick
    },
    get settled() {
      return tick === total
    },
  }
}
