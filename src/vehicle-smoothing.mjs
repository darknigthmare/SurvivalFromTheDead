// Les poses visuelles restent séparées de la simulation. À la perte de
// paquets on s'arrête sur le dernier état confirmé, sans traverser un mur.
const transitions = new WeakMap()

export function receiveFleet(previous = [], fleet = [], now = performance.now()) {
  const byId = new Map(previous.map((v) => [v.id, v]))
  return fleet.map((next) => {
    const v = byId.get(next.id)
    if (!v) return next
    if (next.kind !== 'bike' && (next.v || v.v) && Math.hypot(next.x - v.x, next.z - v.z) < 4) {
      const old = vehiclePose(v, now)
      const { x, z, yaw, spin } = old
      transitions.set(v, { x, z, yaw, spin, now })
    } else transitions.delete(v)
    return Object.assign(v, next)
  })
}

export function vehiclePose(v, now = performance.now()) {
  const from = transitions.get(v)
  if (!from) return v
  const t = Math.max(0, 1 - (now - from.now) * 0.015)
  if (!t) return v
  return {
    x: v.x + (from.x - v.x) * t,
    z: v.z + (from.z - v.z) * t,
    yaw: v.yaw + (from.yaw - v.yaw) * t,
    spin: v.spin + (from.spin - v.spin) * t,
  }
}
