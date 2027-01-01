import { Raycaster, Vector3 } from 'three'
import { ramp } from './models-motion.mjs'

// A grip is acquired once on the displayed door, including the car shell's
// pitch, suspension and interpolated network pose. Subsequent frames use
// that very triangle's local point rather than re-casting on a moving car.
const anchors = new WeakMap()
const ray = new Raycaster()
const side = new Vector3()
const at = new Vector3()
const refs = new Vector3()
const shellPoint = new Vector3()
function attach(actor, vehicles, models, t, lost) {
  for (const v of vehicles) {
    if (
      v.kind === 'bike' ||
      Math.abs(v.v) > 5 ||
      Math.abs(actor.position.x - v.x) > 4 ||
      Math.abs(actor.position.z - v.z) > 4
    )
      continue
    const chassis = models.get(v)?.children[0]
    if (!chassis) continue
    at.copy(actor.position)
    chassis.worldToLocal(at)
    const along = v.kind === 'ambulance' ? -1.35 : v.kind === 'truck' ? -0.68 : 0
    if (Math.abs(Math.abs(at.x) - v.radius) > 0.61 || Math.abs(at.z - along) > 0.85) continue
    // Trace horizontally at the real window/handle height, toward the panel.
    const s = Math.sign(at.x)
    const height = v.kind === 'car' ? 1.09 : 1.28
    shellPoint.set(s * (v.radius + 0.38), height, Math.max(along - 0.59, Math.min(along + 0.59, at.z)))
    chassis.localToWorld(shellPoint)
    side.set(-s, 0, 0).transformDirection(chassis.matrixWorld)
    ray.set(shellPoint, side)
    ray.far = 0.87
    const face = ray.intersectObject(chassis, false)[0]
    if (!face) continue
    const goal = face.point.addScaledVector(side, -0.047)
    refs.copy(goal)
    actor.worldToLocal(refs)
    if (refs.z > 0.106 || Math.hypot(refs.x, refs.z) > 0.712) continue
    const hand = lost & 1 ? 1 : lost & 2 ? -1 : refs.x > 0 ? 1 : -1
    return { chassis, local: chassis.worldToLocal(goal), arm: hand, start: t, last: t }
  }
}
export function vehicleGrip(g, actor, body, models) {
  if (!g.vehicles?.length || body.y > 0.51 || body.rest || body.dead || body.crawl || (body.lost & 3) === 3)
    return
  let a = anchors.get(actor)
  if (a && (g.time < a.last || g.time - a.last > 0.22 || body.lost & (a.arm < 0 ? 1 : 2))) {
    anchors.delete(actor)
    a = null
  }
  if (!a && (body.windup || body.attack || body.alert > 0.5)) {
    a = attach(actor, g.vehicles, models, g.time, body.lost || 0)
    if (a) anchors.set(actor, a)
  }
  if (!a) return
  a.last = g.time
  const age = g.time - a.start
  if (age > 0.96) {
    anchors.delete(actor)
    return
  }
  if (age > 0.82) return
  a.chassis.localToWorld(at.copy(a.local))
  const d = Math.hypot(at.x - actor.position.x, at.z - actor.position.z)
  const weight = ramp(age, 0, 0.154) * (1 - ramp(age, 0.6, 0.82)) * (1 - ramp(d, 0.586, 0.746))
  if (weight > 0) return { x: at.x, y: at.y, z: at.z, arm: a.arm, weight }
}
