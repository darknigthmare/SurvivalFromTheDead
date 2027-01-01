import { plantPalm } from './models-brace.mjs'
import { contactFloor, contactTarget, newContacts, solveContacts, stairLoad } from './models-contacts.mjs'
import { ramp, pulse } from './models-motion.mjs'

export function newSupport() {
  const boots = newContacts()
  return { boots: [[boots[0]], [boots[1]]], phase: 0, palms: [{}, {}] }
}

// Keep the only functional boot loaded for most of a short hop. Release it
// before the hip would have to hyperextend to follow a lateral push.
export function singleBoot(actor, b, g, q, lost, pace, advance, reset, elapsed) {
  const sign = lost & 4 ? 1 : -1
  const contacts = q.boots[sign < 0 ? 0 : 1],
    leg = contacts[0]
  q.phase = (q.phase + advance / 0.48) % 1
  const swing = Math.max(0, (q.phase - 0.72) / 0.28)
  const lift = Math.sin(swing * Math.PI)
  const shift = q.phase < 0.72 ? 0.49 * q.phase - 0.17 : 0.183 - 0.353 * ramp(swing)
  const forward = shift * pace
  b.hips.position.y += pace * (lift * 0.04 - 0.062 * Math.sin(q.phase * Math.PI) ** 2)
  contactTarget(
    actor,
    leg,
    g,
    sign * 0.093,
    forward,
    -0.149 * lift,
    -sign * 0.05,
    swing,
    pace,
    reset,
    elapsed,
  )
  leg.lift = 0.117 + pace * 0.061 * lift
  solveContacts(actor, b, contacts)
}

// A horizontal anchor is stored in metres, not relative to the moving body.
// Use the true tread top on slopes and stairs. A brace on a wall or a hand
// raised for a bite releases the corresponding anchor.
export function crawlSupport(actor, b, g, q, crawl, brace, lost, windup, attack, advance, reset, da = 0) {
  const yaw = actor.rotation.y,
    c = Math.cos(yaw),
    s = Math.sin(yaw)
  const cycle = 0.568 * actor.scale.z
  const turn = reset ? 0 : Math.abs(Math.atan2(Math.sin(da), Math.cos(da)))
  q.phase = (q.phase + Math.max(advance, 0.33 * turn) / cycle) % 1
  for (const sign of [-1, 1]) {
    const p = q.palms[sign < 0 ? 0 : 1]
    const t = (q.phase + (lost & 3 || sign === 1 ? 0 : 0.5)) % 1
    const weight = ramp(crawl, 0.53, 0.9) * (1 - ramp(Math.max(windup, attack), 0.1, 0.69))
    if (brace === sign || !weight || lost & (sign < 0 ? 1 : 2)) {
      p.locked = false
      continue
    }
    const down = t < 0.63
    const u = sign * 0.253 * actor.scale.x
    const v = (-0.425 + Math.min(t, 0.63) * 0.568) * actor.scale.z
    const wx = actor.position.x + c * u + s * v,
      wz = actor.position.z - s * u + c * v
    if (reset || !p.locked) {
      p.x = wx
      p.z = wz
      p.yaw = yaw
    }
    p.locked = down
    if (down) {
      p.y = contactFloor(g, p.x, p.z, actor.position.y) + 0.004
      // Fade a twisting or overstretched brace before recapturing it.
      // Moving the anchor mid-load made the hand skip sideways on impact.
      const release = ramp(Math.hypot(p.x - wx, p.z - wz), 0.13, 0.245)
      const press = weight * (1 - release) * ramp(t, 0, 0.088) * (1 - ramp(t, 0.486, 0.63))
      // The wrist rotates round the heel of the palm. Clear the deck
      // before swinging forward, even if a shove interrupts the pull.
      p.y += (0.2 + 0.38 * stairLoad(g, p)) * (1 - press)
      plantPalm(actor, b, sign, p, p.yaw, press)
    }
  }
}

export function recoilPose(b, deflect, time) {
  const t = time - deflect.time
  const first = pulse(t, 0, 0.039, 0.192),
    release = pulse(t, 0.073, 0.197, 0.412)
  const kick = deflect.force * (first - 0.27 * release)
  const nod = deflect.head ? 0.33 : 0.083
  b.chest.rotation.x += deflect.front * kick * 0.1
  b.chest.rotation.z += deflect.side * kick * 0.16
  b.head.rotation.x += deflect.front * kick * nod
  b.head.rotation.y += deflect.side * kick * nod
  b.head.rotation.z += kick * 0.092
}

export function buckle(b, stumble, time) {
  const t = (time - stumble.at) / stumble.duration
  const w = ramp(Math.min(t / 0.31, (1 - t) / 0.55)),
    side = stumble.side
  b.hips.position.y -= w * 0.344
  b.hips.position.x += w * side * 0.042
  b.hips.rotation.z -= w * side * 0.14
  b.chest.rotation.x -= w * 0.69
  b.chest.rotation.y -= w * side * 0.38
  b.head.rotation.x += w * 0.41
  for (const s of [-1, 1]) {
    const arm = b['arm' + s].rotation
    arm.x += (s === side ? 0.68 : 0.15) * w
    arm.z += w * s * (s === side ? 0.36 : 1.04)
    b['elbow' + s].rotation.x += 0.37 * w
  }
}

export function guardWounds(b, injuries, attack) {
  for (const s of [-1, 1]) {
    const arm = injuries[s === 1 ? 'armR' : 'armL']
    if (!arm) continue
    const guard = arm * (1 - 0.5 * attack)
    b['arm' + s].rotation.x -= 0.33 * guard
    b['elbow' + s].rotation.x += 0.612 * guard
    b['hand' + s].rotation.z -= s * 0.29 * guard
  }
}
