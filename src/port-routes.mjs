import { placeCrate } from './sim-supplies.mjs'

// Trois pistes facultatives. Le Quai Nord reste la sortie courte et peu payée.
// Chaque piste mène à sa propre sortie et paie mieux à chaque cache ouverte.
// Trois dispositions par piste : la graine en choisit une. Le contenu, la
// valeur et la sortie ne changent pas, seul le chemin se renouvelle.
export const trails = [
  {
    id: 'west',
    mark: 'O',
    name: 'Piste des Remparts',
    exit: 'Place du Fort',
    color: '#ffb15c',
    stock: [
      { cash: 40, kind: 'ammo' },
      { cash: 70, kind: 'medical' },
      { cash: 110, kind: 'supply' },
    ],
    layouts: [
      [[-31, -4], [-37, 21], [-59, 46]],
      [[-37, -14], [-49, 31], [-61, 36]],
      [[-39, 2], [-25, 25], [-57, 15]],
    ],
  },
  {
    id: 'east',
    mark: 'E',
    name: 'Piste des Docks',
    exit: 'Digue Est',
    color: '#7ecbff',
    stock: [
      { cash: 40, kind: 'ammo' },
      { cash: 70, kind: 'supply' },
      { cash: 110, kind: 'medical' },
    ],
    layouts: [
      [[38, -8], [48, 15], [38, 46]],
      [[36, 8], [56, 5], [52, 50]],
      [[30, -22], [58, -3], [24, 62]],
    ],
  },
  {
    id: 'north',
    mark: 'N',
    name: 'Piste des Douanes',
    exit: 'Embarcadère',
    color: '#d9a6ff',
    stock: [
      { cash: 40, kind: 'medical' },
      { cash: 70, kind: 'ammo' },
      { cash: 110, kind: 'supply' },
    ],
    layouts: [
      [[10, -46], [30, -62], [-30, -70]],
      [[12, -60], [22, -64], [-38, -62]],
      [[10, -34], [14, -70], [-30, -56]],
    ],
  },
]
export const PREMIUM = 30

// Survie classique en solo et Escouade au port, jusqu'à quatre. Les Douanes
// gardent leur unique sortie, les duels leurs propres règles.
export const trailed = (g) =>
  g.squad
    ? !g.assault && g.squad.length <= 4 && (g.operation ?? 'port') === 'port'
    : g.mode === 'classic'

const placed = (t, layout) => t.layouts[layout].map(([x, z], i) => ({ x, z, ...t.stock[i] }))
export const layoutsOf = (t) => t.layouts.map((_, i) => placed(t, i))

// Le tirage ne consomme pas le hasard de la partie : ajouter une disposition
// ne déplace ni infecté ni caisse ordinaire.
export function drawLayout(seed, rank) {
  let n = Math.imul((seed >>> 0) ^ (0x9e3779b9 * (rank + 1)), 0x85ebca6b) >>> 0
  n = Math.imul(n ^ (n >>> 13), 0xc2b2ae35) >>> 0
  return ((n ^ (n >>> 16)) >>> 0) % 3
}
// Une partie enregistrée avant les dispositions garde la première.
export const cachesOf = (g, t) => placed(t, g.trailPlan?.[t.id] ?? 0)

export function placeTrails(g, seed = g.seed) {
  g.trails = Object.fromEntries(trails.map((t) => [t.id, []]))
  g.trailPlan = Object.fromEntries(trails.map((t, i) => [t.id, drawLayout(seed, i)]))
  for (const t of trails)
    cachesOf(g, t).forEach((cache, stage) => {
      // Une caisse tirée au hasard ne doit pas recouvrir un repère fixe.
      g.crates = g.crates.filter((c) => Math.hypot(c.x - cache.x, c.z - cache.z) >= 1.6)
      placeCrate(g, cache.kind, { x: cache.x, z: cache.z }, stage)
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
    text: `${t.name} ${opened.length}/${t.stock.length} · ${t.exit} +${opened.length * PREMIUM} CR`,
  })
  return true
}

// Un relais modifié ne peut pas compter deux fois la même cache.
export const validTrails = (g) =>
  !g.trails ||
  trails.every(({ id, stock }) => {
    const opened = g.trails[id]
    return (
      Array.isArray(opened) &&
      new Set(opened).size === opened.length &&
      opened.every((stage) => Number.isInteger(stage) && stage >= 0 && stage < stock.length) &&
      [0, 1, 2].includes(g.trailPlan?.[id] ?? 0)
    )
  })

// Prime de sortie, par personne évacuée, comme le forfait d'évacuation.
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
