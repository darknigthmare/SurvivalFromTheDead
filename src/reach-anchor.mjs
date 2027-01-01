import { doorContact } from './air-contact.mjs'
import { Vector3, Quaternion } from 'three'
import { panels } from './tokyo.mjs'

const clamp = (t) => Math.max(0, Math.min(1, t))
export const lidTravel = (t) => clamp((t - 0.155) / 0.335)
export const lidAngle = (u) => -1.85 * (u * u * (3 - 2 * u))
export const leverAngle = (u) => 2.7 * clamp(u)
export function gripPoint(g, gesture) {
  const handle = doorContact(g.flight, g.flight?.crank)
  if (handle) return new Vector3(handle.x, handle.y, handle.z)
  const work = g.tokyo?.work,
    lever = panels[work?.code]
  if (lever && work.code !== 'X') {
    const a = leverAngle(work.elapsed / lever.duration)
    return new Vector3(lever.x - 0.204 * Math.sin(a), 0.979 + 0.204 * Math.cos(a), lever.z - 0.748)
  }
  if (!gesture?.crate || gesture.phase !== g.phase || work) return
  const t = g.time - gesture.start
  if (t < 0 || t >= gesture.duration) return
  const { x, y, z, yaw = 0 } = gesture.crate
  const angle = lidAngle(lidTravel(t)),
    s = Math.sin(angle),
    c = Math.cos(angle)
  // Centre of the front catch in the moving reference frame of the lid.
  const depth = -0.23 + 0.072 * s + 0.475 * c
  return new Vector3(
    x - 0.322 * Math.cos(yaw) + depth * Math.sin(yaw),
    y + 0.29 + 0.072 * c - 0.475 * s,
    z + 0.322 * Math.sin(yaw) + depth * Math.cos(yaw),
  )
}

// Preserve screen position across the different world and weapon FOVs.
// Keep anatomical reach bounded and do not drag hands behind the eye.
export function handProjection(point, camera, weapon) {
  if (!point) return
  const v = point
    .clone()
    .sub(camera.position)
    .applyQuaternion(new Quaternion().copy(camera.quaternion).invert())
  if (v.z >= -0.08) return
  const scale = camera.projectionMatrix.elements[5] / weapon.projectionMatrix.elements[5]
  v.multiplyScalar(Math.min(1, -0.465 / v.z))
  v.x *= scale
  v.y *= scale
  if (Math.abs(v.x) > 0.59 || Math.abs(v.y) > 0.52) return
  return v
}
