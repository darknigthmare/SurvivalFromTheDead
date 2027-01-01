import { orderAction, tradeStock, updateOrders } from './work-orders.mjs'
import {
  stations,
  connected,
  pad,
  switchable,
  circuit,
  circuits,
  nextCircuit,
  infirmary,
  depotLines,
  treatedAt,
  workshops,
} from './outer-port.mjs'
import { installWorkshopDoors } from './sim-cover.mjs'
import { bandage } from './medical.mjs'
import { distance, clear, street } from './sim-space.mjs'
import { placeCrate } from './sim-supplies.mjs'
export function yardAction(g, input) {
  const p = g.player
  if (
    !switchable(g) ||
    (g.extraction && g.extraction.exit.kind !== 'yard') ||
    !g.mission ||
    p.vehicleId != null
  )
    return false
  if (orderAction(g,input)) return true
  const m = g.mission
  const lines = () => depotLines(g) + ' / 2 lignes au dépôt'
  if (distance(p, pad) < 5 && !connected(g)) {
    g.prompt = { action: 'map', text: 'Dépôt Sud · ' + lines() + ' · Voir O, E ou S' }
    return true
  }
  for (const s of stations) {
    const clinic = infirmary(s)
    if (distance(p, clinic) > 2.35 || !clear(p, clinic, 1.34, 1.34, 0, g)) continue
    const obstacle =
      circuit(g, s.mark) !== 'clinic'
        ? 'Sélectionner Soins au poste ' + s.mark
        : treatedAt(g, s)
          ? 'Soin déjà utilisé ici'
          : p.hp >= 100 && !p.trauma?.bleed && !p.trauma?.fracture && !p.trauma?.arm
            ? 'État stable'
            : null
    g.prompt = {
      action: 'use',
      text: obstacle || 'Soins ' + s.mark + ' · Panser les blessures et récupérer 40 PV',
    }
    if (!obstacle && input.use && p.hp > 0) {
      bandage(p)
      p.hp = Math.min(100, p.hp + 40)
      const log = (m.clinicLog ??= {})
      ;(log[s.mark] ??= []).push(p.slot ?? 0)
      g.events.push({ type: 'heal', text: 'Atelier ' + s.mark + ' · Soins terminés', slot: p.slot })
    }
    return true
  }
  const station = stations.find((s) => distance(p, s) < 2.13 && clear(p, s, 1, 1, 0, g))
  if (!station) return false
  const { mark, name, x, z, stock } = station
  const old = circuit(g, mark)
  const target = nextCircuit[old] ?? 'depot'
  const text = old
    ? mark + ' · ' + circuits[old] + ' → ' + circuits[target] + ' · ' + lines()
    : mark + ' · Alimenter le dépôt et ouvrir la réserve'
  g.prompt = { action: 'use', text: m.jobs?.[mark]?.stage==='panel'?text+' · Secours actif':text }
  // A station has one physical relay. Two players pressing on the same tick
  // cannot advance the selector twice, or collect a second stock case.
  if (input.use && g.time >= (m.switchAfter?.[mark] ?? 0)) {
    m.switchAfter ??= {}
    m.switchAfter[mark] = g.time + 0.48
    if (!old) {
      m.feeds = [...(m.feeds ?? []), mark]
      placeCrate(g, stock, street(x + 2.7, z + 0.84, g))
    }
    m.routing ??= {}
    m.routing[mark] = target
    if (g.extraction?.exit?.kind === 'yard' && !connected(g)) {
      g.extraction = null
      g.events.push({ type: 'message', text: 'Dépôt privé de courant · Extraction annulée' })
    }
    g.noise = { x, z, until: g.time + 5, radius: 0.65 }
    const note =
      target === 'lights'
        ? 'Rue éclairée · À découvert'
        : target === 'clinic'
          ? 'Soins à 12 m à l’ouest'
          : connected(g)
            ? 'Dépôt Sud alimenté'
            : 'Un deuxième poste à relier'
    g.events.push({ type: 'message', text: name + ' · ' + note + ' · ' + lines() }, { type: 'door', x, z })
  }
  return true
}

export function watchYards(g, spawn) {
  updateOrders(g)
  if (g.phase === 'ground' && !g.garagesInstalled && Array.isArray(g.destructibles)) installWorkshopDoors(g)
  if (!switchable(g) || g.siege || !g.mission || g.yardScan > g.time) return
  g.yardScan = g.time + 0.48
  const survivors = g.squad ?? [g.player]
  const visited = (g.mission.workshops ??= [])
  for (const shop of workshops) {
    if (visited.includes(shop.id) || !survivors.some((p) => !p.left && p.hp && distance(p, shop) < 24))
      continue
    visited.push(shop.id)
    const at = street(shop.x + shop.w * 0.5 - 1.11, shop.z - shop.d * 0.19, g)
    const stock=tradeStock(shop)
    placeCrate(g,stock.kind,at)
    const crate=g.crates.at(-1)
    crate.bag.items=stock.items
    crate.trade=stock.trade
    crate.cash=shop.id%4===3?80:25
  }
  for (const [i, loc] of stations.entries()) {
    if (g.postsSeen & (1 << i)) continue
    if (
      !survivors.some((p) => !p.left && p.hp && Math.max(Math.abs(p.x), p.z) > 108 && distance(p, loc) < 57)
    )
      continue
    // Occupy the two service aisles once. Never materialise inside a
    // player's personal space, even with multiple parachute landings.
    const kinds = [
      ['sleeper', 'walker', 'climber'],
      ['armored', 'walker', 'runner'],
      ['walker', 'sleeper', 'brute'],
    ][i]
    for (const [j, kind] of kinds.entries()) {
      const pt = { x: loc.x + [2.4, -3.6, 2.1][j], z: loc.z + [6, -7, -13.1][j] }
      if (!clear(pt, pt, 0, 0, 0.49, g) || survivors.some((p) => !p.left && distance(p, pt) < 14)) continue
      const a = spawn(g, kind, pt)
      if (a) a.yaw = j === 0 ? 0 : Math.PI
    }
    g.postsSeen = (g.postsSeen || 0) | (1 << i)
  }
}
