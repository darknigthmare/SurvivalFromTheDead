import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, deploy, land, step } from '../src/simulation.mjs'
import { earthSpace, cities } from '../src/earth-space.mjs'
import { clear, distance } from '../src/sim-space.mjs'
import { profile, loadout, record } from '../src/profile.mjs'
import { relayUse, deliver, updateStreets } from '../src/earth-locals.mjs'
import { bootUse } from '../src/earth-parking.mjs'
import { resumeTrails, saveTrail } from '../src/earth-save.mjs'
const dt = 1 / 60
function game(sector, data = {}) {
  const dossier = profile({ mode: 'earth', sector, ...data })
  const g = createGame({ ...loadout(dossier), seed: 42 })
  deploy(g)
  land(g)
  return g
}
for (const sector of Object.keys(cities))
  test(sector + ' · circulation réelle et coffres praticables sans obstruer les liaisons', (t) => {
    const g = game(sector)
    const { earth: q, player: p, baseSpace: m } = g
    assert.ok(q.night)
    assert.equal(q.locals.length, 3)
    assert.equal(g.rivals, 0)
    assert.ok(g.actors.length <= g.actorBudget)
    assert.ok(g.actors.filter((a) => a.walk).length >= 4)
    assert.ok(distance(p, q.locals[0]) < 13)
    assert.ok(clear(p, q.locals[0], 0, 0, 0.32, g))
    assert.ok(m.parking.cars.length >= 15)
    for (const c of m.parking.cars) {
      const floor = m.ground?.(c.boot.x, c.boot.z) ?? 0
      assert.ok(!m.solid(c.boot.x, c.boot.z, 0.38))
      assert.ok(m.solid(c.x, c.z, 0.32))
      const across = { x: c.x + c.dx * (c.l + 1), z: c.z + c.dz * (c.l + 1) }
      assert.ok(!clear(c.boot, across, floor + 0.92, c.y + 0.92, 0, g))
      assert.ok(q.posts.every((a) => distance(c, a) > 5))
      for (const shop of m.shops ?? []) {
        assert.ok(distance(c, shop) > 6)
        if (shop.rear) assert.ok(distance(c, shop.rear.out) > 5)
      }
      const before = p.loot
      Object.assign(p, c.boot, { y: floor })
      bootUse(g, {})
      assert.match(g.prompt.text, /Coffre/)
      assert.equal(g.prompt.text.includes('Alarme'), c.armed)
      assert.ok(bootUse(g, { use: true }))
      assert.equal(p.loot - before, c.truck ? 26 : 14)
      assert.equal(bootUse(g, { use: true }), false)
    }
    Object.assign(p, m.street(0, 69))
    for (let i = 0; i < 200; i++) step(g, {}, dt)
    for (const a of q.locals) {
      assert.ok(!m.solid(a.x, a.z, a.radius))
      assert.equal(a.y, m.ground?.(a.x, a.z) ?? 0)
    }
    assert.ok(distance(q.locals[0], q.locals[0].start) > 0.15)
    assert.ok(g.actors.some((a) => a.walk && a.speed > 0.06))
    t.diagnostic(m.parking.cars.length + ' véhicules et ' + g.actors.length + ' infectés')
  })
test('Cache du quartier partagée, état de fouille individuel. B coupe aussi les alarmes', () => {
  const g = game('berlin', { settings: { earthNight: false } })
  assert.equal(g.earth.night, false)
  const c = g.baseSpace.parking.cars.find((a) => a.armed)
  g.earth.recovered = ['B']
  Object.assign(g.player, c.boot)
  bootUse(g, { use: true })
  assert.equal(g.earth.alarm, undefined)
  const fresh = game('berlin')
  assert.equal(fresh.baseSpace, earthSpace('berlin'))
  assert.equal(fresh.earth.boots, undefined)
})
test('Dépêche, réception après A, perte à la mort et aide au retour, sans double gain', () => {
  const dossier = profile({ sector: 'nyc', mode: 'earth' })
  for (const late of [false, true]) {
    const g = game('nyc')
    const a = g.earth.locals[0]
    Object.assign(g.player, { x: a.x, y: a.y, z: a.z })
    const amount = g.player.loot
    if (late) g.earth.recovered.push('A')
    relayUse(g, { use: true })
    if (!late) {
      assert.equal(g.player.loot, amount)
      g.earth.recovered.push('A')
    }
    deliver(g, 'A')
    relayUse(g, { use: true })
    deliver(g, 'A')
    assert.equal(g.player.loot, amount + 35)
    g.earth.recovered.push('B')
    g.outcome = late ? 'extracted' : 'dead'
    record(dossier, g)
    assert.equal(dossier.dispatches.length, Number(late))
  }
  const clean = profile({ ...dossier, dispatches: ['nyc/A', 'nyc/A', 'nyc/D', 'fake'] })
  assert.deepEqual(clean.dispatches, ['nyc/A'])
  const second = game('nyc', clean)
  const a = second.earth.locals[0]
  assert.equal(a.known, true)
  const before = second.player.medkits
  Object.assign(second.player, { x: a.x, y: a.y, z: a.z })
  relayUse(second, { use: true })
  relayUse(second, { use: true })
  assert.equal(second.player.medkits, before + 1)
})
test('Utrecht · la reprise conserve le coursier, les papiers et les coffres déjà ouverts', () => {
  const g = game('utrecht')
  g.earth.trail.started = true
  g.earth.trail.index = 1
  const p = g.player
  Object.assign(p, g.baseSpace.parking.cars[0].boot)
  bootUse(g, { use: true })
  const a = g.earth.locals[0]
  Object.assign(p, { x: a.x, y: a.y, z: a.z })
  relayUse(g, { use: true })
  assert.ok(a.taken)
  let data
  const storage = {
    getItem: () => data,
    setItem: (key, raw) => {
      data = raw
    },
  }
  assert.ok(saveTrail(g, storage))
  const fresh = createGame({ mode: 'earth', sector: 'utrecht' })
  assert.ok(resumeTrails(fresh, storage))
  assert.deepEqual(fresh.earth.boots, [0])
  assert.equal(fresh.earth.locals[0].taken, true)
  updateStreets(fresh, dt)
  assert.ok(fresh.earth.locals.every((p) => Number.isFinite(p.x)))
  const previous = JSON.parse(data)
  delete previous.state.earth.locals
  delete previous.state.earth.blocks
  data = JSON.stringify(previous)
  const upgraded = createGame({ mode: 'earth', sector: 'utrecht' })
  assert.ok(resumeTrails(upgraded, storage))
  assert.equal(upgraded.earth.locals.length, 3)
  assert.equal(upgraded.seed, previous.state.seed)
  assert.equal(upgraded.nextId, previous.state.nextId)
  assert.deepEqual(upgraded.actors.map((a) => a.id), previous.state.actors.map((a) => a.id))
  assert.equal(data, JSON.stringify(previous))
})

test('Virage au pare-chocs · le premier pas reprend le graphe côté joueur, autour de chaque véhicule', () => {
  for (const key of ['nyc', 'berlin', 'monaco', 'utrecht']) {
    const map = earthSpace(key),
      b = map.street(-30, -100),
      next = map.navigate()
    let count = 0
    for (const c of [...map.parking.cars, ...map.parking.heavy])
      for (const [s, t] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
        const along = s * (c.l + 0.345),
          across = t * (c.w + 0.345)
        const a = { x: c.x + c.dx * along - c.dz * across, z: c.z + c.dz * along + c.dx * across, radius: 0.34 }
        if (map.solid(a.x, a.z, 0.34) || distance(a, b) < 20) continue
        const n = next(a, b, 0)
        assert.ok(distance(a, n) > 0.2, key + ' bloqué')
        assert.ok(map.visible(a, n, 0, 0, a.radius), key + ' traverse')
        count++
      }
    assert.ok(count > 200)
  }
})

test('Un envol retardé avertit du passage d’un infecté, puis le groupe se repose', async () => {
  const { birdPose, flockSites, startle } = await import('../src/earth-birds.mjs')
  const g = game('berlin'),
    groups = flockSites(g)
  assert.ok(groups.length >= 2)
  const f = groups[0]
  Object.assign(g.actors[0], { ...f.a, sleep: 0 })
  g.events = []
  startle(g, groups)
  assert.ok(g.events.some((e) => e.type === 'wings'))
  assert.equal(f.start, g.time)
  const a = birdPose(f, 0, g.time, {}),
    b = birdPose(f, 0, g.time + 1.25, {}),
    c = birdPose(f, 0, g.time + 3, {})
  assert.ok(b.y > a.y + 2 && distance(a, c) >= 6)
  assert.ok(distance(c, f.b) < 1)
  g.events = []
  startle(g, groups)
  assert.equal(g.events.length, 0)
})
