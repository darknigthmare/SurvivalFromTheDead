import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
import { allotment, compatible, isLoose, readMods, tuned, weapons } from '../src/armory.mjs'
import { familyGuns, fireModes } from '../src/weapon-catalog.mjs'
import { createWeapon } from '../src/models-weapons.mjs'
import { combat, createGame } from '../src/simulation.mjs'
import { speedOf } from '../src/round-flight.mjs'
import { sleeves, shotWear } from '../src/field-actions.mjs'

const added = ['revolver', 'lever', 'twin', 'crossbow'].flatMap(familyGuns)
const run = (g, input, n = 1) => {
  for (let i = 0; i < n; i++) {
    g.time += 1 / 60
    combat(g, input, 1 / 60)
  }
}

test('Râtelier · douze armes construites, chacune avec sa silhouette et son mode', () => {
  assert.equal(added.length, 12)
  const shapes = new Set()
  for (const id of added) {
    const gun = createWeapon(id, tuned(id), true)
    const size = new Box3().setFromObject(gun, true).getSize(new Vector3())
    shapes.add(size.toArray().map((v) => v.toFixed(4)).join())
    gun.traverse((m) => {
      if (m.isMesh) assert.ok(m.geometry.attributes.position.array.every(Number.isFinite), id)
    })
    assert.ok(fireModes[weapons[id].mode], id)
    gun.userData.dispose()
  }
  assert.equal(shapes.size, 12)
})

test('Râtelier · dotation jouable pour un ou deux coups, dans les deux modes', () => {
  for (const id of added) {
    for (const [mode, share] of [
      ['classic', 1],
      ['hardcore', 0.4],
    ]) {
      const { player: p } = createGame({ weapon: id, mode, seed: 9 })
      assert.equal(p.ammo, weapons[id].mag)
      assert.equal(p.ammo + p.reserve, allotment(id, share))
      assert.ok(p.ammo + p.reserve >= 10, id + mode)
    }
  }
  assert.equal(allotment('rifle'), weapons.rifle.mag * 5)
})

test('Arbalète · tir discret, carreau lent, un seul coup puis rechargement', () => {
  const g = createGame({ weapon: 'sirocco', seed: 12 })
  g.actors = []
  run(g, { fire: true })
  assert.equal(g.player.ammo, 0)
  const shot = g.events.find((e) => e.type === 'shot')
  assert.equal(shot.quiet, tuned('sirocco').radius)
  assert.ok(tuned('sirocco').radius < tuned('rifle').radius / 4)
  assert.equal(tuned('sirocco').flash, 0)
  assert.ok(speedOf(tuned('sirocco')) < speedOf(tuned('silex')) / 3)
  run(g, {}, 90)
  run(g, { reload: true })
  run(g, {}, Math.ceil(tuned('sirocco').reload * 60) + 2)
  assert.equal(g.player.ammo, 1)
  assert.equal(g.player.reserve, allotment('sirocco') - 2)
})

test('Double canon et levier · un relâchement par coup, gerbe de plombs et réserve en vrac', () => {
  for (const id of ['bartavelle', 'camargue', 'gardian']) {
    const g = createGame({ weapon: id, seed: 5 })
    g.actors = []
    const full = g.player.ammo
    run(g, { fire: true }, 90)
    assert.equal(g.player.ammo, full - 1, id)
    run(g, {}, 2)
    run(g, { fire: true })
    assert.equal(g.player.ammo, full - 2, id)
    assert.deepEqual(sleeves(g.player, tuned(id)), [], id)
  }
  assert.ok(tuned('bartavelle').pellets >= 9 && isLoose(tuned('bartavelle')))
})

test('Râtelier · pas d’incident de culasse sur barillet, bascule et corde', () => {
  for (const [id, jams] of [
    ['gardian', false],
    ['sanglier', false],
    ['libeccio', false],
    ['camargue', true],
  ]) {
    const g = createGame({ weapon: id, seed: 3 })
    g.phase = 'ground'
    for (let i = 0; i < 120; i++) shotWear(g, g.player, tuned(id))
    assert.equal(!!g.player.stoppage, jams, id)
  }
})

test('Râtelier · accessoires sans objet refusés, même par un ancien code court', () => {
  for (const id of added) assert.ok(!compatible(id, 7, 1), id)
  assert.ok(!compatible('sirocco', 1, 1) && !compatible('bartavelle', 2, 1))
  assert.ok(!compatible('garrigue', 3, 1) && compatible('bartavelle', 3, 1))
  assert.ok(compatible('camargue', 0, 1) && compatible('sirocco', 0, 3))
  assert.deepEqual(readMods({ sirocco: '01000', camargue: '01000' }), { camargue: '01000' })
})

test('Mécanismes · barillet sorti, levier tenu par la main, canons basculés, corde détendue', () => {
  const at = (gun, name) => gun.getObjectByName(name)
  const revolver = createWeapon('gardian')
  revolver.userData.animate({ time: 1, ammo: 0 })
  revolver.userData.animate({ time: 2, ammo: 0, reload: 0.45 })
  const drum = at(revolver, 'magazine')
  assert.ok(drum.visible)
  const center = drum.localToWorld(new Vector3(0, -0.011, 0))
  revolver.worldToLocal(center)
  assert.ok(center.x < -0.025)
  revolver.userData.animate({ time: 3, ammo: 6 })
  assert.ok(Math.abs(drum.position.x) < 1e-6)
  const lever = createWeapon('camargue')
  lever.userData.animate({ time: 1, ammo: 5 })
  lever.userData.animate({ time: 1.01, recoil: 1, ammo: 4 })
  lever.userData.animate({ time: 1.25, ammo: 4 })
  assert.ok(at(lever, 'pump').quaternion.x > 0.3)
  assert.ok(at(lever, 'pump').quaternion.angleTo(at(lever, 'firing-hand').quaternion) < 1e-6)
  lever.userData.animate({ time: 3, ammo: 4 })
  assert.ok(Math.abs(at(lever, 'firing-hand').quaternion.x) < 1e-6)
  const twin = createWeapon('bartavelle')
  twin.userData.animate({ time: 1, ammo: 0, reload: 0.5 })
  assert.ok(Math.abs(at(twin, 'pump').quaternion.x) > 0.25)
  const bow = createWeapon('sirocco')
  bow.userData.animate({ time: 1, ammo: 0 })
  assert.ok(at(bow, 'slack-cord').visible && !at(bow, 'bolt').visible && !at(bow, 'pump').visible)
  bow.userData.animate({ time: 2, ammo: 1 })
  assert.ok(!at(bow, 'slack-cord').visible && at(bow, 'bolt').visible && at(bow, 'pump').visible)
  for (const gun of [revolver, lever, twin, bow]) gun.userData.dispose()
})

test('Équipement · radio et sangles restent plaquées au torse, bras en garde ou non', async () => {
  const { Figure } = await import('../src/models-human.mjs')
  const proto = Figure.prototype.depth
  const seen = []
  Figure.prototype.depth = function (...args) {
    const z = proto.apply(this, args)
    seen.push([args[0], args[1], z])
    return z
  }
  try {
    const { rig } = await import('../src/models-body.mjs')
    for (let i = 0; i < 4; i++) rig('rival', i, false, true)
  } finally {
    Figure.prototype.depth = proto
  }
  assert.ok(seen.length >= 4 * 8)
  for (const [x, y, z] of seen) assert.ok(z < -0.05 && z > -0.24, [x, y, z].join())
})
