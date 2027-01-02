import { placeCrate } from './sim-supplies.mjs'

// Trois pistes facultatives. Le Quai Nord reste la sortie courte et peu payée.
// Chaque piste mène à sa propre sortie et paie mieux à chaque cache ouverte.
export const trails = [
  {
    id: 'west',
    mark: 'O',
    name: 'Piste des Remparts',
    exit: 'Place du Fort',
    color: '#ffb15c',
    caches: [
      { x: -31, z: -4, cash: 40, kind: 'ammo' },
      { x: -37, z: 21, cash: 70, kind: 'medical' },
      { x: -59, z: 46, cash: 110, kind: 'supply' },
    ],
  },
  {
    id: 'east',
    mark: 'E',
    name: 'Piste des Docks',
    exit: 'Digue Est',
    color: '#7ecbff',
    caches: [
      { x: 38, z: -8, cash: 40, kind: 'ammo' },
      { x: 48, z: 15, cash: 70, kind: 'supply' },
      { x: 38, z: 46, cash: 110, kind: 'medical' },
    ],
  },
  {
    id: 'north',
    mark: 'N',
    name: 'Piste des Douanes',
    exit: 'Embarcadère',
    color: '#d9a6ff',
    caches: [
      { x: 10, z: -46, cash: 40, kind: 'medical' },
      { x: 30, z: -62, cash: 70, kind: 'ammo' },
      { x: -30, z: -70, cash: 110, kind: 'supply' },
    ],
  },
]
export const PREMIUM = 30

export function placeTrails(g) {
  g.trails = Object.fromEntries(trails.map((t) => [t.id, []]))
  for (const t of trails)
    t.caches.forEach((cache, stage) => {
      // Une caisse tirée au hasard ne doit pas recouvrir un repère fixe.
      g.crates = g.crates.filter((c) => Math.hypot(c.x - cache.x, c.z - cache.z) >= 1.6)
      placeCrate(g, cache.kind, cache, stage)
      Object.assign(g.crates.at(-1), { cash: cache.cash, trail: { id: t.id, stage } })
    })
}

// Une fouille en plusieurs gestes ne compte qu'une fois.
export function trailOpened(g, crate) {
  const { id, stage } = crate.trail ?? {}
  const opened = g.trails?.[id]
  if (!opened || opened.includes(stage)) return false
  opened.push(stage)
  const t = trails.find((t) => t.id === id)
  g.events.push({
    type: 'radio',
    text: `${t.name} ${opened.length}/${t.caches.length} · ${t.exit} +${opened.length * PREMIUM} CR`,
  })
  return true
}

export const exitBonus = (g, exit = g.extraction?.exit) => {
  const t = exit && g.trails && trails.find((t) => t.exit === exit.name)
  return t ? g.trails[t.id].length * PREMIUM : 0
}
// Meilleure sortie connue, pour la décision affichée au récepteur.
export function bestExit(g) {
  let best = null
  for (const t of trails) {
    const bonus = (g.trails?.[t.id].length ?? 0) * PREMIUM
    if (bonus > (best?.bonus ?? 0)) best = { name: t.exit, bonus, mark: t.mark }
  }
  return best
}
