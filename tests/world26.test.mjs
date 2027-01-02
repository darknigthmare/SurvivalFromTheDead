import { loftMap } from '../src/earth-lofts.mjs'
import { floorAt } from '../src/loft-plan.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { earthSpace } from '../src/earth-space.mjs'
import { earthPosts } from '../src/earth.mjs'
import { streetPlan } from '../src/earth-light-plan.mjs'
import { dress, regions } from '../src/street-fleet.mjs'
import { programs, furnish, signOf, tongues } from '../src/earth-program.mjs'
import { furnishCorridor } from '../scripts/earth-rooms.mjs'
import { drawn } from '../src/earth-rooms-art.mjs'
import { furnished } from '../src/indoors.mjs'
import { footprints, looseView, sceneRay } from '../src/loose.mjs'
import { createGame, deploy, land, step, traceShot } from '../src/simulation.mjs'
import { fieldHooks } from '../src/vehicles.mjs'
import { rides, packRides, restoreRides } from '../src/earth-rides.mjs'
import { saveTrail, resumeTrails } from '../src/earth-save.mjs'
import { parisSpace } from '../src/paris.mjs'
import { alpineSpace } from '../src/alps.mjs'
import { wardSpace } from '../src/tokyo-space.mjs'
import { weapons } from '../src/armory.mjs'
import { clear, distance } from '../src/sim-space.mjs'

const cities = ['nyc', 'monaco', 'utrecht', 'berlin']
const rooms = (id) => earthSpace(id).shops.filter((s) => s.drawn)
const play = (sector, hooks = true) => {
  const g = createGame({ mode: 'earth', sector, seed: 26, ...(hooks ? { hooks: fieldHooks({}) } : {}) })
  deploy(g)
  land(g)
  return g
}
// Marche de proche en proche sur une grille de 25 cm.
function reaches(map, from, to, limit = 16) {
  const q = 0.25, seen = new Set(), key = (i, j) => i * 4096 + j
  const queue = [[0, 0]]
  seen.add(key(0, 0))
  for (let n = 0; n < queue.length; n++) {
    const [i, j] = queue[n], x = from.x + i * q, z = from.z + j * q
    if (Math.hypot(x - to.x, z - to.z) < 0.5) return true
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const u = i + a, v = j + b
      if (Math.hypot(u, v) * q > limit || seen.has(key(u, v)) || map.solid(from.x + u * q, from.z + v * q, 0.32)) continue
      seen.add(key(u, v))
      queue.push([u, v])
    }
  }
  return false
}

test('Terre · chaque ville a des pièces ouvertes, toutes accessibles depuis la rue', () => {
  const least = { nyc: 12, monaco: 30, utrecht: 80, berlin: 2 }
  for (const id of cities) {
    const map = earthSpace(id), list = rooms(id)
    assert.ok(list.length >= least[id], id + ' ' + list.length)
    for (const r of list) {
      const out = r.local(0, -1.6), back = r.local(0, r.depth - 0.9)
      assert.ok(!map.solid(out.x, out.z, 0.34), id + ' seuil ' + r.program)
      assert.ok(reaches(map, out, back), id + ' fond ' + r.program + ' ' + r.i)
      // Le mur latéral et le plafond arrêtent un corps et une balle.
      for (const side of [-1, 1])
        assert.ok([0.1, 0.3, 0.5, 0.7].some((d) => {
          const wall = r.local(side * (r.width / 2 + d), r.depth / 2)
          return map.solid(wall.x, wall.z, 0.05)
        }), id + ' mur')
      if (r.crate) assert.ok(reaches(map, out, r.cache) || distance(r.cache, back) < 1.5, id + ' caisse')
    }
  }
})
test('Terre · une règle, deux calculs : le même plan à chaque chargement', () => {
  const world = JSON.parse(readFileSync(new URL('../src/art/earth.json', import.meta.url)))
  const stored = JSON.parse(readFileSync(new URL('../src/art/earth-west.json', import.meta.url)))
  const again = furnishCorridor(structuredClone(stored), world.cities.utrecht)
  for (const key of ['rooms', 'lots', 'mask']) assert.deepEqual(again[key], stored[key], key)
  for (const [id, p] of Object.entries(programs))
    for (const [W, D] of [[p.size[0], p.size[2]], [p.size[1], p.size[3]]]) {
      const plan = furnish(id, W, D, 1, 5)
      assert.deepEqual(plan, furnish(id, W, D, 1, 5))
      assert.ok(plan.length >= 3, id)
      for (const [u, d, w, z, , genre] of plan) {
        assert.ok(drawn.includes(genre), genre)
        assert.ok(Math.abs(u) + w / 2 <= W / 2 + 0.01 && d - z / 2 >= 0 && d + z / 2 <= D + 0.01, id + ' ' + genre)
        assert.ok(Math.abs(u) - w / 2 >= 1.05, id + ' allée ' + genre)
      }
    }
})
test('Terre · enseignes, devantures et véhicules suivent le lieu', () => {
  for (const id of cities)
    for (const r of rooms(id)) {
      const p = programs[r.program]
      assert.equal(signOf(r, id), p.signs[tongues[id]])
      assert.equal(r.kind, p.kind)
    }
  // Deux commerces voisins ne se répètent presque jamais.
  const list = rooms('monaco')
  const twins = list.filter((a) => list.some((b) => a !== b && a.program === b.program && distance(a, b) < 45))
  assert.ok(twins.length <= list.length * 0.25, twins.length + '/' + list.length)
  for (const [id, never] of [['nyc', /taxi-parisien|boite-lettres|poteau-incendie/], ['monaco', /taxi-jaune|hydrant|parcmetre|boite-postale-us/], ['berlin', /taxi-jaune|hydrant|boite-postale-us/]]) {
    const map = earthSpace(id)
    const goods = dress(map, streetPlan(map, map.city.roads, earthPosts(map)), regions[id], map.context, id, map.shops)
    for (const o of [...goods, ...map.parking.cars]) assert.doesNotMatch(o.prop ?? o.model, never, id)
    const gap = { horodateur: 54, hydrant: 44, cabine: 109 }
    for (const [prop, d] of Object.entries(gap)) {
      const all = goods.filter((o) => o.prop === prop)
      for (const [i, a] of all.entries()) for (const b of all.slice(i + 1)) assert.ok(distance(a, b) > d, prop)
    }
    // Aucun objet de devanture ne barre la porte.
    for (const r of map.shops) for (const o of goods) {
      const a = r.local(0, -0.5)
      assert.ok(distance(o, a) > 1.2, id + ' porte ' + (o.prop ?? o.model))
    }
  }
})
test('Terre · le butin des pièces est posé à portée et va avec l’usage', () => {
  for (const id of cities) {
    const g = play(id)
    const map = g.baseSpace
    const at = id === 'utrecht' ? rooms(id)[0] : g.player
    Object.assign(g.player, { x: at.x, z: at.z })
    const spots = furnished(g).filter((s) => map.shops[+s.key.match(/^s(\d+)/)?.[1]]?.drawn)
    assert.ok(spots.length >= 8, id + ' ' + spots.length)
    for (const s of spots) {
      const room = map.shops[+s.key.match(/^s(\d+)/)[1]]
      // Une clé « k » désigne un étage : il se juge sur son propre plan.
      const k = +(s.key.match(/k(\d)/)?.[1] ?? 0)
      const level = k ? loftMap(map, map.shops.indexOf(room) * 8 + 2 * k) : map
      const base = (room.y ?? 0) + floorAt(k)
      assert.ok(!level.solid(s.stand.x, s.stand.z, 0.34))
      assert.ok(distance(s.stand, s) < 1.7)
      assert.ok(s.y - base < 1.45 && s.y >= base)
      if (room.program === 'boulangerie') assert.ok(s.pool.includes('pain'))
      if (room.program === 'pharmacie') assert.ok(s.pool.includes('bandage'))
    }
  }
})
test('Paris, Tokyo et Alpes · butin sur étals, bancs et comptoirs', () => {
  const p = () => ({ x: 0, y: 0, z: 0, yaw: 0, hp: 100 })
  for (const [name, least, g] of [
    ['rue', 50, { phase: 'paris', paris: {}, baseSpace: parisSpace() }],
    ['galeries', 20, { phase: 'paris', paris: { below: true }, baseSpace: parisSpace(true) }],
    ['kiri', 300, { phase: 'tokyo', tokyo: { journey: { stage: 'district' }, ward: { route: 'R' } }, baseSpace: wardSpace('R') }],
    ['shio', 300, { phase: 'tokyo', tokyo: { journey: { stage: 'district' }, ward: { route: 'S' } }, baseSpace: wardSpace('S') }],
    ['alpes', 30, { phase: 'alps', alps: {}, baseSpace: alpineSpace() }],
  ]) {
    Object.assign(g, { player: p(), origin: 26 })
    const spots = furnished(g)
    assert.ok(spots.length >= least, name + ' ' + spots.length)
    const s = spots.find((s) => {
      Object.assign(g.player, s.stand, { y: name === 'alpes' ? s.y - 1.12 : 0 })
      return looseView(g).items.some((o) => o.key === s.key)
    })
    assert.ok(s, name)
  }
})
test('Balles · un étal arrête le tir bas, le tir haut passe au-dessus', () => {
  const g = play('nyc', false)
  g.actors.length = 0
  let low = 0, high = 0
  for (let n = 0; n < 160 && low < 4; n++) {
    Object.assign(g.player, g.baseSpace.street(-200 + (n % 16) * 26, -200 + Math.floor(n / 16) * 40), { y: 0 })
    for (const s of looseView(g).scenes) {
      const [, , f, h] = footprints[s.scene]
      if (h < 0.6) continue
      const from = { x: s.x + Math.sin(s.yaw) * (f + 0.7), z: s.z + Math.cos(s.yaw) * (f + 0.7) }
      if (g.baseSpace.solid(from.x, from.z, 0.3)) continue
      const yaw = Math.atan2(from.x - s.x, from.z - s.z)
      Object.assign(g.player, from, { yaw })
      const hit = sceneRay(g, g.player, 1.6, yaw, -1.25, 20)
      if (!hit || hit.scene !== s.scene) continue
      low++
      assert.ok(hit.impact.y > 0 && hit.impact.y <= h + 0.02)
      assert.equal(traceShot(g, yaw, Math.atan(-1.25), weapons.fa47 ?? Object.values(weapons)[0]).scene, s.scene)
      if (!sceneRay(g, g.player, 1.6, yaw, 0, 1.4)) high++
      break
    }
  }
  assert.ok(low >= 4 && high === low, low + '/' + high)
})
test('Terre · la moto et la fourgonnette roulent, freinent et se garent', () => {
  for (const id of cities) {
    const g = play(id), map = g.baseSpace, p = g.player
    assert.equal(g.vehicles.length, rides.length, id)
    g.actors.length = g.crates.length = 0
    for (const v of g.vehicles) {
      const ground = (o) => map.ground?.(o.x, o.z) ?? 0
      for (const q of g.earth.posts) assert.ok(distance(v, q) > 7)
      assert.ok(distance(v, p) < 62)
      Object.assign(p, { x: v.x - Math.cos(v.yaw) * (v.radius + 0.5), z: v.z + Math.sin(v.yaw) * (v.radius + 0.5) })
      p.y = ground(p)
      step(g, {}, 1 / 60)
      assert.match(g.prompt?.text ?? '', /Conduire/, id + ' ' + v.name)
      step(g, { use: true }, 1 / 60)
      assert.equal(g.vehicle, v)
      const start = { x: v.x, z: v.z }, fuel = v.fuel
      for (let i = 0; i < 100; i++) {
        step(g, { forward: 1, fire: false }, 1 / 60)
        assert.ok(!map.solid(v.x, v.z, v.radius * 0.9))
        assert.ok(Math.abs(p.y - ground(v)) < 1e-9)
      }
      assert.ok(distance(v, start) > 5, id + ' ' + v.name)
      assert.ok(v.fuel < fuel && v.v <= v.top)
      for (let i = 0; i < 120; i++) step(g, { jump: true }, 1 / 60)
      step(g, { use: true }, 1 / 60)
      assert.equal(g.vehicle, null)
      assert.ok(!map.solid(p.x, p.z, 0.32))
      assert.ok(Math.abs(p.y - ground(p)) < 1e-6)
    }
  }
})
test('Utrecht · les véhicules reprennent leur place, et un état falsifié est ignoré', () => {
  const box = new Map()
  const storage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v), removeItem: (k) => box.delete(k) }
  const g = play('utrecht')
  g.earth.trail.started = true
  const v = g.vehicles[1]
  v.fuel = 41
  v.wheels[2] = 30
  assert.ok(saveTrail(g, storage))
  assert.equal(g.earth.rides, undefined)
  const fresh = createGame({ mode: 'earth', sector: 'utrecht', seed: 1, hooks: fieldHooks({}) })
  assert.ok(resumeTrails(fresh, storage))
  const back = fresh.vehicles.find((o) => o.id === v.id)
  assert.deepEqual([back.x, back.z, back.fuel, back.wheels[2], back.model], [v.x, v.z, 41, 30, v.model])
  const row = packRides(g)[0]
  for (const bad of [{ id: 9 }, { x: null }, { fuel: 5000 }, { wheels: [1, 2, 3] }, { hp: -4 }]) {
    fresh.earth.rides = [{ ...row, ...bad }]
    restoreRides(fresh)
    assert.equal(fresh.vehicles.length, 0, JSON.stringify(bad))
  }
  fresh.earth.rides = [row, row]
  restoreRides(fresh)
  assert.equal(fresh.vehicles.length, 1)
  assert.ok(clear(fresh.player, fresh.player, 0, 0, 0.3, fresh))
})
