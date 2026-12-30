import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createTeam, teamStep, snapshot } from '../src/team.mjs'
import { createGame, deploy, land, step } from '../src/simulation.mjs'
import { fieldHooks } from '../src/vehicles.mjs'
import { applyFrame } from '../src/online.mjs'
import { encode, decode } from '../scripts/relay.mjs'
import { newBase, provision } from '../src/outpost.mjs'
import { portals, sites, uplinks, landings, rise, hostiles, cacheSpots } from '../src/heights-layout.mjs'
import { heightsGoal } from '../src/heights.mjs'
import { floorMap } from '../src/heights-space.mjs'
import { clear, distance } from '../src/sim-space.mjs'
import { spawn } from '../src/sim-actors.mjs'
import { point, overlaps, touches } from '../src/vehicle-impact.mjs'

const dt = 1 / 60,
  use = { use: true }
const tick = (g, n = 1, commands = []) => {
  for (let i = 0; i < n && !g.outcome; i++)
    if (g.squad) teamStep(g, commands)
    else step(g, commands[0] ?? {}, dt)
}
const frame = (g, i = 0, game = {}) => {
  applyFrame(game, JSON.parse(JSON.stringify(snapshot(g, i))))
  return game
}
function locate(p, x, z, floor = 0) {
  Object.assign(p, { x, z, y: floor * rise, floor, jumpHeight: 0, stairs: false, vy: 0 })
}
function port(count = 2, index = 0) {
  const g =
    count === 1 ? createGame({ seed: 113, hooks: fieldHooks() }) : createTeam(Array(count).fill('rifle'), 113)
  if (count === 1) {
    deploy(g)
    land(g)
  } else {
    provision(g, newBase(), ['gate'])
    g.squad[0].z = -6
    tick(g, 1, [{ jump: true }])
    tick(g, 365)
  }
  assert.equal(g.phase, 'ground')
  g.actors = []
  g.horde = 0
  g.nextPack = 1e6
  const gate = portals[index]
  for (const [i, p] of (g.squad ?? [g.player]).entries()) {
    const origin = point(gate, i - 1.5, 2)
    locate(p, origin.x, origin.z)
  }
  return g
}
function hills(n = 2, keep = false) {
  const g = port(n)
  tick(g, 1, [use])
  assert.equal(g.phase, 'heights')
  if (!keep) {
    g.actors = []
    g.horde = 0
  }
  return g
}

test('A7 · accès groupé des deux à quatre équipiers présents, aller et retour croisés', () => {
  for (const size of [2, 3, 4]) {
    const g = port(size, size % 2),
      last = g.squad.at(-1),
      start = last.z
    const { actors, vehicles, crates } = g
    const packs = g.squad.map((p) => p.raid)
    last.z -= 19
    tick(g, 1, [use])
    assert.equal(g.phase, 'ground')
    assert.match(g.squad[0].prompt.text, new RegExp(size - 1 + '/' + size))
    last.z = start
    last.disconnected = true
    tick(g, 1, [use])
    assert.equal(g.phase, 'ground')
    last.disconnected = false
    tick(
      g,
      1,
      g.squad.map(() => use),
    )
    assert.equal(g.phase, 'heights')
    assert.equal(g.actors.length, hostiles.length)
    assert.equal(g.crates.length, cacheSpots.length)
    const outside = g.actors
    for (const p of g.squad) {
      assert(clear(p, p, 0, 0, p.radius, g))
      for (const q of g.squad) if (q !== p) assert(distance(p, q) > 0.7)
      assert.equal(p.raid, packs[p.slot])
    }
    const end = portals[1 - (size % 2)]
    for (const p of g.squad) locate(p, end.entry.x + p.slot - 1, end.entry.z * 0.99)
    tick(g, 1, [{}, use])
    assert.equal(g.phase, 'ground')
    assert.equal(g.actors, actors)
    assert.equal(g.vehicles, vehicles)
    assert.equal(g.crates, crates)
    for (const p of g.squad) assert(distance(p, end) < 4)
    tick(g, 1, [use])
    assert.equal(g.actors, outside)
  }
})

test('Hauteurs · deux volées simultanées en sens opposés, bataille et caisses au bon étage', () => {
  const g = hills(4)
  const [p, q, t, r] = g.squad
  const s = sites[0]
  locate(p, s.x + 1.17, s.z + 5.78)
  locate(q, s.x - 1.17, s.z + 5.78)
  locate(t, 52, -38)
  locate(r, -59, -41)
  tick(g, 150, [{ forward: 1 }, { forward: 1 }])
  assert.equal(p.floor, 1)
  assert.equal(q.floor, -1)
  assert.equal(p.y, rise)
  assert.equal(q.y, -rise)
  assert.equal(t.y, 0)
  const c = g.crates.find((c) => c.floor === -1 && c.kind === 'treasure' && distance(c, q) < 20)
  locate(p, c.x, c.z, 1)
  locate(q, c.x, c.z, -1)
  tick(g, 1, [use])
  assert(g.crates.includes(c))
  const lootBefore = p.loot
  tick(g, 1, [{}, use])
  assert.equal(q.loot, 80)
  assert.equal(p.loot, lootBefore)
  assert(!g.crates.includes(c))
  for (const [i, f] of [
    [0, 1],
    [1, -1],
    [2, 0],
    [3, 0],
  ]) {
    const report = snapshot(g, i)
    assert(!JSON.stringify(report).includes('"road":'))
    const game = frame(g, i)
    assert.equal(game.heights.floor, f)
    assert.equal(game.heights.space, floorMap(f, game.heights.site))
    assert.equal(game.mates.length, 3)
    assert(game.crates.every((c) => c.y === c.floor * rise))
    assert.equal(game.player.y, f * rise)
  }
  const infected = spawn(g, 'walker', { x: p.x + 1, z: p.z })
  Object.assign(infected, { y: rise, floor: 1 })
  tick(g, 104)
  assert(p.hp < 100)
  assert.equal(q.hp, 100)
})

test('Hauteurs · relais partagé, regroupement en toiture et reprise d’hôte avec compteur', () => {
  let g = hills(3)
  const [p, q, t] = g.squad
  const e = landings[0],
    r = uplinks[1]
  locate(p, e.x, e.z, e.floor)
  locate(q, r.x, r.z, r.floor)
  locate(t, e.x, e.z, 1)
  tick(g, 1, [use])
  assert(!g.extraction)
  tick(g, 1, [{}, use])
  assert.equal(g.heights.station, r.site.id)
  tick(g, 1, [use])
  assert.equal(g.extraction.exit, e)
  const client = frame(g)
  assert.equal(client.extraction.exit, e)
  assert(client.heights.radio)
  assert.match(heightsGoal(client), /1\/3/)
  locate(q, e.x + 1, e.z, e.floor)
  tick(g, 220)
  assert.equal(g.extraction.progress, 0)
  locate(t, e.x - 1, e.z, e.floor)
  tick(g, 60)
  assert(g.extraction.progress > 0.12)
  q.disconnected = true
  tick(g)
  assert.equal(g.extraction.progress, 0)
  q.disconnected = false
  tick(g, 180)
  const previous = g.extraction.progress
  g = decode(encode({ id: 'sommet', g })).g
  assert.equal(g.heights.space, floorMap(3, sites[0]))
  assert.equal(g.extraction.progress, previous)
  assert.equal(frame(g, 1, client).heights.site, sites[0])
  tick(g, 299)
  assert(!g.outcome)
  tick(g)
  assert.equal(g.outcome, 'extracted')
})

test('Hauteurs · transport à l’épaule sur les marches, réanimation et sauvetage sur le toit', () => {
  const g = hills(2)
  const [p, q] = g.squad
  locate(p, -35.83, 54.78)
  locate(q, -34.9, 54.78)
  q.hp = 0
  q.down = 25
  tick(g, 1, [{ carry: true }])
  assert.equal(q.carryPose, 'shouldered')
  for (let i = 0; i < 268; i++) {
    tick(g, 1, [{ forward: 1 }])
    assert.equal(q.y, p.y)
    assert.equal(q.floor, p.floor)
  }
  assert.equal(q.floor, 1)
  tick(g, 1, [{ carry: true }])
  assert.equal(q.y, rise)
  tick(g, 1, [use])
  tick(g, 120)
  assert.equal(q.hp, 55)
  assert.equal(g.rescues, 1)
  const e = landings[0]
  locate(p, e.x, e.z, e.floor)
  locate(q, e.x + 0.89, e.z, e.floor)
  q.hp = 0
  q.down = 25
  g.heights.radio = true
  tick(g, 1, [{ carry: true }])
  tick(g, 1, [use])
  tick(g, 480)
  assert.equal(g.outcome, 'extracted')
  assert.equal(g.rescues, 2)
})

function board(g, kind = 'car', players = g.squad ?? [g.player], x = -4, z = 97) {
  const car = g.vehicles.find((v) => v.kind === kind && !v.seats.some((a) => a != null))
  Object.assign(car, { x, z, yaw: Math.PI })
  const commands = []
  for (const [i, p] of players.entries()) {
    locate(p, x + (i % 2 === 0 ? 1 : -1) * (car.radius + 0.67), z + (i < 2 ? 0.83 : -0.83))
    commands[p.slot ?? 0] = use
  }
  tick(g, 1, commands)
  for (const p of players) assert.equal(p.vehicleId, car.id)
  return car
}

test('A7 · le break garde pilote, tireur, carburant et dégâts sur les deux trajets', () => {
  for (const size of [1, 2, 4]) {
    const g = port(size),
      v = board(g),
      start = g.vehicles
    v.engine = 95
    tick(g, 75, [{ forward: 1 }])
    assert(v.v > 7)
    tick(g, 1, [use])
    assert.equal(g.phase, 'ground')
    tick(g, 37, [{ aim: true }])
    assert.equal(v.v, 0)
    assert(distance(v, portals[0]) < 6.2)
    const fuel = v.fuel
    tick(g, 1, [use])
    assert.equal(g.phase, 'heights')
    assert(!start.includes(v))
    assert.equal(g.vehicle, v)
    assert.equal(v.engine, 95)
    assert.equal(v.fuel, fuel)
    assert.equal(g.vehicles.length, 4)
    assert(g.vehicles.every((w) => w === v || !touches(w, v)))
    for (const at of g.vehicles) {
      const reach = at.length / 2 - at.radius
      assert(clear(point(at, 0, -reach), point(at, 0, reach), 0, 0, at.radius, g), 'placement ' + at.kind)
    }
    if (size > 1) {
      const game = frame(g, 1)
      assert.equal(game.player.role, 'gunner')
      assert.equal(game.vehicle.id, v.id)
      assert.equal(game.player.y, v.gunHeight - 1.6)
    }
    const z = v.z
    tick(g, 40, [{ forward: -1 }])
    tick(g, 22, [{ aim: true }])
    assert(v.z > z + 1)
    assert(v.fuel < fuel)
    tick(g, 1, [use])
    assert.equal(g.phase, 'ground')
    assert.equal(g.vehicles, start)
    assert(start.includes(v))
    assert.equal(new Set(start.map((v) => v.id)).size, start.length)
    assert.equal(v.seats.filter((s) => s != null).length, size)
    tick(g, 1, [use])
    assert.equal(g.vehicle, null)
    assert(!overlaps(v, g.player, g.player.radius))
  }
})
test('A7 · un convoi mixte traverse ensemble et peut laisser les véhicules au bord de la route', () => {
  const g = port(4),
    [p, q, r, t] = g.squad
  const v = board(g, 'truck', [p, q], -4, 104)
  const b = board(g, 'bike', [r], -1, 102)
  locate(t, 1, 103)
  tick(g, 1, [use])
  assert.equal(g.phase, 'heights')
  assert(g.vehicles.includes(v) && g.vehicles.includes(b))
  assert(!touches(v, b))
  assert(!overlaps(v, t, t.radius) && !overlaps(b, t, t.radius))
  assert.equal(t.vehicleId, null)
  const id = v.id
  tick(g, 1, [use, use, use])
  assert(g.squad.every((p) => p.vehicleId == null))
  for (const p of g.squad) locate(p, -5 + p.slot, 102)
  tick(g, 1, [use])
  assert.equal(g.phase, 'ground')
  assert(!g.vehicles.some((w) => w.id === id))
  tick(g, 1, [use])
  assert.equal(g.phase, 'heights')
  assert(g.vehicles.includes(v))
  for (const p of g.squad) for (const w of g.vehicles) assert(!overlaps(w, p, p.radius))
})

test('Hauteurs · conduite d’un véhicule régional, choc sur le séparateur et sortie à pied', () => {
  const g = hills(1)
  const v = g.vehicles.find((v) => v.kind === 'bike')
  locate(g.player, v.x, v.z + 1.23)
  tick(g, 1, [use])
  assert.equal(g.vehicle, v)
  tick(g, 50, [{ forward: 1 }])
  assert(v.x > 35)
  Object.assign(v, { x: 6, z: 15, v: 12, yaw: Math.PI / 2 })
  tick(g, 45, [{ forward: 1 }])
  assert(v.hp < 100)
  assert(v.x > 1)
  tick(g, 60, [{ aim: true }])
  tick(g, 1, [use])
  assert.equal(g.vehicle, null)
})

test('Infectés · poursuite audible sur deux volées, puis descente vers la cave', () => {
  const g = hills(2),
    [p, q] = g.squad
  const s = sites[0]
  locate(p, s.x - 3, s.z + 5, 2)
  const a = spawn(g, 'runner', { x: s.x + 1.17, z: s.z + 6 })
  a.floor = 0
  g.noise = { x: p.x, z: p.z, until: g.time + 2 }
  const seen = new Set()
  let hits = 0
  for (let i = 0; i < 800 && p.hp === 100; i++) {
    const prev = a.y
    tick(g)
    assert(Math.abs(a.y - prev) < 0.04)
    seen.add(a.floor)
    hits += p.hp < 100
  }
  assert.equal(hits, 1)
  assert.deepEqual([...seen], [0, 1, 2])
  locate(p, s.x - 3, s.z - 5, -1)
  g.noise = { x: p.x, z: p.z, until: g.time + 3 }
  const hp = p.hp
  for (let i = 0; i < 1300 && p.hp === hp; i++) tick(g)
  assert.equal(a.floor, -1)
  assert(p.hp < hp)
  assert.equal(q.hp, 100)
})

test('Infectés · un grimpeur franchit la fenêtre de Bellevue et les barrières de l’A7', () => {
  for (const [x, z, tx, tz] of [
    [-45, 60.12, -45, 55],
    [-1.21, 17, 3.8, 17],
  ]) {
    const g = hills(2)
    locate(g.player, tx, tz)
    const a = spawn(g, 'climber', { x, z })
    a.floor = 0
    let peak = 0
    for (let i = 0; i < 270; i++) {
      tick(g)
      peak = Math.max(peak, a.y)
    }
    assert(peak > 0.9)
    assert.equal(a.y, 0)
    assert(distance(a, g.player) < 1.9)
    assert(g.player.hp < 100)
  }
})

test('Escouade · parcours continu sur l’A7 puis Bellevue avec les infectés actifs', (t) => {
  for (const size of [2, 4]) {
    const g = hills(size, true)
    const traverse = (x, z) => {
      for (let i = 0; i < 800; i++) {
        let underway = false
        const commands = g.squad.map((p) => {
          const offset = (p.slot - (size - 1) / 2) * 0.24
          const d = Math.hypot(p.x - x - offset, p.z - z)
          if (d < 0.13) return {}
          underway = true
          const yaw = Math.atan2(p.x - x - offset, p.z - z)
          let shot = false
          for (const a of g.actors) {
            if (!a.hp || distance(p, a) > 17 || Math.abs(a.y - p.y) > 0.33) continue
            const target = Math.atan2(p.x - a.x, p.z - a.z)
            if (Math.cos(yaw - target) > 0.992) shot = true
          }
          return { yaw, pitch: -0.035, forward: 1, sprint: true, fire: shot }
        })
        if (!underway) return
        tick(g, 1, commands)
        assert(!g.outcome)
      }
      assert.fail(
        'Étape inaccessible ' + [x, z] + ' depuis ' + g.squad.map((p) => [p.x, p.z, p.floor, p.hp].join('/')),
      )
    }
    for (const [x, z] of [
      [-5.62, 65.72],
      [-35.83, 65.72],
      [-35.83, 54.78],
      [-35.83, 43.22],
      [-38.17, 43.22],
      [-38.17, 54.78],
      [-43.1, 54.78],
      [-43.1, 43],
      [-45, 43],
    ])
      traverse(x, z)
    tick(g, 1, [use])
    assert(g.heights.radio)
    for (const [x, z] of [
      [-43.1, 43],
      [-43.1, 54.78],
      [-35.83, 54.78],
      [-35.83, 43.22],
      [-44.5, 43.22],
      [-44.5, 49],
    ])
      traverse(x, z)
    tick(g, 1, [use])
    assert(g.extraction)
    tick(g, 480)
    assert.equal(g.outcome, 'extracted')
    assert(g.squad.some((p) => p.kills))
    t.diagnostic(
      size +
        ' joueurs · A7 → radio R+2 → évacuation en ' +
        g.phaseTime.toFixed(2) +
        ' s · ' +
        g.squad.reduce((n, p) => n + p.kills, 0) +
        ' élimination(s)',
    )
  }
})

test('A7 · transfert du patient en ambulance et soins maintenus durant le trajet', () => {
  const g = port(3),
    [p, q, r] = g.squad
  const ambulance = board(g, 'ambulance', [p], -4, 104)
  locate(q, -2.36, 103)
  locate(r, -1.47, 103)
  r.hp = 0
  r.down = 23
  tick(g, 1, [{}, { carry: true }])
  assert.equal(q.carryPose, 'shoulder')
  tick(g, 1, [{}, { carry: true }])
  assert.equal(r.role, 'patient')
  const before = ambulance.clinic.progress
  tick(g, 1, [use])
  assert.equal(g.phase, 'heights')
  assert.equal(r.vehicleId, ambulance.id)
  assert.equal(ambulance.clinic.progress, before)
  tick(g, 360)
  assert.equal(r.hp, 80)
  assert.equal(r.role, 'passenger')
  assert.equal(g.rescues, 1)
})

test('Hauteurs · l’ancien sac reste attaché à son étage et ne peut pas traverser le plancher', async () => {
  const { readIdentity, tracker, dropIdentity } = await import('../src/identity.mjs')
  const g = port(1)
  g.memory = readIdentity({ x: -34, z: 43, floor: 2, site: 'heights', cash: 51, items: {} })
  tick(g, 1, [use])
  const a = tracker(g)
  assert.equal(a.floor, 2)
  dropIdentity(g, a)
  const c = tracker(g)
  assert.equal(c.floor, 2)
  g.actors = []
  locate(g.player, c.x, c.z, 1)
  g.heights.floor = 1
  g.heights.space = floorMap(1, sites[0])
  tick(g, 1, [use])
  assert(g.crates.includes(c))
  locate(g.player, c.x, c.z, 2)
  g.heights.floor = 2
  g.heights.space = floorMap(2, sites[0])
  tick(g, 1, [use])
  assert(!g.crates.includes(c))
  assert.equal(g.player.loot, 51)
  assert(g.recoveredIdentity)
})
