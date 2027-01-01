import { move, distance, clear, clamp } from './sim-space.mjs'

// Two moving leaves fitted by the rescue teams to mapped OSM approaches.
// Bridge/road IDs come from the offline projection of the two OSM ways.
function bridge(code, road, deck, x, z, u, v, half, width, t) {
  const length = Math.hypot(u - x, v - z)
  const dx = (u - x) / length,
    dz = (v - z) / length
  const X = x + (u - x) * t,
    Z = z + (v - z) * t
  const at = (d) => [X + dx * d, Z + dz * d]
  const along = (x, z) => (x - X) * dx + (z - Z) * dz
  const side = (x, z) => (z - Z) * dx - (x - X) * dz
  return { code, x: X, z: Z, road, deck, half, width, dx, dz, at, along, side, yaw: -Math.atan2(dz, dx) }
}
export const bridges = [
  bridge('P1', 2453, 22, -657, 3.25, -664.55, -16.9, 6.45, 2.4, 0.51),
  bridge('P2', 3036, 26, -3899.19, 145.28, -4067.86, 123.62, 10.5, 6, 0.36),
]
export function approaches(rows, layer) {
  return rows.flatMap((row) => {
    const [w, line, id] = row
    const a = bridges.find((b) => b[layer] === id)
    if (!a) return [row]
    return [
      [w, [line[0], a.at(-a.half)], id],
      [w, [a.at(a.half), line[1]], id],
    ]
  })
}
const inside = (b, x, z, r = 0) =>
  Math.abs(b.along(x, z)) < b.half + r && Math.abs(b.side(x, z)) <= b.width / 2 + r
export const leafAngle = (bridge, lift) => (bridge.half > 8 ? 0.67 : 1.05) * lift * lift * (3 - 2 * lift)
export const deckPoint = (x, z) => bridges.some((b) => inside(b, x, z))

export function validCycle(q) {
  const b = q.bike
  if (!b && !q.locks) return true // old solo snapshot
  return (
    b?.id === 'UV-03' &&
    typeof b.mounted === 'boolean' &&
    [b.x, b.z, b.yaw, b.speed, b.metres, b.angle].every(Number.isFinite) &&
    b.x >= -5380 &&
    b.x <= 246 &&
    Math.abs(b.z) <= 246 &&
    b.metres >= 0 &&
    b.speed >= 0 &&
    b.speed <= 13 &&
    Array.isArray(q.locks) &&
    q.locks.length === 2 &&
    q.locks.every((l) => Number.isFinite(l?.lift) && l.lift >= 0 && l.lift <= 1 && Number.isFinite(l.hold))
  )
}
export function attachCycle(g) {
  const q = g.earth,
    p = g.player
  q.bike ??= { id: 'UV-03', x: 4.22, z: 70.62, yaw: -0.52, mounted: false, speed: 0, metres: 0, angle: 0 }
  q.locks ??= bridges.map((a) => ({
    lift: inside(a, p.x, p.z, 1) ? 0 : 1,
    hold: 0,
    crossings: 0,
    entered: 0,
  }))
  p.ridingBike = q.bike.mounted
  if (p.ridingBike) Object.assign(q.bike, { x: p.x, z: p.z, yaw: p.yaw })
  // Runtime overlays belong to this session. Keep the immutable street
  // grid for route planning, so a moving leaf makes actors wait at the ramp.
  const base = g.baseSpace
  const blocked = (x, z, pad, h) =>
    bridges.some((a, i) => {
      const lift = q.locks[i].lift
      if (!lift || !inside(a, x, z, pad + 1.05)) return false
      const d = a.half - Math.abs(a.along(x, z))
      const side = Math.abs(a.side(x, z))
      if (side > a.width / 2 + pad + 0.15) return false
      if (h <= 0) return true
      if (Math.abs(d + 0.91) < 0.13 + pad && lift > 0.25 && Math.abs(h - 0.88) < 0.14 + pad) return true
      const theta = leafAngle(a, lift)
      if (d < -pad || d > a.half * Math.cos(theta) + pad) return false
      const y = 0.04 + d * Math.tan(theta)
      const rail = side > a.width / 2 - 0.138 - pad
      return h > y - 0.36 - pad && h < y + (rail ? 1.18 : 0.09) + pad
    })
  g.baseSpace = {
    ...base,
    solid: (x, z, pad = 0, h = 0) => base.solid(x, z, pad, h) || blocked(x, z, pad, h),
    visible(a, b, h, k, pad = 0) {
      if (!base.visible(a, b, h, k, pad)) return false
      if (
        !bridges.some(
          (v, i) => q.locks[i].lift > 0 && v.x >= Math.min(a.x, b.x) - 15 && v.x <= Math.max(a.x, b.x) + 15,
        )
      )
        return true
      const n = Math.ceil(distance(a, b) * 3) || 1
      for (let j = 0; j <= n; j++) {
        const f = j / n
        if (blocked(a.x + (b.x - a.x) * f, a.z + (b.z - a.z) * f, pad, h + (k - h) * f)) return false
      }
      return true
    },
  }
}

function radio(g, text) {
  g.events.push({ type: 'radio', text })
}
export function updateLocks(g, dt) {
  const p = g.player,
    q = g.earth
  q.bridgeMessage = ''
  for (const [i, b] of bridges.entries()) {
    const s = q.locks[i],
      along = b.along(p.x, p.z),
      side = Math.abs(b.side(p.x, p.z))
    const near = Math.abs(along) < b.half + 22 && side < 13
    const onBridge = (o) => inside(b, o.x, o.z, 1.35)
    const occupied = onBridge(q.bike) || g.actors.some((o) => o.hp && onBridge(o))
    if (near || occupied) s.hold = 3
    else s.hold = Math.max(0, s.hold - dt)
    const last = s.lift
    s.lift = clamp(s.lift + (s.hold > 0 ? -dt / 4.25 : dt / 5.15), 0, 1)
    if (near && last === 1 && s.lift < 1) {
      radio(g, b.code + ' · Freinez au feu rouge. Descente du pont.')
      g.events.push({ type: 'door', x: b.x, z: b.z })
    }
    if (near && last > 0 && s.lift === 0) radio(g, b.code + ' · Feu vert')
    if (near)
      q.bridgeMessage =
        b.code + ' · ' + (s.lift > 0 ? 'Stop ' + Math.ceil(s.lift * 4.25) + ' s' : 'Passage libre')
    // Count only a transit from one shore to the opposite shore.
    if (!s.lift && inside(b, p.x, p.z)) {
      if (!s.entered) s.entered = Math.sign(along) || 1
    } else if (s.entered) {
      if (Math.abs(along) >= b.half && side <= b.width / 2 + 0.24 && Math.sign(along) !== s.entered) {
        s.crossings++
        q.bike.dirty = true
      }
      s.entered = 0
    }
  }
}

function park(g) {
  const b = g.earth.bike,
    p = g.player
  const x = p.x,
    z = p.z
  b.mounted = p.ridingBike = false
  b.speed = p.speed = 0
  b.dirty = true
  // The bike stays where it stopped. Move the rider a step sideways
  // only when the whole path on that side is clear.
  for (const side of [1, -1]) {
    const spot = { x: x + side * 0.88 * Math.cos(p.yaw), z: z - side * 0.88 * Math.sin(p.yaw) }
    if (clear(p, spot, 0, 0, p.radius, g)) {
      Object.assign(p, spot)
      break
    }
  }
  radio(g, 'Vélo garé · V sur la carte')
}

export function pedal(g, input, dt) {
  const b = g.earth.bike,
    p = g.player
  if (input.jump) b.parking = true
  const brake = input.forward < 0 || b.parking
  const fast = input.sprint && p.stamina > 2 && !p.exhausted && !p.trauma?.fracture
  const cruising = p.trauma?.fracture ? 5.8 : fast ? 12.4 : 8.45
  const drive = input.forward > 0 && !brake
  const target = drive ? cruising : 0
  const rate = brake ? 11 : drive ? 3.5 : 1.75
  b.speed += clamp(target - b.speed, -rate * dt, rate * dt)
  if (b.parking && b.speed < 0.18) {
    b.parking = false
    park(g)
    return
  }
  p.yaw -= (input.right || 0) * dt * (2.5 - 0.069 * b.speed)
  const x = p.x,
    z = p.z
  move(p, -Math.sin(p.yaw) * b.speed * dt, -Math.cos(p.yaw) * b.speed * dt, false, g)
  const d = Math.hypot(p.x - x, p.z - z)
  p.speed = d / dt
  if (p.speed < b.speed * 0.44) b.speed = p.speed
  if (drive) b.angle = (b.angle + d / 1.035) % (Math.PI * 2)
  b.metres += d
  Object.assign(b, { x: p.x, z: p.z, yaw: p.yaw })
  p.stamina = clamp(p.stamina + dt * (drive && fast ? -6.65 : 5.2), 0, 100)
  if (p.stamina < 2) p.exhausted = true
  if (p.stamina > 30) p.exhausted = false
}

export function bikeUse(g, input) {
  const p = g.player,
    b = g.earth.bike
  if (!b || !g.earth.trail.started) return false
  if (b.mounted) {
    if (b.speed < 1.6 || b.parking || g.time < b.hintUntil)
      g.prompt = {
        action: 'jump',
        text: b.parking ? 'Freinage · Stationnement' : 'Garer le vélo · Reculer pour freiner',
      }
    return true
  }
  if (distance(p, b) > 2.68 || !clear(p, b, 0, 0, 0.15, g)) return false
  g.prompt = { action: 'use', text: 'Prendre le vélo · ' + Math.round(b.metres) + ' m' }
  if (input.use && p.y === 0) {
    b.mounted = p.ridingBike = true
    Object.assign(b, { x: p.x, z: p.z, yaw: p.yaw, speed: 0, parking: false, hintUntil: g.time + 3.1 })
    Object.assign(p, { aim: 0, sprint: 0, trigger: false, reload: 0, melee: 0, vy: 0 })
    g.prompt = { action: 'jump', text: 'Garer le vélo · Reculer pour freiner' }
    p.pitch = Math.min(p.pitch, -0.16)
    radio(g, 'Pédalez vers les chevrons · Reculer pour freiner · Saut pour garer')
  }
  return true
}
