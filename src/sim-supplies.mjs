import { treatmentStep, dressWound } from './treatment.mjs'
import { refresh } from './survival.mjs'
import { bandage } from './medical.mjs'
import { advanceInfection, infectionStage } from './infection.mjs'
import { add, catalog, createBag, weight } from './scavenger-inventory.mjs'
import { consume, empty, heal, makeCrate, recoverCorpse, takeLoot } from './scavenger-raid.mjs'
import { clear, distance } from './sim-space.mjs'

const recipes = { supply: [4, 1], ammo: [3, 0], medical: [5], treasure: [2] }

export function placeCrate(g, kind, loc, variant = 0) {
  const options = recipes[kind]
  const { bag } = makeCrate(options[variant % options.length])
  const cash = kind === 'treasure' ? 80 : 25
  g.crates.push({ id: ++g.nextId, kind, x: loc.x, z: loc.z, bag, cash })
  if (g.earth && g.baseSpace.ground) g.crates.at(-1).y = g.baseSpace.ground(loc.x, loc.z)
}

// A plate is spent once equipped. Spare plates stay in the bag until needed.
export function equip(body, bag) {
  while (body.armor <= 75 && consume(bag, 'armor')) body.armor += 25
}

// Currency does not weigh anything. Emptying the wallet must not delete
// a remaining stack, or let the next scavenger collect the credits again.
export function collect(g, crate, bag) {
  if (!g.crates.includes(crate)) return { cash: 0, items: {} }
  const cash = crate.cash
  crate.cash = 0
  const items = takeLoot(crate.bag, bag)
  if (cash || Object.keys(items).length) crate.rev = (crate.rev ?? 0) + 1
  if (empty(crate.bag)) g.crates.splice(g.crates.indexOf(crate), 1)
  return { cash, items }
}

export function rivalPack() {
  const bag = createBag()
  add(bag, 'medkit')
  return bag
}

export function dropPack(g, rival) {
  const bag = recoverCorpse(rival.bag, rival.weapon)
  const cash = rival.loot
  rival.loot = 0
  if (cash || !empty(bag)) {
    g.crates.push({ id: ++g.nextId, kind: 'treasure', fallen: true, x: rival.x, z: rival.z, bag, cash })
  }
}

// Rivals choose visible supplies between fights and loot the same physical
// containers as the player. A partial stack cannot trap a full bot in a loop.
export function scavenge(g, rival) {
  let nearest,
    range = 10
  const free = rival.bag.capacity - weight(rival.bag)
  for (const crate of g.crates) {
    // Les caches des pistes sont scellées : seul le récepteur du joueur les ouvre.
    if (crate.bearer != null || crate.trail) continue
    const d = distance(rival, crate)
    if (d >= range || !clear(rival, crate, 0, 0, rival.radius, g)) continue
    if (!crate.cash && !Object.keys(crate.bag.items).some((id) => catalog[id].mass <= free + 1e-9)) continue
    nearest = crate
    range = d
  }
  if (!nearest || range > 2) return nearest
  rival.loot += collect(g, nearest, rival.bag).cash
  equip(rival, rival.bag)
}

export function treatRival(g, rival) {
  if (rival.hp > 60 || rival.nextHeal > g.time || !rival.bag.items.medkit) return
  rival.hp = heal(rival.bag, rival.hp)
  rival.nextHeal = g.time + 6
}

const notices = {
  infected: 'Contamination NEX-13',
  advanced: 'Infection avancée · Endurance réduite',
  critical: 'Infection critique · Utilisez un soin',
  turned: 'Transformation NEX-13',
}

export function infect(g, options) {
  const p = g.player
  if (p.trauma?.immune && options.exposure) return
  const before = infectionStage(p.infection)
  p.infection = advanceInfection(p.infection, options)
  const after = infectionStage(p.infection)
  if (after !== before && !options.treatment)
    g.events.push({ type: 'message', text: notices[after], slot: p.slot })
  if (after === 'turned') p.hp = 0
}

export function treatPlayer(g, input, dt) {
  // Appel direct pour les soins scriptés. Les commandes de partie passent par l'horloge.
  if (!input) return applyTreatment(g)
  const p = g.player
  if (!input.heal && !input.tablet && !p.treatment) return
  treatmentStep(g, input, dt, p.medkits || g.raid.bag.items.medkit || softCare(p, g.raid.bag), (side) => applyTreatment(g, side))
}
// Un bandage couvre une plaie ou un bras. Une fracture demande une trousse.
const softCare = (p, bag) => bag.items.bandage && !(p.trauma?.fracture && !p.trauma.bleed && !p.trauma.arm)
// Garder les trousses pour ce qu'elles seules soignent : NEX-13 et le pire.
const wrapFirst = (p, bag) =>
  softCare(p, bag) &&
  ((!p.medkits && !bag.items.medkit) || (!p.infection && (p.hp >= 60 || p.trauma?.bleed > 0) && !p.trauma?.fracture))
function wrap(g, side) {
  const p = g.player
  consume(g.raid.bag, 'bandage')
  if (side) dressWound(p, side)
  else if (p.trauma) p.trauma.bleed = p.trauma.bleedSide = p.trauma.bruise = 0
  p.hp = Math.min(100, p.hp + 20)
  if (side == null && p.trauma)
    p.trauma.procedure = { phase: g.phase, kind: 'patch', at: g.time, duration: 1.45, side: p.impact?.side || -1 }
  g.events.push({ type: 'heal', completed: side != null, text: p.infection ? 'Bandage posé · Infection à traiter' : 'Bandage posé' })
}
function applyTreatment(g, side) {
  const p = g.player
  if (p.hp === 100 && !p.infection && !p.trauma?.bleed && !p.trauma?.fracture && !p.trauma?.arm && !p.trauma?.digit) {
    g.events.push({ type: 'message', text: 'Santé maximale' })
    return
  }
  const clinic = g.vehicle?.hp && g.vehicle.clinic
  if (clinic?.kits) {
    --clinic.kits
    bandage(p)
    p.hp = 100
    infect(g, { treatment: 100 })
    g.events.push({ type: 'heal', text: 'Ambulance · Soins complets · ' + clinic.kits + ' restants' })
    return
  }
  if (wrapFirst(p, g.raid.bag)) return wrap(g, side)
  if (p.medkits) --p.medkits
  else if (!consume(g.raid.bag, 'medkit')) {
    g.events.push({ type: 'message', text: 'Aucun soin disponible' })
    return
  }
  if (side == null) bandage(p)
  else dressWound(p, side)
  p.hp = Math.min(100, p.hp + 55)
  const infected = p.infection > 0
  infect(g, { treatment: g.duty === 'medic' ? 70 : 55 })
  if (side == null && p.trauma)
    p.trauma.procedure = { phase: g.phase, kind: 'patch', at: g.time, duration: 1.45, side: p.impact?.side || -1 }
  g.events.push({ type: 'heal', completed: side != null, text: infected ? 'Infection traitée' : 'Soin appliqué' })
}

export function ration(g) {
  const p = g.player,
    bag = g.raid.bag
  if (p.stamina === 100 && p.hp === 100 && !(p.survival?.fatigue > 0.1)) {
    g.events.push({ type: 'message', text: 'Santé et endurance maximales' })
    return
  }
  const drink = bag.items.water && (p.stamina <= 60 || !bag.items.food)
  if (!consume(bag, drink ? 'water' : 'food')) {
    g.events.push({ type: 'message', text: 'Aucune provision' })
    return
  }
  p.hp = Math.min(100, p.hp + (drink ? 4 : 12))
  p.stamina = Math.min(100, p.stamina + (drink ? 60 : 35))
  p.exhausted = false
  refresh(p, drink)
  g.events.push({ type: 'heal', text: drink ? 'Eau consommée' : 'Ration consommée' })
}
