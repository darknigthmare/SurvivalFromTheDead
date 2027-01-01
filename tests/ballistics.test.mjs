import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, combat, deploy, land, traceShot, weapons } from '../src/simulation.mjs'
import { clear } from '../src/sim-space.mjs'
import { createTeam, snapshot, teamStep } from '../src/team.mjs'
import { spawn, updateActors, wound } from '../src/sim-actors.mjs'
import { pierce } from '../src/combat-ballistics.mjs'
import { fieldHooks } from '../src/vehicles.mjs'

const dt = 1 / 60
function range(weapon = 'rifle') {
  const g = createGame({ weapon, seed: 217, mode: 'horde', hooks: fieldHooks() })
  deploy(g)
  land(g)
  g.actors.length = g.vehicles.length = g.destructibles.length = g.events.length = g.horde = 0
  ++g.coverVersion
  return g
}
function panel(g, kind, z, w = 3, d = 0.17) {
  const c = { kind, x: 0, z, w, d, h: 2.2, hp: kind === 'glass' ? 15 : 100, id: g.destructibles.length + 1 }
  g.destructibles.push(c)
  ++g.coverVersion
  return c
}

test('la visée traverse une ou deux couches et conserve les colliders de la tôle', () => {
  const g = range()
  const a = spawn(g, 'walker', { x: 0, z: -8 })
  const pane = panel(g, 'glass', -2)
  const sheet = panel(g, 'shutter', -4)
  assert.equal(traceShot(g, 0, 0, weapons.rifle).cover, pane)
  assert.equal(pane.hp, 15)
  assert.equal(g.events.length, 0)
  combat(g, { fire: true, aim: true }, dt)
  assert.equal(g.player.ammo, 29)
  assert.equal(pane.hp, 0)
  assert.equal(sheet.hp, 68)
  assert.ok(a.hp > 30 && a.hp < 70)
  assert.equal(clear(g.player, a, 1, 1, 0, g), false)
  assert.deepEqual(
    g.events.filter((e) => e.type === 'penetrate').map((e) => e.material),
    ['glass', 'sheet'],
  )
})

test('angle, distance et arme modulent la traversée. Une coque reste un arrêt définitif', () => {
  const g = range(),
    board = panel(g, 'barricade', -2)
  const through = pierce('rifle', board, 0, 0, 3)
  assert.ok(through > pierce('rifle', board, 0.56, 0, 3))
  assert.ok(through > pierce('rifle', board, 0, 0, 70))
  assert.equal(pierce('rifle', board, 1.51, 0, 3), 0)
  assert.equal(pierce('smg', board, 0, 0, 3), 0)
  assert.equal(pierce('shotgun', board, 0, 0, 3), 0)
  assert.equal(pierce('rifle', { ...board, kind: 'barrel' }, 0, 0, 3), 0)
  const parked = range()
  parked.hooks.land(parked)
  const truck = parked.vehicles.find((v) => v.kind === 'truck')
  Object.assign(truck, { x: 0, z: -5.5, yaw: 0 })
  const a = spawn(parked, 'walker', { x: 0, z: -10 })
  const sheet = panel(parked, 'shutter', -1)
  combat(parked, { aim: true, fire: true }, dt)
  assert.ok(sheet.hp < 100 && truck.hp < 100)
  assert.equal(a.hp, 70)
})

test('le troisième écran intercepte le projectile et les murs porteurs restent infranchissables', () => {
  const g = range()
  const a = spawn(g, 'walker', { x: 0, z: -9 })
  for (const z of [-2, -4, -6]) panel(g, 'glass', z)
  combat(g, { fire: true, aim: true }, dt)
  assert.equal(a.hp, 70)
  assert.equal(g.events.filter((e) => e.type === 'penetrate').length, 2)
  const blocked = range()
  Object.assign(blocked.player, { x: -38, z: -65 })
  const behind = spawn(blocked, 'walker', { x: -38, z: -75 })
  assert.equal(clear(blocked.player, behind, 1.6, 1.6), false)
  combat(blocked, { fire: true, aim: true }, dt)
  assert.equal(behind.hp, 70)
})

test('un avant-bras perdu ne fait plus écran, le choc repousse et affaiblit le marcheur', () => {
  const g = range()
  const a = spawn(g, 'walker', { x: 0.243, z: -5 })
  const b = spawn(g, 'walker', { x: 0, z: -9 })
  const old = a.damage
  g.player.pitch = Math.atan2(1.02 - 1.6, 5)
  combat(g, { fire: true }, dt)
  assert.equal(a.lost, 1)
  assert.equal(a.impact.side, -1)
  assert.ok(a.damage < old)
  assert.equal(traceShot(g, 0, g.player.pitch, weapons.rifle).hit, b)
  a.think = 10
  updateActors(g, dt)
  assert.ok(a.z < -5)
})

test('impacts cumulés, perte de mobilité et exclusion des humains et des impacts absorbés', () => {
  const g = range('smg')
  const a = spawn(g, 'walker', { x: -0.112, z: -6 })
  const old = a.pace
  const point = { x: 0, y: 0.31, z: -6 }
  wound(g, g.player, a, 24, false, point)
  assert.equal(a.lost, undefined)
  wound(g, g.player, a, 24, false, point)
  assert.equal(a.lost, 8)
  assert.ok(a.pace < 0.5 * old)
  const rival = spawn(g, 'rival', { x: -0.112, z: -7 })
  wound(g, g.player, rival, 48, false, { ...point, z: -7 })
  assert.equal(rival.lost, undefined)
  const shield = spawn(g, 'armored', { x: -0.112, z: -8 })
  wound(g, g.player, shield, 37, false, { ...point, z: -8 })
  assert.equal(shield.lost, 8)
  assert.equal(shield.hp, 33)
  wound(g, g.player, shield, 37, false, { ...point, y: 1.25, z: -8 })
  assert.equal(shield.hp, 33)
  const brute = spawn(g, 'brute', { x: 0, z: -5 })
  wound(g, g.player, brute, 74, true, { x: 0, y: 1.9, z: -5 })
  assert.equal(brute.lost, undefined)
})

test('les clients reçoivent la même perte de membre et un seul décompte de mort', () => {
  const g = createTeam(['rifle', 'smg'], 26)
  const p = g.squad[0]
  const a = g.actors[0]
  const b = g.squad[1]
  Object.assign(p, { x: 0, z: 0 })
  Object.assign(b, { x: -1, z: 0 })
  Object.assign(a, { x: 0, z: -5, y: 0, yaw: Math.PI, rest: undefined, bunk: null, height: 1.8 })
  teamStep(g, [{ fire: true, yaw: 0, pitch: 0 }, {}])
  assert.equal(p.infectedKills, 1)
  for (const i of [0, 1]) {
    const remote = JSON.parse(JSON.stringify(snapshot(g, i))).actors.find((r) => r.id === a.id)
    assert.equal(remote.lost, 16)
    assert.equal(remote.sever, 16)
    assert.equal(remote.severAt, g.time)
    assert.equal(remote.impact.region, 'head')
    assert.equal(remote.hp, 0)
  }
  assert.equal(b.infectedKills, 0)
})

test('la brute privée de ses deux appuis descend sur les genoux avec sa zone de tête', () => {
  const g = range()
  const a = spawn(g, 'brute', { x: 0, z: -5 })
  const before = a.height
  for (const x of [-0.11, 0.11]) {
    wound(g, g.player, a, 32, false, { x, y: 0.45, z: -5 })
    wound(g, g.player, a, 32, false, { x, y: 0.45, z: -5 })
  }
  assert.equal(a.lost, 12)
  assert.ok(a.hp > 0)
  assert.equal(a.height, before * 0.79)
  assert.ok(!traceShot(g, 0, Math.atan2(1.94 - 1.6, 5), weapons.rifle))
  assert.ok(traceShot(g, 0, 0, weapons.rifle).headshot)
  assert.equal(traceShot(g, 0, Math.atan2(0.21 - 1.6, 5), weapons.rifle).hit, a)
})
