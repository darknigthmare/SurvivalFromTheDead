import * as T from 'three'
import { batch } from './world-batch.mjs'
import { paint, randomSource } from './world-art.mjs'
import { rise } from './heights-layout.mjs'
import { anchors, opening } from './heights-weakpoints.mjs'

const ink = 0x202c35,
  alloy = 0x81796a,
  yellow = 0xeaa843
const pi = Math.PI
// Les deux travées peuvent tomber dans la même trame. Les éclats ont
// chacun une vitesse initiale, une chute sous gravité et un rebond court.
// Leur pose dépend de l'horloge du serveur, y compris si un client revient.
function chips(parent, random, stairs) {
  const n = 32
  const body = new T.InstancedMesh(
    new T.DodecahedronGeometry(1, 0),
    new T.MeshStandardMaterial({ roughness: 1, flatShading: true }),
    n,
  )
  body.instanceMatrix.setUsage(T.DynamicDrawUsage)
  body.frustumCulled = false
  body.visible = false
  parent.add(body)
  const pose = new T.Object3D()
  const particles = Array.from({ length: n }, (_, i) => {
    const step = random(),
      size = 0.035 + random() * 0.103
    const x = stairs ? anchors[0].x + random() * 1.34 - 0.67 : opening.x
    const y = stairs ? 0.91 + step * rise : 0.24 + random() * 2.15
    const z = stairs ? anchors[0].z - 1.11 - 6.92 * step : opening.z - 3.1 + step * 5.9
    const vx = (random() - 0.5) * (stairs ? 2.36 : 5.82),
      vz = (random() - 0.5) * 3.64,
      vy = 1 + random() * 1.87
    const base = stairs ? 0.91 + size * 0.7 : size * 0.65
    const end = (vy + Math.sqrt(vy * vy + 19.62 * Math.max(0, y - base))) / 9.81
    body.setColorAt(i, new T.Color(i % 3 ? 0xb6a483 : 0x5c5146))
    return { x, y, z, vx, vy, vz, size, end, base, delay: random() * 0.12 }
  })
  return (elapsed) => {
    body.visible = elapsed >= 0 && elapsed < 1.88
    if (!body.visible) return
    for (const [i, p] of particles.entries()) {
      const t = Math.max(0, elapsed - p.delay),
        s = Math.min(p.end, t)
      const bounce = Math.max(0, t - p.end)
      const kick = Math.max(0, bounce * (1.15 - 4.905 * bounce))
      const y = t > p.end ? p.base + kick : p.y + p.vy * t - 4.905 * t * t
      pose.position.set(p.x + p.vx * s, y, p.z + p.vz * s)
      pose.rotation.set(6 * s, i + 8 * s, 2 * s)
      const w = t && p.size * Math.min(1, (1.88 - elapsed) * 3)
      pose.scale.set(w * 1.41, w * 0.73, w)
      pose.updateMatrix()
      body.setMatrixAt(i, pose.matrix)
    }
    body.instanceMatrix.needsUpdate = true
  }
}
export function weakpointArt(parent, textures) {
  const random = randomSource(8077)
  const splash = {
    wall: chips(parent, randomSource(337), false),
    stairs: chips(parent, randomSource(338), true),
  }
  const board = paint(768, 288, (c) => {
    for (const [i, t] of ['01   BRÈCHE', '02   VOLÉE', 'T    TREUIL'].entries()) {
      c.fillStyle = i === 2 ? '#11453d' : '#683417'
      c.fillRect(0, i * 96, 768, 96)
      c.fillStyle = '#ffe2a6'
      c.fillRect(0, i * 96, 24, 96)
      c.fillRect(744, i * 96, 24, 96)
      c.font = 'bold 73px "Barlow Condensed",sans-serif'
      c.textAlign = 'center'
      c.fillText(t, 384, i * 96 + 73, 666)
    }
  })
  const mats = { ...textures, wayfinding: board }
  const batches = {}
  const moving = {}
  const fragments = {}
  for (const key of ['wall', 'stairs']) {
    const solid = new T.Group(),
      broken = new T.Group()
    parent.add(solid, broken)
    moving[key] = solid
    fragments[key] = broken
    batches[key] = batch(solid, mats)
  }
  const rubble = batch(fragments.wall, mats)
  const rescue = batch(fragments.stairs, mats)
  const wall = batches.wall
  const { x, z } = opening
  function plate(b, x, y, z, yaw, index) {
    const u = Math.sin(yaw),
      v = Math.cos(yaw)
    b.box(x, y, z, 1.465, 0.336, 0.081, ink, yaw)
    b.wall(
      x + u * 0.046,
      y,
      z + v * 0.046,
      1.39,
      0.264,
      yaw,
      0xffffff,
      'wayfinding',
      1,
      1 / 3,
      0,
      (2 - index) / 3,
    )
    b.box(x, y - 0.47, z, 0.45, 0.52, 0.112, alloy, yaw)
    b.box(x + u * 0.081, y - 0.47, z + v * 0.081, 0.25, 0.36, 0.078, ink, yaw)
    b.box(x + u * 0.137, y - 0.47, z + v * 0.137, 0.114, 0.28, 0.072, yellow, yaw)
    b.box(x + u * 0.145, y - 0.286, z + v * 0.145, 0.173, 0.038, 0.03, 0xffdb79, yaw, 0, 0, 'lit')
  }
  for (const s of [-1, 1]) {
    plate(wall, x + s * 0.255, 1.71, z - 0.635, (s * pi) / 2, 0)
    for (let j = 0; j < 2; j++)
      wall.wall(x + s * 0.18, 0.67 + j * 1.62, z - 1.42, 3.54, 0.169, (s * pi) / 2, 0xffdd97, 'caution', 8, 1)
  }
  for (let i = 0; i < 85; i++) {
    const h = 0.12 + random() * 0.29
    const edge = i % 2 ? 3.01 : -3.01
    const offset = i < 37 ? edge * (0.86 + 0.125 * random()) : 6 * (random() - 0.5)
    const high = i < 37 ? random() * 1.14 : 0.015
    rubble.box(
      x + random() * (i < 37 ? 0.43 : 1.72) - 0.46,
      high,
      z + offset,
      h * 1.44,
      h,
      h * 1.1,
      i % 3 ? 0xb7a58d : 0x5c5146,
      random() * pi,
      random() * 0.7,
      random() * 0.73,
      'rough',
    )
  }
  for (let i = 0; i < 8; i++) {
    const v = z + (i % 2 ? 3.05 : -3.05)
    const y = 0.44 + random() * 2.26
    rubble.beam(
      x,
      y,
      v,
      x + random() - 0.5,
      y + random() - 0.5,
      v + (i % 2 ? -0.67 : 0.54),
      0.021,
      0x755745,
      0.021,
      '',
      true,
    )
  }
  const u = anchors[0].x
  const center = (anchors[0].z + anchors[1].z) / 2
  rescue.box(u, 0.377, center, 2.19, 0.765, 6.83, 0x665c55, 0, 0, 0, 'rough')
  for (let j = 0; j < 69; j++) {
    const t = random()
    rescue.box(
      u + (random() - 0.5) * 1.62,
      0.75 + 0.23 * random(),
      center - 3.13 + 6.26 * t,
      0.3 + random() * 0.46,
      0.22 + random() * 0.19,
      0.52,
      j % 3 ? 0x9f907c : 0x474440,
      random() * 0.48,
      random(),
      random() * 0.5,
      'rough',
    )
  }
  for (const [i, a] of anchors.entries()) {
    const y = rise * i,
      s = i ? -1 : 1
    const edge = center + 3.46 * s
    // Avant la rupture, le boîtier est fixé au garde-corps. La voie
    // piétonne reste dégagée sur toute la hauteur du personnage.
    const rail = u + 0.962
    plate(batches.stairs, rail, y + 1.976, edge, s === 1 ? 0 : pi, 1)
    batches.stairs.pipe(rail, y + 1.087, edge, 0.077, 2.17, alloy)
    plate(rescue, u, y + 1.93, edge, s === 1 ? 0 : pi, 2)
    for (const side of [-1, 1]) rescue.box(u + side * 0.77, y + 1.51, edge, 0.045, 2.98, 0.061, alloy)
    for (const side of [-1, 1]) {
      rescue.pipe(u + side * 0.91, y + 0.56, edge, 0.082, 1.12, yellow)
    }
    rescue.box(u, y + 0.966, edge, 2.14, 0.097, 0.097, yellow)
    rescue.wall(u, y + 0.746, edge + 0.042 * s, 2.02, 0.198, s === 1 ? 0 : pi, 0xffffff, 'caution', 7, 1)
    rescue.box(u, y + 0.012, a.z, 1.51, 0.017, 0.101, yellow)
  }
  for (const sign of [-1, 1]) {
    const v = u + sign * 0.82
    rescue.beam(v, 2.4, center + 3.52, v, 2.4 + rise, center - 3.52, 0.053, alloy, 0.053, '', true)
    rescue.beam(v, 2.22, center + 3.52, v, 2.22 + rise, center - 3.52, 0.041, yellow, 0.041, '', true)
  }
  return {
    batches,
    flush() {
      for (const b of [rubble, rescue, ...Object.values(batches)]) b.flush()
    },
    animate(g) {
      for (const key of ['wall', 'stairs']) {
        const d = g.heights.damage
        const elapsed = g.phaseTime - d?.[key + 'At']
        const fall = d?.[key] ? Math.min(1, Math.max(0, elapsed * 2.7) ** 2) : 0
        splash[key](d?.[key] ? elapsed : -1)
        const group = moving[key]
        group.visible = fall < 1
        fragments[key].visible = !!d?.[key]
        group.position.y = -fall * 3.58
        group.position.x = key === 'wall' ? 0.46 * fall : 0
      }
    },
  }
}
