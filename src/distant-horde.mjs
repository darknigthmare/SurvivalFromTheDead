import { recoverFooting } from './infected-injury.mjs'
import { crossfire, relayPoint, investigate, hiddenRunoff, migrate } from './regional-alerts.mjs'
import { clamp, clear, distance, walkingSpace } from './sim-space.mjs'
import { districts, bounds } from './world-layout.mjs'
import { audible, followScent } from './survival.mjs'
import { floodAt } from './hazards.mjs'
import { floorMap } from './heights-space.mjs'
import { portals, location, rise } from './heights-layout.mjs'
import { hatches } from './paris-layout.mjs'
import { entries, access } from './seine-layout.mjs'
import { parisSpace } from './paris.mjs'
import { metroStops } from './metro-layout.mjs'

// Les niveaux déjà visités gardent leurs propres tableaux d'acteurs.
// Hors présence humaine, un pas de dérive par seconde suffit. Les horloges
// des objectifs et les dormeurs restent en attente. Chaque étage utilise
// ses propres collisions, même en dehors de la scène chargée par le joueur.
const entrances = {
  ground: [...portals, ...metroStops],
  metro: metroStops.map((s) => ({ x: s.lift.x, z: 5.74 })),
  heights: portals.map((s) => s.entry),
  galleries: hatches,
  bank: [...hatches, ...access],
  river: entries,
}
const terrain = new WeakMap()
function roads(level, zone, closed) {
  if (['galleries', 'bank', 'river'].includes(zone))
    return { baseSpace: parisSpace(zone === 'galleries', zone === 'river', closed) }
  if (zone === 'metro') return { baseSpace: level.space }
  if (zone === 'ground') return walkingSpace(level)
  // Une façade ou une volée peut s'effondrer entre deux séjours. Les
  // véhicules et leurs positions peuvent aussi avoir changé au retour.
  const key = Number(!!level.damage?.wall) + 2 * Number(!!level.damage?.stairs)
  const cached = terrain.get(level)
  if (!cached || cached.key !== key || cached.vehicles !== level.vehicles) {
    const map = walkingSpace({
      phase: 'heights',
      heights: { floor: 0, space: floorMap(0, null, true, level.damage) },
      vehicles: level.vehicles,
      destructibles: level.destructibles ?? [],
      coverVersion: level.coverVersion,
    })
    terrain.set(level, { map, key, vehicles: level.vehicles })
    return map
  }
  return cached.map
}

function exposed(zone, point) {
  if (zone === 'metro' || zone === 'galleries') return false
  if (zone === 'ground')
    return !districts.some((d) => Math.abs(point.x - d.x) < d.w / 2 && Math.abs(point.z - d.z) < d.d / 2)
  if (zone !== 'heights') return true
  const site = location(point)
  return !site || point.floor === site.top
}

// Le climat appartient à la partie. Le niveau actuellement joué peut
// masquer la pluie (M2). Ne pas recopier sa météo locale en surface.
// Les galeries, la Seine et la rive partagent le nom de phase 'paris',
// mais chacune possède une liste de traces séparée.
function ambience(g, level, zone) {
  const phase = zone === 'bank' || zone === 'river' ? 'paris' : zone
  const port = zone === 'ground' && Number.isFinite(level.phaseTime)
  const rain = port ? level.rain : clamp(g.weather?.rain ?? level.rain ?? g.rain ?? 0, 0, 1)
  const traces = phase === 'paris' ? level.scents : g.scents
  const scents = traces?.filter(
    (s) => s.phase === phase && s.at <= g.time && g.time - s.at < s.life && exposed(zone, s),
  )
  return { phase, rain, scents, time: g.time }
}
function trail(climate, actor, map) {
  if (!climate.scents?.length) return null
  const context = {
    ...climate,
    baseSpace: map.baseSpace,
    destructibles: map.destructibles,
    coverVersion: map.coverVersion,
    heights: { space: map.heights?.space ?? map.baseSpace },
  }
  return followScent(context, actor)
}

function drift(g, level, zone, secondary = false) {
  if (!level || level.aboard || !level.actors) return
  if (!level.actors.length && !(zone === 'ground' && g.front?.groups?.length)) return
  const base = !secondary && roads(level, zone, g.paris?.closed)
  const people = secondary ? (g.squad ?? [g.player]).filter((p) => !p.left) : []
  const damage = secondary ? g.heights.damage : level.damage
  const climate = ambience(g, level, zone)
  const battle = zone === 'ground' ? crossfire(g, level, base, climate, exposed) : null
  const anchor = relayPoint(g, level, zone)
  const source = level.decoy?.until > g.time ? level.decoy : level.noise?.until > g.time ? level.noise : null
  const audibleRange = source && source === level.noise ? audible(climate, 43 * (source.radius ?? 1)) : 43
  const columns = zone === 'ground' ? (g.front?.groups ?? []) : []
  for (const a of [...level.actors, ...columns]) {
    const column = a.count != null
    if (
      column
        ? !a.count
        : !a.hp ||
          a.dead ||
          a.sleep ||
          a.flight ||
          a.memory ||
          (a.kind === 'rival' && !battle?.has(a)) ||
          Math.abs((a.y ?? 0) - (a.floor ?? 0) * rise) > 0.15 ||
          a.parkour?.busy
    )
      continue
    const floor = a.floor ?? 0
    const site = floor && zone === 'heights' ? location(a) : null
    if (floor && !site) continue
    // En secteur actif, ne jamais doubler le mouvement d'une poursuite,
    // d'un transfert sur l'escalier ou d'un combat avec un autre équipier.
    if (
      secondary &&
      (!floor ||
        a.target ||
        a.trail > g.time ||
        people.some((p) => distance(a, p) < 47 || location(p) === site))
    )
      continue
    // Combat commitments only make sense in contact. An absent survivor
    // must not remain the target of an attack, nor should an old impulse
    // fire again on re-entry. Keep the actual body and its injury state.
    if (!column && !secondary) {
      a.target = a.waypoint = a.obstruction = a.strikeTarget = null
      a.windup = a.attack = a.recover = a.stagger = a.hit = 0
      a.pushX = a.pushZ = a.speed = a.think = 0
      delete a.ram
      delete a.deflect
      if (a.lastSeen?.until <= g.time) delete a.lastSeen
      if (a.inquiry?.until <= g.time) delete a.inquiry
      if (a.stumble && recoverFooting(g, a)) continue
      if (a.crawling && a.kneeHeight) {
        a.crawl = 1
        a.height = a.kneeHeight * 0.41
      }
    }
    const map = floor ? { baseSpace: floorMap(floor, site, true, damage) } : base
    const at = floor ? [] : entrances[zone]
    const seed = typeof a.id === 'number' ? a.id : 1
    const outside = exposed(zone, a)
    const hear =
      source && (source.floor ?? 0) === floor && distance(a, source) < (outside ? audibleRange : 43)
    const duel = battle?.get(a)
    const signal = hear ? source : outside && !column && trail(climate, a, map)
    if (!duel && signal && distance(a, signal) < 1.9) continue
    const focus = duel ? null : signal || investigate(g, level, a, anchor, map, site, column)
    const angle =
      duel?.angle ??
      (focus
        ? Math.atan2(focus.x - a.x, focus.z - a.z)
        : seed * 2.39 + Math.floor((g.time + (seed % 9)) / 9) * 1.79)
    const water = zone === 'ground' && outside ? floodAt(level, a.x, a.z) : 0
    const speed = column
      ? 0.47 * (outside ? 1 - 0.16 * climate.rain : 1)
      : (duel?.pace ?? Math.min(0.78, (a.pace ?? 1.4) * (focus ? 0.52 : 0.19)))
    const step = speed * (1 - 0.46 * water) * (a.crawling ? 0.39 : a.limp ? 0.68 : 1)
    for (const turn of [0, 1.32, -1.32]) {
      const dx = Math.sin(angle + turn) * step,
        dz = Math.cos(angle + turn) * step
      const next = { x: a.x + dx, z: a.z + dz }
      if (Math.max(Math.abs(next.x), Math.abs(next.z)) > (zone === 'ground' ? bounds - 1 : 107)) continue
      if (site && location(next) !== site) continue
      if (
        zone === 'ground' &&
        !signal &&
        !duel &&
        level.flood > 0.45 &&
        floodAt(level, next.x, next.z) > water + 0.06
      )
        continue
      if (at.some((p) => distance(p, next) < 5.4 && distance(p, next) <= distance(p, a))) continue
      if (!clear(a, next, 0, 0, a.radius ?? 0.4, map)) continue
      if (
        !column &&
        level.actors.some((b) => a !== b && b.hp && (b.floor ?? 0) === floor && distance(next, b) < 0.96)
      )
        continue
      Object.assign(a, next)
      if (!column) {
        a.yaw = duel ? duel.face + Math.PI : Math.atan2(-dx, -dz)
        a.think = 0
        a.speed = 0
      } else {
        a.dx = dx
        a.dz = dz
      }
      break
    }
  }
}
export function distantPulse(g) {
  if (!['ground', 'metro', 'heights'].includes(g.phase) || g.time < (g.nextDistant ?? 1)) return
  g.nextDistant = Math.floor(g.time) + 1
  if (g.phase !== 'ground') {
    const city = g.metro?.surface ?? g.heights?.city
    hiddenRunoff(g, city)
    if (g.phase === 'metro' && city && g.uplands)
      migrate(g, city, g.uplands, roads(city, 'ground'), roads(g.uplands, 'heights'))
    drift(g, city, 'ground')
  }
  if (g.phase !== 'metro') drift(g, g.subway, 'metro')
  if (g.phase !== 'heights') drift(g, g.uplands, 'heights')
  else if (g.heights) drift(g, g, 'heights', true)
  // Les horloges de transition gardent les mêmes références de tableau.
  // Une nouvelle visite recalcule le cache de stationnement de la route.
  if (g.heights) terrain.delete(g.heights)
}

// Les galeries et la Seine ne s'échangent pas directement. Une partie
// n'a qu'une seule rive gauche, tantôt active, tantôt dans l'un des deux
// emplacements cachés. Ne pas déplacer les renforts encore en transit.
export function parisPulse(g) {
  const q = g.paris
  if (g.phase !== 'paris' || !q || g.time < (g.nextParisPulse ?? 1)) return
  g.nextParisPulse = Math.floor(g.time) + 1
  drift(g, q.hidden, q.below ? 'bank' : 'galleries')
  drift(g, q.riverHidden, q.river ? 'bank' : 'river')
}

// Comptabilité de la réserve du port. Une entrée en transit appartient
// au front actif jusqu'à sa mort, même si elle change de région.
export function census(g) {
  const live = [g, g.metro?.surface, g.heights?.city, g.subway, g.uplands].flatMap((level) =>
    (level?.actors ?? []).filter((a) => a.hp && a.sector),
  )
  const moving = (g.pursuit?.queue ?? []).filter((q) => q.sector || q.body?.sector)
  const groups = g.front?.groups ?? []
  const ids = [...live, ...moving.map((q) => q.body ?? q.returning), ...groups.flatMap((b) => b.returning)]
    .filter(Boolean)
    .map((a) => a.id)
  return {
    reserve: groups.reduce((sum, b) => sum + b.count, 0),
    active: live.length + moving.length,
    transit: moving.length,
    dead: g.front?.eliminated ?? 0,
    duplicates: ids.length - new Set(ids).size,
  }
}
