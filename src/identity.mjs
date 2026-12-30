import { catalog, add, createBag, weight } from './scavenger-inventory.mjs'
import { distance, street, walkingSpace } from './sim-space.mjs'

const modes = ['classic', 'signal', 'royale', 'horde']
export const tracksIdentity = (mode) => modes.includes(mode)

// Un seul ancien sac par profil. On ne garde ni l'arme prêtée ni les
// protections déjà consommées. Le profil de sauvegarde n'est jamais un sac actif.
export function readIdentity(raw) {
  if (!raw || ![raw.x, raw.z].every((n) => Number.isFinite(n) && Math.abs(n) <= 110)) return null
  const bag = createBag(15)
  for (const key of Object.keys(catalog)) {
    const n = raw.items?.[key]
    if (Number.isSafeInteger(n) && n > 0) add(bag, key, n)
  }
  const cash = Number.isSafeInteger(raw.cash) && raw.cash > 0 ? Math.min(raw.cash, 120) : 0
  if (!weight(bag) && !cash) return null
  return { x: raw.x, z: raw.z, cash, items: bag.items }
}
export function lastBag(g) {
  if (!tracksIdentity(g.mode) || g.outcome !== 'dead' || g.deathSite !== 'ground') return null
  const { x, z, loot } = g.player
  return readIdentity({ x, z, cash: loot, items: g.raid?.bag?.items })
}
export function returnInfected(g, spawn) {
  if (!g.memory) return
  const origin = g.memory
  const place = walkingSpace(g)
  const choices = [
    [0, 0],
    [0, -14],
    [14, 0],
    [0, 14],
    [-14, 0],
    [14, 14],
    [-14, -14],
  ]
  for (const [x, z] of choices) {
    const pos = street(origin.x + x, origin.z + z, place)
    if (distance(pos, g.player) < 10 || g.actors.some((a) => distance(a, pos) < 1.25)) continue
    const a = spawn(g, 'armored', pos)
    if (!a) return
    a.memory = g.memory
    g.events.push({ type: 'radio', text: 'Ancien signal NEX-13 · Repère D sur la carte' })
    return
  }
}
export function dropIdentity(g, actor) {
  if (!actor.memory) return
  const { cash, items } = actor.memory
  actor.memory = null
  const pos = street(actor.x, actor.z, walkingSpace(g))
  g.crates.push({
    id: ++g.nextId,
    kind: 'treasure',
    ...pos,
    cash,
    bag: { capacity: 15, items: { ...items } },
    identity: true,
  })
  g.events.push({ type: 'radio', text: 'Identité retrouvée · Récupérez votre ancien sac' })
}
export function tracker(g) {
  if (g?.phase !== 'ground' || !g.memory) return
  return g.actors.find((a) => a.memory && a.hp) ?? g.crates.find((c) => c.identity)
}
