import { test } from 'node:test'
import { encode, decode } from '../scripts/relay.mjs'
import { newBase, provision } from '../src/outpost.mjs'
import assert from 'node:assert/strict'
import { createTeam, teamStep, snapshot } from '../src/team.mjs'
import { metroStops, breaker, leaks, terminal, platform } from '../src/metro-layout.mjs'
import { metroGoal, restoreMetroSpace } from '../src/metro.mjs'
import { applyFrame } from '../src/online.mjs'
import { clear, distance } from '../src/sim-space.mjs'

const tick = (g, n, commands = []) => {
  for (let i = 0; i < n && !g.outcome; i++) teamStep(g, commands)
}
function approach(i = 0, n = 2) {
  const g = createTeam(Array(n).fill('rifle'), 33)
  g.squad[0].z = -5
  tick(g, 1, [{ jump: true }])
  tick(g, 365)
  g.actors = []
  g.horde = 0
  g.nextPack = 1e6
  const s = metroStops[i]
  for (const p of g.squad) {
    p.x = s.x + s.direction * 1.5
    p.z = s.z + 0.3 * p.slot
  }
  return g
}
function descend(g) {
  teamStep(g, [{ use: true }])
  assert.equal(g.phase, 'metro')
  return g
}

test('ascenseur du Fort et de Saint-Roch, effectif, inventaires et retour par l’autre accès', () => {
  for (const index of [0, 1]) {
    const g = approach(index, 4)
    const { vehicles, actors, crates, destructibles, fires } = g
    const raids = g.squad.map((p) => p.raid)
    g.squad[2].x += 20
    teamStep(g, [{ use: true }])
    assert.equal(g.phase, 'ground')
    assert.match(g.squad[0].prompt.text, /3\/4/)
    g.squad[2].x -= 20
    g.squad[1].disconnected = true
    teamStep(g, [{ use: true }])
    assert.equal(g.phase, 'ground')
    g.squad[1].disconnected = false
    teamStep(
      g,
      g.squad.map(() => ({ use: true })),
    )
    assert.equal(g.phase, 'metro')
    assert.equal(g.actors.length, 12)
    assert.equal(g.crates.length, 10)
    assert.deepEqual(g.vehicles, [])
    assert.deepEqual(g.fires, [])
    for (const p of g.squad) {
      assert(clear(p, p, 0, 0, p.radius, g))
      assert.equal(p.raid, raids[p.slot])
      for (const q of g.squad) if (q !== p) assert(distance(p, q) > 0.68)
    }
    const station = metroStops[1 - index]
    for (const p of g.squad) Object.assign(p, { x: station.lift.x, z: 7.6 })
    const lowerActors = g.actors
    teamStep(g, [{}, { use: true }])
    assert.equal(g.phase, 'ground')
    for (const p of g.squad) {
      assert(distance(p, station) < 3)
      assert(clear(p, p, 0, 0, p.radius, g))
    }
    for (const [key, value] of Object.entries({ vehicles, actors, crates, destructibles, fires }))
      assert.equal(g[key], value)
    descend(g)
    assert.equal(g.actors, lowerActors)
  }
})

test('réarmement commun, réserve médicale partagée et chocs indépendants', () => {
  const g = descend(approach())
  g.actors = []
  g.metro.clock = 0.11
  for (const p of g.squad) Object.assign(p, { x: leaks[0].x, z: leaks[0].z, armor: 0 })
  teamStep(g)
  for (const p of g.squad) assert.equal(p.hp, 93)
  tick(g, 22)
  for (const p of g.squad) assert.equal(p.hp, 93)
  const c = g.crates.find((c) => c.kind === 'medical')
  for (const p of g.squad) Object.assign(p, { x: c.x, z: c.z })
  teamStep(g, [{ use: true }, { use: true }])
  assert.equal(
    g.squad.reduce((v, p) => v + p.loot, 0),
    25,
  )
  assert.equal(
    g.squad.reduce((v, p) => v + p.trauma.doses, 0),
    1,
  )
  Object.assign(g.squad[1], { x: breaker.x, z: 7.22 })
  teamStep(g, [{}, { use: true }])
  for (const slot of [0, 1]) assert.equal(snapshot(g, slot).metro.power, true)
  assert(g.metro.power)
})

function reserve(n, when = 12) {
  const g = descend(approach(1, n))
  g.metro.clock = when
  g.metro.power = true
  g.actors = []
  g.horde = 0
  for (const p of g.squad) Object.assign(p, { x: terminal.x, z: terminal.z })
  return g
}
test('retardataire, quai quitté, correspondance suivante et huit secondes dans la même rame', () => {
  const g = reserve(2, 15.91)
  g.squad[1].z = 3
  teamStep(g, [{ use: true }])
  assert(g.extraction)
  assert(!g.metro.aboard)
  assert.match(metroGoal(g), /Embarquement/)
  tick(g, 12)
  assert(g.extraction.opens - g.metro.clock > 20)
  g.squad[0].z = 3
  teamStep(g)
  assert.equal(g.extraction, null)
  for (const p of g.squad) p.z = terminal.z
  teamStep(g, [{ use: true }])
  assert.equal(g.extraction.progress, 0)
  let waited = 0
  while (!g.metro.aboard && waited++ < 1800) {
    const p = g.squad[0]
    const target = g.actors.find((a) => a.hp && clear(p, a, 1.6, 1.6, 0, g))
    teamStep(g, target ? [{ yaw: Math.atan2(p.x - target.x, p.z - target.z), fire: true }] : [])
  }
  assert(g.metro.aboard)
  assert.equal(g.actors.length, 2)
  assert.equal(g.extraction.progress, 0)
  assert(metroGoal(g).includes('rame'))
  const view = {}
  const json = JSON.stringify(snapshot(g, 0))
  assert(!json.includes('"surface"'))
  assert(!json.includes('"road"'))
  applyFrame(view, JSON.parse(json))
  assert.equal(view.extraction.exit, terminal)
  assert.equal(view.metro.space, g.metro.space)
  assert.equal(restoreMetroSpace(JSON.parse(JSON.stringify(view.metro))).space, g.metro.space)
  assert(!clear(view.player, terminal, 1, 1, 0, view))
  tick(g, 479, [
    { forward: 1, jump: true },
    { forward: 1, jump: true },
  ])
  assert.equal(g.outcome, null)
  for (const p of g.squad) {
    assert.equal(p.y, 0)
    assert(Math.abs(p.x - terminal.x) < 7.6)
    assert(Math.abs(p.z - platform.rail) < 1.1)
  }
  tick(g, 1)
  assert.equal(g.outcome, 'extracted')
})

test('une seule relève hors de vue dans la galerie pendant une attente longue', () => {
  const g = reserve(4, 17)
  teamStep(g, [{ use: true }])
  assert(g.actors.length > 1 && g.actors.length <= 4)
  const previous = g.actors.length
  for (const a of g.actors) {
    assert(a.z > 5)
    for (const p of g.squad) {
      assert(distance(p, a) > 16)
      assert(!clear(p, a, 1.6, 1.7, 0, g))
    }
  }
  for (const p of g.squad) p.z = 3
  teamStep(g)
  for (const p of g.squad) p.z = terminal.z
  teamStep(g, [{ use: true }])
  assert.equal(g.actors.length, previous)
  const start = g.time
  let firstHit = 0
  while (!firstHit && g.time - start < 10) {
    teamStep(g)
    if (g.squad.some((a) => a.hp < 100)) firstHit = g.time - start
  }
  assert(firstHit >= 4 && firstHit < 10)
})

test('le train accepte le blessé porté, attend sa réanimation et retrouve le bon compteur', () => {
  const g = reserve(2)
  const [a, b] = g.squad
  Object.assign(b, { hp: 0, down: 20, z: terminal.z + 0.8 })
  teamStep(g, [{ carry: true }])
  teamStep(g, [{ use: true }])
  assert.equal(g.metro.aboard, true)
  assert.equal(b.carriedBy, null)
  assert(distance(a, b) < 2.5)
  tick(g, 150)
  g.actors = []
  tick(g, 350)
  assert(!g.outcome)
  assert.equal(g.extraction.progress, 1)
  teamStep(g, [{ use: true }])
  tick(g, 119)
  assert.equal(b.hp, 55)
  assert.equal(g.rescues, 1)
  assert.equal(g.outcome, 'extracted')
})

test('le transport peut passer par un ascenseur, le blessé arrive sur le même palier', () => {
  const g = approach()
  const [a, b] = g.squad
  Object.assign(b, { hp: 0, down: 12 })
  teamStep(g, [{ carry: true }])
  descend(g)
  assert(distance(a, b) < 2.5)
  assert.equal(b.carryPose, null)
  teamStep(g, [{ use: true }])
  tick(g, 119)
  assert.equal(g.rescues, 1)
  assert.equal(g.phase, 'metro')
})

test('relais d’hôte avec un blessé sur le quai, remontée puis reprise dans la rame', () => {
  let g = descend(approach(1))
  provision(g, newBase(), ['lab', 'gate'])
  g.actors = []
  g.horde = 0
  g.metro.power = true
  g.squad[1].hp = 0
  g.squad[1].down = 18
  teamStep(g, [{ carry: true }])
  const save = () => decode(encode({ id: 'm2', g })).g
  g = save()
  assert.equal(g.squad[1].carriedBy, 0)
  assert.equal(g.squad[0].carrySlot, 1)
  assert.equal(g.raid, g.squad[0].raid)
  assert(g.metro.space)
  teamStep(g, [{ carry: true }])
  teamStep(g, [{ use: true }])
  tick(g, 119)
  assert.equal(g.squad[1].hp, 55)
  for (const p of g.squad) Object.assign(p, { x: 54, z: 7.7 })
  teamStep(g, [{ use: true }])
  assert.equal(g.phase, 'ground')
  g = save()
  assert(g.subway.space)
  descend(g)
  assert(g.metro.power)
  g.metro.clock = 12
  for (const p of g.squad) Object.assign(p, { x: terminal.x, z: terminal.z })
  teamStep(g, [{ use: true }])
  assert(g.metro.aboard)
  tick(g, 36)
  const elapsed = g.extraction.progress
  g = save()
  assert.equal(g.extraction.progress, elapsed)
  assert(g.metro.aboard)
  assert(!clear(g.player, terminal, 1, 1, 0, g))
  tick(g, 444, [{ fire: true }, { fire: true }])
  assert.equal(g.outcome, 'extracted')
  assert(g.squad.every((p) => p.kills))
})

// Seules les commandes du joueur déterminent les positions, les tirs et la météo.
// Ce trajet guidé n'est pas une mesure de la découverte par des joueurs humains.
test('raid continu de la soute à la voiture M2, avec infectés actifs et tirs à bord', (t) => {
  for (const [size, seed] of [
    [2, 19],
    [4, 17],
  ]) {
    const g = createTeam(Array(size).fill('rifle'), seed)
    const route = [
      [0, 46.2],
      [8.6, 48],
      [54, 3.8],
      [39, 3.8],
      [39, 6.45],
      [0, 6.45],
      [39, 6.45],
      [39, 3.8],
      [54, 3.8],
      [54, -2.36],
    ]
    let stage = 0,
      called,
      boarding,
      kills
    for (let frame = 0; frame < 70 * 60 && !g.outcome; frame++) {
      if (g.phase === 'metro' && stage < 2) stage = 2
      if (g.metro?.power && stage < 6) stage = 6
      const [x, z] = route[stage]
      const commands = g.squad.map((p) => {
        if (g.phase === 'plane') return { forward: 1, sprint: true, jump: p.z < -4 }
        if (g.phase === 'drop') return {}
        const hostiles = g.actors
          .filter((a) => a.hp && clear(p, a, 1.6, 1.55, 0, g))
          .sort((a, b) => distance(a, p) - distance(b, p))
        const target = hostiles[0]
        const cmd = { heal: p.hp < 60 }
        const close = Math.hypot(p.x - x, p.z - z) < 0.27
        if (!close && !g.extraction)
          Object.assign(cmd, { yaw: Math.atan2(p.x - x, p.z - z), forward: 1, sprint: true })
        else if (p.slot === 0 && !g.extraction && [1, 5, 9].includes(stage)) cmd.use = true
        if (target && distance(target, p) < (g.extraction ? 20 : 3.5)) {
          Object.assign(cmd, {
            yaw: Math.atan2(p.x - target.x, p.z - target.z),
            fire: true,
            forward: 0,
            aim: g.metro?.aboard,
          })
        }
        return cmd
      })
      teamStep(g, commands)
      if (g.extraction) called ??= g.time
      if (g.metro?.aboard && !boarding) {
        boarding = g.time
        kills = g.squad.reduce((total, p) => total + p.kills, 0)
      }
      if (
        (g.phase === 'ground' || g.phase === 'metro') &&
        ![1, 5, 9].includes(stage) &&
        g.squad.every((p) => Math.hypot(p.x - x, p.z - z) < 0.29)
      )
        stage++
      g.events.length = 0
    }
    assert.equal(g.outcome, 'extracted')
    assert.equal(g.extraction.exit.kind, 'train')
    assert(g.squad.reduce((total, p) => total + p.kills, 0) > kills)
    assert(Math.abs(g.time - boarding - 8) < 1e-6)
    t.diagnostic(
      size +
        ' joueurs · appel ' +
        called.toFixed(2) +
        ' s · attente ' +
        (boarding - called).toFixed(2) +
        ' s · évacuation ' +
        g.time.toFixed(2) +
        ' s',
    )
  }
})
