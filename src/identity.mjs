import { pilot } from './crossing.mjs'
import { bounds, shore } from './world-layout.mjs'
import { catalog, add, createBag, weight } from './scavenger-inventory.mjs'
import { location, rise } from './heights-layout.mjs'
import { floorMap } from './heights-space.mjs'
import { distance, street, walkingSpace } from './sim-space.mjs'

const modes = ['classic', 'signal', 'royale', 'horde', 'rescue', 'endless']
export const tracksIdentity = (mode) => modes.includes(mode)

// Un seul ancien sac par profil. On ne garde ni l'arme prêtée ni les
// protections déjà consommées. Le profil de sauvegarde n'est jamais un sac actif.
export function readIdentity(raw) {
  if (!raw || ![raw.x, raw.z].every(Number.isFinite)) return null
  const site = ['metro', 'heights'].includes(raw.site) ? raw.site : 'ground'
  const limit = site === 'ground' ? bounds : 110
  if (Math.abs(raw.x) > limit || raw.z > limit || raw.z < (site === 'ground' ? shore : -limit)) return null
  const bag = createBag(15)
  for (const key of Object.keys(catalog)) {
    const n = raw.items?.[key]
    if (Number.isSafeInteger(n) && n > 0) add(bag, key, n)
  }
  const cash = Number.isSafeInteger(raw.cash) && raw.cash > 0 ? Math.min(raw.cash, 120) : 0
  if (!weight(bag) && !cash) return null
  const place = site === 'heights' ? location(raw) : null
  const floor =
    place && Number.isInteger(raw.floor) && raw.floor >= -1 && raw.floor <= place.top ? raw.floor : 0
  const record = { x: raw.x, z: raw.z, cash, items: bag.items, site, floor }
  if (Array.isArray(raw.route)) {
    record.route = []
    let cursor = record
    for (const pair of raw.route.slice(-12).reverse()) {
      if (!Array.isArray(pair) || pair.length !== 2 || !pair.every(Number.isFinite)) break
      const [x, z] = pair
      if (
        Math.abs(x) > limit ||
        z > limit ||
        z < (site === 'ground' ? shore : -limit) ||
        distance(cursor, { x, z }) > 9
      )
        break
      record.route.unshift([x, z])
      cursor = { x, z }
    }
  }
  if (Number.isFinite(raw.survived)) record.survived = Math.max(0, Math.min(86400, Math.floor(raw.survived)))
  if (raw.spent === true) record.spent = true
  return record
}
export function rememberStep(g) {
  if (!tracksIdentity(g.mode) || g.crossing || !['ground', 'heights', 'metro'].includes(g.phase)) return
  const p = g.player,
    id = g.phase + (p.floor ?? 0)
  if (g.lastWalk?.id !== id) g.lastWalk = { id, steps: [] }
  const steps = g.lastWalk.steps,
    last = steps.at(-1)
  if (last && Math.hypot(last[0] - p.x, last[1] - p.z) < 3) return
  steps.push([Math.round(10 * p.x) / 10, Math.round(10 * p.z) / 10])
  if (steps.length > 12) steps.shift()
}
export function lastBag(g) {
  if (
    !tracksIdentity(g.mode) ||
    g.outcome !== 'dead' ||
    !['metro', 'ground', 'heights'].includes(g.deathSite)
  )
    return null
  // En mer, le signal du sac échoué reste accessible depuis la jetée.
  const { x, z } = g.crossing ? pilot : g.player
  return readIdentity({
    x,
    z,
    site: g.deathSite,
    floor: g.player.floor,
    cash: g.player.loot,
    route: g.crossing ? [] : g.lastWalk?.steps,
    survived: g.time,
    spent: g.player.armor === 0,
    items: g.raid?.bag?.items,
  })
}
export function returnInfected(g, spawn) {
  if (!g.memory) return
  if (g.memory.site !== g.phase) {
    if (g.phase === 'ground')
      g.events.push({
        type: 'radio',
        text:
          'Votre ancien sac · ' + (g.memory.site === 'metro' ? 'Sous terre, ligne M2' : 'Hautes-Terres · A7'),
      })
    return
  }
  const origin = g.memory
  const high = g.phase === 'heights'
  const place = high ? { baseSpace: floorMap(origin.floor, location(origin), true) } : walkingSpace(g)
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
    if (
      (!high && distance(pos, g.player) < (g.phase === 'metro' ? 4 : 10)) ||
      g.actors.some((a) => distance(a, pos) < 1.25 && (!high || a.floor === origin.floor))
    )
      continue
    const a = spawn(g, 'armored', pos)
    if (!a) return
    if (high) Object.assign(a, { floor: origin.floor, y: origin.floor * rise })
    a.memory = g.memory
    if (origin.spent)
      a.scars = [
        [-1, -65, 1240],
        [-1, 27, 1180],
        [-1, 38, 1164],
      ]
    g.events.push({ type: 'radio', text: 'Ancien signal NEX-13 · Repère D sur la carte' })
    return
  }
}
export function dropIdentity(g, actor) {
  if (!actor.memory) return
  const { cash, items } = actor.memory
  actor.memory = null
  const floor = actor.floor ?? 0
  const high = g.phase === 'heights'
  const place =
    high && floor && location(actor) ? { baseSpace: floorMap(floor, location(actor), true) } : walkingSpace(g)
  const pos = street(actor.x, actor.z, place)
  if (high) Object.assign(pos, { floor, y: floor * rise })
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
  if (!g?.memory || g.phase !== g.memory.site) return
  return g.actors.find((a) => a.memory && a.hp) ?? g.crates.find((c) => c.identity)
}
