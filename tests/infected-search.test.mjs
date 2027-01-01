import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createGame, step, deploy, land } from '../src/simulation.mjs'
import { createTeam, teamStep, snapshot } from '../src/team.mjs'
import { applyFrame } from '../src/online.mjs'
import { newBase, provision } from '../src/outpost.mjs'
import { encode, decode } from '../scripts/relay.mjs'
import { workshops } from '../src/outer-port.mjs'
import { spawn, updateActors } from '../src/sim-actors.mjs'
import { clear, distance } from '../src/sim-space.mjs'
import { createActor } from '../src/models-actors.mjs'

const dt = 1 / 60
function ground(team = false) {
  const g = team ? createTeam(['rifle', 'smg'], 36) : createGame({ cinema: false, seed: 1 })
  if (team) {
    provision(g, newBase(), [])
    g.squad[0].z = -5
    teamStep(g, [{ jump: true }])
    for (let i = 0; i < 365; i++) teamStep(g)
  } else {
    deploy(g)
    land(g)
  }
  assert.equal(g.phase, 'ground')
  Object.assign(g, { actors: [], horde: 0, events: [], nextPack: 1e6, postsSeen: 7 })
  return g
}
const tick = (g) => {
  g.time += dt
  updateActors(g, dt)
}
const stage = (g, room) => {
  const n = room.doors[0]
  Object.assign(g.squad?.[0] ?? g.player, { x: n.x, z: n.z + 1.6, yaw: 0, melee: 0, cooldown: 0 })
  return spawn(g, 'walker', { x: n.x, z: n.z - 3.1 })
}
test('le choc de la crosse sur le rideau tourne la tête puis le corps, sans déduire la position suivante du joueur', () => {
  const g = ground()
  const a = stage(g, workshops[0])
  const start = { x: a.x, z: a.z }
  step(g, { melee: true }, dt)
  assert.equal(g.noise.source, 'impact')
  const point = { ...g.noise }
  Object.assign(g.player, { x: 0, z: 100, crouch: 1 })
  const rig = createActor(a.kind, a.id)
  const frame = () => {
    rig.rotation.y = a.yaw
    rig.position.set(a.x, a.y, a.z)
    rig.userData.animate({ ...a, time: g.time, world: g })
    return rig.getObjectByName('head').getWorldDirection(new Vector3())
  }
  const before = frame()
  for (let i = 0; i < 12; i++) tick(g)
  assert.ok(Math.abs(a.listen) > 0.8)
  assert.equal(a.yaw, 0)
  assert.equal(distance(a, start), 0)
  assert.ok(frame().angleTo(before) > 0.48)
  for (let i = 0; i < 26; i++) tick(g)
  assert.ok(Math.abs(a.yaw) > 0.55)
  assert.equal(distance(a.inquiry, point), 0)
  assert.equal(a.target, null)
  rig.userData.dispose()
})

test('les 26 ateliers, entrée par la porte praticable opposée, arrêt à la source puis abandon', () => {
  const g = ground()
  Object.assign(g.player, { x: 0, z: 100, crouch: 1 })
  for (const r of workshops) {
    const [n, s] = r.doors
    g.actors = []
    const a = spawn(g, 'runner', { x: n.x, z: n.z - 3.1 })
    g.noise = { x: n.x, z: n.z + 0.89, until: g.time + 1.23, radius: 0.58, source: 'impact' }
    let around = false,
      crossed = false
    for (let i = 0; i < 36 * 60; i++) {
      const last = { x: a.x, z: a.z }
      tick(g)
      if (a.z > s.z) around = true
      if (around && last.z >= s.z && a.z < s.z) {
        assert.ok(Math.abs(a.x - s.x) < 1.69 - a.radius)
        crossed = true
      }
      if (!a.inquiry) break
    }
    assert.ok(crossed, 'atelier ' + r.id)
    assert.ok(distance(a, g.noise) < 0.67)
    assert.equal(a.inquiry, undefined)
    assert.equal(a.target, null)
  }
})

test('un rideau rouvert pendant le détour change l’itinéraire sans franchir la tôle', () => {
  const g = ground()
  const room = workshops[0]
  const a = stage(g, room)
  step(g, { melee: true }, dt)
  Object.assign(g.player, { x: 0, z: 100 })
  for (let i = 0; i < 90; i++) tick(g)
  assert.ok(a.waypoint && Math.abs(a.waypoint.x - room.x) > room.w / 2)
  const door = g.destructibles.find((c) => c.kind === 'garage' && distance(c, room.doors[0]) < 0.001)
  assert.ok(!clear(a, g.noise, 0, 0, a.radius, g))
  door.open = true
  g.coverVersion++
  for (let i = 0; i < 260; i++) tick(g)
  assert.ok(distance(a, g.noise) < 0.67)
})

test('deux équipiers, écoute répliquée, reprise derrière la cloison et discrétion du groupe', () => {
  const g = ground(true)
  const a = stage(g, workshops[0])
  Object.assign(g.squad[1], { x: workshops[0].x, z: workshops[0].z })
  const command = [{ crouch: true }, { crouch: true }]
  for (let i = 0; i < 40; i++) teamStep(g, command)
  assert.ok(!a.target && !a.waypoint && !a.inquiry)
  teamStep(g, [{ melee: true, crouch: true }, { crouch: true }])
  for (let i = 0; i < 12; i++) teamStep(g, command)
  assert.equal(a.inquiry.source, 'impact')
  assert.ok(Math.abs(a.listen) > 0.6)
  const remote = {}
  applyFrame(remote, JSON.parse(JSON.stringify(snapshot(g, 1))))
  const received = remote.actors.find((o) => o.id === a.id)
  assert.equal(received.listen, a.listen)
  assert.equal(received.inquiry, undefined)
  const copy = decode(encode({ id: 'recherche', g })).g
  const saved = copy.actors.find((o) => o.id === a.id)
  assert.deepEqual(saved.inquiry, a.inquiry)
  for (let i = 0; i < 180; i++) {
    teamStep(g, command)
    teamStep(copy, command)
  }
  assert.ok(distance(a, saved) < 0.23)
  assert.ok(Math.abs(a.x - workshops[0].x) > 1)
})

test('le silence derrière la cloison du cargo suspend la poursuite, un appel radio la relance par une coursive', () => {
  const g = createGame({ cinema: false, seed: 15 })
  g.actors = []
  const a = spawn(g, 'walker', { x: 0, z: 6 })
  Object.assign(g.player, { x: 0, z: 10.1, crouch: 1, speed: 0 })
  for (let i = 0; i < 36; i++) tick(g)
  assert.equal(a.z, 6)
  g.noise = { x: 0, z: 10.1, cockpit: true, radius: 0.58, until: g.time + 0.37 }
  for (let i = 0; i < 24; i++) tick(g)
  assert.equal(a.inquiry.source, 'radio')
  assert.ok(a.listen)
  g.player.z = -4
  let lane
  for (let i = 0; i < 440; i++) {
    tick(g)
    if (a.z > 8.5 && a.z < 8.95) lane = a.x
  }
  assert.ok(Math.abs(lane) > 0.48 && Math.abs(lane) < 0.8)
  assert.ok(a.z > 9.3)
})
