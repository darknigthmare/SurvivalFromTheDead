import { exitPose, smooth } from './exit-path.mjs'
import * as T from 'three'
import { createActor } from './models-actors.mjs'
import { flightGrip } from './models-gloves.mjs'
import { lofts, paint } from './cabin-finish.mjs'
import { batch } from './world-batch.mjs'
import { randomSource } from './world-art.mjs'
import { rigging } from './skydive-lines.mjs'

const sat = (x) => Math.max(0, Math.min(x, 1))
const sin = Math.sin
const angleDelta = (a, b) => Math.atan2(sin(a - b), Math.cos(a - b))
const open = (d, pose) => d.open * (pose ? smooth((pose.age - 0.28) / 0.83) : 1)
const chase = (pose) => (pose ? smooth((pose.age - 0.31) / 0.8) : 1)
function silk() {
  if (typeof document === 'undefined') return null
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
function chute(id, cloth) {
  const wing = new T.Group()
  wing.name = 'Voile à dix caissons'
  const a = lofts(wing, cloth, 0x242423)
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
  a.flush()
  return { wing, position }
}
function jumper(id, cloth) {
  const root = new T.Group(),
    pivot = new T.Group(),
    { wing, position } = chute(id, cloth)
  const body = createActor('player', id, undefined, true)
  // Le porteur n'a pas d'arme sortie en vol.
  for (const child of body.children) if (child.isSprite) child.visible = false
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
  root.add(pivot, wing)
  const updateLines = rigging(root, body, wing, position)
  let k = 0
  function update(p, t, local, s, pose) {
    const d = p.descent,
      anchor = pose ?? p,
      spread = pose?.reach ?? 1,
      steady = !!s.motion
    k = open(d, pose)
    const tug = sin(k * Math.PI)
    const angle = steady ? -0.145 * d.bank + 0.04 * sin(t * 3) : 0
    root.position.set(anchor.x, anchor.y + 1, anchor.z)
    const heading = pose ? p.yaw + angleDelta(pose.yaw, p.yaw) * (1 - pose.depart) : p.yaw
    root.rotation.set(0, heading, angle * spread, 'YXZ')
    pivot.visible = !local || (s.third && chase(pose) > 0.39)
    pivot.rotation.set(-1.36 * (1 - k) * spread + 0.25 * tug, 0, angle * 0.38)
    pivot.updateMatrix()
    body.userData.freefall(t, k, d.bank, d.brake, spread)
    wing.visible = k > 0.015 && !d.landed
    const stretch = sat(k * 2.08)
    const inflate = 0.06 + 0.94 * sat((k - 0.22) * 1.44)
    wing.scale.set(inflate, 0.17 + 0.83 * inflate, inflate)
    wing.position.set(0, 0.41 + 5.4 * stretch, 0)
    wing.rotation.x = steady ? 0.066 * sin(t * 3) + 0.19 * d.brake : 0
    wing.rotation.z = -0.057 * d.bank * k
  }
  function lines(camera, pixels, toggles, rise) {
    updateLines(camera, pixels, k, toggles, rise)
  }
  return { root, update, lines }
}

export function skydive(scene) {
  const group = new T.Group(),
    hands = new T.Group(),
    crew = []
  const arms = [flightGrip(-1), flightGrip(1)]
  const toggles = arms.map((arm) => arm.getObjectByName('Commande de frein'))
  let cloth
  hands.add(...arms)
  group.add(hands)
  scene.add(group)
  group.visible = false
  return function (g, camera, s, pixels = 720) {
    group.visible = g.phase === 'drop' && !!g.player.descent
    if (!group.visible) return
    const p = g.player,
      d = p.descent,
      t = g.insert?.exit ? g.phaseTime : d.elapsed
    const bodies = [p, ...(g.mates ?? []).filter((a) => a.descent && !a.down)]
    for (let i = 0; i < Math.max(bodies.length, crew.length); i++) {
      if (!crew[i]) {
        crew[i] = jumper(i, (cloth ??= silk()))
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
      const dip = g.insert?.exit ? smooth((d.altitude - (d.ground ?? 0)) / 12) * release : 0
      // Libérer les deux extrémités de la course du regard. Avant, même
      // souris tout en haut, la caméra restait sous le bord de la voile.
      const pitch = camera.rotation.x
      const neutral = 1 - sat(Math.abs(pitch) / 1.47)
      camera.rotation.x += neutral * (0.25 * tug - dip * (1.23 - 0.63 * k))
      camera.fov += release * (Math.min(16, d.speed * 0.221) - 6 * tug)
      camera.updateProjectionMatrix()
    }
    hands.visible = !s.third && !d.landed
    const lookingUp = smooth((camera.rotation.x - 0.18) / 0.91)
    if (s.third) {
      const wide = Math.tan((camera.fov * Math.PI) / 360) * camera.aspect
      const dist = (3.32 + (Math.max(8.35, Math.min(13, 5.1 / wide)) - 3.32) * k) * follow
      if (s.motion)
        camera.rotation.x +=
          (Math.max(-1.33, Math.min(0.32, camera.rotation.x * 0.9 + 0.03)) - camera.rotation.x) * follow
      const eye = camera.position.y
      camera.position.y += k * 1.84
      camera.translateZ(dist)
      // En plongée verticale, sortir du plan de la voile pour éviter de
      // masquer le porteur derrière ses caissons.
      camera.translateX((0.49 + 4.7 * k * smooth((-camera.rotation.x - 0.87) / 0.5)) * follow)
      camera.position.y = Math.max(eye, camera.position.y)
    } else {
      hands.position.copy(camera.position)
      hands.quaternion.copy(camera.quaternion)
      const edge = Math.min(0.445, Math.tan((camera.fov * Math.PI) / 360) * camera.aspect * 0.33)
      for (const [index, glove] of arms.entries()) {
        const side = index ? 1 : -1,
          wave = s.motion ? 0.015 * sin(t * 11 + index) : 0
        const pull = k * Math.min(1, d.brake + Math.max(0, side * d.bank) * 0.72)
        glove.position.set(
          side * (edge * (0.86 - 0.16 * k) + wave),
          -0.163 +
            (0.145 - 0.167 * lookingUp) * k +
            wave -
            tug * 0.086 -
            0.09 * pull -
            0.13 * (1 - release) +
            (pose && s.motion ? 0.086 * pose.lean * (side * sin(19 * t) + 1) : 0),
          -0.374,
        )
        glove.userData.hold(k)
        glove.rotation.set(-0.22 + k * 1.41, 0.331 * side, -side * (0.23 + 0.46 * k))
      }
    }
    // Raccorder après le mouvement du regard et la fermeture des mains.
    // Les équipiers gardent toujours leurs points d'attache sur le corps.
    camera.updateMatrixWorld()
    for (let i = 0; i < bodies.length; i++) {
      crew[i].lines(camera, pixels, !i && hands.visible ? toggles : null, 0.43 - 0.88 * lookingUp)
    }
  }
}
