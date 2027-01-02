import { add, transfer, catalog } from './scavenger-inventory.mjs'
import { consume, labels } from './scavenger-raid.mjs'
import { clear, distance } from './sim-space.mjs'
import { isLoose, tuned, weapons } from './armory.mjs'
import { drawing, heldGun, mountPart, removePart, takeBlade, takeGun } from './arms.mjs'
import { blades, readBlade } from './blade-catalog.mjs'
import { benchNear, leave, receiveThrow } from './loose.mjs'
import { partName } from './part-names.mjs'
import { pouch, readGrenade } from './throwable-catalog.mjs'
import { benches, trained } from './work-orders.mjs'
import { obstacles, bounds, exits, relays } from './world-layout.mjs'
import { stations, infirmary, pad } from './outer-port.mjs'
const code = ['pass', 'make', 'inspect', 'load', 'lift', 'lower', 'laser', 'push', 'strip', 'mount', 'unmount']
const types = Object.keys(catalog)
export const ids = types
const independent = (gun) => !isLoose(gun) && gun.family !== 'revolver'
export function sleeves(p, gun) {
  if (!independent(gun) || !Number.isFinite(p.reserve)) return []
  if (
    p.sleeves &&
    p.sleeves.reduce((n, v) => n + v, 0) === p.reserve &&
    p.sleeves.every((n) => n > 0 && n <= gun.mag)
  )
    return [...p.sleeves]
  return Array.from({ length: Math.ceil(p.reserve / gun.mag) }, (_, i) =>
    Math.min(gun.mag, p.reserve - i * gun.mag),
  )
}
// A reserve is always the sum of its physical magazines. Consolidation
// redistributes rounds but never pulls ammunition out of the backpack.
export function seatMagazine(p, gun) {
  const mags = sleeves(p, gun)
  if (!mags.length || p.ammo >= gun.mag) {
    const amount = Math.max(0, Math.min(gun.mag - p.ammo, p.reserve))
    p.ammo += amount
    p.reserve -= amount
    return
  }
  const chosen = p.nextSleeve
  const selected = mags[chosen] != null ? chosen : mags.indexOf(Math.max(...mags))
  if (mags[selected] <= p.ammo && mags[chosen] == null) {
    const amount = Math.min(gun.mag - p.ammo, p.reserve)
    p.ammo += amount
    p.reserve -= amount
    p.sleeves = null
  } else {
    const fresh = mags[selected]
    mags[selected] = p.ammo
    p.reserve += p.ammo - fresh
    p.ammo = fresh
    p.sleeves = mags.filter(Boolean)
  }
  p.nextSleeve = null
}
export function shotWear(g, p, gun) {
  if (g.phase === 'refuge' || g.duel || g.war || g.phase === 'plane') return
  // Barillet, bascule et corde n'ont pas de culasse à coincer.
  if (['revolver', 'twin', 'crossbow'].includes(gun.family)) return
  p.fouling = Math.min(
    100,
    (p.fouling ?? 0) + (gun.family === 'support' ? 0.58 : gun.family === 'precision' ? 2.5 : 1),
  )
  if (p.fouling >= 100) {
    p.stoppage = true
    p.burstLeft = 0
    tell(g, p, 'Incident · Recharger pour déverrouiller')
  }
}
export function stoppage(g, p, input, dt) {
  if (!p.stoppage) return false
  if (input.reload && !p.clearing) {
    p.clearing = 0.001
    g.events.push({ type: 'reload', slot: p.slot, text: 'Éjection de la cartouche coincée' })
  }
  if (p.clearing) {
    p.clearing += dt / (p.trauma?.arm ? 1.27 : 0.83)
    if (p.clearing >= 1) {
      p.clearing = 0
      p.stoppage = false
      p.fouling = 64
      tell(g, p, 'Culasse libre · Entretien conseillé')
    }
  } else if (input.fire && !(p.warned > g.time)) {
    p.warned = g.time + 0.9
    tell(g, p, 'Incident · Recharger pour débloquer')
  }
  return true
}
// Une lame fabriquée remplace celle que l'on porte, laissée à ses pieds.
const forge = (id) => ({
  group: 'blade',
  note: blades[id].note,
  allowed: (p) => readBlade(p.blade) !== id,
  reason: 'Déjà en main',
  apply: (p, g) => {
    const old = takeBlade(p, id)
    if (old) leave(g, p, { t: 'blade', id: old.id, ...(old.wear ? { wear: old.wear } : {}) })
  },
})
// Une arme assemblée part à la bretelle, ou en main si la bretelle est prise.
const assemble = (id, reserve) => ({
  group: 'gun',
  work: true,
  note: weapons[id].family === 'twin' ? 'Un coup, gerbe très large. Courte portée.' : weapons[id].silent ? 'Presque muet.' : '',
  allowed: (p, gun, g) => p.spare?.id !== id && heldGun(g, p) !== id,
  reason: 'Déjà portée',
  apply: (p, g) => {
    const got = takeGun(g, p, { id, code: '00000000', ammo: weapons[id].mag, reserve, fouling: 18 })
    if (!got) return false
    if (got.left) leave(g, p, { t: 'gun', ...got.left })
  },
})
const pocket = (key, n) => (p, g) => add(p.raid?.bag ?? g.raid.bag, key, n)
export const recipes = [
  {
    name: 'Attelle',
    need: { parts: 1 },
    seconds: 1.75,
    allowed: (p) => p.trauma?.fracture > 0,
    reason: 'Jambe intacte',
    apply: (p) => (p.trauma.fracture = 0),
  },
  {
    name: 'Compresse',
    need: { water: 1, parts: 1 },
    seconds: 1.35,
    allowed: (p) => p.trauma?.bleed > 0,
    reason: 'Pas de saignement',
    apply: (p) => (p.trauma.bleed = p.trauma.bleedSide = 0),
  },
  {
    name: 'Nettoyage de l’arme',
    need: { parts: 1 },
    seconds: 2.1,
    allowed: (p) => p.fouling > 0,
    reason: 'Arme propre',
    apply: (p) => {
      p.stoppage = false
      p.clearing = p.fouling = 0
    },
  },
  {
    name: 'Plaque de fortune',
    need: { parts: 3 },
    seconds: 2.6,
    work: true,
    allowed: (p) => p.armor <= 75,
    reason: 'Protection suffisante',
    apply: (p) => (p.armor += 25),
  },
  {
    name: 'Regrouper les cartouches',
    need: {},
    seconds: 1.4,
    allowed: (p, gun) => sleeves(p, gun).filter((n) => n < gun.mag).length > 1,
    reason: 'Aucune pile à réunir',
    apply: (p) => (p.sleeves = null),
  },
  {
    name: 'Bandages propres ×2',
    group: 'aid',
    need: { cloth: 1, alcohol: 1 },
    seconds: 1.6,
    allowed: () => true,
    apply: pocket('bandage', 2),
  },
  {
    name: 'Bouteille incendiaire',
    group: 'throw',
    need: { cloth: 1, alcohol: 1 },
    seconds: 1.9,
    allowed: (p) => (p.grenades ?? 0) < pouch && (!(p.grenades > 0) || readGrenade(p.grenade) === 'incendiaire'),
    reason: 'Sacoche occupée',
    apply: (p) => receiveThrow(p, 'incendiaire'),
  },
  {
    name: 'Fusée éclairante',
    group: 'throw',
    need: { alcohol: 1, parts: 1, tape: 1 },
    seconds: 2.4,
    work: true,
    allowed: () => true,
    apply: pocket('flare', 1),
  },
  {
    name: 'Cartouches ×12',
    group: 'throw',
    need: { parts: 1, alcohol: 1 },
    seconds: 3,
    work: true,
    allowed: () => true,
    apply: pocket('ammo', 12),
  },
  {
    name: 'Resserrer la lame',
    group: 'blade',
    need: { tape: 1 },
    seconds: 1.5,
    allowed: (p) => blades[readBlade(p.blade)].wear > (p.edge ?? 0),
    reason: 'Rien à réparer',
    apply: (p) => {
      const { wear } = blades[readBlade(p.blade)]
      p.edge = Math.min(wear, (p.edge ?? wear) + Math.ceil(wear * 0.5))
    },
  },
  { name: 'Surin de verre', need: { cloth: 1, tape: 1 }, seconds: 1.4, ...forge('surin') },
  { name: 'Planche cloutée', need: { wood: 1, parts: 1 }, seconds: 2, ...forge('planche') },
  { name: 'Lance de fortune', need: { wood: 1, parts: 1, tape: 1 }, seconds: 2.6, ...forge('lance') },
  { name: 'Batte barbelée', need: { wood: 1, parts: 2 }, seconds: 2.8, work: true, ...forge('barbelee') },
  { name: 'Masse à engrenage', need: { parts: 3, tape: 1 }, seconds: 3.2, work: true, ...forge('engrenage') },
  { name: 'Tromblon de tuyau', need: { parts: 3, wood: 1, tape: 1 }, seconds: 3.8, ...assemble('tromblon', 5) },
  { name: 'Cloueur d’atelier', need: { parts: 4, tape: 2 }, seconds: 3.8, ...assemble('cloueur', 18) },
  { name: 'Arbalète à lames', need: { parts: 3, wood: 2, tape: 1 }, seconds: 4.2, ...assemble('ressort', 5) },
]
export const recipeGroups = {
  aid: 'Soins',
  care: 'Entretien',
  throw: 'Engins et munitions',
  blade: 'Armes de contact',
  gun: 'Armes de fortune',
}
export function nearestBench(g, p = g.player) {
  return (
    (trained(g) && benches.find((b) => distance(b, p) < 1.53 && clear(b, p, 1.15, 1.39, 0, g))) || benchNear(g, p)
  )
}
export function recipeError(g, p, bag, rec, gun) {
  if (!rec.allowed(p, gun, g)) return rec.reason
  if (rec.work && !nearestBench(g, p)) return 'À l’établi'
  if (!Object.entries(rec.need).every(([k, n]) => (bag.items[k] ?? 0) >= n)) return 'Stock insuffisant'
}
export function actionOrder(a) {
  if (!a || !code.includes(a.kind) || !Number.isSafeInteger(a.rev) || a.rev < 0) return
  const { kind, rev } = a
  if (kind === 'inspect' || kind === 'laser' || kind === 'lower') return { kind, rev }
  if (!Number.isSafeInteger(a.id) || a.id < 0) return
  const clean = { kind, rev, id: a.id }
  if (kind === 'pass') {
    if (
      !types.includes(a.key) ||
      !Number.isSafeInteger(a.amount) ||
      a.amount < 1 ||
      a.amount > (a.key === 'ammo' ? 30 : 1)
    )
      return
    clean.key = a.key
    clean.amount = a.amount
  }
  return clean
}
function tell(g, p, text) {
  g.events.push({ type: 'message', slot: p.slot, text })
}
export function suitable(g, p, q) {
  return (
    !g.duel &&
    !g.war &&
    q &&
    q !== p &&
    !q.fabricating &&
    !q.left &&
    !q.disconnected &&
    q.hp > 0 &&
    !q.down &&
    q.vehicleId == null &&
    !q.carryPose &&
    !q.haul &&
    !q.treatment &&
    !q.assist &&
    distance(p, q) < 1.94 &&
    Math.abs(q.y - p.y) < 0.79 &&
    clear(p, q, p.y + 1.23, q.y + 1.21, 0, g)
  )
}
const ground = (g) =>
  g.phase === 'ground' && !g.duel && !g.war && !g.crossing && !g.siege && !g.muster?.length
const canLift = (g, p) =>
  ground(g) &&
  !p.y &&
  !p.vy &&
  !p.assist &&
  !p.carryPose &&
  !p.left &&
  p.hp > 0 &&
  !p.down &&
  !p.disconnected &&
  p.vehicleId == null &&
  !p.parkour?.busy
export function carryAllowed(g, p, c) {
  // Une cache de piste est scellée au sol, sous son jalon.
  return canLift(g, p) && c && !c.trail && !c.identity && !c.fallen && !c.flight && c.bearer == null
}
export function obstruction(g, p = g.player) {
  return (
    ground(g) &&
    g.destructibles?.find(
      (c) =>
        c.hp &&
        (c.kind === 'bench' || c.kind === 'barricade') &&
        distance(p, c) < 2.33 &&
        clear(p, c, 1.98, 1.98, 0, g),
    )
  )
}
function moveObstacle(g, p, order) {
  const c = obstruction(g, p)
  if (!c || c.id !== order.id) return false
  if (order.kind === 'strip') {
    if (!c.built || !add(g.raid.bag, 'parts', 1)) return false
    c.hp = 0
    c.brokenAt = g.time
  } else {
    const axis = c.w > c.d ? 'z' : 'x'
    const sign = Math.sign(c[axis] - p[axis])
    if (!sign) return false
    if (c.kind === 'barricade') {
      const q = g.squad?.find(
        (q) =>
          suitable(g, p, q) &&
          q.push?.id === c.id &&
          q.push.until > g.time &&
          distance(q, c) < 2.34 &&
          Math.sign(c[axis] - q[axis]) === sign,
      )
      if (!q) {
        if (!g.squad) return false
        p.push = { id: c.id, until: g.time + 6 }
        tell(g, p, 'Appui prêt · Un allié doit pousser du même côté sous 6 s')
        return true
      }
      q.push = p.push = null
    }
    const next = { ...c, [axis]: c[axis] + sign * 1.25 }
    const overlaps = (a, pad) =>
      Math.abs(a.x - next.x) < ((a.w ?? 0) + c.w) / 2 + pad &&
      Math.abs(a.z - next.z) < ((a.d ?? 0) + c.d) / 2 + pad
    if (
      Math.max(Math.abs(next.x), Math.abs(next.z)) + 2 >= bounds ||
      obstacles.some((o) => overlaps(o, 0.13)) ||
      g.destructibles.some((o) => o !== c && o.hp && overlaps(o, 0.11)) ||
      [...(g.squad ?? [p]), ...g.actors, ...g.crates, ...(g.vehicles ?? [])].some((a) =>
        overlaps(a, (a.radius ?? 0.56) + 0.24),
      ) ||
      [...stations, ...stations.map(infirmary), pad, ...exits, ...relays].some((a) => overlaps(a, 1.8))
    )
      return false
    c[axis] = next[axis]
  }
  ++g.coverVersion
  g.noise = { x: c.x, z: c.z, until: g.time + 3, radius: 0.8, source: 'mobilier' }
  g.events.push({
    type: 'build',
    slot: p.slot,
    text: c.hp ? 'Passage déplacé' : 'Démontage · 1 pièce',
    x: c.x,
    z: c.z,
  })
  return true
}
export function action(g, order, near) {
  const p = g.player,
    gun = tuned(g.weapon, p.mods),
    bag = g.raid.bag
  if (
    order.rev !== (p.packRev ?? 0) ||
    (p.handover && g.time - p.handover.start < 0.57) ||
    p.fabricating ||
    p.clearing ||
    p.reload ||
    p.melee ||
    p.toss ||
    drawing(g, p) ||
    (p.haul && order.kind !== 'lower') ||
    g.duel ||
    g.war ||
    g.phase === 'plane'
  )
    return false
  const { kind, id } = order
  if (kind === 'pass') {
    const q = g.squad?.[id]
    if (
      !suitable(g, p, q) ||
      (q.handover && g.time - q.handover.start < 0.57) ||
      !transfer(bag, q.raid.bag, order.key, order.amount)
    )
      return false
    for (const [a, b] of [
      [p, q],
      [q, p],
    ]) {
      const out = a === p
      const item = { key: order.key, out, peer: { x: b.x, y: b.y, z: b.z } }
      a.handover = { ...item, start: g.time }
      g.events.push({
        type: 'loot',
        text:
          (out ? 'Donné à ' : 'Reçu de ') +
          'J' +
          (b.slot + 1) +
          ' · ' +
          labels[order.key] +
          ' ×' +
          order.amount,
        slot: a.slot,
        parcel: item,
      })
    }
  } else if (kind === 'lift') {
    if (!carryAllowed(g, p, near) || near.id !== id) return false
    p.haul = { id, kind: near.kind }
    near.bearer = p.slot ?? 0
    near.rev = (near.rev ?? 0) + 1
    near.cash ??= 0
    tell(g, p, 'Caisse portée · Interagir pour la déposer')
  } else if (kind === 'lower') {
    if (!p.haul) return false
    release(g, p)
  } else if (kind === 'make') {
    const rec = recipes[id]
    if (!rec || recipeError(g, p, bag, rec, gun)) return false
    p.fabricating = { id, start: g.time, end: g.time + rec.seconds, x: p.x, z: p.z, phase: g.phase }
    tell(g, p, rec.name + ' · Restez sur place')
  } else if (kind === 'strip' || kind === 'push') {
    if (!moveObstacle(g, p, order)) return false
  } else if (kind === 'load') {
    const mags = sleeves(p, gun)
    if (p.stoppage || p.ammo >= gun.mag || !mags[id]) return false
    p.nextSleeve = id
    p.reload = 0.001
    g.events.push({
      type: 'reload',
      slot: p.slot,
      text: 'Chargeur ' + (id + 1) + ' · ' + mags[id] + ' cartouches',
    })
  } else if (kind === 'mount' || kind === 'unmount') {
    if (!nearestBench(g, p)) return false
    const part = kind === 'mount' ? p.pieces?.[id] : null
    if (!(kind === 'mount' ? mountPart(g, p, id) : removePart(g, p, id))) return false
    g.events.push({
      type: 'build',
      slot: p.slot,
      text: part ? partName(part) + ' · Monté' : 'Accessoire démonté',
      x: p.x,
      z: p.z,
    })
  } else if (kind === 'inspect' || kind === 'laser') {
    if (kind === 'laser') {
      if (!gun.laser) return false
      p.laserOff = !p.laserOff
    }
    p.inspection = { at: g.time, selector: kind === 'laser' }
    tell(
      g,
      p,
      kind === 'laser'
        ? p.laserOff
          ? 'Laser coupé'
          : 'Laser actif'
        : 'Arme · ' + p.ammo + ' / ' + gun.mag + ' · État ' + Math.ceil(100 - (p.fouling || 0)) + ' %',
    )
  } else return false
  p.packRev = (p.packRev ?? 0) + 1
  return true
}
function release(g, p) {
  const c = g.crates?.find((c) => c.id === p.haul.id)
  if (c) {
    const pt = { x: p.x - 0.92 * Math.sin(p.yaw), z: p.z - 0.92 * Math.cos(p.yaw) }
    const at = clear(p, pt, 0, 0, 0.34, g) ? pt : p
    Object.assign(c, { x: at.x, z: at.z, y: 0, yaw: p.yaw, bearer: null, rev: c.rev + 1 })
    g.noise = { x: c.x, z: c.z, until: g.time + 2.7, radius: 0.65, source: 'caisse' }
  }
  p.haul = null
}
export function syncCarry(g, p) {
  if (!p.haul) return
  if (!canLift(g, p) || g.extraction) return release(g, p)
  const c = g.crates?.find((v) => v.id === p.haul.id)
  if (!c) {
    p.haul = null
    return
  }
  c.x = p.x - 0.486 * Math.sin(p.yaw)
  c.z = p.z - 0.486 * Math.cos(p.yaw)
  c.y = 0.853
  c.yaw = p.yaw
}
export function filterAction(g, input) {
  const p = g.player
  if (
    p.inspection &&
    (input.fire || input.aim || input.melee || input.reload || p.inspection.at + 1.73 <= g.time)
  )
    p.inspection = null
  if (p.handover && p.handover.start + 1.33 <= g.time) p.handover = null
  if (p.haul) {
    if (input.use || !canLift(g, p)) {
      release(g, p)
      return {}
    }
    return { forward: input.forward, right: input.right }
  }
  const job = p.fabricating
  if (!job) return input
  const rec = recipes[job.id],
    bag = g.raid.bag
  const abort = () => {
    p.fabricating = null
    tell(g, p, 'Travail interrompu · Stock conservé')
    return input
  }
  if (
    !rec ||
    p.hp <= 0 ||
    p.down ||
    p.assist ||
    p.vehicleId != null ||
    p.treatment ||
    p.carryPose ||
    p.left ||
    p.disconnected ||
    input.fire ||
    input.melee ||
    input.jump ||
    input.heal ||
    input.tablet ||
    input.use ||
    input.forward ||
    input.right ||
    g.phase !== job.phase ||
    distance(p, job) > 0.39 ||
    g.extraction
  )
    return abort()
  if (g.time >= job.end) {
    if (recipeError(g, p, bag, rec, tuned(g.weapon, p.mods))) return abort()
    for (const [k, n] of Object.entries(rec.need)) consume(bag, k, n)
    // La main est libre avant de recevoir l'objet : sinon une arme assemblée
    // serait refusée, matériel dépensé.
    p.fabricating = null
    rec.apply(p, g)
    g.events.push({ type: 'build', text: rec.name + ' · Terminé', slot: p.slot, x: p.x, z: p.z })
  }
  return {}
}
