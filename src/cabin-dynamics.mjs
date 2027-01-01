// The passengers, camera and loose cases share the same inertial forcing.
// Revolutions of the engines are independent of these slower gusts.
// Positive effective bank sends an unrestrained trolley toward +X.
const gravity = 9.81
const clamp = (x, low, high) => Math.max(low, Math.min(x, high))
const gusts = {
  cargo: [
    [2.14, 2.77, 0.122],
    [7.54, 3.83, -0.103],
    [13.17, 3.21, 0.154],
    [19.85, 3.32, -0.094],
  ],
  civil: [
    [2.61, 3.05, -0.103],
    [7.82, 3.72, 0.164],
    [16.77, 3.45, -0.128],
    [26.04, 3.52, 0.118],
    [33.6, 3.55, -0.122],
  ],
  aid: [
    [3.26, 2.73, 0.123],
    [7.86, 3.77, -0.155],
    [16.9, 3.19, 0.114],
    [24.21, 3.37, -0.116],
    [31.66, 3.72, 0.118],
    [40, 3.33, -0.105],
  ],
}
const level = Object.freeze({ bank: 0, pitch: 0, load: 1 })
export function cabinInertia(g, clock = g.phaseTime) {
  if (g.phase !== 'plane') return level
  const side = g.flight?.side || 1
  for (const [start, length, angle] of gusts[g.flight?.kind] ?? gusts.cargo) {
    const t = (clock - start) / length
    if (t <= 0 || t >= 1) continue
    const arc = t * Math.PI
    const envelope = Math.sin(arc) ** 2
    return {
      bank: side * angle * envelope * Math.sin(2 * arc + 0.54),
      pitch: angle * 0.42 * envelope * Math.sin(3 * arc - 0.47),
      load: 1 + 0.26 * envelope * Math.sin(5 * arc - 0.14),
      gust: t,
      intensity: Math.abs(angle) / 0.164,
      side: side * Math.sign(angle),
    }
  }
  return level
}

// Belted and crouching characters can counter the roll. A sprint leaves
// less time to plant the next foot. Collision remains the normal cabin's.
export function crossStep(g, p, dt, sprinting) {
  if (!sprinting || p.cabinTask || p.handle || p.crouch > 0.55) return 0
  return dt * 0.378 * gravity * Math.sin(cabinInertia(g).bank)
}

// Rolling resistance while upright, sliding friction after the case tips.
// Use fixed-size substeps to reproduce the same rebound after a host handoff.
function rollBag(b, dt, bank, pitch, load, width, fallen) {
  const drag = (fallen ? 0.19 : 0.013) * gravity * load
  b.vx += gravity * Math.sin(bank) * dt
  b.vz += gravity * Math.sin(pitch) * dt
  const damping =
    Math.max(0, 1 - (drag * dt) / Math.max(0.0001, Math.hypot(b.vx, b.vz))) * Math.exp(-dt * 0.68)
  b.vx *= damping
  b.vz *= damping
  b.x += dt * b.vx
  b.z += dt * b.vz
  const edge = width - 0.176
  const wall = Math.abs(b.x) > edge
  let impact = 0
  if (wall) {
    impact = Math.abs(b.vx)
    b.x = Math.sign(b.x) * edge
    b.spin -= b.vx * 1.14
    b.vx *= -0.23
  }
  b.spin += (0.83 * b.vx - 2.6 * b.yaw) * dt
  b.spin *= Math.exp(-dt * 3.1)
  b.yaw = clamp(b.yaw + b.spin * dt, -0.137, 0.137)
  return impact
}

export function looseBags(g, profile, audio, dt) {
  const bags = (audio.bags ??= profile.bags.map(([x, z]) => ({ x, z, vx: 0, vz: 0, yaw: 0, spin: 0 })))
  const width = g.flight?.aid ? 0.85 : g.flight ? 0.67 : 1.09
  const count = Math.max(1, Math.ceil(dt * 120))
  const h = dt / count
  for (let k = 0; k < count; k++) {
    const t = g.phaseTime - dt + h * (k + 0.5)
    const { bank, pitch, load } = cabinInertia(g, t)
    for (let j = 0; j < bags.length; j++) {
      const b = bags[j],
        at = audio.drops[j]
      const impact = rollBag(b, h, bank, pitch, load, width, at >= 0 && t - at > 0.32)
      if (impact > 0.16 && t > (b.bump ?? -1) + 0.47) {
        b.bump = t
        g.events.push({ type: 'caseKnock', x: b.x, z: b.z })
      }
    }
  }
  return bags
}
