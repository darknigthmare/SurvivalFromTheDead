import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame, step } from '../src/simulation.mjs'
import { furnished } from '../src/indoors.mjs'
import { footprints, looseView, solidScenes, skirt, take, focusedLoose } from '../src/loose.mjs'
import { sceneIds, skins } from '../src/loose-catalog.mjs'
import { blades } from '../src/blade-catalog.mjs'
import { rooms, nySpace } from '../src/manhattan-layout.mjs'
import { earthSpace } from '../src/earth-space.mjs'
import { vaultSpace } from '../src/bunker.mjs'
import { rise, sites } from '../src/heights-layout.mjs'
import { lineOfSight } from '../src/heights-space.mjs'
import { alpineSpace } from '../src/alps.mjs'
import { objectives } from '../src/landmarks.mjs'
import { move } from '../src/sim-space.mjs'

const base = (seed = 5) => {
  const g = createGame({ seed })
  g.phase = 'ground'
  Object.assign(g.player, { hp: 100, y: 0 })
  g.actors = []
  return g
}
const inside = {
  heights(g) {
    g.phase = 'heights'
    g.heights = { local: false, damage: {}, sight: (a, b, h, k, r) => lineOfSight(a, b, h, k, r, {}) }
  },
  metro(g) {
    g.phase = 'metro'
    g.metro = { aboard: false }
  },
  bunker(g) {
    g.phase = 'bunker'
    g.baseSpace = vaultSpace({})
  },
  ...Object.fromEntries(
    Object.keys(rooms).map((room) => [room, (g) => {
      g.phase = 'earth'
      g.earth = { id: 'nyc', posts: {} }
      g.manhattan = { room }
      g.baseSpace = nySpace(room)
    }]),
  ),
  magasins(g) {
    g.phase = 'earth'
    g.earth = { id: 'nyc', posts: {} }
    g.baseSpace = earthSpace('nyc')
  },
}
const open = (kind, seed) => {
  const g = base(seed)
  inside[kind](g)
  return g
}
const pool = (token) => token[0] === '*' || Object.hasOwn(skins, token) || Object.hasOwn(blades, token)

test('Intérieurs · chaque lieu meublé a des places atteignables, sur un meuble ou à son pied', () => {
  for (const kind of Object.keys(inside)) {
    const g = open(kind),
      spots = furnished(g)
    assert.ok(spots.length >= 8, kind + ' ' + spots.length)
    assert.equal(new Set(spots.map((s) => s.key)).size, spots.length, kind)
    for (const s of spots) {
      assert.ok([s.x, s.y, s.z, s.yaw, s.hand.x, s.hand.z].every(Number.isFinite), kind + s.key)
      assert.ok(s.pool.every(pool), kind + s.pool)
      const reach = Math.hypot(s.stand.x - s.x, s.stand.z - s.z)
      assert.ok(reach < 1.1, kind + s.key + ' ' + reach)
    }
  }
})

test('Intérieurs · tout ce qui est posé se prend vraiment, une seule fois', () => {
  for (const kind of Object.keys(inside)) {
    // Huit parties fixes : un petit lieu peut n'avoir que deux objets dans l'une.
    const games = [1, 2, 3, 4, 5, 6, 7, 8]
    let items = 0
    for (const g of games.map((seed) => open(kind, seed * 7919))) for (const s of furnished(g)) {
      const floor = kind === 'heights' ? Math.floor((s.y + 0.01) / rise) : 0
      Object.assign(g.player, { ...s.stand, y: floor * rise, floor, yaw: Math.atan2(s.stand.x - s.x, s.stand.z - s.z) })
      const o = looseView(g).items.find((v) => v.key === s.key)
      if (!o) continue
      items++
      const near = focusedLoose(g)
      assert.ok(near, kind + ' ' + s.key + ' hors de portée')
      if (near.key !== s.key || o.t !== 'skin' || skins[o.id].key !== 'bandage') continue
      assert.ok(take(g, g.player, near))
      assert.ok(!looseView(g).items.some((v) => v.key === s.key))
    }
    assert.ok(items >= 3 * games.length, kind + ' ' + items)
  }
})

test('Intérieurs · un étage ne montre ni ne donne les objets d’un autre', () => {
  const g = open('heights')
  const spots = furnished(g)
  assert.ok(new Set(spots.map((s) => Math.floor((s.y + 0.01) / rise))).size >= 4)
  Object.assign(g.player, { x: sites[0].x - 7, z: sites[0].z + 5, y: rise, floor: 1 })
  const view = looseView(g)
  assert.equal(view.scenes.length, 0)
  for (const o of view.items) assert.ok(Math.abs(o.y - rise) < 2.6)
})

test('Scènes solides · le survivant s’arrête, glisse et n’est jamais enfermé', () => {
  assert.deepEqual(Object.keys(footprints).sort(), [...sceneIds].sort())
  const g = base()
  const p = g.player
  const seen = new Map()
  for (let x = -100; x <= 100; x += 25)
    for (let z = -100; z <= 100; z += 25) {
      Object.assign(p, { x, z })
      for (const s of looseView(g).scenes) seen.set(s.key, s)
    }
  let blocked = 0
  for (const s of seen.values()) {
    const c = Math.cos(s.yaw),
      n = Math.sin(s.yaw),
      [l, r, f] = footprints[s.scene]
    const mid = (l + r) / 2
    Object.assign(p, { x: s.x + mid * c + 1.3 * n, z: s.z - mid * n + 1.3 * c, y: 0, yaw: s.yaw, stamina: 100 })
    const start = { x: p.x, z: p.z }
    for (let i = 0; i < 40; i++) {
      g.actors = []
      step(g, { forward: 1 }, 0.03)
    }
    const v = (p.x - s.x) * n + (p.z - s.z) * c
    assert.ok(v > f + 0.2, s.scene + ' traversé ' + v)
    if (Math.hypot(p.x - start.x, p.z - start.z) < 1) blocked++
    // Repartir en arrière reste toujours possible.
    const at = { x: p.x, z: p.z }
    for (let i = 0; i < 15; i++) step(g, { forward: -1 }, 0.03)
    assert.ok(Math.hypot(p.x - at.x, p.z - at.z) > 0.25, s.scene + ' enfermé')
  }
  assert.ok(seen.size > 20 && blocked > seen.size / 2)
})

test('Scènes solides · un infecté qui longe le mur contourne par l’avant', () => {
  const g = base()
  let tried = 0
  for (let x = -100; x <= 100; x += 20) {
    Object.assign(g.player, { x, z: 0 })
    for (const s of solidScenes(g, g.player, 14)) {
      const c = Math.cos(s.yaw),
        n = Math.sin(s.yaw)
      const a = { x: s.x - 1.9 * c + 0.15 * n, z: s.z + 1.9 * n + 0.15 * c, y: 0, radius: 0.35 }
      const from = (a.x - s.x) * c - (a.z - s.z) * n
      const free = { ...a }
      for (let i = 0; i < 160; i++) {
        move(free, 0.03 * c, -0.03 * n, false, g)
        move(a, 0.03 * c, -0.03 * n, false, g)
        skirt(g, a, [s], 0.033)
      }
      const along = (b) => (b.x - s.x) * c - (b.z - s.z) * n
      if (along(free) < 1.6) continue // un mur l’arrêtait déjà
      tried++
      assert.ok(along(a) > from + 3, s.scene + ' bloque un infecté à ' + along(a))
    }
  }
  assert.ok(tried > 3)
})

test('Scènes solides · aucune ne se pose devant un objectif ou une sortie', () => {
  for (const [kind, start] of Object.entries({ ...inside, alpes: (g) => { g.phase = 'alps'; g.alps = {}; g.baseSpace = alpineSpace() }, port: () => {} })) {
    const g = base(12)
    start(g)
    const marks = objectives(g)
    assert.ok(marks.length || kind === 'magasins', kind)
    for (const m of marks) {
      Object.assign(g.player, { x: m.x, z: m.z })
      for (const s of looseView(g).scenes) assert.ok(Math.hypot(s.x - m.x, s.z - m.z) >= 4, kind + ' ' + s.scene + ' gêne ' + m.name)
    }
  }
})
