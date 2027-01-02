import { startFall, strikeRemains, abdomen, thorax } from './combat-remains.mjs'
import { deflect, recordInjury } from './infected-injury.mjs'
import { dent, protectedZone } from './combat-armor.mjs'
import { interruptStrike } from './infected-attack.mjs'
import { dropIdentity } from './identity.mjs'
import { hitLimb } from './combat-limbs.mjs'
import { impactWound } from './medical.mjs'
import { settle } from './match.mjs'
import { clear } from './sim-space.mjs'
import { dropPack, equip, infect } from './sim-supplies.mjs'
import { infected } from './infected.mjs'
import { eliminate } from './horde-aggregate.mjs'

export function aimAt(source, target) {
  return Math.atan2(source.x - target.x, source.z - target.z)
}

// Les rivaux s'usent lentement entre eux et face aux infectés. Sans cela, un
// joueur immobile gagnait la partie en une minute. Ses propres tirs comptent plein.
export const RIVAL_GRIT = 0.12
export const worn = (g, target, amount) =>
  g.tension && ['classic', 'hardcore'].includes(g.mode) && target.kind === 'rival' ? Math.max(1, Math.round(amount * RIVAL_GRIT)) : amount
// Balle d'un rival : un survivant garde le temps de réagir.
export const rivalDamage = (g, target, amount) =>
  target === g.player || g.squad?.includes(target) ? 9 : worn(g, target, amount)

export function wound(g, source, target, amount, headshot = false, impact) {
  const p = g.player
  if (target.hp <= 0) return strikeRemains(g, source, target, amount, impact)
  if (source?.side && target.side && ['live', 'warning'].includes(g.duel?.pact?.state)) return
  if (g.duel && target.side && (source?.side === target.side || g.time < target.protection)) return
  if (g.war && source?.side && source.side === target.side) return
  if (target !== p && g.squad?.includes(target))
    return wound({ ...g, player: target, raid: target.raid }, source, target, amount, headshot, impact)
  const vehicle = g.squad ? g.vehicles?.find((v) => v.id === p.vehicleId) : g.vehicle
  const protection = target === p && vehicle?.hp > 0 ? vehicle.protection : 0
  if (protection) {
    const absorbed = Math.floor(amount * protection)
    if (g.hooks?.impact) g.hooks.impact(g, vehicle, source, absorbed)
    else vehicle.hp = Math.max(0, vehicle.hp - absorbed)
    amount -= absorbed
  }
  if (infected[target.kind] && source && Number.isFinite(source.x)) {
    target.lastSeen = { x: source.x, z: source.z, until: g.time + 3.1 }
    target.think = 0
  }
  const zone = protectedZone(target, source, impact)
  if (zone) {
    dent(target, source, impact, zone)
    if (infected[target.kind]) deflect(g, target, source, zone, amount)
    const phi = aimAt(source, target)
    const dx = Math.sin(phi),
      dz = Math.cos(phi)
    g.events.push({
      type: 'hit',
      kind: target.kind,
      headshot: false,
      plated: true,
      zone,
      slot: source.slot,
      floor: target.y,
      fatal: false,
      x: impact.x + dx * 0.17,
      y: impact.y,
      z: impact.z + dz * 0.17,
      dx,
      dz,
    })
    return
  }
  const plated = false
  if (target.armor) {
    const absorbed = Math.min(target.armor, Math.ceil(amount * 0.75))
    target.armor -= absorbed
    amount -= absorbed
    equip(target, target === p ? g.raid.bag : target.bag)
  }
  if (target === p) {
    if (protection <= 0.5 && infected[source.kind]) infect(g, { exposure: source.kind === 'brute' ? 10 : 4 })
    g.events.push({ type: 'damage', angle: aimAt(p, source), slot: p.slot })
  } else {
    target.hit = 1
    if (source === p)
      g.events.push({
        type: 'hit',
        kind: target.kind,
        headshot,
        plated,
        floor: target.y,
        fatal: amount >= target.hp,
        x: impact?.x ?? target.x,
        y: impact?.y ?? target.y + target.height * 0.6,
        z: impact?.z ?? target.z,
      })
  }
  const original = target.lost
  impactWound(g, source, target, amount, headshot, impact)
  if (source === p && impact && amount > 0 && infected[target.kind]) hitLimb(g, target, impact, amount)
  if (infected[target.kind] && amount > 0) {
    recordInjury(g, target, amount)
    if (impact && target.impact?.region === 'torso' && !target.plates && amount >= 28) {
      const part = (impact.y - target.y) / target.height < 0.63 ? abdomen : thorax
      target.opened = (target.opened ?? 0) | part
    }
  }
  interruptStrike(target, amount, headshot, plated, target.lost !== original)
  target.hp = Math.max(0, target.hp - amount)
  if (g.duel && target === p && source?.side && target.side !== source.side) {
    g.events.push({ type: 'hit', slot: source.slot, kind: 'rival', headshot, ...impact })
    if (!target.hp) {
      ++source.kills
      ++source.rivalKills
      if (!g.duel.ferry) g.duel.points[source.side - 1] += 3
      g.events.push({
        type: 'kill',
        slot: source.slot,
        kind: 'rival',
        headshot,
        text: g.duel.ferry ? 'Adversaire à terre' : 'Adversaire à terre · +3',
      })
    }
  }
  if (target.hp > 0 || target === p) return

  if (target.memory) dropIdentity(g, target)
  target.strikeTarget = null
  target.windup = target.recover = target.stagger = 0
  startFall(g, target, source, headshot)
  target.dash = target.scream = target.climb = 0
  if (target.vault) {
    // A fallen climber stays on the roof or drops back to the pavement.
    target.landing = clear(target, target, 0, 0, 0, g) ? 0 : target.vault.top
    target.vault = null
  }
  const rival = target.kind === 'rival'
  if (rival) {
    --g.rivals
    settle(g.match, target.id, 'dead')
    dropPack(g, target)
  } else {
    --g.horde
    if (g.siege && target.enlisted) eliminate(g.siege, 1)
    if (target.sector && g.front) eliminate(g.front, 1)
  }
  if (source === p && !target.turned) {
    ++p.kills
    if (rival) ++p.rivalKills
    else ++p.infectedKills
    g.events.push({ type: 'kill', kind: target.kind, headshot })
  }
}
