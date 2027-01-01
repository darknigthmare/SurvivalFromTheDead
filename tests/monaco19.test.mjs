import test from 'node:test'
import assert from 'node:assert/strict'
import { createTeam, teamStep, snapshot } from '../src/team.mjs'
import { applyFrame } from '../src/online.mjs'
import { spawn } from '../src/sim-actors.mjs'
import { provision, newBase } from '../src/outpost.mjs'
import { encode, decode } from '../scripts/relay.mjs'
import { earthSpace, tile } from '../src/earth-space.mjs'
import { datum, elevation, terrain } from '../src/earth-altitude.mjs'
import { localFix, survey } from '../src/earth-control.mjs'
import { marine, quayDistance } from '../src/earth-coast.mjs'
import { earthGoal, earthPosts } from '../src/earth.mjs'
import { operationVote } from '../src/operations.mjs'
import relief from '../src/art/earth-relief.json' with { type: 'json' }

function depart(n = 4) {
  const g = createTeam(Array(n).fill('rifle'), 42, 'cargo', false, 'monaco')
  provision(g, newBase(), ['lab', 'lab'])
  g.squad[0].z = -6
  teamStep(g, [{ jump: true }])
  assert.equal(g.phase, 'drop')
  for (let i = 0; i < 380 && g.phase === 'drop'; i++) teamStep(g)
  assert.equal(g.phase, 'earth')
  assert.equal(g.earth.id, 'monaco')
  assert.ok(g.earth.night)
  assert.ok(g.actors.length > 12)
  assert.equal(new Set(g.squad.map((p) => [p.x, p.z].join(','))).size, n)
  for (const p of g.squad) assert.equal(p.y, g.baseSpace.ground(p.x, p.z))
  g.actors = []
  g.horde = 0
  g.nextPack = 1e8
  return g
}
function pose(g, x, z) {
  for (const p of g.squad) {
    p.x = x + (p.slot - 1.5) * 0.8
    p.z = z
    p.y = g.baseSpace.ground(p.x, z)
    p.vy = 0
  }
}
test('Port Hercule · emprise et relief à la jonction et au niveau du bassin', () => {
  const map = earthSpace('monaco')
  assert.equal(map.r, 600)
  assert.equal(map.city.houses.length, 2016)
  assert.equal(map.city.roads.length, 693)
  assert.equal(Object.keys(map.city.tiles).length, 16)
  assert.ok(map.city.skyline.length > 500)
  assert.equal(relief.samples.length, 46)
  assert.equal(relief.samples[0].length, 61)
  for (const [row, col, value] of [
    [304, 501, 273],
    [306, 515, 67],
    [316, 513, 3],
    [317, 513, 0],
    [318, 510, 0],
  ]) {
    assert.ok(Math.abs(elevation(44 - row / 1200, 7 + col / 1200) - value) < 1e-8)
  }
  for (const z of [-600, -400, 400, 553, 600])
    for (const x of [-600, -200, 0, 320, 600]) {
      const pos = survey(map.city, x, z)
      assert.ok(tile(map.city, { x, z }))
      const local = localFix(map.city, pos.lat, pos.lon)
      assert.ok(Math.hypot(local.x - x, local.z - z) < 0.001)
      assert.ok(pos.lon >= relief.west && pos.lon <= relief.west + 60 * relief.step)
      assert.ok(pos.lat <= relief.north && pos.lat >= relief.north - 45 * relief.step)
      if (!marine(x, z) && quayDistance(x, z) >= 50)
        assert.ok(Math.abs(terrain(x, z) + datum - Math.max(1.8, elevation(pos.lat, pos.lon))) < 0.08)
    }
  const exit = earthPosts(map)[3]
  assert.equal(exit.z, 553)
  assert.equal(exit.name, 'Port Hercule')
  assert.equal(marine(exit.x, exit.z), false)
  assert.ok(!map.solid(exit.x, exit.z, 0.45))
  assert.equal(marine(230, 540), true)
  assert.ok(map.solid(230, 540, 0.35))
  assert.ok(!map.solid(230, 540, 0.1, -86))
  assert.ok(map.visible({ x: 230, z: 540 }, { x: 245, z: 540 }, -86, -86))
  assert.ok(!map.visible({ x: 230, z: 540 }, { x: 245, z: 540 }, -91, -91))
})

test('Monaco · quatre parachutistes et huit infectés franchissent l’ancienne bordure de 400 m sans saut', () => {
  const g = depart()
  pose(g, 315, 398)
  for (let i = 0; i < 8; i++) {
    const a = spawn(g, 'runner', { x: 309 + i * 1.6, z: 396.8 })
    Object.assign(a, {
      rest: null,
      tracking: g.time + 10,
      think: 0,
      attack: 0,
      cooldown: 10,
      rally: { x: 314, z: 420, until: g.time + 10, navigate: g.navigate },
    })
  }
  const bodies = [...g.squad, ...g.actors]
  assert.equal(bodies.length, 12)
  const walk = g.squad.map(() => ({ forward: 1, yaw: Math.PI, sprint: true }))
  for (let i = 0; i < 210; i++) {
    const prev = bodies.map(({ x, y, z }) => ({ x, y, z }))
    teamStep(g, i < 133 ? walk : [])
    bodies.forEach((p, j) => {
      const { x, y, z } = prev[j]
      assert.ok(Math.hypot(x - p.x, y - p.y, z - p.z) < 0.35)
      assert.equal(p.y, g.baseSpace.ground(p.x, p.z))
    })
  }
  for (const p of bodies) assert.ok(p.z > 400, JSON.stringify([p.x, p.z, p.kind, p.rest]))
})

test('Monaco · vote, balise partagée, relève de l’hôte et évacuation synchronisée', () => {
  assert.equal(
    operationVote([{ operation: 'monaco' }, { operation: 'nyc' }, { operation: 'monaco' }]),
    'monaco',
  )
  let g = depart()
  const [a, b, , x] = g.earth.posts
  // The injured player stays aligned with the carrier on the way downhill.
  pose(g, 315, 398)
  const [front, wounded] = g.squad
  Object.assign(wounded, { hp: 0, down: 18 })
  teamStep(g, [{ carry: true }])
  assert.equal(wounded.carryPose, 'shouldered')
  for (let i = 0; i < 70; i++) {
    teamStep(g, [{ forward: 1, yaw: Math.PI }])
    assert.equal(front.y, wounded.y)
    assert.equal(front.y, g.baseSpace.ground(front.x, front.z))
  }
  assert.ok(front.z > 400)
  teamStep(g, [{ carry: true }])
  assert.equal(wounded.y, g.baseSpace.ground(wounded.x, wounded.z))
  Object.assign(wounded, { hp: 100, down: 0 })
  teamStep(g, [{ beacon: { act: 'pin', seq: 0, ...survey(g.baseSpace.city, x.x, x.z) } }])
  assert.deepEqual(g.earth.mark.accepted, [0])
  teamStep(g, [{}, { beacon: { act: 'accept', seq: 1 } }])
  assert.deepEqual(g.earth.mark.accepted, [0, 1])
  for (const q of [a, b]) {
    pose(g, q.x, q.z)
    for (const p of g.squad) Object.assign(p, { x: q.x, z: q.z, y: g.baseSpace.ground(q.x, q.z) })
    teamStep(
      g,
      g.squad.map(() => ({ use: true })),
    )
  }
  assert.deepEqual(g.earth.recovered, ['A', 'B'])
  assert.equal(
    g.squad.reduce((total, p) => total + p.loot, 0),
    a.reward + b.reward,
  )
  pose(g, x.x, x.z)
  g.squad[2].z -= 7
  teamStep(g, [{ use: true }])
  assert.ok(g.extraction)
  assert.match(earthGoal(g), /3\/4/)
  g.actors = []
  g = decode(encode({ id: 'jetee', g })).g
  const view = {}
  applyFrame(view, JSON.parse(JSON.stringify(snapshot(g, 1))))
  assert.equal(view.baseSpace, g.baseSpace)
  assert.equal(view.extraction.exit.name, x.name)
  assert.equal(view.earth.altitude, Math.round((g.squad[1].y + datum) * 10) / 10)
  pose(g, x.x, x.z)
  for (let i = 0; i < 479; i++) teamStep(g)
  assert.ok(!g.outcome)
  teamStep(g)
  assert.equal(g.outcome, 'extracted')
})

test('Horizons · la caméra de la soute et la caméra au sol partagent le même relief de fond', async () => {
  const T = await import('three')
  const { horizon } = await import('../src/horizon-art.mjs')
  const camera = new T.PerspectiveCamera()
  for (const key of ['monaco', 'nyc', 'utrecht', 'berlin', 'tokyo']) {
    const root = new T.Group()
    root.position.set(12, -110, 110)
    const map = key === 'tokyo' ? { r: 190 } : earthSpace(key)
    const group = horizon(root, {}, key, map, true)
    root.updateMatrixWorld(true)
    const tiles = group.children.filter((c) => c.isLOD)
    assert.ok(tiles.length > 10, key)
    const lod = tiles.find((t) => t.levels[0].object.children[0].children.length)
    const inner = lod.levels[0].object.children.find((c) => c.isLOD)
    const centre = lod.getWorldPosition(new T.Vector3())
    assert.ok(inner.getWorldPosition(new T.Vector3()).distanceTo(centre) < 1e-6)
    for (const [d, outerLevel, innerLevel] of [
      [0, 0, 0],
      [420, 0, 1],
      [1200, 1, 1],
      [25, 0, 0],
    ]) {
      camera.position.copy(centre).add(new T.Vector3(0, 0, d))
      camera.updateMatrixWorld(true)
      lod.update(camera)
      inner.update(camera)
      assert.equal(lod.getCurrentLevel(), outerLevel)
      assert.equal(inner.getCurrentLevel(), innerLevel)
    }
    group.traverse((object) => {
      if (!object.isMesh) return
      assert.equal(object.castShadow, false)
      if (object.isInstancedMesh) assert.ok(object.instanceMatrix.array.every(Number.isFinite))
      object.geometry.dispose()
      object.material.dispose()
    })
  }
})
