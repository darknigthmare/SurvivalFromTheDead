import { pilot, berths } from './crossing.mjs'
import { workshops, stations, infirmary } from './outer-port.mjs'
import { rendezvous } from './evac-layout.mjs'
import { ignite } from './hazards.mjs'
import { metroStops } from './metro-layout.mjs'
import { bounds, obstacles, exits, relays, bunker, wreck } from './world-layout.mjs'
import { clear, distance, move } from './sim-space.mjs'
import { wound } from './sim-damage.mjs'
import { consume } from './scavenger-raid.mjs'
import { damageBarrier } from './barricades.mjs'

const specs = {
  shutter: { w: 3.38, d: 0.22, h: 2.72, hp: 110 },
  stall: { w: 2.8, d: 1.55, h: 2.63, hp: 72 },
  bench: { w: 2.14, d: 0.64, h: 0.89, hp: 40 },
  barrel: { w: 0.73, d: 0.73, h: 1.13, hp: 28 },
  glass: { w: 2.9, d: 0.16, h: 2.35, hp: 15 },
  barricade: { w: 3.26, d: 0.56, h: 1.84, hp: 140 },
}

function shape(kind, x, z, turned) {
  const { w, d, h, hp } = specs[kind]
  return { kind, x, z, w: turned ? d : w, d: turned ? w : d, h, hp, maxHp: hp, brokenAt: null }
}
function overlaps(c, b, pad = 0.08) {
  return Math.abs(c.x - b.x) < (c.w + b.w) / 2 + pad && Math.abs(c.z - b.z) < (c.d + b.d) / 2 + pad
}
function free(g, c) {
  if (Math.abs(c.x) + c.w / 2 >= bounds || Math.abs(c.z) + c.d / 2 >= bounds) return false
  return !obstacles.some((o) => overlaps(c, o)) && !g.destructibles.some((o) => o.hp && overlaps(c, o))
}
function place(g, c) {
  c.id = g.destructibles.length + 1
  g.destructibles.push(c)
  g.coverVersion++
  return c
}

export function initCover(g) {
  g.fires = []
  g.coverVersion = 0
  g.destructibles = []
  // Storefront glazing and improvised checkpoints on the side streets.
  for (const [kind, x, z, turn] of [
    ['glass', -68, 94, true],
    ['barricade', 54, 94, true],
    ['glass', -94, -4],
    ['barricade', 94, -44],
    ['glass', -33, 1],
    ['glass', 9, 1, true],
    ['glass', 37, -13],
    ['glass', -56, 11, true],
    ['barricade', -33, 27],
    ['barricade', -6, 16],
    ['barricade', 27, 33, true],
    ['barricade', 37, -38],
    ['barricade', 44, 25, true],
    ['barrel', -5, 13],
    ['barrel', 8, -10],
    ['barrel', 9, -11.2],
    ['barrel', -8, -34],
    ['barrel', 10, 24],
    ['barrel', 32, -10],
    ['barrel', 44, 36],
    ['barrel', -34, 25],
    ['barrel', -61, 28],
    ['barrel', -54, -59],
    ['barrel', 40, -57],
    ['barrel', 28, 60],
    ['barrel', 93, -48],
    ['barrel', -91, -5],
    ['barrel', -71, 95],
    ['barrel', 58, 92],
    ['shutter', -54, 104],
    ['shutter', 41, 103],
    ['shutter', -104, 10, true],
    ['shutter', 104, -30, true],
    ['stall', 92, -47],
    ['stall', 95.5, -47],
    ['stall', 99, -47],
    ['stall', -70, 92, true],
    ['stall', -70, 88.6, true],
    ['bench', -70, 96, true],
    ['bench', -89, -6],
    ['bench', 58, 94, true],
    ['bench', -8, 11],
    ['bench', 11, 24, true],
    ['bench', -35, 25, true],
  ]) {
    const c = shape(kind, x, z, turn)
    if (free(g, c)) place(g, c)
  }
  installWorkshopDoors(g)
}

// Relay saves from the old ring road have no garage entries. Keep the
// existing IDs of their shutters and improvised barricades when migrating.
export function installWorkshopDoors(g) {
  g.garagesInstalled = true
  if (g.destructibles.some((c) => c.kind === 'garage')) return
  for (const room of workshops)
    for (const d of room.doors) {
      const c = shape('shutter', d.x, d.z, false)
      c.kind = 'garage'
      c.open = d.open
      place(g, c)
    }
}

function inside(c, x, z, r) {
  return Math.abs(x - c.x) < c.w / 2 + r && Math.abs(z - c.z) < c.d / 2 + r
}
export function coverAt(g, x, z, radius = 0) {
  return g.destructibles?.find((c) => c.hp && !c.open && inside(c, x, z, radius))
}

export function buildCover(g) {
  if (g.phase !== 'ground') return false
  const p = g.player
  const fail = (text) => {
    g.events.push({ type: 'message', text, slot: p.slot })
    return false
  }
  if ((g.raid.bag.items.parts ?? 0) < 3) return fail('Barricade · 3 pièces nécessaires')
  if (g.destructibles.filter((c) => c.built && c.hp).length >= 4)
    return fail('Quatre barricades déjà en place')
  const sx = Math.sin(p.yaw),
    cz = Math.cos(p.yaw)
  const c = shape('barricade', p.x - sx * 2.7, p.z - cz * 2.7, Math.abs(sx) > Math.abs(cz))
  const nearby = [...(g.squad ?? [p]), ...g.actors, ...g.crates, ...(g.vehicles ?? [])]
  if (
    !free(g, c) ||
    !clear(p, c, 0, 0, 0.25, g) ||
    p.y > 0.05 ||
    nearby.some(
      (a) =>
        inside(c, a.x, a.z, (a.length ? a.length / 2 : (a.radius ?? 0.65)) + 0.18) ||
        (a.vault && inside(c, a.vault.end.x, a.vault.end.z, 1)),
    ) ||
    [
      ...exits,
      ...stations,
      ...stations.map(infirmary),
      pilot,
      berths[1].land,
      ...rendezvous,
      ...relays,
      ...metroStops,
      bunker,
      wreck.radio,
    ].some((e) => inside(c, e.x, e.z, 1.3))
  )
    return fail('Dégagez l’emplacement de la barricade')
  if (!consume(g.raid.bag, 'parts', 3)) return false
  c.built = true
  place(g, c)
  g.noise = { x: c.x, z: c.z, until: g.time + 2.5, source: 'construction' }
  g.events.push({ type: 'build', kind: c.kind, x: c.x, y: 1, z: c.z, text: 'Barricade déployée' })
  return true
}

export function doorAction(g, input) {
  const p = g.player
  const c = g.destructibles?.find(
    (c) => (c.kind === 'shutter' || c.kind === 'garage') && c.hp && distance(p, c) < 2.45,
  )
  if (!c || p.vehicleId != null) return false
  const hp = c.batteredAt && !c.open ? ' · ' + Math.ceil((100 * c.hp) / c.maxHp) + ' %' : ''
  g.prompt = { action: 'use', text: c.open ? 'Fermer le rideau' : 'Ouvrir le rideau' + hp }
  if (!input.use) return true
  if (c.kind === 'garage' && c.changed != null && g.time - c.changed < 0.56) return true
  if (
    c.open &&
    [...(g.squad ?? [p]), ...g.actors, ...(g.vehicles || [])].some(
      (a) => !a.left && inside(c, a.x, a.z, a.length ? a.length / 2 : a.carryPose ? 0.72 : a.radius + 0.04),
    )
  ) {
    g.events.push({ type: 'message', text: 'Passage occupé', slot: p.slot })
    return true
  }
  c.open = !c.open
  c.changed = g.time
  ++g.coverVersion
  g.events.push({ type: 'door', x: c.x, z: c.z, shutter:{opening:c.open,slot:p.slot,wide:c.w>c.d} })
  g.noise = { x: c.x, z: c.z, until: g.time + 3, source: 'rideau' }
  return true
}

function blast(g, c, source) {
  g.hooks?.blast?.(g, c)
  ignite(g, c)
  const squad = g.squad ?? [g.player]
  for (const target of [...squad, ...g.actors]) {
    if (!target.hp || target.left) continue
    const d = distance(c, target)
    if (d >= 7 || !clear(c, target, 0.8, target.y + 1, 0, g)) continue
    const player = squad.includes(target)
    const power = 1 - d / 7
    const force = ((player ? 0.78 : 1.65) * power) / (d || 1)
    if (!target.vault) move(target, (target.x - c.x) * force, (target.z - c.z) * force, false, g)
    // Blast exposure is physical damage, never a bite. Credit kills to the
    // person who ignited the fuel, including an adjacent chain reaction.
    wound(g, player ? c : source, target, Math.ceil(power * (player ? 65 : 185)))
  }
  for (const neighbor of g.destructibles) {
    if (!neighbor.hp || distance(c, neighbor) > 4.4 || !clear(c, neighbor, 0.7, 0.7)) continue
    if (damageCover(g, neighbor, 150, source) && ['stall', 'bench', 'barricade'].includes(neighbor.kind))
      ignite(g, neighbor)
  }
}

export function damageCover(g, c, amount, source = g.player) {
  if (c?.kind === 'rubble') return false
  if (!c?.hp || !Number.isFinite(amount) || amount <= 0 || !g.destructibles.includes(c)) return false
  if (!damageBarrier(c, amount)) return false
  const explosive = c.kind === 'barrel'
  c.brokenAt = g.time
  g.coverVersion++
  if (explosive || (g.noise?.until ?? 0) <= g.time + 3)
    g.noise = { x: c.x, z: c.z, until: g.time + (explosive ? 9 : 3) }
  g.events.push({ type: explosive ? 'explosion' : 'break', kind: c.kind, x: c.x, y: c.h * 0.6, z: c.z })
  if (c.kind === 'stall') {
    for (const a of [...(g.squad ?? [g.player]), ...g.actors]) {
      if (!a.hp || a.left || a.y > 2 || !inside(c, a.x, a.z, 0.8)) continue
      wound(g, c, a, 14)
    }
    g.events.push({ type: 'message', text: 'Auvent effondré' })
  }
  if (explosive) blast(g, c, source)
  return true
}
