import { workshopAt } from './outer-port.mjs'
import { bounds, shore } from './world-layout.mjs'
import { clamp, clear, street, walkingSpace } from './sim-space.mjs'
import { terraceAt } from './terraces.mjs'

// Les terrasses comprennent une rive métallique de 36 cm. La même largeur
// permet aux pieds de survoler une corniche avant de toucher la plate-forme.
export const edge = 0.36
function surface(q, altitude) {
  const spot = terraceAt(q, -edge)
  if (spot && altitude >= spot.box.h) return spot
}

export function approachPort(g, p, d, dx, dz, previousAltitude) {
  const altitude = d.altitude
  const map = walkingSpace(g)
  const r = p.radius ?? 0.34
  const open = (point) => !workshopAt(point.x, point.z, r) && clear(point, point, 0, 0, r, map)
  // The drive-through corridor is open to walkers, never to parachutes.
  const safeLanding = () => {
    const roof = workshopAt(p.x, p.z, r)
    if (!roof) return street(p.x, p.z, map)
    const side = p.z >= roof.z ? 1 : -1
    return street(roof.x, roof.z + side * (roof.d * 0.5 + 2), map)
  }
  // Au-dessus des toits en pente, dévier progressivement la voile vers
  // la première rue libre entre 56 et 24 m. Garder la main tant que la
  // destination choisie reste praticable (rue ou dalle de réception).
  if (altitude > 24) {
    p.x = clamp(p.x + dx, 2 - bounds, bounds - 2)
    p.z = clamp(p.z + dz, shore + 2, bounds - 2)
    if (altitude <= 56) {
      if (surface(p, altitude) || open(p)) d.guide = null
      else {
        d.guide ??= safeLanding()
        const f = clamp((previousAltitude - altitude) / (previousAltitude - 24), 0, 1)
        p.x += (d.guide.x - p.x) * f
        p.z += (d.guide.z - p.z) * f
      }
    }
  } else {
    if (!g.flared) {
      if (!surface(p, previousAltitude) && !open(p)) Object.assign(p, d.guide ?? safeLanding())
      g.flared = true
      d.guide = null
    }
    // Ne jamais pénétrer dans un immeuble par le côté après avoir raté son toit.
    const valid = (q) => surface(q, previousAltitude) || open(q)
    const x = clamp(p.x + dx, 2 - bounds, bounds - 2)
    const z = clamp(p.z + dz, shore + 2, bounds - 2)
    if (valid({ x, z: p.z })) p.x = x
    if (valid({ x: p.x, z })) p.z = z
  }
  const b = surface(p, previousAltitude)
  d.ground = b?.box.h ?? 0
  d.terrace = b?.id ?? 0
  d.altitude = Math.max(d.ground, d.altitude)
}
