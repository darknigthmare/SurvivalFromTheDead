import { restock } from './throwables.mjs'
import { trailOpened } from './port-routes.mjs'
import { divideReward } from './operations.mjs'
import { action, actionOrder } from './field-actions.mjs'
import { catalog, weight } from './scavenger-inventory.mjs'
import { describe } from './scavenger-raid.mjs'
import { collect, equip } from './sim-supplies.mjs'
import { clear, distance } from './sim-space.mjs'
import { loot } from './match.mjs'
import { cashPiece } from './loose.mjs'

const ids = Object.keys(catalog)
export const caseNames = {
  medical: 'Secours',
  treasure: 'Outillage',
  ammo: 'Munitions',
  supply: 'Ravitaillement',
}
export const itemNames = {
  ammo: 'Cartouches',
  water: 'Eau potable',
  food: 'Rations',
  parts: 'Pièces',
  armor: 'Plaque',
  medkit: 'Trousse',
  bandage: 'Bandage',
  cloth: 'Tissu',
  tape: 'Ruban adhésif',
  wood: 'Bois',
  alcohol: 'Alcool à brûler',
  flare: 'Fusée éclairante',
}
export const kg = (n) => n.toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' kg'
export const nameOf = (c) =>
  c.identity ? 'Ancien sac' : c.fallen ? 'Sac abandonné' : (c.trade?.name ?? caseNames[c.kind] ?? 'Caisse')
export const salvageKey = (c) => ids.map((id) => (c?.items?.[id] ? id : '')).join('/') + (c?.cash ? '#' : '')
const phases = new Set(['plane', 'ground', 'metro', 'heights', 'tokyo', 'alps', 'paris', 'earth', 'bunker'])
export function canSearch(g, p = g.player) {
  return (
    phases.has(g.phase) &&
    p?.hp > 0 &&
    !p.disconnected &&
    !p.left &&
    !p.down &&
    !p.carryPose &&
    !p.assist &&
    !p.treatment &&
    !p.parkour?.busy &&
    !p.parkour?.terrace &&
    p.vehicleId == null &&
    !g.turned &&
    !g.extraction &&
    !g.crossing &&
    !g.ferryFilm &&
    !g.railFilm &&
    !g.intro &&
    !g.earth?.bike?.mounted &&
    !g.tokyo?.work &&
    !g.alps?.recording &&
    !g.paris?.recording
  )
}
// Only expose contents that the authoritative simulation can also transfer.
// Never transmit the inventory of distant drops, or trust a client position.
function accessible(g, p, c) {
  if (c?.bearer != null || p.haul || !c?.bag?.items || !Number.isSafeInteger(c.id)) return false
  const d = distance(p, c)
  if (d >= (c.identity ? 1.55 : g.phase === 'ground' || g.phase === 'metro' ? 2.6 : 2.4)) return false
  if (g.phase === 'heights' && ((c.floor ?? 0) !== (p.floor ?? 0) || p.stairs)) return false
  if (g.phase === 'plane' && g.flight?.consumed) return false
  if (g.earth && g.baseSpace?.ground && Math.abs((p.y ?? 0) - (c.y ?? 0)) > 1.8) return false
  if (g.phase === 'metro') return clear(p, c, 1.42, 1.17, 0, g)
  if (['earth', 'alps', 'paris'].includes(g.phase)) return clear(p, c, 0, 0, 0, g)
  const level = g.phase === 'heights' ? p.y : 0
  return clear(p, c, level + 0.8, level + 0.8, 0, g)
}
export function localCase(g, p = g.player) {
  if (!canSearch(g, p)) return
  let found,
    score = Infinity
  for (const c of g.crates ?? []) {
    if (!accessible(g, p, c)) continue
    const d = distance(p, c)
    const forward =
      ((p.x - c.x) * Math.sin(p.yaw || 0) + (p.z - c.z) * Math.cos(p.yaw || 0)) / Math.max(0.01, d)
    const rank = d + 0.89 * (1 - forward)
    if (rank < score) {
      score = rank
      found = c
    }
  }
  return found
}
export function manifest(c) {
  return {
    id: c.id,
    rev: c.rev ?? 0,
    kind: c.kind,
    items: { ...c.bag.items },
    capacity: c.bag.capacity,
    cash: c.cash ?? 0,
    ...(c.trade ? { trade: c.trade } : {}),
    ...(c.identity ? { identity: true } : {}),
    ...(c.fallen ? { fallen: true } : {}),
  }
}
export function previewCase(g, p = g.player) {
  if (g.net) return g.search ?? null
  const c = localCase(g, p)
  return c ? manifest(c) : null
}
export function readSelection(input) {
  if (input?.kind) return actionOrder(input)
  if (
    !input ||
    typeof input !== 'object' ||
    !Number.isSafeInteger(input.id) ||
    !Number.isSafeInteger(input.rev) ||
    input.rev < 0 ||
    !Array.isArray(input.counts) ||
    // Un client plus ancien ne connaît que les six premiers objets.
    input.counts.length < 6 ||
    input.counts.length > ids.length ||
    !input.counts.every((n) => Number.isSafeInteger(n) && Math.abs(n) <= 5000)
  )
    return
  if (!input.counts.some(Boolean) && input.cash !== true) return
  return { id: input.id, rev: input.rev, cash: input.cash === true, counts: ids.map((_, i) => input.counts[i] ?? 0) }
}
// Positive counts move into the backpack. Negative counts move back into the
// physical case. Evaluate both final capacities before committing either side.
export function planExchange(c, bag, counts) {
  const held = { capacity: bag.capacity, items: {} },
    left = { capacity: c.capacity, items: {} },
    taken = {},
    given = {}
  for (const [i, id] of ids.entries()) {
    const n = counts[i],
      a = bag.items[id] ?? 0,
      b = c.items[id] ?? 0
    if (!Number.isSafeInteger(n) || n > b || -n > a) return { error: 'Quantités indisponibles' }
    if (a + n) held.items[id] = a + n
    if (b - n) left.items[id] = b - n
    if (n > 0) taken[id] = n
    if (n < 0) given[id] = -n
  }
  const mass = weight(held)
  const error =
    mass > held.capacity + 1e-8
      ? 'Sac trop lourd'
      : weight(left) > left.capacity + 1e-8
        ? 'Caisse pleine'
        : ''
  return { held, left, taken, given, error, mass }
}

function earned(g, c, cash, taken, given = {}) {
  const p = g.player,
    rewards = []
  if (cash) {
    if (c.kind === 'medical') {
      ++p.trauma.doses
      p.trauma.tablets = (p.trauma.tablets ?? 0) + 1
      rewards.push('1 antidote et 1 comprimé')
    }
    // Les crédits d'une cache de piste vont à parts égales à l'équipe présente,
    // une seule fois : la caisse ne les contient déjà plus.
    if (c.trail && g.squad) {
      divideReward(g, cash)
      rewards.push(cash + ' CR partagés')
    } else {
      p.loot += cash
      if (g.phase !== 'plane') loot(g.match, 'local', cash)
      rewards.push('+' + cash + ' CR')
    }
  }
  if (Object.keys(taken).length) rewards.push(describe({ items: taken }))
  // Déposer un objet ne suffit pas : il faut prendre quelque chose.
  if (c.trail && rewards.length) trailOpened(g, c)
  const extra = restock(g, p, c)
  if (extra) rewards.push(extra)
  const piece = cashPiece(g, p, c)
  if (piece) rewards.push(piece)
  if (Object.keys(given).length) rewards.push('Déposé · ' + describe({ items: given }))
  equip(p, g.raid.bag)
  if (!rewards.length) {
    g.events.push({ type: 'message', text: 'Sac plein', slot: p.slot })
    return
  }
  if (c.identity && (cash || Object.keys(taken).length)) {
    g.recoveredIdentity = true
    rewards.unshift('Ancien sac')
  }
  if (g.crates.includes(c)) rewards.push('Reste sur place')
  const noisy = c.kind === 'treasure' || taken.parts || given.parts || taken.armor || given.armor
  if (g.phase !== 'plane' && (!g.noise || g.noise.until < g.time + 1)) {
    g.noise = {
      x: c.x,
      z: c.z,
      source: noisy ? 'métal' : 'caisse',
      until: g.time + (noisy ? 2.45 : 0.7),
      radius: noisy ? 0.71 : 0.23,
    }
  }
  g.events.push({
    type: 'loot',
    text: rewards.join('  ·  '),
    slot: p.slot,
    crate: { id: c.id, x: c.x, y: c.y ?? 0, z: c.z, yaw: c.yaw ?? 0 },
    parcel: {
      key: Object.keys(taken)[0] ?? (cash ? 'cash' : Object.keys(given)[0]),
      out: !cash && !Object.keys(taken).length,
      loaded: [
        ...new Set([...Object.keys(c.bag.items), ...Object.keys(taken), ...(cash || c.cash ? ['cash'] : [])]),
      ],
    },
  })
}
export function pickup(g, c) {
  if (c.bearer != null || g.player.haul || !g.crates.includes(c)) return
  const initial = manifest(c)
  const { cash, items } = collect(g, c, g.raid.bag)
  if (!g.crates.includes(c)) c.previewContents = initial
  earned(g, c, cash, items)
}
export function salvage(g, command) {
  const p = g.player
  const reject = (text) => {
    g.events.push({ type: 'message', text, slot: p.slot })
    return false
  }
  const order = readSelection(command)
  if (!order || !canSearch(g, p)) return reject('Fouille interrompue')
  if (order.kind)
    return (
      action(g, order, order.kind === 'lift' ? localCase(g, p) : null) ||
      reject('Action indisponible · Vérifiez la portée et le sac')
    )
  const c = g.crates.find((c) => c.id === order.id)
  if (!c || !accessible(g, p, c)) return reject('Caisse hors de portée')
  if (order.rev !== (c.rev ?? 0)) return reject('Contenu modifié · Consultez le sac')
  const plan = planExchange(manifest(c), g.raid.bag, order.counts)
  if (plan.error) return reject(plan.error)
  const cash = order.cash ? c.cash : 0
  if (order.cash && !cash) return reject('Crédits déjà pris')
  g.raid.bag.items = plan.held.items
  c.bag.items = plan.left.items
  if (cash) c.cash = 0
  c.rev = order.rev + 1
  if (!c.cash && !Object.keys(c.bag.items).length) {
    c.previewContents = { items: plan.taken, cash }
    g.crates.splice(g.crates.indexOf(c), 1)
  }
  earned(g, c, cash, plan.taken, plan.given)
  return true
}
