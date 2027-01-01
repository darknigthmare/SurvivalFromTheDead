import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Bone, Group, Vector3 } from 'three'
import { snowTracks, powderAt, snowfallFloor, nearbyRoofs } from '../src/alps-tracks.mjs'
import { squall } from '../src/alps-land.mjs'
import { randomSource } from '../src/world-art.mjs'
import { shelters, chalets, heli, cable, bridges, fires, grade } from '../src/alps-layout.mjs'
import { createActor } from '../src/models-actors.mjs'

test('Aiguille Blanche · neige exposée, pente des toits, héliport, foyers et passerelles', () => {
  for (const site of [...shelters, ...chalets, cable, heli, ...fires])
    assert.equal(powderAt(site.x, site.z), false)
  for (const x of bridges) {
    assert.equal(powderAt(x, 10), false)
    assert.equal(snowfallFloor(x, 10), grade(10))
  }
  assert.ok(snowfallFloor(21, 5) < -17)
  assert.ok(powderAt(1, 70))
  assert.ok(powderAt(-3, -71))
  assert.ok(!powderAt(0, 104.1))
  for (const { x, z } of shelters) {
    const local = nearbyRoofs(x, z + 13, [])
    const y = grade(z)
    assert.ok(snowfallFloor(x, z, local) > y + 8)
    assert.ok(snowfallFloor(x, z, local) > snowfallFloor(x + 8, z, local))
    assert.ok(snowfallFloor(x, z + 8.7, local) > y)
    assert.equal(snowfallFloor(x, z + 9.1, local), y)
  }
})

test('Les flocons restent dehors et visibles depuis chaque abri, même au seuil', () => {
  const old = globalThis.document
  globalThis.document = {
    createElement: () => ({
      getContext: () => ({ fillRect() {}, createRadialGradient: () => ({ addColorStop() {} }) }),
    }),
  }
  try {
    for (const eco of [true, false]) {
      const root = new Group()
      const snow = squall(root, randomSource(41), eco)
      const points = root.children[0]
      const {
        drawRange,
        attributes: { position },
      } = points.geometry
      const v = new Vector3()
      for (const { x, z } of [...shelters, cable])
        for (const offset of [0, 8.1]) {
          snow({ x, y: grade(z), z: z + offset }, 1, 32)
          let outdoor = 0
          for (let i = 0; i < drawRange.count; i++) {
            v.fromBufferAttribute(position, i).add(points.position)
            assert.ok(v.y > snowfallFloor(v.x, v.z))
            if (Math.abs(v.x - x) > 10.2 || Math.abs(v.z - z) > 9.1) outdoor++
          }
          assert.ok(outdoor > 80)
        }
    }
  } finally {
    if (old === undefined) delete globalThis.document
    else globalThis.document = old
  }
})

function scene(economy = true) {
  const parent = new Group(),
    tracks = snowTracks(parent, economy)
  const g = { phase: 'alps', time: 0, alps: { storm: 0 } }
  tracks(g)
  return { g, tracks, mesh: parent.children[0], geo: parent.children[0].geometry }
}

test('Semelles · le talon du joueur, de Noor et des infectés se pose au bon endroit, sans répétition', () => {
  const q = new Vector3()
  for (const kind of ['player', 'passenger', 'walker']) {
    const { g, tracks, geo } = scene()
    const actor = createActor(kind, 0)
    const { position, uv, color } = geo.attributes
    const side = []
    const footfall = (ankle, s, human) => {
      const i = side.length * 4
      tracks.footfall(ankle, s, human)
      assert.equal(geo.drawRange.count, 6 * (side.length + 1))
      q.set(0, -0.114, -0.0675).applyMatrix4(ankle.matrixWorld)
      assert.ok(Math.abs((position.getX(i) + position.getX(i + 3)) / 2 - q.x) < 0.00001)
      assert.ok(Math.abs((position.getZ(i) + position.getZ(i + 3)) / 2 - q.z) < 0.00001)
      assert.ok(Math.abs(position.getY(i) - grade(q.z)) < 0.006)
      assert.equal(uv.getX(i), s === 1 ? 0 : 1)
      assert.equal(color.getX(i) === 1, kind !== 'walker')
      side.push(s)
    }
    for (let i = 0; i < 110; i++) {
      g.time = i / 60
      tracks(g)
      actor.position.set(1, 0, 70 - g.time * 2)
      actor.userData.animate({ time: g.time, world: g, speed: 2, footfall })
    }
    assert.ok(side.length >= 6)
    assert.ok(side.every((s, i) => i === 0 || s === -side[i - 1]))
    const n = side.length
    for (let i = 110; i < 190; i++) {
      g.time = i / 60
      tracks(g)
      actor.position.set(1, 0, 70 - g.time * 2)
      actor.userData.animate({
        time: g.time,
        world: g,
        speed: 2,
        footfall,
        ...(kind === 'player' ? { jumpHeight: 1 } : kind === 'walker' ? { crawl: 1 } : { dead: 1, hp: 0 }),
      })
    }
    assert.equal(side.length, n)
  }
})

test('Recouvrement cumulatif, pause, saturation de la réserve, reprise et fin de partie', () => {
  for (const [eco, limit] of [
    [true, 128],
    [false, 384],
  ]) {
    const { g, tracks, mesh, geo } = scene(eco)
    const ankle = new Bone(),
      color = geo.attributes.color
    ankle.position.set(1, 0.117, 70)
    for (let i = 0; i < 500; i++) tracks.footfall(ankle, 1, true)
    assert.equal(geo.drawRange.count, 6 * limit)
    g.time = 36
    tracks(g)
    assert.equal(color.getW(0), 0.5)
    tracks(g)
    assert.equal(color.getW(0), 0.5)
    g.alps.storm = 1
    g.time = 41
    tracks(g)
    assert.ok(color.getW(0) < 0.03)
    tracks.footfall(ankle, 1, true)
    g.time = 42
    tracks(g)
    assert.equal(color.getW(0), 0)
    assert.equal(mesh.visible, true)
    g.time = 54
    tracks(g)
    assert.equal(mesh.visible, false)
    assert.equal(geo.drawRange.count, 0)
    tracks.footfall(ankle, 1, true)
    g.time = 0
    tracks(g)
    assert.equal(mesh.visible, false)
    ankle.position.set(38, 0.117, 42)
    tracks.footfall(ankle, 1, true)
    assert.equal(mesh.visible, false)
    ankle.position.set(1, 0.117, 70)
    tracks.footfall(ankle, 1, true)
    tracks({ ...g, phase: 'drop' })
    tracks.footfall(ankle, 1, true)
    assert.equal(mesh.visible, false)
  }
})
