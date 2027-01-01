import test from 'node:test'
import assert from 'node:assert/strict'
import { ShaderLib, NoColorSpace } from 'three'
import { largePacket } from '../scripts/large-packet.mjs'
import { createTeam, dispatchFerry, snapshot } from '../src/team.mjs'
import { applyFrame } from '../src/online.mjs'
import { unpackFormation } from '../src/team-patch.mjs'
import { spawn, wound } from '../src/sim-actors.mjs'
import { maxScars } from '../src/combat-armor.mjs'
import { createActor } from '../src/models-actors.mjs'
import { bakeChannels } from '../src/surface-channels.mjs'
import { fibreNormals, finishes } from '../src/models-finish.mjs'
import { swellGrid } from '../src/marine-layer.mjs'

test('La marque reste attachée au panneau dans les deux sens et après reconnexion', () => {
  const g = createTeam(Array(16).fill('rifle'), 17, 'cargo', true)
  dispatchFerry(g)
  const wing = g.wings[0]
  const p = g.squad[0]
  const body = spawn(wing, 'armored', { x: p.x, z: p.z - 1.6 })
  const hp = body.hp
  const server = { version: 2 },
    history = {},
    client = {}
  const receive = (fresh = false) => {
    const packet = JSON.parse(largePacket(snapshot(g, 0), new Map(), fresh ? { version: 2 } : server))
    const local = fresh ? {} : client
    applyFrame(local, unpackFormation(packet.state, fresh ? {} : history))
    return local.actors.find((a) => a.id === body.id)
  }
  const fire = (x, h) => wound(wing, p, body, 150, h > 1.5, { x: body.x + x, y: body.y + h, z: body.z })
  body.yaw = Math.PI
  fire(0.05, 1.3)
  assert.deepEqual(receive().scars, [[-1, -44, 1290]])
  body.yaw = 0
  fire(0.05, 1.3)
  fire(0, 1.76)
  assert.deepEqual(receive().scars, [
    [-1, -44, 1290],
    [1, 44, 1290],
    [2, 3142, 1750],
  ])
  assert.deepEqual(receive(true).scars, body.scars)
  const first = body.scars
  for (let i = 0; i < 50; i++) fire(0.002 * i, 1.28)
  assert.equal(first.length, 3)
  assert.equal(body.scars.length, maxScars)
  assert.deepEqual(receive().scars, body.scars)
  assert.equal(body.hp, hp)
  assert.equal(body.impact, undefined)
  assert.equal(body.hit, 0)
})

test('Un uniforme par rig, sans décalque restant après changement de cible', () => {
  for (const kind of ['armored', 'brute']) {
    const actor = createActor(kind)
    const mat = actor.children[0].children[0].material
    const shader = { ...ShaderLib.standard, uniforms: {} }
    mat.onBeforeCompile(shader)
    const count = shader.uniforms.scarCount
    actor.userData.animate({
      scars: [
        [-1, 42, 1280],
        [2, 322, 1750],
      ],
    })
    assert.equal(count.value, 2)
    assert.equal(shader.uniforms.scars.value[0], -1)
    actor.userData.animate({ time: 0.01, dead: 0.01 })
    assert.equal(count.value, 0)
    actor.userData.dispose()
  }
})

test('Les normales unitaires et l’occlusion restent dans leur propre tuile', () => {
  const h = new Uint8Array(16 * 8 * 4)
  for (let i = 0; i < 128; i++) h.set([i % 16 < 8 ? 100 : 255, 83, 121, 255], i * 4)
  h[(4 * 16 + 3) * 4] = 15
  const { normal, orm } = bakeChannels(h, 16, 8, 8)
  const j = (4 * 16 + 7) * 4
  assert.deepEqual([...normal.image.data.slice(j, j + 4)], [128, 128, 255, 255])
  assert.deepEqual([...orm.image.data.slice(j, j + 4)], [255, 83, 121, 100])
  assert.ok(orm.image.data[(4 * 16 + 3) * 4] < 200)
  assert.equal(fibreNormals.colorSpace, NoColorSpace)
  assert.equal(finishes.colorSpace, NoColorSpace)
  const data = fibreNormals.image.data
  for (let i = 0; i < data.length; i += 4 * 199) {
    const len = Math.hypot(data[i] - 127.5, data[i + 1] - 127.5, data[i + 2] - 127.5)
    assert.ok(Math.abs(len - 127.5) < 0.88)
  }
})

test('La grille maritime couvre les deux quais sans inversion ni couture', () => {
  const grid = swellGrid(),
    p = grid.attributes.position
  assert.ok(grid.boundingBox.min.x < -500 && grid.boundingBox.max.x > 500)
  const width = grid.parameters.widthSegments + 1
  for (let i = 0; i < p.count; i++) {
    if (i % width) assert.ok(p.getX(i) > p.getX(i - 1))
    if (i >= width) assert.ok(p.getY(i) < p.getY(i - width))
  }
  assert.ok(grid.index.count / 3 < 36000)
  grid.dispose()
})
