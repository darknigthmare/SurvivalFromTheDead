import { bracelet } from './aster-record.mjs'
import { beds, pallets } from './flight-layout.mjs'
import { distance, street, clear } from './sim-space.mjs'
import { placeCrate } from './sim-supplies.mjs'

export function boardPatients(g) {
  const f = g.flight
  f.pallets = pallets.map((p) => ({ ...p, launched: false }))
  for (const [i, bed] of beds.entries())
    f.passengers.push({
      id: ++g.nextId,
      kind: 'passenger',
      ...bed,
      y: 0,
      yaw: 0,
      hp: 100,
      speed: 0,
      litter: i + 1,
      bracelet: bracelet(g.nextId, i + 1),
      urgent: i === 1,
      seated: 1,
      startX: bed.x,
      startZ: bed.z,
      rescued: false,
    })
}

// A single tap starts an operation on desktop and mobile alike.
// Walking away before completion cancels the operation.
export function aidInteraction(g, input, dt) {
  const f = g.flight,
    p = g.player
  let target,
    best = 1.018
  for (const a of [...f.passengers, ...f.pallets]) {
    if (a.rescued || a.launched) continue
    const d = Math.hypot((p.x - a.x) * 0.514, p.z - a.z)
    if (d < best) {
      best = d
      target = a
    }
  }
  if (!target) {
    f.task = null
    return
  }
  const patient = !!target.litter
  const text = patient
    ? 'Détacher le blessé ' + target.litter + ' · ' + target.bracelet.name + (target.urgent ? ' · Prioritaire' : '')
    : 'Larguer le colis · ' + target.name
  if (f.task?.target !== target) f.task = input.use ? { target, progress: 0 } : null
  if (f.task) f.task.progress += dt / (patient ? 1.26 : 0.73)
  g.prompt = {
    action: 'use',
    text: text + (f.task ? ' · ' + Math.min(100, Math.floor(f.task.progress * 100)) + ' %' : ''),
  }
  if (f.task?.progress >= 1) {
    f.task = null
    if (patient) target.rescued = true
    else {
      target.launched = true
      target.at = g.time
      f.supplies.push(target.kind)
    }
    f.consumed = true
    g.prompt = null
    g.events.push({
      type: 'airDoor',
      x: target.x,
      z: target.z,
      text: patient ? 'Blessé libéré · Départ vers une issue' : target.name + ' · Colis largué',
    })
  }
}

export function approach(g) {
  const report = g.flightReport
  if (report?.kind !== 'aid' || report.delivered != null) return
  const p = g.player
  let delivered = 0
  for (const kind of report.manifest) {
    // Try the street ahead, fan out if the player steered onto a rooftop
    // edge. Never place two packages on the same spot or inside a vehicle.
    let choice
    for (let i = 0; i < 64; i++) {
      const angle = (Math.PI * 2 * (i % 16)) / 16 + p.yaw + (delivered - 1) * 0.52
      const d = 4 + 2.35 * Math.floor(i / 16)
      const point = street(p.x - Math.sin(angle) * d, p.z - Math.cos(angle) * d, g)
      if (distance(p, point) < 2.13 || g.crates.some((c) => distance(c, point) < 1.53)) continue
      if (g.vehicles?.some((v) => distance(v, point) < (v.length || 4) * 0.64)) continue
      if (!clear(point, point, 0.08, 0.08, 0.45, g)) continue
      choice = point
      if (clear(p, point, 0.51, 0.51, 0.23, g)) break
    }
    if (!choice) continue
    placeCrate(g, kind, choice, kind === 'supply' ? 1 : 0)
    const crate = g.crates.at(-1)
    crate.flight = kind
    crate.cash = 0
    ++delivered
  }
  report.delivered = delivered
  if (delivered) g.events.push({ type: 'message', text: 'Aster 07 · ' + delivered + ' colis à proximité' })
}
