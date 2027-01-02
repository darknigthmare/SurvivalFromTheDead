import { veil } from './senses.mjs'
import { litStreet } from './outer-port.mjs'
import { low } from './stance.mjs'
import { clamp, clear, walkingSpace } from './sim-space.mjs'
import { weight } from './scavenger-inventory.mjs'
import { braced, tuned } from './armory.mjs'

const unit = (value) => clamp(value, 0, 1)
const outside = (g) =>
  g.phase === 'paris' || g.phase === 'alps' || g.phase === 'ground' || g.phase === 'heights'
const weather = (g) => (outside(g) ? unit(g.rain ?? g.weather?.rain ?? 0) : 0)
const environment = (g) => (g.phase === 'metro' && g.metro?.aboard ? 'train' : g.phase)
const lightning = (g) => outside(g) && g.weather?.flash > 0.66

export function reveal(g, p, seconds = 2.2) {
  const s = p.survival
  if (!s) return
  s.camouflage = 0
  s.revealedUntil = Math.max(g.time + seconds, s.revealedUntil)
}

function still(g, p, s, rain, dt) {
  const quiet =
    p.aim > 0.74 &&
    p.speed < 2.67 &&
    !p.reload &&
    !p.melee &&
    !p.toss &&
    !p.vy &&
    p.vehicleId == null &&
    !p.carryPose &&
    !p.stairs &&
    !p.parkour?.busy &&
    !p.trauma?.bleed &&
    g.time >= s.revealedUntil
  if (!quiet) {
    s.camouflage = 0
    return
  }
  if (s.coverAt <= g.time) {
    s.coverAt = g.time + 0.23
    // Le couvert vient des collisions réelles, y compris les véhicules
    // garés. Les étages utilisent leur propre repère dans le secteur A7.
    s.cover = !clear(p, p, p.y + 0.88, p.y + 0.88, 1.43, walkingSpace(g))
  }
  const shade = s.cover || g.mode === 'horde' || rain > 0.61
  const max = shade ? 1 : 0.6
  if (p.speed < 0.45) s.camouflage = Math.min(max, s.camouflage + dt * 0.56)
  else s.camouflage = Math.max(0, Math.min(max, s.camouflage - dt * 0.063))
}

// Seules des coordonnées datées sont conservées. Ni pointeur vers le joueur
// ni changement d'étage ne peuvent prolonger une piste. La pluie la dissipe.
function trail(g, p, s, rain) {
  if (g.time < s.traceAt) return
  s.traceAt = g.time + 0.55
  const traces = (g.scents ??= [])
  while (traces.length && traces[0].at < g.time - 9) traces.shift()
  const blood = p.trauma?.bleed > 0
  if (p.vehicleId != null || p.stairs || (!blood && s.scent < 0.21) || p.vy || p.parkour?.busy) return
  traces.push({
    x: p.x,
    z: p.z,
    phase: environment(g),
    floor: p.floor ?? 0,
    at: g.time,
    strength: s.scent,
    ...(blood ? { blood: true } : {}),
    life: 9 - 6 * rain,
  })
}

export function advanceCondition(g, p, dt) {
  if (!p.hp || (!outside(g) && g.phase !== 'metro')) return
  const s = (p.survival ??= {
    fatigue: 0,
    scent: 0,
    camouflage: 0,
    tremor: 0,
    coverAt: 0,
    traceAt: 0,
    revealedUntil: 0,
  })
  const riding = p.vehicleId != null
  const running = !riding && p.sprint > 0.55 && p.speed > 3
  const carrying = (p.carrySlot != null||p.haul) && p.speed > 0.5
  const bag = p.raid?.bag ?? g.raid?.bag
  const effort = running || carrying
  const load = effort && bag ? unit(weight(bag) / bag.capacity) : 0
  const cost = running ? 0.062 * tuned(p.gun ?? g.weapon, p.mods).fatigue : carrying ? 0.046 : 0
  const rest = riding ? 0.14 : p.speed < 0.5 ? 0.083 : 0.018
  s.fatigue = unit(s.fatigue + dt * (effort ? cost * (1 + 0.69 * load) : -rest))
  const rain = weather(g)
  const blood = p.trauma?.bleed > 0
  const exposed = effort || blood || p.infection >= 45
  const sweat = effort ? 0.118 : 0
  const wash = !riding ? rain * 0.148 : 0.052
  const smell = (blood ? 0.245 : 0) + sweat + (p.infection >= 45 ? 0.055 : 0)
  s.scent = unit(s.scent + dt * (smell - wash - (exposed ? 0 : 0.076)))
  still(g, p, s, rain, dt)
  trail(g, p, s, rain)
  const strain = unit((s.fatigue - 0.43) * 1.75)
  const fever = unit((p.infection - 55) / 42)
  const stress = strain * 0.81 + fever * 0.61 + (p.trauma?.arm ? 0.36 : 0) + (p.hp < 22 ? 0.17 : 0)
  s.tremor = unit(stress) * (1 - 0.66 * p.aim)
  if (s.tremor && braced(tuned(p.gun ?? g.weapon, p.mods), p)) s.tremor *= 0.39
  // Les mêmes déviations angulaires sont fournies à la visée, au modèle
  // et à la simulation du tir. Aucun déplacement de la caméra du joueur.
  if (!s.tremor) {
    s.yaw = s.pitch = 0
    return
  }
  const t = g.time
  s.yaw = 0.015 * s.tremor * (0.7 * Math.sin(t * 21) + 0.3 * Math.sin(t * 47))
  s.pitch = 0.013 * s.tremor * (0.6 * Math.cos(t * 27) + 0.4 * Math.sin(t * 35))
}

export function refresh(p, water) {
  if (!p.survival) return
  p.survival.fatigue = unit(p.survival.fatigue - (water ? 0.45 : 0.64))
  if (water) p.survival.scent *= 0.55
}
export function staminaRecovery(p) {
  return 1 - 0.44 * unit(((p.survival?.fatigue ?? 0) - 0.5) * 2)
}
export function concealment(g, p) {
  if (lightning(g) || p.vehicleId != null || litStreet(g, p)) return 0
  const hidden = g.time < (p.survival?.revealedUntil ?? 0) || p.recoil > 0.17 ? 0 : low(p) * 0.21
  return Math.max(p.survival?.camouflage ?? 0, hidden)
}
export function visibility(g, p, a) {
  const rain = weather(g)
  const damp = a.kind === 'nocturnal' ? 0.13 : a.kind === 'rival' ? 0.42 : 0.32
  const conceal = concealment(g, p) * (a.kind === 'nocturnal' ? 0.52 : 0.74)
  return (1 - damp * rain + Number(lightning(g)) * 0.39) * (1 - conceal) * (1 - veil(g, a, p))
}
export function audible(g, range) {
  return range * (1 - 0.33 * weather(g))
}
export function wakeRadius(g, p) {
  return Math.max(2.35, audible(g, p.speed > 5 ? 10 : 5 - 2.1 * low(p)) * (1 - 0.52 * concealment(g, p)))
}

// Analyse de la piste la plus fraîche sur un tick de décision de l'IA.
// La portée décroît avec l'âge. Une cloison pleine coupe également la piste.
export function followScent(g, a) {
  if (!g.scents?.length || a.kind === 'rival') return null
  const traces = g.scents
  let best,
    highest = 0
  for (let i = traces.length - 1; i >= 0; i--) {
    const trace = traces[i]
    if (best && !trace.blood) continue
    if (trace.phase !== environment(g) || trace.floor !== (a.floor ?? 0)) continue
    const age = g.time - trace.at
    if (age < 0 || age >= trace.life) continue
    const freshness = 1 - age / trace.life
    const blood = trace.blood ? (a.kind === 'nocturnal' ? 8 : 5) : 0
    const range = audible(g, (4 + blood + 17 * trace.strength) * freshness)
    const dx = a.x - trace.x,
      dz = a.z - trace.z
    if (dx * dx + dz * dz > range * range || !clear(a, trace, 0.4, 0.4, 0.04, g)) continue
    // A close, recent blood track can outweigh fresh perspiration. Without
    // blood, preserve the original recency ordering and its fast path.
    if (!trace.blood && !best) {
      best = trace
      highest = 0.75 * freshness
    } else if (trace.blood) {
      const score = freshness * (1.55 - (0.32 * Math.sqrt(dx * dx + dz * dz)) / range)
      if (score > highest) {
        highest = score
        best = trace
      }
    }
  }
  return best ?? null
}

export function conditionText(p, g) {
  const s = p.survival
  if (!s || p.down || p.vehicleId != null) return ''
  const parts = []
  if (s.camouflage > 0.13)
    parts.push(
      g && lightning(g) ? 'ÉCLAIR · REPÉRABLE' : 'CAMOUFLAGE ' + Math.round(s.camouflage * 100) + ' %',
    )
  if (s.scent > 0.42) parts.push('ODEUR FORTE')
  if (s.fatigue > 0.52) parts.push('FATIGUE')
  if (s.tremor > 0.1) parts.push('TREMBLEMENTS')
  return parts.join(' · ')
}
