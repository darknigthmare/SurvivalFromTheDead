import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, deploy, land, step } from '../src/simulation.mjs'
import { createTeam, teamStep, snapshot, readCommand } from '../src/team.mjs'
import { newBase, provision } from '../src/outpost.mjs'
import { wound } from '../src/sim-damage.mjs'
import { add } from '../src/scavenger-inventory.mjs'
import { treatmentAction, treatmentLabel } from '../src/treatment.mjs'
import { decode, encode } from '../scripts/relay.mjs'
const dt = 1 / 60
function view(team = false) {
  const g = team ? createTeam(['rifle', 'smg'], 50) : createGame({ seed: 50 })
  if (team) {
    provision(g, newBase(), [])
    g.squad[0].z = -6
    teamStep(g, [{ jump: true }])
    for (let i = 0; i < 500 && g.phase === 'drop'; i++) teamStep(g)
  } else {
    deploy(g)
    land(g)
  }
  g.actors = []
  g.horde = 0
  g.nextPack = 900
  for (const p of g.squad ?? [g.player]) {
    p.yaw = 0
    p.armor = 0
  }
  return g
}
function hit(g, side, amount = 14) {
  const p = g.squad?.[0] ?? g.player
  const source = { x: p.x + side * 2, z: p.z - 1, kind: 'rival' }
  wound(g, source, p, amount, false, { x: p.x + side * 0.4, z: p.z, y: p.y + 1.12 })
}
const tick = (g, n = 1, cmd = {}) => {
  for (let i = 0; i < n; ++i) g.squad ? teamStep(g, [cmd]) : step(g, cmd, dt)
}
test('Pansement · le changement de bras remet le compteur à zéro et traite le côté choisi', () => {
  const g = view(),
    p = g.player
  hit(g, -1)
  hit(g, 1, 18)
  tick(g, 1, { heal: true })
  assert.equal(p.treatment.side, 1)
  tick(g, 73)
  assert.match(treatmentLabel(p), /droit · 51/)
  assert.match(
    treatmentAction(p, (k) => k),
    /reloadBras gauche/,
  )
  tick(g, 1, { reload: true })
  assert.equal(p.treatment.side, -1)
  assert.equal(p.reload, 0)
  tick(g, 142)
  assert.equal(p.medkits, 2)
  tick(g, 1)
  assert.equal(p.medkits, 1)
  assert.equal(p.trauma.leftArm, 0)
  assert.ok(p.trauma.rightArm > 0 && p.trauma.bleed > 0)
  tick(g, 1, { heal: true })
  tick(g, 159)
  assert.equal(p.medkits, 0)
  assert.equal(p.trauma.bleed + p.trauma.arm, 0)
  assert.equal(g.events.filter((e) => e.type === 'heal').length, 2)
})
test('Pansement · tir, blessure, mouvement ou deuxième commande préservent la trousse du sac', () => {
  const g = view(),
    p = g.player
  p.medkits = 0
  add(g.raid.bag, 'medkit')
  hit(g, -1)
  for (const cmd of [{ forward: 1 }, { heal: true }, { fire: true }, null]) {
    tick(g, 1, { heal: true })
    assert.ok(p.treatment)
    tick(g, 60)
    if (cmd) tick(g, 1, cmd)
    else hit(g, 1)
    assert.equal(p.treatment, null)
    assert.equal(g.raid.bag.items.medkit, 1)
  }
  assert.ok(p.ammo < 30)
  assert.ok(!g.events.some((e) => e.type === 'heal'))
  tick(g, 1, { heal: true })
  tick(g, 144)
  assert.ok(!g.raid.bag.items.medkit)
})
test('Pansement · fracture, hémorragie et rôle de secouriste', () => {
  const g = view(),
    p = g.player
  g.duty = 'medic'
  Object.assign(p.trauma, { bleed: 12, fracture: 24 })
  tick(g, 1, { heal: true })
  assert.equal(p.treatment.kind, 'bleed')
  tick(g, 80)
  assert.equal(p.trauma.bleed, 0)
  assert.ok(p.trauma.fracture > 0)
  tick(g, 1, { heal: true })
  assert.equal(p.treatment.kind, 'fracture')
  tick(g, 143)
  assert.equal(p.medkits, 0)
  assert.equal(p.trauma.fracture, 0)
})
test('Pansement · réanimation prioritaire, interruption et reprise de la bonne place en réseau', () => {
  let g = view(true)
  let [p, q] = g.squad
  hit(g, 1)
  tick(g, 1, { heal: true })
  tick(g, 24)
  Object.assign(q, { x: p.x + 0.9, z: p.z, hp: 0, down: 18 })
  tick(g, 1, { use: true })
  assert.ok(!p.treatment && p.reviving > 0)
  tick(g, 1, { heal: true })
  assert.ok(!p.treatment && p.reviving > 0)
  tick(g, 118)
  assert.ok(q.hp)
  assert.equal(p.medkits, 2)
  tick(g, 1, { heal: true })
  tick(g, 60)
  const partial = p.treatment.progress
  p.disconnected = true
  tick(g, 110)
  assert.equal(p.treatment.progress, partial)
  assert.equal(snapshot(g, 1).mates[0].treatment.progress, partial)
  g = decode(encode({ id: 'relais', g })).g
  ;[p, q] = g.squad
  assert.equal(p.treatment.progress, partial)
  tick(g, 83)
  assert.equal(p.treatment, null)
  assert.equal(p.medkits, 1)
  const restored = decode(encode({ id: 'relais', g })).g
  tick(restored, 120)
  assert.equal(restored.squad[0].medkits, 1)
})
test('Transmission de la posture et des signes d’attaque', () => {
  const g = view(true)
  assert.equal(readCommand({ lean: Infinity }).lean, 0)
  assert.equal(readCommand({ lean: -8 }).lean, -1)
  g.squad[0].lean = 0.61
  g.actors = [{ ...g.squad[1], kind: 'runner', windup: 0.3, recover: 0.2, stagger: 0.1 }]
  const frame = snapshot(g, 1)
  assert.equal(frame.mates[0].lean, 0.61)
  assert.deepEqual(
    ['windup', 'recover', 'stagger'].map((k) => frame.actors[0][k]),
    [0.3, 0.2, 0.1],
  )
})
