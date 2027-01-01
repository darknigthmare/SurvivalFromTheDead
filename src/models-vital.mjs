import { pulse, ramp } from './models-motion.mjs'
import { expression } from './models-face.mjs'

// Body proportions are keyed by identity, not draw order. Do not vary the
// standing reference height, limb lengths, helmet envelope or weapon sockets.
const unit = (x) => Math.max(0, Math.min(1, x))
const mixed = (v, s) => Math.sin((v + 12.375) * s)
export function proportions(b, serial, plated) {
  const shape = mixed(serial, 2.184)
  const breadth = 1 + 0.013 * shape
  if (!plated) b.head.scale.set(
    (1 + 0.069 * mixed(serial, 6.014)) / breadth,
    1 + 0.033 * mixed(serial, 7.752),
    1 + 0.043 * mixed(serial, 4.812),
  )
  b.jaw.scale.set(1 + 0.071 * shape, 1 + 0.038 * mixed(serial, 1.671), 1 + 0.038 * mixed(serial, 3.98))
  return {
    breath: 0,
    focus: 0,
    stress: 0,
    effort: 0,
    pain: 0,
    sick: 0,
    breathing: 0,
    look: 0,
    tilt: 0,
    closed: 0,
  }
}

// Look toward a nearby threat first, before the upper spine rotates. The gaze
// remains local to the eyes and has no incidence on AI targeting. Use
// bounded angular convergence between targets to avoid a snap on a switch.
export function readVitals(
  q,
  actor,
  g,
  seed,
  time,
  dt,
  reset,
  passenger,
  pace,
  pain,
  hit,
  fever,
  listen,
  sleep,
  alert,
  attack,
) {
  let nearest = 8,
    threat
  if (passenger && g?.flight) {
    for (const a of g.actors ?? []) {
      if (!a.hp || (a.rest && !a.rise)) continue
      const d = Math.hypot(a.x - actor.position.x, a.z - actor.position.z)
      if (d >= nearest) continue
      nearest = d
      threat = a
    }
  }
  const panic = passenger ? Math.max(g?.flight?.jolt || 0, 1 - nearest / 8, fever * 0.71) : 0
  const p = threat ?? (alert > 0.33 ? g?.player : null)
  const dir = p ? Math.atan2(actor.position.x - p.x, actor.position.z - p.z) - actor.rotation.y : 0
  const relative = -Math.sin(dir)
  const dt1 = reset ? 1 : 1 - Math.exp(-dt * 13)
  q.focus += (Math.max(-1, Math.min(1, relative - 0.82 * listen)) - q.focus) * dt1
  q.stress += (panic - q.stress) * (reset ? 1 : 1 - Math.exp(-dt * (panic > q.stress ? 7 : 1.55)))
  q.effort +=
    (Math.max(pace, attack, fever) - q.effort) *
    (reset ? 1 : 1 - Math.exp(-dt * (pace > q.effort ? 1.86 : 0.52)))
  q.pain = Math.max(pain * 0.55, hit)
  q.sick = fever
  q.closed = sleep
  q.look = 2.15 * q.focus + 0.37 * Math.tanh(5.41 * Math.sin(time * (2.11 + q.stress) + seed))
  q.tilt = -0.96 * fever - 0.56 * q.effort + 0.72 * q.stress
  if (reset) q.breath = time * 2.35 + seed
  else
    q.breath =
      (q.breath + dt * (2.41 + 0.213 * Math.sin(seed) + 1.85 * q.effort + 1.23 * q.stress)) % (Math.PI * 2)
  q.breathing = Math.sin(q.breath)
}

export function portrait(b, q, time, seed, punch, charge, pace, calling) {
  const distress = Math.max(q.stress, calling)
  const flinch = q.pain * (0.72 + 0.28 * Math.sin(time * 5.61 + seed))
  const strain = unit(punch + 0.61 * charge + 0.165 * pace + 0.46 * q.effort)
  const blinkLag = pulse((time + 0.11 * seed + 34) % 5.13, 0.21, 0.286, 0.384) * q.sick
  const rest = unit(q.closed + 0.12 * q.effort + 0.19 * q.sick + blinkLag)
  expression(b, time, seed, strain, flinch, distress, q.breathing, rest)
  const fever = q.sick
  const cough = fever * pulse((q.breath + 26 * Math.PI) % (Math.PI * 2), 3.24, 3.64, 4.87)
  const inhale = unit(0.5 + 0.5 * q.breathing)
  const air = (0.013 + 0.029 * q.effort + 0.017 * distress) * q.breathing
  b.chest.rotation.x += air - 0.152 * cough
  b.head.rotation.x += 0.057 * cough - 0.59 * air - 0.077 * fever
  b.head.rotation.y -= 0.107 * q.focus * (1 - q.closed)
  b.head.rotation.z += 0.048 * q.sick * Math.sin(16 * time + seed) + 0.052 * flinch
  b.jaw.rotation.x -= 0.151 * cough + 0.043 * distress + 0.081 * inhale * (q.effort + 0.2) + 0.052 * flinch
  b.jaw.rotation.y = 0.028 * Math.sin(seed) * flinch + 0.012 * fever * Math.sin(time * 19.72)
  b.jaw.rotation.z = 0.013 * distress * Math.sin(q.breath + seed)
  for (const s of [-1, 1]) {
    const eye = b['lid' + s]
    eye.scale.y += 0.087 * flinch * (1 + Math.sin(seed) * s)
    b['brow' + s].position.y += s * 0.0017 * (q.focus + distress * Math.sin(seed))
    b['cheek' + s].position.z = -0.089 - 0.0024 * inhale * (q.stress + 0.5 * q.effort)
  }
}
