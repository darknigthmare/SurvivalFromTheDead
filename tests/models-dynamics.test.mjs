import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { createActor, createWeapon } from '../src/models.mjs'
import { createRagdoll } from '../src/models-ragdoll.mjs'
import { contactHeight } from '../src/models-motion.mjs'
import { parkour } from '../src/parkour.mjs'

function rig(kind = 'walker') {
  const actor = createActor(kind, 2)
  actor.userData.animate({ time: 2 })
  const mesh = actor.children.find((c) => c.isLOD).getObjectForDistance(1)
  const bones = Object.fromEntries(mesh.skeleton.bones.map((b) => [b.name, b]))
  return { actor, mesh, bones }
}
function fall(x, world) {
  const r = rig()
  const impact = { x, z: 0, region: 'head' }
  return { ...r, ...{ body: createRagdoll(r.mesh, r.bones, r.actor, { impact, world }) } }
}

test('la chute transmet une impulsion localisée et respecte la longueur des segments au contact', () => {
  for (const direction of [-1, 1]) {
    const { body, mesh } = fall(direction)
    const { crown, hips } = body.nodes
    const initial = hips.at.y
    assert.equal(Object.keys(body.nodes).length, 19)
    body.pose(0.16)
    assert.ok(hips.at.y < initial - 0.1)
    assert.ok(direction * crown.at.x > direction * hips.at.x + 0.21)
    for (let i = 17; i <= 100; i++) {
      body.pose(i / 100)
      for (const { a, b, min, max } of body.links) {
        assert.ok(a.distanceTo(b) >= min - 0.013)
        assert.ok(a.distanceTo(b) <= max + 0.013)
      }
      for (const p of Object.values(body.nodes)) assert.ok(p.at.y >= p.radius - 1e-6)
      assert.ok(Math.abs(contactHeight(mesh) - 0.001) < 0.00001)
    }
    assert.ok(body.settled)
    assert.ok(crown.at.y < 0.2)
  }
})

test('le pas fixe produit le même atterrissage si plusieurs poses réseau sont omises', () => {
  const a = fall(-1).body,
    b = fall(-1).body
  for (let i = 1; i <= 180; i++) a.pose(i / 180)
  for (const t of [0.09, 0.61, 1, 1]) b.pose(t)
  assert.equal(a.tick, 84)
  assert.equal(a.tick, b.tick)
  for (const key in a.nodes) assert.deepEqual(a.nodes[key].at, b.nodes[key].at)
})

test('un mur latéral interrompt la chute de chaque masse avant le plan de contact', () => {
  const obstacle = { x: 0.825, z: 0, w: 0.25, d: 4, h: 3, hp: 1 }
  const { body, actor } = fall(1, { phase: 'ground', destructibles: [obstacle] })
  let contact = false
  for (let i = 1; i <= 84; i++) {
    body.pose(i / 84)
    for (const n of Object.values(body.nodes)) {
      const x = n.at.x * actor.scale.x + n.radius * actor.scale.y
      assert.ok(x < 0.70001)
      contact ||= x > 0.699
    }
  }
  assert.ok(contact)
})

test('les mains du joueur atteignent le rebord et libèrent leur prise avant le retour de l’arme', () => {
  const { actor, bones } = rig('player')
  const p = { x: -38, z: -66.2, y: 0, yaw: 0, stamina: 100 }
  const g = { phase: 'ground', player: p }
  let grips = 0
  for (let i = 0; i < 80; i++) {
    parkour(g, { jump: i === 0 }, 1 / 60)
    actor.position.set(p.x, p.y, p.z)
    actor.userData.animate({ ...p, time: i / 60 })
    actor.updateMatrixWorld(true)
    if (p.parkour.t > 0.23 && p.parkour.t < 0.33) {
      for (const s of [-1, 1]) {
        const v = bones['hand' + s].getWorldPosition(new Vector3())
        const lip = p.parkour.lip
        assert.ok(v.distanceTo(new Vector3(lip.x + s * 0.205, 2.6, lip.z)) < 0.099, JSON.stringify(v))
        grips++
      }
      assert.ok(bones.receiver.scale.x < 0.001)
    }
  }
  assert.ok(grips >= 10)
  assert.equal(bones.receiver.scale.x, 1)
})

test('la localisation des coups change la réponse du visage, des bras et des jambes', () => {
  const { actor, bones } = rig()
  function pose(region) {
    actor.userData.animate({
      time: 2,
      hit: 0.83,
      impact: { side: 1, region },
      trauma: region === 'leg' ? { fracture: 10 } : null,
    })
    return [bones.head.rotation.z, bones.arm1.rotation.z, bones.hips.position.y]
  }
  const normal = pose('torso')
  assert.ok(Math.abs(pose('head')[0] - normal[0]) > 0.13)
  assert.ok(Math.abs(pose('arm')[1] - normal[1]) > 0.13)
  assert.ok(pose('leg')[2] < normal[2] - 0.01)
  actor.userData.animate({ time: 2, scream: 1 })
  const eye = bones.lid1.scale.y
  actor.userData.animate({ time: 2, hit: 1 })
  assert.ok(bones.lid1.scale.y > eye + 0.28)
})

test('le franchissement abaisse la vue FPS, la blessure du bras préserve le centrage en visée', () => {
  for (const id of ['rifle', 'smg', 'shotgun']) {
    const gun = createWeapon(id)
    gun.userData.animate({ time: 2 })
    const y = gun.position.y
    gun.userData.animate({ time: 2, parkour: { busy: true, kind: 'climb', t: 0.32 } })
    assert.ok(gun.position.y < y - 0.13)
    gun.userData.animate({ time: 2, aim: 1 })
    const q = gun.quaternion.clone()
    const p = gun.position.clone()
    gun.userData.animate({ time: 2, aim: 1, trauma: { arm: 12 } })
    assert.ok(gun.quaternion.equals(q) && gun.position.equals(p))
  }
})

test('la remise en jeu rétablit les axes après une chute latérale', () => {
  for (const kind of ['player', 'walker']) {
    const { actor, bones } = rig(kind)
    const expected = Object.fromEntries(Object.entries(bones).map(([k, b]) => [k, b.quaternion.clone()]))
    actor.userData.animate({ time: 3, dead: 1, impact: { x: 1, z: 0, region: 'arm' } })
    actor.userData.animate({ time: 2 })
    for (const [k, b] of Object.entries(bones)) {
      assert.ok(b.quaternion.angleTo(expected[k]) < 0.000001, kind + ' ' + k)
    }
  }
})
