import { touches } from './vehicle-impact.mjs'
import { initRider } from './vehicle-seats.mjs'
import { distance, street, walkingSpace } from './sim-space.mjs'
import { damageCover } from './sim-cover.mjs'
import { wound } from './sim-damage.mjs'
import { spans, awnings, ceiling } from './bunker-layout.mjs'

// Les deux étais d’une travée reprennent la charge. La première rupture
// signale le danger, la seconde lance la chute. Les traces d'armes, coups,
// chocs de véhicules et frappes d'infectés emploient tous damageCover.
export function setStructures(g, outdoor = false) {
  g.slabs = (outdoor ? awnings : spans).map((def) => {
    const support = []
    const { x, z, w, d, vertical } = def
    for (const side of [-1, 1]) {
      const pillar = {
        id: g.destructibles.length + 1,
        kind: 'pillar',
        x: x + (vertical || outdoor ? side * (w / 2 - 0.63) : 0),
        z: z + (outdoor ? d / 2 - 0.6 : vertical ? 0 : side * (d / 2 - 0.63)),
        w: 0.64,
        d: 0.64,
        h: outdoor ? 3.77 : ceiling - 0.55,
        hp: 96,
        maxHp: 96,
        brokenAt: null,
      }
      support.push(pillar)
      g.destructibles.push(pillar)
    }
    return { ...def, support, drop: 0, fallen: false }
  })
  ++g.coverVersion
}
export function breakSpan(g, index) {
  const slab = g.slabs[index]
  for (const s of slab.support) if (s.hp) damageCover(g, s, s.hp)
}
function overlaps(s, a, pad) {
  return Math.abs(a.x - s.x) < s.w * 0.5 + pad && Math.abs(a.z - s.z) < s.d * 0.5 + pad
}
const warning = 2.45
export const fallTime = 0.72
export function warningText(g) {
  if (g.phase !== 'ground' && g.phase !== 'bunker') return
  const slab = g.slabs?.find((s) => s.start != null && !s.fallen && distance(g.player, s) < 10)
  if (!slab) return
  return overlaps(slab, g.player, 0.5)
    ? 'Écartez-vous · Chute dans ' +
        Math.max(0.1, warning + fallTime - (g.phaseTime - slab.start)).toFixed(1) +
        ' s'
    : 'Dalle instable · ' + slab.key
}

function landSlab(g, s) {
  s.fallen = true
  s.drop = 1
  if (g.vault) ++g.vault.fallen
  const { x, z, w, d } = s
  const pad = 0.07
  // L'auvent peut ensevelir un véhicule. Le conducteur bénéficie une
  // dernière fois de la coque avant d’être repoussé au bord des gravats.
  const extent = { x, z, radius: w / 2, length: d, yaw: 0 }
  const buried = g.vehicles?.filter((v) => touches(v, extent)) ?? []
  const crew = g.squad?.filter((p) => !p.left) ?? [g.player]
  const riders = crew.filter((p) => buried.some((v) => v.id === p.vehicleId))
  for (const p of riders) {
    if (p.hp) wound(g, { x, z, kind: 'rubble' }, p, 74)
    initRider(p)
    p.prompt = null
    if (p === g.player) {
      g.vehicle = null
      g.prompt = null
    }
  }
  if (buried.length) {
    g.vehicles = g.vehicles.filter((v) => !buried.includes(v))
    ++g.parkingVersion
    g.events.push({ type: 'message', text: 'Véhicule enseveli · ' + s.key })
  }
  g.destructibles.push({
    id: g.destructibles.length + 1,
    x,
    z,
    w: w + pad,
    d: d + pad,
    h: 2.55,
    kind: 'rubble',
    hp: 1,
    maxHp: 1,
  })
  ++g.coverVersion
  const road = walkingSpace(g)
  for (const a of [...crew, ...g.actors]) {
    const ejected = riders.includes(a)
    const member = crew.includes(a)
    if ((!member && a.hp <= 0) || (!ejected && !overlaps(s, a, a.radius + 0.05))) continue
    if (!ejected && a.hp) wound(g, { x, z, kind: 'rubble' }, a, member ? 74 : 255)
    // Toute victime, même déjà à terre, reste accessible à la réanimation.
    if ((member || a.hp) && a.vehicleId == null) {
      Object.assign(a, street(a.x, a.z, road), { y: 0, vy: 0, parkour: null, vault: null })
    }
  }
  for (const crate of g.crates)
    if (overlaps(s, crate, 0.45)) Object.assign(crate, street(crate.x, crate.z, road))
  g.noise = { x, z, until: g.time + 6 }
  g.events.push({ type: 'explosion', x, z, y: 0.94, text: 'Effondrement · ' + s.key })
  for (const a of g.actors) a.think = 0
}
export function structureStep(g) {
  if (!g.slabs) return
  for (const s of g.slabs) {
    if (s.fallen) continue
    const [a, b] = s.support
    if (a.hp && b.hp) continue
    if (s.start == null) {
      if (a.hp || b.hp) {
        if (!s.cracked) {
          s.cracked = true
          g.events.push({ type: 'message', text: 'Fissure · ' + s.key + ' · Dernier étai' })
        }
        continue
      }
      s.start = g.phaseTime
      g.events.push({ type: 'siren', x: s.x, z: s.z, text: 'Dalle ' + s.key + ' fragilisée · Éloignez-vous' })
    }
    const t = Math.max(0, g.phaseTime - s.start - warning) / fallTime
    s.drop = Math.min(1, t * t)
    if (t >= 1 - 1e-8) landSlab(g, s)
  }
}
