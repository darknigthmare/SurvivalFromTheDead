import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, deploy, land, step } from '../src/simulation.mjs'
import { createTeam, teamStep, snapshot, readCommand } from '../src/team.mjs'
import { decode, encode } from '../scripts/relay.mjs'
import { newBase, provision } from '../src/outpost.mjs'
import { wound } from '../src/sim-damage.mjs'
import { createWeapon } from '../src/models-weapons.mjs'
import { procedure, handAction } from '../src/models-reach.mjs'
import { advanceTrauma } from '../src/medical.mjs'

const dt = 1 / 60
function view() {
  const g = createGame({ seed: 50 })
  deploy(g)
  land(g)
  g.actors = []
  g.horde = 0
  g.nextPack = 900
  Object.assign(g.player, { yaw: 0, armor: 0 })
  return g
}
function run(g, n) {
  for (let i = 0; i < n; ++i) step(g, {}, dt)
}

for (const side of [-1, 1])
  test('Index · blessure, interruption puis geste autonome du côté ' + side, () => {
    const g = view(),
      p = g.player
    p.medkits = 0
    wound(g, { kind: 'rival', x: p.x + side * 2, z: p.z - 1 }, p, 12, false, {
      x: p.x + side * 0.36,
      y: p.y + 0.92,
      z: p.z,
    })
    assert.equal(p.trauma.digit, side)
    const hp = p.hp
    step(g, { heal: true }, dt)
    run(g, 45)
    assert.equal(p.treatment.kind, 'finger')
    assert.equal(p.treatment.side, side)
    step(g, { forward: 1 }, dt)
    assert.ok(!p.treatment)
    assert.equal(p.trauma.digit, side)
    step(g, { heal: true }, dt)
    run(g, 104)
    assert.equal(p.trauma.digit, 0)
    assert.equal(p.hp, hp)
    assert.equal(p.medkits, 0)
  })

test('Pansement et seringue · une horloge visuelle distincte, arrêt avec les mouvements réduits', () => {
  const g = view(),
    p = g.player
  p.hp = 62
  const actions = { hold: {} }
  step(g, { heal: true }, dt)
  run(g, 22)
  assert.equal(procedure(p, g).kind, 'patch')
  assert.equal(handAction(g, { motion: false }, actions).grabbing, undefined)
  run(g, 80)
  assert.equal(procedure(p, g), undefined)
  p.trauma.doses = 1
  p.infection = 31
  step(g, { antidote: true }, dt)
  run(g, 37)
  assert.equal(p.infection, 0)
  assert.equal(p.trauma.doses, 0)
  const act = handAction(g, { motion: true }, actions)
  assert.equal(act.treatment.kind, 'injection')
  assert.equal(act.grabbing, 1)
  g.phase = 'drop'
  assert.equal(procedure(p, g), undefined)
})

test('Antalgique · dose conservée si interrompue, soulagement temporaire sans guérison', () => {
  const g = view(),
    p = g.player,
    t = p.trauma
  assert.equal(createGame({ mode: 'zero' }).player.trauma.tablets, 0)
  p.hp = 70
  p.medkits = 0
  t.digit = -1
  t.tablets = 2
  step(g, { tablet: true }, dt)
  run(g, 75)
  assert.equal(t.tablets, 2)
  step(g, { aim: true }, dt)
  assert.ok(!p.treatment)
  assert.equal(t.tablets, 2)
  step(g, { tablet: true }, dt)
  run(g, 86)
  assert.equal(t.tablets, 1)
  assert.equal(p.hp, 85)
  assert.ok(t.relief > 19 && t.relief <= 20)
  assert.equal(t.digit, -1)
  step(g, { tablet: true }, dt)
  assert.ok(!p.treatment)
  assert.equal(t.tablets, 1)
  advanceTrauma(g, p, 21)
  assert.equal(t.relief, 0)
})

test('Antalgique en équipe · la relève et la synchronisation gardent la dose unique', () => {
  let g = createTeam(['rifle', 'smg'], 50)
  provision(g, newBase(), [])
  g.squad[0].z = -6
  teamStep(g, [{ jump: true }])
  for (let i = 0; i < 500 && g.phase === 'drop'; i++) teamStep(g)
  g.actors = []
  g.nextPack = 900
  g.squad[1].hp = 70
  teamStep(g, [{}, readCommand({ tablet: true })])
  for (let i = 0; i < 33; ++i) teamStep(g)
  assert.equal(snapshot(g, 1).player.treatment.kind, 'tablet')
  g = decode(encode({ id: 'care19', g })).g
  for (let i = 0; i < 65; ++i) teamStep(g)
  assert.deepEqual(
    g.squad.map((p) => p.trauma.tablets),
    [1, 0],
  )
  assert.equal(g.squad[1].hp, 85)
})

test('Soins 3D · tissage progressif, piston poussé, prise du comprimé, doigts stabilisés et rangement', () => {
  const gun = createWeapon('rifle')
  const piece = (name) => gun.getObjectByName(name)
  const pose = (kind, progress, side = -1) =>
    gun.userData.animate({
      time: progress,
      phase: progress,
      grabbing: 1,
      medical: true,
      treatment: { kind, progress, side },
    })
  pose('bleed', 0.27)
  const wrap = piece('bande enroulée')
  const count = wrap.geometry.drawRange.count
  pose('arm', 0.82)
  assert.ok(count > 0 && count < wrap.geometry.drawRange.count)
  assert.equal(wrap.geometry.index.count, wrap.geometry.drawRange.count)
  assert.equal(piece('bobine').visible, false)
  pose('injection', 0.42)
  const press = piece('piston').position.y
  pose('injection', 0.72)
  assert.ok(piece('piston').position.y < press - 0.03)
  assert.equal(wrap.visible, false)
  pose('tablet', 0.36)
  assert.ok(piece('plaquette').visible && piece('comprimé').visible)
  pose('tablet', 0.87)
  assert.ok(!piece('comprimé').visible)
  pose('patch', 0.26)
  assert.ok(piece('adhésif').visible && piece('pellicule').visible)
  pose('patch', 0.76)
  assert.ok(!piece('pellicule').visible)
  pose('fracture', 0.68)
  assert.ok(piece('attelle').visible)
  pose('finger', 0.37, 1)
  const rig = piece('compression'),
    hand = rig.children[0].children[1]
  assert.equal(hand.morphTargetInfluences[3], 1)
  assert.equal(rig.scale.x, -1)
  pose('finger', 0.69)
  assert.ok(piece('attache index').visible)
  assert.equal(hand.morphTargetInfluences[3], 0)
  gun.userData.animate({ time: 1 })
  assert.ok(!rig.visible)
  gun.userData.dispose()
})
