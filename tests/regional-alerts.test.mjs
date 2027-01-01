import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createTeam, teamStep } from '../src/team.mjs'
import { newBase, provision } from '../src/outpost.mjs'
import { roadGate } from '../src/heights-transit.mjs'
import { portals } from '../src/heights-layout.mjs'
import { spawn } from '../src/sim-actors.mjs'
import { distance } from '../src/sim-space.mjs'
import { metroStops } from '../src/metro-layout.mjs'
import { descend, ascend } from '../src/metro.mjs'
import { roadPulse } from '../src/pursuit.mjs'
import { distantPulse, parisPulse } from '../src/distant-horde.mjs'
import { encode, decode } from '../scripts/relay.mjs'
import { west } from '../src/paris-layout.mjs'

const resume = (g) => decode(encode({ id: 'm12', g })).g
const actor = (id, x, z, kind = 'walker') => ({
  id,
  x,
  z,
  kind,
  hp: 29,
  height: 1.75,
  pace: 1.4,
  y: 0,
  radius: 0.31,
})

test('Un rival repousse une attaque à vue. Le son attire le troisième sans imputer de dégâts en coulisse', () => {
  const rival = actor(1, 0, -38, 'rival')
  const infected = actor(2, 0, -41)
  const third = actor(3, 0, -53)
  const surface = { actors: [rival, infected, third], rain: 0, flood: 0 }
  const g = { phase: 'metro', time: 5, metro: { surface }, events: [] }
  const before = distance(rival, infected)
  distantPulse(g)
  assert.equal(g.regional.shots, 1)
  assert.equal(surface.noise.z, -38)
  assert.ok(distance(rival, infected) > before)
  assert.ok(third.z > -52.4)
  assert.ok(g.events[0].text.includes('barrage'))
  assert.deepEqual(
    surface.actors.map((x) => x.hp),
    [29, 29, 29],
  )
  const blocked = {
    phase: 'metro',
    time: 5,
    metro: { surface: { actors: [actor(1, -20, -33, 'rival'), actor(2, -20, -58)] } },
  }
  distantPulse(blocked)
  assert.equal(blocked.regional?.shots ?? 0, 0)
})

test('Crue cachée · calcul identique à la surface, décrue et maintien des égouts au sec', () => {
  const surface = { actors: [], phaseTime: 45, rain: 0, flood: 0 }
  const g = { phase: 'metro', mode: 'classic', time: 0, metro: { surface }, events: [], rain: 0, flood: 0 }
  for (let n = 1; n <= 120; n++) {
    g.time = n
    const before = surface.flood
    distantPulse(g)
    const water = surface.flood
    distantPulse(g)
    assert.equal(water, surface.flood)
    assert.equal(g.rain + g.flood, 0)
    if (n === 10) assert.ok(water > before)
    if (n === 34) assert.equal(water, 1)
    if (n === 64) assert.ok(water < before)
  }
  assert.equal(surface.flood, 0)
  assert.ok(g.events.some((e) => e.text.includes('Montée')))
  g.mode = 'signal'
  for (let k = 0; k < 33; k++) {
    ++g.time
    distantPulse(g)
  }
  assert.equal(surface.flood, 1)
  assert.equal(surface.phaseTime, 45)
})

test('Paris · alarme de l’ouest ou extinction de la liaison, sans progression gratuite de mission', () => {
  const drift = (secure) => {
    const a = actor(1, west.x, west.z + 8)
    const g = {
      phase: 'paris',
      time: 1,
      events: [],
      paris: { west: true, secure, below: true, hidden: { actors: [a] } },
    }
    const before = distance(a, west)
    parisPulse(g)
    assert.equal(g.paris.west, true)
    assert.equal(g.paris.secure, secure)
    return before - distance(a, west)
  }
  assert.ok(drift(false) > 0.6)
  assert.ok(drift(true) < 0.3)
})

function start() {
  const g = createTeam(['rifle', 'smg'], 555)
  provision(g, newBase(), [])
  g.player.z = -6
  teamStep(g, [{ jump: true }])
  for (let n = 0; n < 380 && g.phase === 'drop'; n++) teamStep(g)
  return g
}
function pose(g, p) {
  for (const a of g.squad) Object.assign(a, { x: p.x + a.slot, z: p.z, y: 0, floor: 0 })
  g.player = g.squad[0]
}
function road(g) {
  const down = g.phase === 'heights'
  pose(g, down ? portals[0].entry : portals[0])
  roadGate(g, { use: true })
  assert.equal(g.phase, down ? 'ground' : 'heights')
}
function m2(g) {
  const down = g.phase === 'ground'
  pose(g, down ? metroStops[0] : metroStops[0].lift)
  if (down) descend(g, metroStops[0])
  else ascend(g, metroStops[0])
}
function all(g) {
  return [g, g.metro?.surface, g.subway, g.uplands, g.heights?.city]
    .flatMap((level) => level?.actors ?? [])
    .concat(g.pursuit?.queue.map((q) => q.body) ?? [])
    .sort((a, b) => a.id - b.id)
}
const tags = (g) => all(g).map(({ id, kind, hp, plates, limp, sleep }) => [id, kind, hp, plates, limp, sleep])
const positions = (g) => all(g).map(({ id, x, y, z }) => [id, x, y, z])

test('Une heure · 60 changements de secteur, une coupure en transit, une en crue, blessure et membres préservés', (t) => {
  let g = start()
  road(g)
  g.heights.radio = true
  g.heights.station = 'estate'
  g.time += 3
  road(g)
  const patient = spawn(g, 'armored', { x: -4, z: 102 })
  Object.assign(patient, { hp: 23, plates: 0, limp: 1, lost: { arm: 1 } })
  const guard = spawn(g, 'rival', { x: 0, z: -38 })
  const walker = spawn(g, 'walker', { x: 0, z: -41 })
  guard.hp = 47
  walker.hp = 19
  const mission = structuredClone(g.mission)
  m2(g)
  g.metro.power = true
  const baseline = tags(g)
  const members = g.squad.map((a) => [a.hp, a.armor])
  const unique = new Set(baseline.map((a) => a[0]))
  assert.equal(unique.size, baseline.length)
  let changes = 0,
    wet = 0,
    dry = 0
  for (let n = 1; n <= 3600; n++) {
    g.time += 1
    if (n % 60 === 0) {
      const turn = (n / 60) % 4
      if (turn === 1 || turn === 0) m2(g)
      else road(g)
      if (g.phase === 'heights') pose(g, { x: 61, z: -68 })
      ++changes
    }
    roadPulse(g)
    const surface = g.metro?.surface ?? g.heights?.city
    if (surface?.flood > 0.45) wet++
    else if (surface?.flood === 0) dry++
    if (n === 1 || n === 377) {
      if (n === 1) assert.ok(g.pursuit.queue.some((q) => q.regional && q.body.id === patient.id))
      else assert.ok(surface.flood > 0.45)
      const before = positions(g),
        log = structuredClone(g.regional)
      g = resume(g)
      assert.deepEqual(positions(g), before)
      assert.deepEqual(g.regional, log)
    }
    if (n === 48) assert.ok(g.uplands.actors.find((a) => a.id === patient.id))
    if (n % 10 === 0) {
      assert.deepEqual(tags(g), baseline)
      assert.deepEqual(
        g.squad.map((a) => [a.hp, a.armor]),
        members,
      )
      assert.deepEqual(g.mission, mission)
      assert.ok(g.pursuit.queue.length <= 8)
      for (const a of all(g)) assert.ok(Number.isFinite(a.x + a.z))
    }
  }
  const survivor = all(g).find((a) => a.id === patient.id)
  assert.deepEqual(survivor.lost, { arm: 1 })
  assert.equal(survivor.hp, 23)
  assert.ok(g.regional.arrivals > 0 && g.regional.shots > 0)
  assert.equal(g.regional.peakFlood, 1)
  assert.ok(wet > 0 && dry > 0)
  assert.equal(changes, 60)
  t.diagnostic(JSON.stringify({ changes, wet, dry, actors: baseline.length, ...g.regional }))
})

test('Une horde reste mobile au-delà du premier périphérique quand le joueur descend au métro', () => {
  const a = actor(8, 155, 130)
  const surface = { actors: [a], rain: 0, flood: 0, noise: { x: 155, z: 137, until: 20 } }
  const g = { phase: 'metro', time: 5, metro: { surface }, events: [] }
  distantPulse(g)
  assert.ok(a.z > 130)
})
