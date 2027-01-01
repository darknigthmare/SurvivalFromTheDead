import { navigator, street, distance, walkingSpace, clear } from './sim-space.mjs'
import { relays } from './world-layout.mjs'

const soloSupport = (g) => (g.mode === 'factions' && !g.squad && !g.net ? g.pilotSupport : null)

// Prefer an unobstructed side street already near the horde. Penalise
// routes which would draw it across the relay or onto a friendly patrol.
// The radio is on the block edge. Project its launcher onto the road.
function selectStreet(g, relay) {
  const map = walkingSpace(g)
  const origin = street(relay.x, relay.z, map)
  let best,
    score = -Infinity
  for (const range of [14, 10]) {
    for (let i = 0; i < 24; i++) {
      const arc = (i * Math.PI) / 12
      const point = street(origin.x + range * Math.cos(arc), origin.z + range * Math.sin(arc), map)
      const offset = distance(point, relay)
      if (offset < 9 || offset > 17 || !clear(origin, point, 0, 0, 0.48, map)) continue
      let value = offset * 0.08
      for (const a of g.actors) {
        if (!a.hp) continue
        const reach = distance(a, point)
        if (a.side === 1 && reach < 5) value -= 4
        if (a.kind === 'rival' || reach >= 32) continue
        const dot = (a.x - relay.x) * (point.x - relay.x) + (a.z - relay.z) * (point.z - relay.z)
        value += dot < 0 ? -0.5 : distance(a, relay) < 15 ? 3 : 1
      }
      if (value > score) {
        score = value
        best = { ...point, originX: origin.x, originZ: origin.z }
      }
    }
  }
  return best
}

function divert(g, q) {
  // A thrown player device stays active for its full lifetime.
  if (g.decoy) return 'Leurre déjà actif'
  const point = selectStreet(g, g.war.position)
  if (!point) return 'Rue bloquée'
  g.decoy = {
    ...point,
    source: 'samia',
    start: g.time,
    until: g.time + 6.6,
    navigate: navigator(g),
  }
  const dx = point.x - g.war.position.x,
    dz = point.z - g.war.position.z
  const side = Math.abs(dx) >= Math.abs(dz) ? (dx > 0 ? 'est' : 'ouest') : dz > 0 ? 'sud' : 'nord'
  q.report = 'Leurre · ' + side
  g.events.push({
    type: 'radio',
    text: 'Samia · « Balise en rue, côté ' + side + '. Six secondes pour dégager le poste. »',
  })
}

function aidPatrol(g, q, alive) {
  const relay = g.war.position
  let count = 0
  for (const a of alive) {
    if (a.side !== 1 || a.hp >= 100 || a.dead || a.down || a.left || distance(a, relay) >= 8) continue
    if (!clear(relay, a, 1.25, 1.25, 0, g)) continue
    a.hp = Math.min(100, a.hp + 25)
    count++
  }
  if (!count) return 'Pas de blessé à portée'
  q.report = count === 1 ? '1 blessé soigné' : count + ' blessés soignés'
  g.events.push(
    { type: 'heal', x: relay.x, z: relay.z },
    { type: 'radio', text: 'Lina · « ' + q.report + ' au poste. Je repasse en silence radio. »' },
  )
}

function support(g, alive, dt) {
  const q = soloSupport(g)
  if (!q || q.delivered) return
  const w = g.war,
    p = g.player
  const name = q.choice === 'relay' ? 'Samia' : 'Lina'
  const foot =
    p.side === 1 &&
    p.hp > 0 &&
    !p.dead &&
    !p.down &&
    !p.left &&
    !g.vehicle &&
    p.vehicleId == null &&
    !p.parkour?.busy &&
    !(p.y > 0.08) &&
    distance(p, w.position) < 6
  if (!foot) {
    q.presence = 0
    q.wait = null
    w.support = name + ' · 2 s à pied'
    return
  }
  if (!q.called) {
    q.called = true
    g.events.push({
      type: 'radio',
      text:
        name +
        ' · « Reste deux secondes au poste. ' +
        (q.choice === 'relay' ? 'Je détourne la horde.' : 'Regroupez les blessés.') +
        ' »',
    })
  }
  q.presence = Math.min(2, q.presence + dt)
  if (q.presence < 2 - 1e-8) {
    w.support =
      name + ' · ' + (Math.ceil((2 - q.presence) * 10 - 1e-8) / 10).toFixed(1).replace('.', ',') + ' s'
    return
  }
  q.presence = 2
  if (q.wait === 'Rue bloquée' && q.retry > g.time) return
  const wait = q.choice === 'relay' ? divert(g, q) : aidPatrol(g, q, alive)
  if (wait) {
    if (q.wait !== wait) g.events.push({ type: 'message', text: name + ' · ' + wait + ' · Restez au poste' })
    q.wait = wait
    q.retry = g.time + 0.5
    w.support = wait
    return
  }
  q.wait = null
  q.delivered = true
  w.support = name + ' · Appui reçu'
}

export function formPatrols(g) {
  // Le relais occupe le front de rue. Les groupes approchent par ses deux flancs.
  const position = relays[2]
  g.war = { position, red: 0, blue: 0, status: 'libre', route: navigator(g), redCount: 4, blueCount: 4 }
  const q = soloSupport(g)
  if (q) g.war.support = (q.choice === 'relay' ? 'Samia' : 'Lina') + ' · 2 s à pied'
  const spots = [
    [-8, 5],
    [-12, 5],
    [-8, 9],
    [-58, -11],
    [-52, 2],
    [-55, -7],
    [-61, 2],
  ]
  g.player.side = 1
  for (const a of g.actors)
    if (a.kind === 'rival') {
      const [x, z] = spots[a.id - 1]
      Object.assign(a, street(x, z, walkingSpace(g)), { side: a.id <= 3 ? 1 : 2 })
    }
}
export function controlRelay(g, dt) {
  const w = g.war
  const alive = [...g.actors, g.player].filter((a) => a.side && a.hp > 0)
  const within = alive.filter((a) => distance(a, w.position) < 6 && (a !== g.player || !g.vehicle))
  const blue = within.some((a) => a.side === 1),
    red = within.some((a) => a.side === 2)
  w.blueCount = alive.filter((a) => a.side === 1).length
  w.redCount = alive.length - w.blueCount
  w.status = blue && red ? 'disputé' : blue ? 'Remnants' : red ? 'Meridian' : 'libre'
  if (blue && !red) w.blue += dt
  if (red && !blue) w.red += dt
  if (!w.redCount || w.blue >= 25 - 1e-7) return 'victory'
  if (!w.blueCount || w.red >= 25 - 1e-7) return 'dead'
  support(g, alive, dt)
  if (within.length && !g.decoy && !(g.noise?.until > g.time)) g.noise = { ...w.position, until: g.time + 1 }
}
export function order(g, a) {
  if (!a.side || !g.war) return
  const pos = g.war.position
  if (!a.target || distance(a, pos) > 9) {
    a.waypoint = distance(a, pos) > 2.5 ? g.war.route(a, pos, g.time) : null
  }
}
