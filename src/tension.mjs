import { infected } from './infected.mjs'
import { weapons } from './weapon-catalog.mjs'

// Rythme des arrivées : Survie classique, Survie extrême, Nuit des hordes,
// Sans répit et Escouade jusqu'à quatre. La tension choisit quand et combien
// d'infectés arrivent. Elle n'inflige jamais de dégâts et ne fait disparaître
// personne : seule une morsure blesse, comme dans les autres modes.
const clamp01 = (n) => Math.max(0, Math.min(1, n))
const mix = (a, b, t) => a + (b - a) * t

export const RHYTHM = { peak: 0.68, surge: 42, interval: [13, 7], relief: [14, 8], size: [3, 13] }
// Chaque mode garde son caractère. La nuit et l'extrême soufflent moins
// longtemps, Sans répit ne cesse de grossir et l'Escouade reçoit des groupes à sa taille.
export const rhythms = {
  classic: RHYTHM,
  horde: { peak: 0.74, surge: 34, interval: [11, 6], relief: [10, 6], size: [6, 14] },
  hardcore: { peak: 0.72, surge: 36, interval: [12, 6], relief: [12, 7], size: [3, 14] },
  endless: { peak: 0.78, surge: 30, interval: [10, 4.5], relief: [9, 5], size: [4, 12], growth: 0.5 },
  coop: { peak: 0.66, surge: 40, interval: [13, 7], relief: [13, 8], size: [4, 11], mate: 1 },
}
export const rhythmic = (g) => !!rhythms[g.mode] && (!g.squad || (!g.assault && g.squad.length <= 4))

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

export const paced = (g) => !!g.tension

// Manhattan, Monaco et Tokyo n'ont pas de vagues à l'horloge : ce sont les
// alarmes des missions qui font venir les infectés. Ici la tension ne crée
// donc aucune arrivée. Elle dose celles de la mission, laisse aux groupes le
// temps de converger, puis annonce l’accalmie.
export const staged = (g) => !!g.tension?.staged
// `counted` : les missions de Terre gardent leurs effectifs, et leurs alarmes
// se lisent au compteur de vagues.
export function stageTension(g, counted = false) {
  g.tension = { ...createTension(), staged: true, ...(counted ? { wave: g.wave } : {}) }
}
const SIREN = { surge: 14, relief: [14, 8], swell: 0.25 }
const onSite = (g) => ['ground', 'earth', 'tokyo'].includes(g.phase)

// Les colonnes avancent toujours, mais aucun corps nouveau ne sort d'une rue.
export const calm = (g) => paced(g) && g.tension.state === 'relief' && g.phaseTime >= g.tension.calmFrom

// Le moment que traverse la partie, pour le son et les sous-titres.
export function movement(g) {
  if (!paced(g) || !onSite(g)) return null
  const t = g.tension
  if (t.phase) return t.phase
  return t.state === 'build' ? 'build' : g.phaseTime < t.calmFrom ? 'surge' : 'relief'
}

// Ce que vit une personne en ce moment, entre 0 et 1.
function stress(g, p, wound) {
  let near = 0
  for (const a of g.actors) {
    if (!infected[a.kind] || a.hp <= 0) continue
    const d = Math.hypot(a.x - p.x, a.z - p.z)
    if (d < 14) near += 1 - d / 18
  }
  // Un chargeur et demi, sac compris : un fusil à cinq coups n'est pas à sec d'office.
  const rounds = (p.ammo ?? 0) + (p.reserve ?? 0) + ((p.raid ?? g.raid)?.bag?.items?.ammo ?? 0)
  const dry = rounds < 1.5 * (weapons[p.gun ?? g.weapon]?.mag ?? 20) ? 0.16 : 0
  const weak = p.hp < 35 ? 0.16 : 0
  return clamp01((near / 6) * 0.72 + wound / 55 + dry + weak)
}

export function stepTension(g, dt) {
  const t = g.tension
  const crew = g.squad ? g.squad.filter((p) => !p.left) : [g.player]
  // Le groupe partage la moyenne de ce que vivent ses membres. Un joueur isolé
  // ne peut ni ouvrir seul une accalmie, ni l'empêcher en se tenant à l'écart.
  const health = crew.reduce((n, p) => n + Math.max(0, p.hp), 0) / crew.length
  // Un départ change la moyenne sans blesser personne.
  if (t.crew !== crew.length) t.hp = null
  t.crew = crew.length
  if (t.hp != null && health < t.hp) t.wound = Math.min(60, t.wound + t.hp - health)
  t.hp = health
  t.wound *= Math.exp(-dt / 7)
  const loud = g.noise?.until > g.time ? Math.min(1, g.noise.radius ?? 1) : 0
  t.noise = clamp01(t.noise + dt * (loud ? loud / 24 : -1 / 30))
  const wanted = crew.reduce((n, p) => n + (p.hp > 0 ? stress(g, p, t.wound) : 1), 0) / crew.length
  t.value += (wanted - t.value) * (1 - Math.exp(-dt / (wanted > t.value ? 1.4 : 5)))
  const stages = g.trails ? Object.values(g.trails).reduce((n, opened) => n + opened.length, 0) : 0
  t.heat = clamp01(
    0.5 * clamp01(g.phaseTime / 240) +
      0.24 * clamp01(crew.reduce((n, p) => n + (p.loot ?? 0), 0) / crew.length / 400) +
      0.14 * t.noise +
      0.12 * clamp01(stages / 5),
  )
  if (t.staged) {
    if (t.wave != null && t.wave !== g.wave) {
      t.wave = g.wave
      alarm(g, 0)
    }
    if (!calm(g)) return
    // Un nouveau corps, un appel de secours ou l'échéance : la rue se réveille.
    t.born ??= g.nextId
    if (g.nextId !== t.born || g.extraction || g.phaseTime >= t.until) t.state = 'build'
    return
  }
  // Un appel d'extraction met fin à l'accalmie : le bruit attire la rue.
  if (t.state === 'relief' && g.extraction) {
    t.state = 'build'
    t.since = g.phaseTime
    g.nextPack = Math.min(g.nextPack, g.phaseTime + 3)
  }
}

// Une équipe à bout reçoit moins de corps, jamais aucun. Partagé avec les
// missions solo de la Terre, qui annoncent leurs alarmes sans passer par ici.
export const wounded = (g, count) => Math.max(2, Math.round(count * spent(g)))
const spent = (g) => {
  const crew = g.squad ? g.squad.filter((p) => !p.left) : [g.player]
  return crew.reduce((n, p) => n + Math.max(0, p.hp), 0) / crew.length < 35 ? 0.6 : 1
}

// Effectif d'une alarme de mission. Elle n'est jamais annulée, même en pleine
// accalmie ou si personne n'est en vue. Sa radio reste la seule annonce.
export function alarm(g, count) {
  const t = g.tension
  if (!t?.staged) return count
  Object.assign(t, {
    state: 'relief',
    since: g.phaseTime,
    calmFrom: g.phaseTime + SIREN.surge,
    until: g.phaseTime + SIREN.surge + mix(...SIREN.relief, t.heat),
    born: null,
  })
  ++t.peaks
  return Math.max(2, Math.round(count * (1 + SIREN.swell * t.heat) * spent(g)))
}

// Décision prise à l'échéance. Renvoie le nombre d'infectés et l'attente qui
// suit. L'accalmie est courte et ne se répète jamais sans nouvelle arrivée.
export function nextWave(g) {
  const t = g.tension,
    pace = rhythms[g.mode]
  const relief = mix(...pace.relief, t.heat)
  const crew = g.squad ? g.squad.filter((p) => !p.left) : [g.player]
  const base =
    (mix(...pace.size, t.heat) +
      (pace.mate ?? 0) * (crew.length - 1) +
      Math.min(10, (pace.growth ?? 0) * Math.max(0, g.wave - 4))) *
    spent(g)
  const resumed = t.state === 'relief'
  if (resumed) {
    t.state = 'build'
    t.since = g.phaseTime
  }
  if (!resumed && !g.extraction) {
    if (t.value >= pace.peak) {
      t.state = 'relief'
      ++t.peaks
      t.calmFrom = g.phaseTime
      return { amount: 0, wait: relief, radio: 'Accalmie · Rechargez, ils se regroupent' }
    }
    if (g.phaseTime - t.since >= pace.surge) {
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
  return { amount: Math.max(2, Math.round(base)), wait: mix(...pace.interval, t.heat) }
}

const words = ['CALME', 'AGITÉE', 'FORTE', 'CRITIQUE']
// Lecture stable pour le récepteur, sans clignoter autour d'un seuil.
export function threat(g) {
  if (!paced(g)) return null
  const t = g.tension
  // Vue d'un équipier : le serveur a déjà lu la menace commune.
  if (t.phase) return { level: t.low, text: words[t.low] }
  const level = Math.max(t.value, t.heat * 0.85) * 4
  if (level > t.low + 1.15 || level < t.low - 0.15) t.low = Math.max(0, Math.min(3, Math.floor(level)))
  return { level: t.low, text: words[t.low] }
}

// Seuls le niveau lu et le moment quittent le serveur, jamais l'échéance.
export const tensionView = (g) =>
  onSite(g) && paced(g) ? { low: threat(g).level, phase: movement(g) } : null
