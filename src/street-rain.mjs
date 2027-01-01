import { Vector3 } from 'three'
import { drizzle, localRoom, streetWater } from './microclimate.mjs'
import { workshops } from './outer-port.mjs'
import { shopAt } from './earth-shops.mjs'
import { gallery } from './earth-altitude.mjs'

const frac = (n) => n - Math.floor(n)
const rand = (i) => frac(Math.sin(31.52 * i + 4.8) * 1382.1773)
const floorAt = (g, x, z) => g.baseSpace?.ground?.(x, z) ?? 0
export function sheltered(g, p) {
  if (g.phase === 'ground') return !!localRoom(g, p)
  if (shopAt(g, p)) return true
  if (!g.baseSpace?.ground) return false
  const u = p.x - gallery.x,
    v = p.z - gallery.z,
    d = u * gallery.dx + v * gallery.dz
  return d > 1.8 && d < gallery.length - 1.8 && Math.abs(v * gallery.dx - u * gallery.dz) < 4.18
}
export function soles() {
  const mud = new WeakMap(),
    prints = [],
    centre = new Vector3()
  function land(g, foot, side, human, wet) {
    foot.updateWorldMatrix(true, false)
    const { x, y, z } = centre.set(0, -0.114, -0.0675).applyMatrix4(foot.matrixWorld)
    const floor = floorAt(g, x, z)
    if (Math.abs(y - floor) > 0.143 || Math.hypot(x - g.player.x, z - g.player.z) > 27) return
    const inside = sheltered(g, centre)
    const strength = inside || wet < 0.11 ? (mud.get(foot) ?? 0) * 0.62 : Math.min(1, wet * 1.7)
    mud.set(foot, strength)
    if (strength < 0.088) return
    const m = foot.matrixWorld.elements
    prints.push({
      x,
      y: floor + 0.023,
      z,
      side,
      human,
      at: g.time,
      strength,
      inside,
      angle: Math.atan2(m[8], m[10]),
    })
    if (prints.length > 122) prints.shift()
  }
  return { land, prints }
}
function drains(kit, g, wet) {
  const { pipe, trail, ripple, stain } = kit
  const draw = ({ x, z }, a = 0) => {
    if (Math.hypot(x - g.player.x, z - g.player.z) > 36) return
    const y = floorAt(g, x, z),
      s = Math.sin(a),
      c = Math.cos(a)
    const metal = 0x5b625e
    pipe(x, y + 1.98, z, 0.089, 3.04, 0.089, metal)
    for (const h of [0.67, 2.52, 3.45]) pipe(x, y + h, z, 0.109, 0.066, 0.109, 0x353931)
    pipe(x + s * 0.065, y + 0.407, z + c * 0.065, 0.096, 0.183, 0.096, metal, a, -0.95)
    if (wet < 0.04) return
    const flow = wet * (1 + 0.17 * Math.sin(13 * g.time + x))
    for (let j = 0; j < 7; j++) {
      const u = (j + 0.5) / 7,
        w = 0.025 * flow + 0.019 * rand(j)
      trail(
        x + s * (0.14 + u * 0.14),
        y + 0.357 - 0.338 * u * u,
        z + c * (0.14 + u * 0.14),
        w,
        0.028 + 0.09 * u,
        w,
        0xbcdbea,
        a,
        -Math.atan(0.21 / u),
      )
    }
    for (let i = 0; i < 4; i++) {
      const t = frac(g.time * 1.46 + i * 0.25)
      ripple(
        x + s * 0.28 + rand(i) * 0.08,
        y + 0.035,
        z + c * 0.28,
        0.51 * t * flow,
        1,
        0.51 * t * flow,
        0xbedde7,
      )
      stain(
        x + s * 0.39 + (rand(i + 2) - 0.5) * 0.51,
        y + 0.021 + i * 0.001,
        z + c * 0.39 + (rand(i) - 0.5) * 0.45,
        (0.33 + rand(i + 3)) * wet,
        1,
        (0.54 + rand(i + 6)) * wet,
        0x556463,
        a + i,
      )
    }
  }
  if (g.phase === 'ground') {
    for (const b of workshops) draw({ x: b.x - b.w * 0.5 + 0.35, z: b.z + b.d * 0.5 + 0.12 })
  } else
    for (const shop of g.baseSpace?.shops ?? []) {
      draw(shop.local(shop.width * 0.419, -0.13), Math.atan2(-shop.tz, shop.tx))
    }
}
export function wetStreet(kit, client, g) {
  const rain = drizzle(g),
    wet = g.phase === 'earth' ? rain : streetWater(g.weather)
  const { stain, trail, ripple, small } = kit,
    { x, z } = g.player
  const feet = (kit.feet ??= soles())
  client.streetFeet = (ankle, side, human) => feet.land(g, ankle, side, human, wet)
  drains(kit, g, wet)
  // Keep streaks world-locked. Local vertical probes exclude roofs and
  // floors in the passageways, even when the observer stands indoors.
  if (rain > 0.05) {
    const n = small ? 135 : 334
    for (let i = 0; i < n * rain; i++) {
      const dx = Math.round(x / 18) * 18
      const px = dx + rand(i) * 18 - 9,
        pz = Math.round(z / 18) * 18 + rand(i + 5) * 18 - 9
      const X = px + 18 * Math.round((x - px) / 18),
        Z = pz + 18 * Math.round((z - pz) / 18)
      const y = floorAt(g, X, Z)
      if (sheltered(g, { x: X, y, z: Z }) || g.baseSpace?.solid?.(X, Z, 0.045)) continue
      const f = frac(g.time * (1.12 + rand(i) * 0.58) + rand(i + 55))
      if (i % 3 === 0 && f < 0.41) {
        ripple(X, y + 0.032, Z, 0.52 * f, 1, 0.52 * f, 0xbdd5da)
      }
      if (g.phase === 'earth')
        trail(X, y + 0.12 + (1 - f) * 6, Z, 0.008, 0.113 + rand(i) * 0.098, 0.009, 0xb9d7e1, 0, 0, 0.104)
    }
  }
  for (const p of feet.prints) {
    const age = g.time - p.at
    const fade = p.strength * (1 - age / (p.inside ? 45 : 24 - 15 * rain))
    if (age < 0 || fade < 0.06) continue
    const s = Math.sin(p.angle),
      c = Math.cos(p.angle),
      w = p.human ? 0.112 : 0.121
    if (age < 0.32 && !p.inside && wet > 0.35) ripple(p.x, p.y + 0.008, p.z, age, 1, age, 0xc0e1e9)
    for (let i = 0; i < 5; i++) {
      if (i === 2 && !p.human) continue
      const depth = 0.054 * (i - 2),
        offset = i < 2 ? -0.013 * p.side : 0
      stain(
        p.x + s * depth + c * offset,
        p.y,
        p.z + c * depth - s * offset,
        w * Math.sqrt(fade) * (i < 3 ? 1 : 0.86),
        1,
        0.057 * Math.sqrt(fade),
        p.human ? 0x342c20 : 0x382016,
        p.angle,
      )
    }
  }
}
