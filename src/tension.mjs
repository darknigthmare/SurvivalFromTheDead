import { infected } from './infected.mjs'
import { weapons } from './weapon-catalog.mjs'

// Rythme de la Survie classique en solo. La tension choisit quand et combien
// d'infectés arrivent. Elle n'inflige jamais de dégâts et ne fait disparaître
// personne : seule une morsure blesse, comme dans les autres modes.
const clamp01 = (n) => Math.max(0, Math.min(1, n))
const mix = (a, b, t) => a + (b - a) * t

export const RHYTHM = {
  peak: 0.68,
  surge: 42,
  interval: [13, 7],
  relief: [14, 8],
  size: [3, 13],
}

export const createTension = () => ({
  value: 0,
  heat: 0,
  noise: 0,
  wound: 0,
  hp: null,
  since: 0,
  state: 'build',
  peaks: 0,
  calmFrom: 0,
  low: 0,
})

export const paced = (g) => g.mode === 'classic' && !g.squad && !!g.tension

// Les colonnes avancent toujours, mais aucun corps nouveau ne sort d'une rue.
export const calm = (g) => paced(g) && g.tension.state === 'relief' && g.phaseTime >= g.tension.calmFrom

// Ce que le joueur vit en ce moment, entre 0 et 1.
function stress(g, t) {
  const p = g.player
  let near = 0
  for (const a of g.actors) {
    if (!infected[a.kind] || a.hp <= 0) continue
    const d = Math.hypot(a.x - p.x, a.z - p.z)
    if (d < 14) near += 1 - d / 18
  }
  // Un chargeur et demi, sac compris : un fusil à cinq coups n'est pas à sec d'office.
  const rounds = (p.ammo ?? 0) + (p.reserve ?? 0) + (g.raid?.bag?.items?.ammo ?? 0)
  const dry = rounds < 1.5 * (weapons[g.weapon]?.mag ?? 20) ? 0.16 : 0
  const weak = p.hp < 35 ? 0.16 : 0
  return clamp01((near / 6) * 0.72 + t.wound / 55 + dry + weak)
}

export function stepTension(g, dt) {
  const t = g.tension,
    p = g.player
  if (t.hp != null && p.hp < t.hp) t.wound = Math.min(60, t.wound + t.hp - p.hp)
  t.hp = p.hp
  t.wound *= Math.exp(-dt / 7)
  const loud = g.noise?.until > g.time ? Math.min(1, g.noise.radius ?? 1) : 0
  t.noise = clamp01(t.noise + dt * (loud ? loud / 24 : -1 / 30))
  const wanted = stress(g, t)
  t.value += (wanted - t.value) * (1 - Math.exp(-dt / (wanted > t.value ? 1.4 : 5)))
  const stages = g.trails ? Object.values(g.trails).reduce((n, opened) => n + opened.length, 0) : 0
  t.heat = clamp01(
    0.5 * clamp01(g.phaseTime / 240) +
      0.24 * clamp01((p.loot ?? 0) / 400) +
      0.14 * t.noise +
      0.12 * clamp01(stages / 5),
  )
  // Un appel d'extraction met fin à l'accalmie : le bruit attire la rue.
  if (t.state === 'relief' && g.extraction) {
    t.state = 'build'
    t.since = g.phaseTime
    g.nextPack = Math.min(g.nextPack, g.phaseTime + 3)
  }
}

// Décision prise à l'échéance. Renvoie le nombre d'infectés et l'attente qui
// suit. L'accalmie est courte et ne se répète jamais sans nouvelle arrivée.
export function nextWave(g) {
  const t = g.tension
  const relief = mix(...RHYTHM.relief, t.heat)
  const weak = g.player.hp < 35 ? 0.6 : 1
  const base = mix(...RHYTHM.size, t.heat) * weak
  const resumed = t.state === 'relief'
  if (resumed) {
    t.state = 'build'
    t.since = g.phaseTime
  }
  if (!resumed && !g.extraction) {
    if (t.value >= RHYTHM.peak) {
      t.state = 'relief'
      ++t.peaks
      t.calmFrom = g.phaseTime
      return { amount: 0, wait: relief, radio: 'Accalmie · Rechargez, ils se regroupent' }
    }
    if (g.phaseTime - t.since >= RHYTHM.surge) {
      t.state = 'relief'
      ++t.peaks
      t.calmFrom = g.phaseTime + 4
      return {
        amount: Math.max(2, Math.round(base * 1.5)),
        wait: relief + 4,
        radio: 'Poussée · Plusieurs groupes arrivent ensemble',
      }
    }
  }
  return { amount: Math.max(2, Math.round(base)), wait: mix(...RHYTHM.interval, t.heat) }
}

const words = ['CALME', 'AGITÉE', 'FORTE', 'CRITIQUE']
// Lecture stable pour le récepteur, sans clignoter autour d'un seuil.
export function threat(g) {
  if (!paced(g)) return null
  const t = g.tension
  const level = Math.max(t.value, t.heat * 0.85) * 4
  if (level > t.low + 1.15 || level < t.low - 0.15) t.low = Math.max(0, Math.min(3, Math.floor(level)))
  return { level: t.low, text: words[t.low] }
}
