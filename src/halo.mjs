import { clamp, street, move } from './sim-space.mjs'
import { grade } from './alps-layout.mjs'
export const INTRO = 5.4
export const AUTO = 135
export function rollFilm(g, inputs, dt) {
  if (g.phase !== 'plane' || !g.intro) return false
  const skip = inputs.some(
    (i) => i && (i.jump || i.fire || i.use || i.interact || i.forward || i.right || i.heal || i.melee),
  )
  g.intro = skip || g.intro <= dt + 1e-8 ? 0 : g.intro - dt
  return true
}
// Les distances horizontales restent celles du secteur. La haute atmosphère
// est comprimée pour tenir dans la profondeur de champ du moteur.
export const height = (h) => (h <= 75 ? h : 75 + (h - 75) * 0.024)
export function flightPath(g) {
  const op = g?.operation ?? g?.mode
  const kind = g?.flight?.kind ?? 'cargo'
  const t = clamp((g?.phaseTime ?? 0) / (g?.flight?.duration ?? 24), 0, 1)
  const south = op === 'alps' ? 68 : op === 'paris' ? 69 : 0
  const dir = kind === 'cargo' ? 1 : -1
  const altitude = g?.halo ? Math.round(2350 - 310 * t) : 60
  const x = g?.halo ? Math.sin((t - 0.35) * 2.1) * 12 : 0
  const z = south + (g?.halo ? (south ? dir * (t - 0.35) * 23 : 36 + dir * (t - 0.35) * 61) : 0)
  return { x, z, y: height(altitude), altitude, kind, dir, op }
}
export function prepareJump(g, p, offset = 0) {
  const at = g.insert
  if (g.halo) Object.assign(p, { x: at.x + offset, z: at.z, y: at.y, pitch: -1.28 })
  p.descent = {
    altitude: at.altitude,
    speed: g.halo ? 0 : 10,
    stage: g.halo ? 'fall' : 'opening',
    openedAt: g.halo ? 0 : 60,
    automatic: !g.halo,
    elapsed: 0,
    open: 0,
    bank: 0,
    brake: 0,
    vx: 0,
    vz: 0,
  }
}
export function expressPose(g, p) {
  const d = p.descent
  if (!d) return
  d.elapsed = g.phaseTime
  d.open = Math.min(1, g.phaseTime / 0.85)
  d.altitude = p.y
  d.stage = p.y <= 0 ? 'landed' : p.y < 6 ? 'flare' : d.open === 1 ? 'glide' : 'opening'
}
export function fly(g, p, input, dt) {
  const d = p.descent
  if (d.landed) return
  d.elapsed += dt
  const dive = !!input.sprint
  if (!d.openedAt && (input.jump || d.altitude <= AUTO)) {
    d.automatic = d.altitude <= AUTO
    d.openedAt = d.altitude
    d.stage = 'opening'
    d.entry = d.speed
  }
  let rate
  if (!d.openedAt) {
    const limit = dive ? 84 : 57
    rate = Math.min(4.7, 1 + d.elapsed * 3.1)
    d.speed += 9.81 * (1 - (d.speed / limit) ** 2) * dt * rate
  } else {
    d.open = Math.min(1, d.open + dt / 1.12)
    d.brake += (Number(!!input.aim || d.altitude < 6) - d.brake) * Math.min(1, dt * 4)
    const target = 8.2 - 3.1 * d.brake
    const stretch = d.open ** 2 * (3 - 2 * d.open)
    d.speed = d.entry + (target - d.entry) * stretch
    d.stage = d.open < 1 ? 'opening' : d.altitude < 6 ? 'flare' : 'glide'
    rate = d.open < 1 ? 1 : d.altitude > 300 ? 24 : d.altitude > 115 ? 6 : d.altitude > 12 ? 2.45 : 1
  }
  d.altitude = Math.max(0, d.altitude - d.speed * dt * rate)
  const f = input.forward || 0,
    r = input.right || 0
  const scale = (d.openedAt ? 10.5 - 6 * d.brake : dive ? 5.5 : 8) / Math.max(1, Math.hypot(f, r))
  const drift = Math.min(1, d.altitude / 22)
  const smooth = Math.min(1, dt * (d.openedAt ? 3.9 : 2.6))
  d.bank += (r - d.bank) * smooth
  d.vx += ((r * Math.cos(p.yaw) - f * Math.sin(p.yaw)) * scale + drift * 1.6 - d.vx) * smooth
  d.vz += ((-f * Math.cos(p.yaw) - r * Math.sin(p.yaw)) * scale + drift * 0.55 - d.vz) * smooth
  const deltaX = d.vx * dt,
    deltaZ = d.vz * dt
  if (!g.flared) {
    p.x = clamp(p.x + deltaX, -99, 99)
    p.z = clamp(p.z + deltaZ, -78, 99)
    if (d.altitude < 32) {
      Object.assign(p, street(p.x, p.z, g))
      g.flared = true
    }
  } else move(p, deltaX, deltaZ, false, g)
  p.y = height(d.altitude) + (g.alps ? grade(p.z) * Math.max(0, 1 - d.altitude / 75) : 0)
  if (d.altitude === 0) {
    d.landed = true
    d.stage = 'landed'
    d.speed = 0
  }
}
