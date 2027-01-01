import { clear, clamp, distance, navigator, street, walkingSpace } from './sim-space.mjs'
import { advanceFront, callFront } from './sim-front.mjs'
import { updateActors, spawnPack } from './sim-actors.mjs'
import { berths, sailSpeed } from './crossing.mjs'

// Les gardes du port continuent de marcher dans les mêmes rues et de
// combattre les rivaux. Un écho est une destination praticable sur la rive,
// jamais une entité de combat ni un deuxième exemplaire d’un infecté.
const paths = new WeakMap()
function route(g, index) {
  let maps = paths.get(g)
  if (!maps) paths.set(g, (maps = []))
  return (maps[index] ??= navigator(g))
}

function flare(g, q, dock) {
  const slot = q.signal
  if (slot == null) return
  delete q.signal
  const out = dock === 0 ? 1 : -1
  const pos = street(berths[dock].land.x + out * 26, -68, walkingSpace(g))
  q.flare = { ...pos, x0: q.x, z0: q.z, slot, dock, start: q.clock, until: q.clock + 10 }
  g.events.push({
    type: 'radio',
    text: 'Fusée de J' + (slot + 1) + ' · Diversion près du ' + berths[dock].name,
  })
  g.events.push({ type: 'call', x: q.x, z: q.z })
}
function divert(g, q) {
  const f = q.flare
  if (!f || f.lit || q.clock - f.start < 1.15) return
  f.lit = true
  const until = g.time + f.until - q.clock
  g.decoy = { x: f.x, z: f.z, start: g.time - 0.6, until, navigate: route(g, 2) }
  for (const a of g.actors) {
    if (!a.hp || a.kind === 'rival' || distance(a, f) > 44) continue
    a.rally = { x: f.x, z: f.z, until, navigate: g.decoy.navigate, marine: true }
    a.think = 0
  }
  g.events.push({ type: 'door', x: f.x, z: f.z })
}

export function marineSound(q) {
  const live = q.engine === 'ok' || q.engine === 'fixed'
  if (q.towing) return 83
  if (!live) return q.engine === 'repair' ? 26 : 0
  const rpm = clamp(Math.abs(q.speed) / sailSpeed, 0, 1)
  return (q.quiet ? 16 : 31) + (q.quiet ? 56 : 90) * rpm
}

function echo(g, q, dock) {
  const origin = berths[dock].land
  const reach = q.range - distance(q, origin)
  if (reach <= 0) return
  const path = route(g, dock)
  // Un point de rassemblement dans la rue évite de tasser les silhouettes
  // sur le personnage qui descend. Il reste une dizaine de mètres pour réagir.
  const around = street(origin.x + (dock ? -4 : 4), origin.z + 9, walkingSpace(g))
  g.noise = { ...around, until: g.time + 0.51, radius: reach / 52, motor: true, sourceX: q.x, sourceZ: q.z }
  const lure = q.flare && q.flare.lit && q.clock < q.flare.until && q.flare.dock === dock
  if (lure) return
  const landing = q.stage === 'in' || q.towing
  for (const a of g.actors) {
    if (
      !a.hp ||
      a.kind === 'rival' ||
      a.raider ||
      a.call ||
      a.rest ||
      a.obstruction ||
      distance(a, origin) > reach
    )
      continue
    if (a.rally && !a.rally.marine) continue
    if (a.rally?.marine && a.rally.x === around.x && a.rally.z === around.z && a.rally.until > g.time + 5)
      continue
    a.rally = { ...around, marine: true, navigate: path, until: g.time + (landing ? 9 : 17) }
    a.think = 0
  }
}

function report(g, q) {
  q.contact = berths.map((b, index) => {
    const danger = g.actors.filter((a) => a.hp > 0 && a.kind !== 'rival' && distance(a, b.land) <= 27)
    const visible = danger.filter((a) => clear(a, b.land, 1.42, 1.4, 0, g)).length
    if ((q.stage === 'in' || q.towing) && danger.length && distance(q, b) <= 66 && !q.warned[index]) {
      q.warned[index] = true
      g.events.push({ type: 'radio', text: 'Interception · ' + b.name + ' · ' + danger.length + ' contacts' })
    }
    return { count: danger.length, visible }
  })
}

export function shoreline(g, dt) {
  const q = g.crossing
  if (!q) return
  const dock = distance(q, berths[1]) < distance(q, berths[0]) ? 1 : 0
  q.range = marineSound(q)
  q.nearest = dock
  q.warned ??= [false, false]
  if (g.decoy && g.time >= g.decoy.until) g.decoy = null
  flare(g, q, dock)
  divert(g, q)
  const pulse =
    q.clock >= (q.listen ?? 0) ||
    q.lastEngine !== q.engine ||
    q.lastQuiet !== q.quiet ||
    q.lastStage !== q.stage
  if (pulse) {
    q.listen = q.clock + 0.37
    q.lastEngine = q.engine
    q.lastQuiet = q.quiet
    q.lastStage = q.stage
    if (g.noise?.motor) g.noise = null
    if (q.range) echo(g, q, dock)
    report(g, q)
  }
  g.hooks?.simulate?.(g, null, dt)
  updateActors(g, dt)
  advanceFront(g)
  // Un seul ordonnanceur par pas. Au large, les renforts gagnent le quai
  // d'accès par la ville au lieu d'apparaître au milieu du chenal.
  if (g.phaseTime >= g.nextPack) {
    g.wave++
    g.nextPack += g.squad ? Math.max(7, 15 - g.wave) : Math.max(6, 16 - g.wave)
    const count = Math.min(12, 3 + g.wave + (g.squad?.length ?? 0))
    if (!callFront(g, count)) {
      const landing = berths[dock].land
      const road = street(landing.x, landing.z + 34, walkingSpace(g))
      spawnPack(g, count, road, 15)
    }
  }
}
