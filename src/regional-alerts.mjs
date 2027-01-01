import { clear, clamp, distance, navigator, street } from './sim-space.mjs'
import { visibility } from './survival.mjs'
import { reports, signalMode } from './mission.mjs'
import { portals, uplinks } from './heights-layout.mjs'
import { west, line } from './paris-layout.mjs'
import { relay } from './seine-layout.mjs'
import { breaker, joliette } from './metro-layout.mjs'
import { floodAt } from './hazards.mjs'

// Les compteurs de simulation restent côté hôte. Aucun pointeur d’acteur
// ni champ de navigation n’entre dans les fichiers de relève.
function regional(g) {
  return (g.regional ??= {
    seconds: 0,
    shots: 0,
    engagements: 0,
    departures: 0,
    arrivals: 0,
    peakFlood: 0,
    reportAt: 0,
  })
}
function radio(g, text) {
  const region = regional(g)
  if (g.time < region.reportAt) return
  region.reportAt = g.time + 37
  g.events?.push({ type: 'radio', text })
}

// Prolonge le cycle météorologique de 120 s pendant la visite de la M2 ou
// de l'A7. Les délais de mission et les feux du port ne sont pas avancés.
export function hiddenRunoff(g, level) {
  if (!level || !Number.isFinite(level.phaseTime)) return
  const region = regional(g)
  const t = (level.phaseTime + ++region.seconds) % 120
  const rain = signalMode(g) ? 1 : clamp(Math.min((t - 45) / 12, (105 - t) / 12), 0, 1)
  const before = level.flood ?? 0
  level.rain = rain
  level.flood = clamp(before + (rain > 0.6 ? rain * 0.048 : -0.029), 0, 1)
  region.peakFlood = Math.max(region.peakFlood, level.flood)
  if (before < 0.45 && level.flood >= 0.45) radio(g, 'Signal des quais · Montée des eaux en surface')
  if (before >= 0.45 && level.flood < 0.45) radio(g, 'Signal des quais · Décrue en surface')
}

// Des tirs de barrage font reculer les premiers infectés. La détonation
// attire d’autres patrouilleurs, sans simuler un projectile ni une blessure.
const eligible = (a) =>
  a.hp > 0 &&
  !a.dead &&
  !a.floor &&
  !a.memory &&
  !a.flight &&
  !a.sleep &&
  !a.parkour?.busy &&
  !a.vault &&
  !a.call
export function crossfire(g, level, map, climate, exposed) {
  if (!level.actors.some((a) => a.kind === 'rival' && eligible(a))) return null
  const pairs = new Map()
  for (const guard of level.actors) {
    if (guard.kind !== 'rival' || !eligible(guard)) continue
    let enemy
    let nearest = exposed('ground', guard) ? 34 * visibility(climate, {}, guard) : 34
    for (const a of level.actors) {
      if (a.kind === 'rival' || !eligible(a)) continue
      const d = distance(guard, a)
      if (d < nearest && clear(guard, a, 1.48, 1.04, 0.07, map)) {
        enemy = a
        nearest = d
      }
    }
    if (!enemy) continue
    const state = regional(g)
    const shot = Math.floor(g.time + guard.id) % 6 === 0
    const retreat = nearest < 7 || guard.hp < 35 || floodAt(level, guard.x, guard.z) > 0.42
    const angle = Math.atan2(enemy.x - guard.x, enemy.z - guard.z)
    pairs.set(guard, {
      angle: angle + (retreat ? Math.PI : nearest < 16 ? 1.57 : 0),
      face: angle,
      pace: retreat ? 0.98 : 0.54,
    })
    if (!pairs.has(enemy) || shot)
      pairs.set(enemy, {
        angle: angle + (shot ? 0 : Math.PI),
        face: angle + Math.PI,
        pace: shot ? 0.55 : 0.78,
      })
    ++state.engagements
    if (!shot) continue
    state.shots++
    if (!(level.noise?.until > g.time))
      level.noise = { x: guard.x, z: guard.z, radius: 0.81, until: g.time + 3 }
    radio(g, 'Radio du port · Tirs de barrage ' + (guard.x < 0 ? 'à l’ouest' : 'à l’est') + ' du boulevard')
  }
  return pairs
}

export function relayPoint(g, level, zone) {
  switch (zone) {
    case 'ground':
      if (g.mission?.transmitted) return reports[g.mission.chapter]
      if (g.phase === 'metro' && g.uplands?.radio) return portals[0]
      break
    case 'heights': {
      const area = g.heights ?? level
      if (area.radio) return uplinks.find((s) => s.site.id === area.station)
      if (g.phase === 'metro' && g.mission?.transmitted) return portals[0].entry
      break
    }
    case 'metro':
      return level.backup ? joliette : level.power ? breaker : null
    case 'bank':
      return g.paris.west && !g.paris.secure ? west : null
    case 'galleries':
      return g.paris.secure ? line : null
    case 'river':
      return g.paris.relayed && !g.paris.secure ? relay : null
  }
}

// Un seul champ inverse par grille et par relais, conservé hors sauvegarde.
const fields = new WeakMap()
export function investigate(g, level, actor, anchor, map, site, column) {
  if (!anchor || (actor.floor ?? 0) !== (anchor.floor ?? 0) || (site && site !== anchor.site)) return
  const d = distance(actor, anchor)
  if (d < 5 || d > (column ? 118 : 51)) return
  // Une partie de la horde conserve son parcours d'origine.
  if (!column && (actor.id % 3 === 0 || (Math.floor(g.time / 27) + actor.id) % 5 === 0)) return
  const grid = map.heights?.space ?? map.baseSpace ?? map
  let field = fields.get(level)
  if (!field || field.anchor !== anchor || field.grid !== grid || field.version !== map.coverVersion) {
    field = { anchor, grid, version: map.coverVersion, go: navigator(map) }
    fields.set(level, field)
  }
  return field.go(actor, anchor, g.time)
}

// Pendant une excursion dans le métro, les deux chaussées de l'A7 peuvent
// être inactives. Employer la file de poursuite existante pour conserver
// l'identité, y compris si l'équipe revient en surface pendant le trajet.
export function migrate(g, city, hills, cityMap, hillsMap) {
  const region = regional(g)
  const queue = g.pursuit?.queue
  if (queue)
    for (let i = queue.length - 1; i >= 0; i--) {
      const q = queue[i]
      if (!q.regional || q.eta > g.time) continue
      const up = q.zone === 'heights'
      const to = up ? hills : city
      if (to.actors.length >= g.actorBudget) continue
      const map = up ? hillsMap : cityMap,
        gate = portals[q.index]
      const entry = up ? gate.entry : gate
      for (const lateral of [0, -2, 2, -4, 4]) {
        const pos = street(entry.x + lateral, entry.z - 7.5 * Math.sign(entry.z), map)
        if (
          distance(entry, pos) < 5.4 ||
          distance(entry, pos) > 11 ||
          !clear(pos, pos, 0, 0, q.body.radius ?? 0.38, map) ||
          to.actors.some((a) => !a.floor && a.hp && distance(a, pos) < 1.2)
        )
          continue
        to.actors.push(Object.assign(q.body, pos, { floor: 0, y: 0, speed: 0, think: 0, cooldown: 1.15 }))
        to.horde = (to.horde ?? 0) + 1
        ++region.arrivals
        ++g.pursuit.arrivals
        queue.splice(i, 1)
        break
      }
    }
  if (g.time < (region.nextConvoy ?? 0) || (queue?.length ?? 0) >= 8) return
  const up = hills.radio && !g.mission?.transmitted
  if (!up && (!g.mission?.transmitted || hills.radio)) return
  const destination = up ? hills : city
  const inbound = queue?.filter((q) => q.zone === (up ? 'heights' : 'ground')).length ?? 0
  if (destination.actors.length + inbound >= g.actorBudget) return
  const source = up ? city : hills
  const map = up ? cityMap : hillsMap
  const gate = up ? portals[0] : portals[0].entry
  const a = source.actors.find(
    (v) =>
      eligible(v) && v.kind !== 'rival' && distance(gate, v) < 12 && clear(v, gate, 0.84, 0.84, 0.18, map),
  )
  if (!a) return
  const { target, waypoint, obstruction, rally, ...body } = a
  const eta = g.time + 5 + distance(gate, a) / Math.max(0.7, a.pace ?? 1.4)
  const transit = (g.pursuit ??= { arrivals: 0, queue: [] })
  source.actors.splice(source.actors.indexOf(a), 1)
  source.horde = Math.max(0, source.horde - 1)
  transit.queue.push({ index: 0, zone: up ? 'heights' : 'ground', eta, body, regional: true })
  transit.queue.sort((a, b) => a.eta - b.eta)
  ++region.departures
  region.nextConvoy = g.time + 34
  radio(g, up ? 'M2 · Migration vers Bellevue par l’A7' : 'M2 · Une patrouille descend vers le port')
}
