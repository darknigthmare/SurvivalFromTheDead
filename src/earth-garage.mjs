import { distance } from './sim-space.mjs'
import { spot } from './earth-program.mjs'
import { vehicleById } from './motor-catalog.mjs'
import { consume } from './scavenger-raid.mjs'
import { local } from './vehicle-impact.mjs'

// Une voiture garée devient conduisible sans toucher au plan partagé de la
// ville : chaque partie tient la liste des places qu'elle a vidées.
export const first = 1000
export function useLot(g) {
  const lot = g.baseSpace?.parking
  if (lot) lot.away = g.earth?.away?.length ? new Set(g.earth.away) : null
}
// Clés au contact, démarrage aux fils ou batterie morte : tiré du lieu seul,
// donc identique à chaque visite et sans rien ajouter à la ville.
export function ignition(car) {
  const n = spot(car.x, car.z, 613)
  const k = n % 20
  return { start: k < 5 ? 'keys' : k < 16 ? 'wires' : 'dead', fuel: 9 + ((n >>> 7) % 58) }
}
const sporty = new Set(['sportive', 'coupe', 'muscle', 'compacte-sport', 'cabriolet', 'police'])
// Le comportement suit le gabarit réel : longueur, hauteur et genre de caisse.
export function temper(car) {
  const v = vehicleById.get(car.model)
  const van = v.build === 'van', fast = sporty.has(v.id)
  const armored = v.id === 'fourgon-blinde'
  return {
    kind: 'car', model: v.id, name: v.label, radius: v.W / 2, length: v.L, height: v.H,
    top: armored ? 12.5 : van ? 14.5 : fast ? 21 : v.H > 1.6 ? 16.5 : 18,
    accel: armored ? 3.8 : van ? 4.6 : fast ? 8 : v.H > 1.6 ? 5.4 : 6.2,
    turn: Math.round((van ? 5.7 : 6.1) / v.L * 100) / 100,
    protection: armored ? 0.9 : van ? 0.7 : 0.62,
    eye: Math.round(Math.min(1.95, v.H * (van ? 0.74 : v.H > 1.6 ? 0.8 : 0.84)) * 100) / 100,
  }
}
export const anchorOf = (g, id) => g.baseSpace?.parking?.cars[id]
const beside = (car, p) => {
  const q = local(car, p)
  return Math.abs(q.z) < car.l + 0.1 && Math.abs(q.x) < car.w + 1.25
}
// La voiture garée à portée de main, sauf épave ou caisse en feu.
function within(g) {
  const p = g.player, lot = g.baseSpace.parking
  let best
  for (const car of lot?.cars ?? []) {
    if (lot.away?.has(car.id) || Math.abs(car.x - p.x) > 5 || Math.abs(car.z - p.z) > 5) continue
    if (!beside(car, p) || g.earth.damage?.[car.id]?.wreck || g.earth.damage?.[car.id]?.burn) continue
    if (!best || distance(car, p) < distance(best, p)) best = car
  }
  return best
}
const say = (g, text, type = 'message') => g.events.push({ type, text, slot: g.player.slot })
function wake(g, car) {
  const q = g.earth
  if (!car.armed || q.recovered.includes('B') || q.boots?.includes(car.id)) return
  g.noise = { x: car.x, z: car.z, until: g.time + 6, radius: 0.86 }
  q.alarm = { id: car.id, until: g.time + 6 }
  g.events.push({ type: 'siren', x: car.x, z: car.z, y: car.y + 1 })
}
export const wiringTime = 4
// Rend la voiture à prendre quand elle démarre, `true` quand la touche est
// occupée, `false` s'il n'y a rien à conduire ici.
export function hotwire(g, input) {
  const q = g.earth, p = g.player
  const job = q.wiring
  if (job) {
    const car = anchorOf(g, job.id)
    if (!car || distance(p, job) > 0.7 || p.hp < job.hp || !beside(car, p) || g.earth.damage?.[car.id]?.burn) {
      delete q.wiring
      say(g, 'Démarrage interrompu')
      return true
    }
    const left = job.until - g.time
    if (left > 0) {
      g.prompt = { action: 'use', text: 'Démarrage aux fils · ' + Math.round((1 - left / wiringTime) * 100) + ' %' }
      return true
    }
    delete q.wiring
    return car
  }
  const car = within(g)
  if (!car) return false
  const { start } = ignition(car)
  const damaged = q.damage?.[car.id]
  const label = car.label
  if (damaged && (damaged.hp <= 0 || damaged.engine <= 0)) {
    g.prompt = { action: 'use', text: label + ' · Moteur hors service' }
    return true
  }
  const loud = car.armed && !q.recovered.includes('B') && !q.boots?.includes(car.id) ? ' · Alarme active' : ''
  if (!input.use) {
    const text = { keys: 'Conduire · Clés au contact', wires: 'Démarrer aux fils · ' + wiringTime + ' s', dead: 'Batterie à plat · 2 pièces' }[start]
    g.prompt = { action: 'use', text: label + ' · ' + text + loud }
    return true
  }
  if (start === 'dead' && !consume(g.raid.bag, 'parts', 2)) {
    say(g, label + ' · Batterie à plat, il faut 2 pièces')
    return true
  }
  if (loud) wake(g, car)
  if (start === 'keys') return car
  g.events.push({ type: 'door', x: p.x, z: p.z })
  q.wiring = { id: car.id, until: g.time + wiringTime, x: p.x, z: p.z, hp: p.hp }
  return true
}
// Centre du coffre, à sa place d'origine ou derrière la voiture déplacée.
export function bootSpot(g, car) {
  if (!g.baseSpace.parking.away?.has(car.id)) return car.boot
  const v = g.vehicles?.find((a) => a.lot === car.id)
  if (!v || Math.abs(v.v) > 0.2) return
  const d = v.length / 2 + 0.91
  return { x: v.x + Math.sin(v.yaw) * d, z: v.z + Math.cos(v.yaw) * d }
}
