import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Box3, Vector3 } from 'three'
import { districts, exits, bounds, obstacles, shore } from '../src/world-layout.mjs'
import { clear, move, street } from '../src/sim-space.mjs'

test('les quatre intérieurs traversables ont chacun quatre issues et deux axes de repli', () => {
  assert.equal(districts.length, 4)
  for (const d of districts) {
    const { x, z, w, d: depth } = d
    const here = { x, z }
    assert.deepEqual(street(x, z), here)
    for (const s of [-1, 1]) {
      const side = { x: x + s * (w / 2 + 2), z }
      const end = { x, z: z + s * (depth / 2 + 2) }
      for (const q of [side, end]) {
        assert.deepEqual(street(q.x, q.z), q, d.name)
        assert(clear(here, q, 0, 0, 0.54), d.name)
        assert(clear(q, here, 1.58, 1.58, 0.34), d.name)
      }
    }
    const parts = obstacles.filter((o) => o.kind === 'interior' && o.style === d.id)
    assert.equal(parts.length, d.parts.length)
    for (const obj of parts) {
      assert(obj.w > 0 && obj.d > 0 && obj.h > 0)
      assert(Math.abs(obj.x - x) + obj.w / 2 <= w / 2 + 0.001)
      assert(Math.abs(obj.z - z) + obj.d / 2 <= depth / 2 + 0.001)
    }
  }
})

test('la rocade rejoint les nouvelles façades avec une marge de 1,3 m par côté', () => {
  const trail = [
    [0, 0],
    [1, 8],
    [1, 17],
    [-2, 27],
    [-2, 43],
    [-5, 56],
    [-5, 76],
    [0, 78],
    [-79, 78],
    [-79, -68],
    [-79, 78],
    [79, 78],
    [79, -68],
  ]
  for (let i = 1; i < trail.length; i++) {
    const [x, z] = trail[i - 1],
      [u, v] = trail[i]
    assert(clear({ x, z }, { x: u, z: v }, 0, 0, 1.3), String(trail[i]))
  }
  for (const d of districts) {
    const streetPoint = d.turn ? { x: 79 * d.turn, z: d.z } : { x: d.x, z: 78 }
    assert(clear(streetPoint, d, 0, 0, 1.3), d.name)
  }
})

test('le nouveau périmètre s’arrête au quai, sans bloquer la passerelle ou le regard', () => {
  const boat = exits.find((e) => e.kind === 'boat')
  assert.equal(bounds, 110)
  assert.deepEqual(street(boat.x, boat.z), { x: 0, z: -76 })
  const p = { x: 0, z: shore + 1, radius: 0.34 }
  for (let i = 0; i < 30; i++) move(p, 0, -0.08, false)
  assert(Math.abs(p.z - (shore + 0.34)) < 1e-5)
  assert(clear(boat, { x: 0, z: shore - 8 }, 1.6, 0.6))
})

test('la machine de radiologie tient sur le socle prévu, avec ses couleurs PBR', async () => {
  const bytes = await readFile(new URL('../src/art/scanner.glb', import.meta.url))
  const { scene } = await new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    '',
  )
  const bounds = new Box3().setFromObject(scene)
  const size = bounds.getSize(new Vector3())
  const scanner = districts.find((d) => d.id === 'hospital').parts.find((p) => p.type === 'scanner')
  assert(size.x <= scanner.a && size.y <= scanner.h && size.z <= scanner.b)
  assert(size.x > 2.5 && size.y > 2 && size.z > 2 && Math.abs(bounds.min.y) < 0.005)
  scene.traverse((o) => {
    if (o.isMesh) {
      assert(o.material.isMeshStandardMaterial)
      assert(o.geometry.getAttribute('color'))
    }
  })
})
