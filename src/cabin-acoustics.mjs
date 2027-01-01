import { looseBags } from './cabin-dynamics.mjs'
// Acoustic distances in metres, shared by host, instruments and aural cues.
// Timing uses the simulation clock, never an audio context's clock.
const profiles = {
  cargo: {
    period: 5.7,
    attenuation: 0.62,
    foot: 6.7,
    bag: 10.4,
    limit: 14,
    bags: [
      [0.51, 3.54],
      [-0.48, -1.47],
    ],
  },
  civil: {
    period: 6.3,
    attenuation: 0.46,
    foot: 4.7,
    bag: 8.1,
    limit: 8,
    bags: [
      [0.465, 8.29],
      [-0.481, 3.46],
    ],
  },
  aid: {
    period: 4.9,
    attenuation: 0.54,
    foot: 5.65,
    bag: 9.1,
    limit: 8,
    bags: [
      [-0.51, 8.49],
      [0.477, 2.52],
    ],
  },
}
export const cabinProfile = (g) => profiles[g?.flight?.kind] ?? profiles.cargo
export function engineMask(g) {
  const { period } = cabinProfile(g)
  const t = (g?.phaseTime || 0) / period
  return (0.5 - 0.5 * Math.cos(t * 2 * Math.PI)) ** 1.5
}
export function reachOfSound(g, source) {
  const profile = cabinProfile(g)
  const radius =
    source === 'bagage'
      ? profile.bag
      : profile.foot * (source === 'course' ? 1.68 : source === 'accroupi' ? 0.103 : 1)
  return radius * (1 - profile.attenuation * engineMask(g))
}

export function hearCabin(g, crew, dt) {
  const audio = (g.hearing ??= { drops: [-1, -1], masked: 0 })
  const travel = (g.footPulse ??= [])
  const profile = cabinProfile(g)
  const bags = looseBags(g, profile, audio, dt)
  const sounds = []
  for (const b of bags) {
    if (b.bump > g.phaseTime - dt && b.bump <= g.phaseTime)
      sounds.push({ x: b.x, z: b.z, r: 0.95, source: 'roulettes' })
  }
  let quiet = true
  let active = 0
  for (let i = 0; i < crew.length; i++) {
    const p = crew[i]
    if (p.hp <= 0 || p.left || p.down || p.disconnected) continue
    active++
    const low = p.crouch > 0.55
    if (!low || p.speed > 2.7 || p.melee > 0 || p.recoil > 0.01) quiet = false
    if (p.speed > 2.65 && !low)
      for (let j = 0; j < profile.bags.length; j++) {
        if (audio.drops[j] >= 0) continue
        const { x, z } = bags[j]
        if (Math.hypot(p.x - x, p.z - z) > 0.527) continue
        audio.drops[j] = g.phaseTime
        // The hard case pivots on the outer wheels before striking the deck.
        g.events.push({ type: 'bagFall', x, z, text: 'Bagage renversé' })
      }
    if (!p.speed || p.speed < 0.24) {
      travel[i] = 0
      continue
    }
    const run = p.speed > 5.47
    const stride = run ? 1.55 : low ? 0.68 : 1.04
    const path = (travel[i] || 0) + p.speed * dt
    travel[i] = path % stride
    if (path < stride) continue
    const source = low ? 'accroupi' : run ? 'course' : 'pas'
    sounds.push({ x: p.x, z: p.z, r: reachOfSound(g, source), source })
  }
  for (const [j, t] of audio.drops.entries()) {
    if (t < 0 || g.phaseTime < t + 0.32 || g.phaseTime - dt >= t + 0.32) continue
    const { x, z } = bags[j]
    sounds.push({ x, z: z - 0.25, r: reachOfSound(g, 'bagage'), source: 'bagage' })
  }
  audio.quiet = !!(active && quiet)
  audio.masked = 0
  return sounds
}

export function listenToCabin(g, a, sounds, dt) {
  const b = a.bunk
  b.level = Math.max(0, (b.level || 0) - dt * 0.28)
  for (const noise of sounds) {
    const d = Math.hypot(a.x - noise.x, a.z - noise.z)
    if (d >= noise.r) continue
    const impulse =
      noise.source === 'roulettes'
        ? 0.18
        : noise.source === 'bagage'
          ? 1.34
          : noise.source === 'course'
            ? 1.2
            : 0.76
    b.level += impulse * (1 - (0.51 * d) / noise.r)
    if (b.level >= 1 || noise.source === 'bagage') return noise.source
  }
  if (g.phaseTime + 1e-8 < b.alarm) return
  // Crouching through a routine chime can preserve the advantage until
  // decompression / the final cargo readiness call. Exposure still spreads.
  if (!a.converted && g.hearing.quiet && g.phaseTime < cabinProfile(g).limit) {
    g.hearing.masked++
    return
  }
  return 'alarme'
}

export function hearingText(g, key = 'L') {
  const audio = g.hearing
  if (!audio || g.phase !== 'plane') return ''
  const body = g.actors?.some((a) => a.hp && a.rest && !a.rise)
  if (!body) return ''
  if (audio.drops.some((t) => t >= 0 && g.phaseTime - t < 1.2)) return 'Chute de bagage'
  if (audio.masked) return 'Silence maintenu'
  if (engineMask(g) > 0.63) return 'Moteur · Pas couverts'
  return audio.quiet ? 'Pas discrets' : key + ' · Pas discrets'
}
