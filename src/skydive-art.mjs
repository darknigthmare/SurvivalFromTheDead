import { exitPose, smooth } from './exit-path.mjs'
import * as T from 'three'
import { createActor } from './models-actors.mjs'
import { Assembly } from './models-geometry.mjs'
import { lofts, paint } from './cabin-finish.mjs'
import { batch } from './world-batch.mjs'
import { randomSource } from './world-art.mjs'

const sat = (x) => Math.max(0, Math.min(x, 1))
const sin = Math.sin
const angleDelta = (a, b) => Math.atan2(sin(a - b), Math.cos(a - b))
const open = (d, pose) => d.open * (pose ? smooth((pose.age - 0.28) / 0.83) : 1)
const chase = (pose) => (pose ? smooth((pose.age - 0.31) / 0.8) : 1)
function silk() {
  const rand = randomSource(678)
  return paint(256, 256, (c, w, h) => {
    c.fillStyle = '#eeeae5'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 256; i++) {
      c.fillStyle = 'rgba(12,21,28,' + rand() * 0.07 + ')'
      c.fillRect(i, 0, 1, 256)
      c.fillRect(0, i, 256, 1)
    }
    for (let i = 0; i < 3; i++) {
      c.fillStyle = '#18202a77'
      c.fillRect(3 * i, 0, 1, 256)
      c.fillRect(0, i * 3, 256, 1)
    }
  })
}
const span = 4.5
function chute(id) {
  const wing = new T.Group(),
    suspension = new T.Group()
  const a = lofts(wing, silk(), 0x242423)
  const lines = batch(suspension, {})
  const sail = [0x30414d, 0x444f31, 0xb38a5d, 0x42404c][id % 4]
  function position(i, u, v, upper) {
    const f = (i + u - 5) / 5
    return [
      span * sin(f * 1.04),
      -0.1 -
        1.42 * f * f +
        (upper ? 0.25 : -0.13) * (0.65 + 0.35 * sin(Math.PI * u)) * (1 - v ** 2) +
        0.18 * sin(Math.PI * v),
      -1.82 + 3.54 * v + 0.28 * f * f,
    ]
  }
  for (let i = 0; i < 10; i++) {
    for (const top of [true, false]) {
      const tint = i === 1 || i === 8 ? 0xea692e : i === 2 || i === 7 ? 0xe2dbbf : sail
      a.surface(9, 12, (u, v) => [...position(i, u, v, top), 0.77 + 0.23 * sin(Math.PI * u) ** 0.54], tint)
    }
    for (const at of [0, 1])
      a.surface(
        2,
        12,
        (u, v) => {
          const p = position(i, at, v, true),
            q = position(i, at, v, false)
          return [p[0], q[1] + u * (p[1] - q[1]), p[2]]
        },
        sail,
      )
    a.surface(
      9,
      1,
      (u, v) => {
        const p = position(i, u, 0.035, false)
        return [p[0], p[1] + v * 0.23, p[2]]
      },
      0x172327,
    )
  }
  for (let i = 0; i <= 10; i++)
    for (const v of [0.09, 0.77]) {
      const [x, y, z] = position(i, 0, v, false)
      const s = i < 5 ? -1 : 1
      lines.beam(s * 0.29, 0.52, -0.13, x, 5.4 + y, z, 0.014, 0xa5aaa0, 0.014)
    }
  for (const s of [-1, 1]) {
    lines.beam(s * 0.19, 0, 0, s * 0.29, 0.54, -0.13, 0.052, 0x31332b, 0.021)
    lines.beam(s * 0.245, 0.3, -0.08, s * 0.29, 0.45, -0.13, 0.064, 0xd97526, 0.022)
  }
  a.flush()
  lines.flush()
  return { wing, suspension }
}
function gloves(side) {
  const group = new T.Group(),
    g = new Assembly()
  const sleeve = 0x5e6451,
    leather = 0x403f35,
    rubber = 0x202528
  const arm = [side * 0.132, -0.208, 0.263]
  g.tube(sleeve, arm, [0, -0.016, 0.03], 0.085, 16, 0.049)
  for (let i = 0; i < 7; i++) {
    const k = i * 0.05 + 0.056
    const at = (f) => [arm[0] * f, -0.016 + arm[1] * f, 0.03 + 0.233 * f]
    g.tube(i < 4 ? rubber : sleeve, at(k), at(k + 0.05), 0.052 + i * 0.0017, 16, 0.056 + i * 0.0016)
  }
  g.oval(leather, 0, 0, -0.009, 0.12, 0.08, 0.134, 16)
  g.oval(rubber, 0, 0.026, -0.024, 0.084, 0.035, 0.086, 16)
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.024,
      z = -0.11 + Math.abs(i - 1) * 0.008
    g.tube(leather, [x, 0, -0.038], [x * 1.31, 0.001, z], 0.0145, 10, 0.012)
    g.oval(rubber, x, 0.017, -0.052, 0.025, 0.02, 0.036)
    g.tube(rubber, [x * 1.31, 0.001, z], [x * 1.44, 0.012, z - 0.032], 0.012, 10, 0.01)
    g.oval(rubber, x * 1.44, 0.012, z - 0.032, 0.02, 0.02, 0.02)
  }
  g.tube(leather, [-side * 0.029, 0, 0], [-side * 0.077, -0.012, -0.051], 0.024, 12, 0.015)
  g.oval(rubber, -side * 0.077, -0.012, -0.05, 0.033, 0.031, 0.034)
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.69 })
  group.add(new T.Mesh(g.build(), mat))
  return group
}

function jumper(id) {
  const root = new T.Group(),
    pivot = new T.Group(),
    { wing, suspension } = chute(id)
  const body = createActor('player', id, undefined, true)
  pivot.add(body)
  body.position.y = -1
  const kit = batch(pivot, {})
  kit.box(0, 0.27, 0.198, 0.408, 0.61, 0.189, 0x59593b)
  for (const s of [-1, 1]) {
    kit.box(0.117 * s, 0.28, 0.293, 0.059, 0.61, 0.034, 0x202522)
    kit.box(0.161 * s, 0.22, -0.134, 0.05, 0.54, 0.037, 0x524d3e, 0, 0, -0.155 * s)
    kit.box(0.158 * s, 0.23, -0.161, 0.057, 0.044, 0.022, 0xd57526)
  }
  kit.box(0, 0.21, 0.309, 0.412, 0.068, 0.017, 0x292925)
  kit.flush()
  root.add(pivot, wing, suspension)
  function update(p, t, local, s, pose) {
    const d = p.descent,
      anchor = pose ?? p,
      spread = pose?.reach ?? 1,
      k = open(d, pose),
      steady = !!s.motion
    const tug = sin(k * Math.PI)
    const angle = steady ? -0.145 * d.bank + 0.04 * sin(t * 3) : 0
    root.position.set(anchor.x, anchor.y + 1, anchor.z)
    const heading = pose ? p.yaw + angleDelta(pose.yaw, p.yaw) * (1 - pose.depart) : p.yaw
    root.rotation.set(0, heading, angle * spread, 'YXZ')
    pivot.visible = !local || (s.third && chase(pose) > 0.39)
    pivot.rotation.set(-1.36 * (1 - k) * spread + 0.25 * tug, 0, angle * 0.38)
    body.userData.freefall(t, k, d.bank, d.brake, spread)
    wing.visible = suspension.visible = k > 0.015 && !d.landed
    const stretch = sat(k * 2.08)
    const inflate = 0.06 + 0.94 * sat((k - 0.22) * 1.44)
    wing.scale.set(inflate, 0.17 + 0.83 * inflate, inflate)
    wing.position.set(0, 0.41 + 5.4 * stretch, 0)
    wing.rotation.x = steady ? 0.066 * sin(t * 3) + 0.19 * d.brake : 0
    suspension.position.set(0, 0.41, 0)
    suspension.scale.set(inflate, stretch, inflate)
  }
  return { root, update }
}

export function skydive(scene) {
  const group = new T.Group(),
    hands = new T.Group(),
    crew = []
  const arms = [gloves(-1), gloves(1)]
  hands.add(...arms)
  group.add(hands)
  scene.add(group)
  group.visible = false
  return function (g, camera, s) {
    group.visible = g.phase === 'drop' && !!g.player.descent
    if (!group.visible) return
    const p = g.player,
      d = p.descent,
      t = g.insert?.exit ? g.phaseTime : d.elapsed
    const bodies = [p, ...(g.mates ?? []).filter((a) => a.descent && !a.down)]
    for (let i = 0; i < Math.max(bodies.length, crew.length); i++) {
      if (!crew[i]) {
        crew[i] = jumper(i)
        group.add(crew[i].root)
      }
      crew[i].root.visible = !!bodies[i]
      if (bodies[i]) crew[i].update(bodies[i], t, i === 0, s, exitPose(g, bodies[i]))
    }
    const pose = exitPose(g, p)
    const k = open(d, pose),
      tug = sin(Math.PI * k),
      release = pose?.reach ?? 1,
      follow = chase(pose)
    if (pose) camera.position.set(pose.x, pose.y + 1.6, pose.z)
    if (s.motion) {
      if (pose) {
        camera.position.y += pose.step - 0.22 * pose.lean
        const reach = smooth(pose.u * 1.32) * (1 - pose.depart)
        camera.rotation.y += angleDelta(pose.yaw, p.yaw) * reach
        camera.rotation.x -= 0.18 * pose.lean
      }
      camera.rotation.z +=
        release * (0.088 * d.bank + 0.044 * sin(t * 4) * Math.exp(-t * 1.4) + 0.005 * sin(21 * t) * (1 - k))
      // Le mouvement ajouté par la chute est retiré à l'arrondi. La souris
      // reste libre et le mode confort n'ajoute aucune rotation au regard.
      const dip = g.insert?.exit ? smooth((d.altitude - (d.ground ?? 0)) / 12) * release * 1.23 : 0
      camera.rotation.x = Math.max(-1.52, camera.rotation.x - dip + 0.253 * tug + 0.2 * k)
      camera.fov += release * (Math.min(16, d.speed * 0.221) - 6 * tug)
      camera.updateProjectionMatrix()
    }
    hands.visible = !s.third && !d.landed
    if (s.third) {
      const dist = (3.32 + 4.32 * k) * follow
      if (s.motion)
        camera.rotation.x +=
          (Math.max(-1.33, Math.min(0.32, camera.rotation.x * 0.9 + 0.03)) - camera.rotation.x) * follow
      const eye = camera.position.y
      camera.position.y += k * 1.84
      camera.translateZ(dist)
      camera.translateX(0.49 * follow)
      camera.position.y = Math.max(eye, camera.position.y)
    } else {
      hands.position.copy(camera.position)
      hands.quaternion.copy(camera.quaternion)
      const edge = Math.min(0.445, Math.tan((camera.fov * Math.PI) / 360) * camera.aspect * 0.33)
      for (const [index, glove] of arms.entries()) {
        const side = index ? 1 : -1,
          wave = s.motion ? 0.015 * sin(t * 11 + index) : 0
        glove.position.set(
          side * (edge * (0.86 - 0.26 * k) + wave),
          -0.163 +
            0.216 * k +
            wave -
            tug * 0.086 -
            0.09 * d.brake -
            0.13 * (1 - release) +
            (pose && s.motion ? 0.086 * pose.lean * (side * sin(19 * t) + 1) : 0),
          -0.374,
        )
        glove.rotation.set(-0.22 + k * 1.41, 0.331 * side, -side * (0.23 + 0.46 * k))
      }
    }
  }
}
