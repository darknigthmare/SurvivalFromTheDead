import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createTeam, teamStep } from '../src/team.mjs'
import { encode, decode } from '../scripts/relay.mjs'
import { provision, newBase } from '../src/outpost.mjs'
import { distantPulse, parisPulse } from '../src/distant-horde.mjs'
import { roadGate } from '../src/heights-transit.mjs'
import { floorMap } from '../src/heights-space.mjs'
import { portals, rise, location } from '../src/heights-layout.mjs'
import { hatches } from '../src/paris-layout.mjs'
import { access, entries } from '../src/seine-layout.mjs'
import { parisSpace, parisUse } from '../src/paris.mjs'
import { clear, distance } from '../src/sim-space.mjs'

const launch = (destination) => {
  const g = createTeam(['rifle', 'smg'], 79, 'cargo', false, destination)
  provision(g, newBase(), ['lab', 'lab'])
  g.squad[0].z = -6
  teamStep(g, [{ jump: true }])
  for (let n = 0; g.phase === 'drop' && n < 390; ++n) teamStep(g)
  return g
}
function pose(g, point) {
  g.player = g.squad[0]
  for (const p of g.squad) Object.assign(p, { x: point.x + p.slot, z: point.z, y: 0, floor: 0 })
}
const restart = (g) => decode(encode({ id: 'm11', g })).g
const position = ({ x, y, z }) => [x, y, z]
const census = (people) =>
  people
    .map(({ id, kind, hp, floor, sleep }) => [id, kind, hp, floor, Boolean(sleep)])
    .sort((a, b) => a[0] - b[0])
const locations = (people) => people.map((a) => [a.id, ...position(a)]).sort((a, b) => a[0] - b[0])

test('Bellevue · niveaux inoccupés, une heure de dérive, deux reprises et deux traversées de l’A7', (t) => {
  let g = launch('port')
  const gate = portals[0]
  pose(g, gate)
  roadGate(g, { use: true })
  assert.equal(g.phase, 'heights')
  const upper = (g) => (g.uplands?.actors ?? g.actors).filter((a) => a.floor)
  const actors = upper(g)
  const slot = actors.find((a) => a.floor === 1 && location(a)?.id === 'estate')
  assert.ok(slot)
  slot.hp -= 7
  const baseline = census(actors)
  const start = new Map(actors.map((a) => [a.id, position(a)]))
  const moved = new Set()
  const advanced = new Set()
  const check = () => {
    const people = upper(g)
    assert.deepEqual(census(people), baseline)
    for (const a of people) {
      const site = location(a)
      assert.ok(site)
      assert.equal(a.y, a.floor * rise)
      if (a.sleep) assert.deepEqual(position(a), start.get(a.id))
      if (a.x === start.get(a.id)[0] && a.z === start.get(a.id)[2]) continue
      moved.add(a.id)
      assert.ok(clear(a, a, 0, 0, a.radius, { baseSpace: floorMap(a.floor, site, true) }))
    }
  }
  pose(g, { x: -37, z: 54 })
  g.time += 1
  distantPulse(g)
  assert.deepEqual(position(slot), start.get(slot.id))
  pose(g, { x: 65, z: -70 })
  for (let i = 1; i <= 3600; i++) {
    g.weather.rain = i % 120 < 60 ? 0 : 1
    if (i === 301) {
      pose(g, gate.entry)
      roadGate(g, { use: true })
      assert.equal(g.phase, 'ground')
    }
    const last = locations(upper(g))
    if (i === 1200 || i === 2400) {
      g = restart(g)
      assert.deepEqual(locations(upper(g)), last)
    }
    g.time += 1
    distantPulse(g)
    if (i > 300) {
      for (const a of upper(g))
        if (last.some(([id, x, , z]) => id === a.id && (x !== a.x || z !== a.z))) advanced.add(a.id)
    }
    if (i === 300) assert.ok(moved.has(slot.id))
    if (i % 5 === 0) check()
  }
  assert.equal(advanced.size, actors.filter((a) => !a.sleep).length)
  pose(g, gate)
  roadGate(g, { use: true })
  assert.equal(g.phase, 'heights')
  check()
  t.diagnostic(
    'A7 · ' + baseline.length + ' infectés sur les étages, ' + advanced.size + ' mobiles, deux reprises',
  )
})

const allParis = (g) => {
  const q = g.paris
  return [
    ...g.actors,
    ...q.pending,
    ...[q.hidden, q.riverHidden].filter(Boolean).flatMap((level) => [...level.actors, ...level.waiting]),
  ]
}
const travel = (g, point) => {
  pose(g, point)
  g.time += 2
  parisUse(g, { use: true }, () => {}, false)
}

test('Paris · galeries, quai et ponts, 3 600 tours et deux relèves sans double comptage', (t) => {
  let g = launch('paris')
  assert.equal(g.phase, 'paris')
  g.paris.west = true
  travel(g, hatches[0])
  assert.equal(g.paris.below, true)
  const injured = g.actors.find((a) => !a.sleep)
  assert.ok(injured)
  injured.hp -= 9
  travel(g, hatches[1])
  assert.equal(g.paris.below, false)
  travel(g, access[0])
  assert.equal(g.paris.river, true)
  g.paris.closed = true
  const baseline = census(allParis(g))
  const original = new Map(allParis(g).map((a) => [a.id, position(a)]))
  assert.equal(original.size, baseline.length)
  const areas = { bank: new Set(), galleries: new Set(), river: new Set() }
  const check = () => {
    const q = g.paris
    assert.deepEqual(census(allParis(g)), baseline)
    for (const [level, zone] of [
      [q.hidden, q.below ? 'bank' : 'galleries'],
      [q.riverHidden, q.river ? 'bank' : 'river'],
    ]) {
      const map = { baseSpace: parisSpace(zone === 'galleries', zone === 'river', q.closed) }
      for (const a of level.actors) {
        const [x, , z] = original.get(a.id)
        if (a.sleep) assert.deepEqual(position(a), original.get(a.id))
        if (x === a.x && z === a.z) continue
        assert.ok(clear(a, a, 0, 0, a.radius, map), zone + ' · ' + a.id)
        areas[zone].add(a.id)
      }
    }
  }
  for (let i = 1; i <= 3600; i++) {
    g.weather.rain = i % 120 < 60 ? 0 : 1
    if (i === 1200 || i === 2400) {
      const pre = locations(allParis(g))
      g = restart(g)
      assert.deepEqual(locations(allParis(g)), pre)
      assert.equal(g.paris.closed, true)
    }
    if (i === 1801) {
      travel(g, entries[1])
      assert.equal(g.paris.river, false)
      travel(g, hatches[2])
      assert.equal(g.paris.below, true)
    }
    g.time += 1
    const here = locations(g.actors)
    parisPulse(g)
    if (i % 30 === 0) {
      assert.deepEqual(locations(g.actors), here)
      const after = locations(allParis(g))
      parisPulse(g)
      assert.deepEqual(locations(allParis(g)), after)
      check()
    }
  }
  travel(g, hatches[1])
  travel(g, access[1])
  assert.equal(g.paris.river, true)
  check()
  for (const group of Object.values(areas)) assert.ok(group.size > 1)
  t.diagnostic(
    'Paris · ' +
      baseline.length +
      ' identités, ' +
      [...Object.entries(areas)].map(([key, s]) => key + ' ' + s.size).join(' · '),
  )
})

test('Un réveil ou une transition en cours ne peut pas prendre deux pas de patrouille', () => {
  const actor = (id, x, z, extra) => ({ id, kind: 'walker', x, z, y: 0, radius: 0.31, hp: 79, ...extra })
  const level = {
    actors: [
      actor(1, 1, -45),
      actor(2, 7, -29, { sleep: true }),
      actor(3, 24, -34, { dead: 1 }),
      actor(4, -10, -32, { flight: {} }),
    ],
  }
  const g = { phase: 'paris', time: 8, paris: { hidden: level } }
  level.noise = { x: 7, z: -45, until: 10 }
  const before = locations(level.actors)
  parisPulse(g)
  const after = locations(level.actors)
  assert.ok(distance(level.actors[0], level.noise) < 6)
  assert.deepEqual(before.slice(1), after.slice(1))
  g.time += 0.7
  parisPulse(g)
  assert.deepEqual(locations(level.actors), after)
})

function listener(x, z, floor = 0) {
  return { x, z, y: floor * rise, floor, id: 1, kind: 'walker', radius: 0.31, hp: 79 }
}
function listen(rain, options = {}) {
  const { buried = false, noise, scents, decoy, position = buried ? [1, -45] : [0, 69] } = options
  const actor = listener(...position)
  const prior = structuredClone(actor)
  const layer = { actors: [actor], noise, scents, decoy }
  const g = {
    phase: 'paris',
    time: 8,
    weather: { rain },
    paris: { below: !buried, hidden: layer },
    scents: options.active,
  }
  parisPulse(g)
  return distance(actor, prior)
}

test('La rue sous la pluie perd un tiers de portée auditive, les galeries gardent leur portée', () => {
  const noise = { x: 0, z: 34, until: 9 }
  assert.ok(listen(0, { noise }) > 0.7)
  assert.ok(listen(1, { noise }) < 0.3)
  assert.ok(listen(1, { noise: { ...noise, z: 41 } }) > 0.7)
  assert.ok(listen(0, { noise: { ...noise, radius: 0.5 } }) < 0.3)
  assert.ok(listen(1, { decoy: noise }) > 0.7)
  const underground = { buried: true, noise: { x: 36, z: -45, until: 9 } }
  assert.ok(listen(1, underground) > 0.7)
  assert.equal(listen(1, underground), listen(0, underground))
})

test('La rive perd une piste sous la pluie sans emprunter celle du sous-sol', () => {
  const scent = { x: 0, z: 54, at: 8, life: 9, strength: 1, floor: 0, phase: 'paris' }
  assert.ok(listen(0, { scents: [scent] }) > 0.7)
  assert.ok(listen(1, { scents: [scent] }) < 0.3)
  assert.ok(listen(0, { active: [scent] }) < 0.3)
  assert.ok(listen(0, { scents: [{ ...scent, at: 1 }] }) < 0.3)
  assert.ok(listen(0, { scents: [{ ...scent, floor: 1 }] }) < 0.3)
  assert.ok(listen(0, { scents: [{ ...scent, phase: 'ground' }] }) < 0.3)
})

test('M2 au sec, port exposé, colonnes ralenties par la crue et infectés du commissariat à couvert', () => {
  const advance = (rain, flood, position) => {
    const actor = listener(...position)
    const group = { x: 0, z: -49, id: 3, count: 14, dx: 0, dz: 0 }
    const before = structuredClone(actor)
    const surface = { actors: [actor], noise: { x: actor.x, z: actor.z - 35, until: 10 }, rain: 0, flood }
    const g = {
      phase: 'metro',
      time: 8,
      metro: { surface },
      rain: 0,
      weather: { rain },
      front: { groups: [group] },
    }
    const keys = Object.keys(surface)
    distantPulse(g)
    assert.deepEqual(Object.keys(surface), keys)
    assert.equal(g.rain, 0)
    return { travel: distance(before, actor), column: Math.hypot(group.dx, group.dz) }
  }
  const dry = advance(0, 0, [0, -49])
  const wet = advance(1, 1, [0, -49])
  assert.ok(dry.travel > 0.7 && wet.travel < 0.3)
  assert.ok(dry.column > 0.46)
  assert.ok(Math.abs(wet.column / dry.column - 0.84 * 0.54) < 1e-8)
  const sheltered = advance(1, 0, [41, 94])
  assert.ok(sheltered.travel > 0.7)
  assert.equal(sheltered.travel, advance(0, 0, [41, 94]).travel)
})

test('A7 · le toit entend moins loin que les étages pendant la pluie', () => {
  const pace = (floor, rain) => {
    const a = listener(-37, 45, floor)
    const previous = structuredClone(a)
    const level = { actors: [a], noise: { x: -2, z: 45, floor, until: 10 } }
    distantPulse({ phase: 'ground', time: 8, weather: { rain }, uplands: level })
    return distance(previous, a)
  }
  assert.ok(pace(3, 0) > 0.7 && pace(3, 1) < 0.3)
  assert.equal(pace(1, 1), pace(1, 0))
  assert.ok(pace(1, 1) > 0.7)
})
