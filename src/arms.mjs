import { blades, readBlade } from './blade-catalog.mjs'
import { compatible, readMods, slots, standard, tuned, weapons } from './armory.mjs'

// Les armes portées : une en main, une à la bretelle, une lame, et une petite
// trousse d'accessoires. Le serveur est seul à écrire ici.
export const drawTime = 0.72
export const kitLimit = 8

const code = (p, id) => readMods(p.mods)[id] ?? standard
function hold(g, p, id) {
  if (g.squad) p.gun = id
  if (g.player === p) g.weapon = id
}
export const heldGun = (g, p) => (g.squad ? p.gun : g.weapon)
function fit(p, id, mods) {
  p.mods = readMods({ ...p.mods, [id]: mods })
}
// Tout ce qui appartient à l'arme elle-même part avec elle.
function pack(g, p) {
  const id = heldGun(g, p)
  return { id, code: code(p, id), ammo: p.ammo, reserve: p.reserve, fouling: Math.round(p.fouling ?? 0) }
}
function raise(g, p, arm) {
  hold(g, p, arm.id)
  fit(p, arm.id, arm.code)
  Object.assign(p, {
    ammo: Math.min(arm.ammo, tuned(arm.id, p.mods).mag),
    reserve: arm.reserve + Math.max(0, arm.ammo - tuned(arm.id, p.mods).mag),
    fouling: arm.fouling,
    stoppage: false,
    clearing: 0,
    sleeves: null,
    nextSleeve: null,
    reload: 0,
    recoil: 0,
    aim: 0,
    burstLeft: 0,
    volley: 0,
    cooldown: 0,
    drawn: g.time,
  })
}
export const drawing = (g, p) => p.drawn != null && g.time >= p.drawn && g.time - p.drawn < drawTime
const busy = (g, p) =>
  p.reload || p.melee || p.toss || p.haul || p.fabricating || p.clearing || p.treatment || p.carryPose || drawing(g, p)

export function swapGun(g, p = g.player) {
  if (!p.spare || busy(g, p) || p.vehicleId != null || g.duel) return false
  const next = p.spare
  p.spare = pack(g, p)
  raise(g, p, next)
  g.events.push({ type: 'message', text: 'En main · ' + weapons[next.id].name, slot: p.slot })
  return true
}
// Première arme trouvée : elle passe à la bretelle. Ensuite, elle remplace
// celle que l'on tient, qui reste au sol avec ses cartouches.
export function takeGun(g, p, arm) {
  if (busy(g, p)) return false
  if (!p.spare) {
    p.spare = arm
    return { stowed: true }
  }
  const left = pack(g, p)
  raise(g, p, arm)
  return { left }
}
export function takeBlade(p, id, wear) {
  const old = blades[readBlade(p.blade)]
  const left = old.contact ? { id: old.id, wear: p.edge ?? old.wear } : null
  p.blade = id
  if (blades[id].wear) p.edge = Math.min(blades[id].wear, wear ?? blades[id].wear)
  else delete p.edge
  p.melee = 0
  return left
}
// Un coup porté use une lame de fortune. À bout, elle se brise et la main
// revient à la crosse de l'arme.
export function dull(g, p) {
  const b = blades[readBlade(p.blade)]
  if (!b.wear) return
  p.edge = (p.edge ?? b.wear) - 1
  if (p.edge > 0) {
    if (p.edge === 3) g.events.push({ type: 'message', text: b.name + ' · Près de casser', slot: p.slot })
    return
  }
  delete p.edge
  p.blade = 'crosse'
  p.melee = 0
  g.events.push({ type: 'message', text: b.name + ' · Brisée', slot: p.slot })
  g.events.push({ type: 'snap', x: p.x, y: p.y + 1.1, z: p.z })
}

// Accessoires : [rang, modèle]. Une pièce démontée retourne dans la trousse.
export const partFits = (id, [slot, value]) => value > 0 && slot !== 4 && compatible(id, slot, value)
const spread = (text) => [...text.padEnd(9, '0')].map(Number)
export function fitting(g, p, slot) {
  return spread(code(p, heldGun(g, p)))[slot]
}
function write(g, p, slot, value) {
  const id = heldGun(g, p),
    row = spread(code(p, id)),
    total = p.ammo + p.reserve
  row[slot] = value
  const next = row.join('')
  fit(p, id, next)
  if (spread(code(p, id)).join('') !== next) return false
  // Un chargeur différent redistribue les cartouches, sans en créer.
  p.ammo = Math.min(tuned(id, p.mods).mag, total)
  p.reserve = total - p.ammo
  p.sleeves = null
  return true
}
export function mountPart(g, p, index) {
  const part = p.pieces?.[index]
  if (!part || !partFits(heldGun(g, p), part)) return false
  const before = p.mods,
    [slot, value] = part,
    old = fitting(g, p, slot)
  if (!write(g, p, slot, value)) {
    p.mods = before
    return false
  }
  p.pieces = p.pieces.filter((_, i) => i !== index)
  if (old && slot !== 4) p.pieces.push([slot, old])
  return true
}
export function removePart(g, p, slot) {
  if (!Number.isInteger(slot) || slot < 0 || slot >= slots.length || slot === 4) return false
  const old = fitting(g, p, slot)
  if (!old || (p.pieces?.length ?? 0) >= kitLimit || !write(g, p, slot, 0)) return false
  p.pieces = [...(p.pieces ?? []), [slot, old]]
  return true
}

const whole = (n, top) => (Number.isSafeInteger(n) ? Math.max(0, Math.min(top, n)) : 0)
export function readArm(arm) {
  if (!arm || typeof arm !== 'object' || !Object.hasOwn(weapons, arm.id)) return null
  return {
    id: arm.id,
    code: readMods({ [arm.id]: arm.code })[arm.id] ?? standard,
    ammo: whole(arm.ammo, 200),
    reserve: whole(arm.reserve, 2000),
    fouling: whole(Math.round(arm.fouling), 99),
  }
}
export const readPart = (v) =>
  Array.isArray(v) && v.length === 2 && v.every(Number.isInteger) && v[0] >= 0 && v[0] < 9 && v[0] !== 4 && v[1] > 0 && v[1] < 8
    ? [v[0], v[1]]
    : null
export function restoreArms(p) {
  p.spare = readArm(p.spare)
  p.pieces = Array.isArray(p.pieces) ? p.pieces.map(readPart).filter(Boolean).slice(0, kitLimit) : []
  const b = blades[readBlade(p.blade)]
  if (b.wear) p.edge = whole(p.edge, b.wear) || 1
  else delete p.edge
  delete p.drawn
  delete p.near
}
