import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame, deploy, land, step, traceShot } from '../src/simulation.mjs'
import { fieldHooks } from '../src/vehicles.mjs'
import { weapons } from '../src/armory.mjs'
import { spawn } from '../src/sim-actors.mjs'
import { clear, distance } from '../src/sim-space.mjs'
import { earthSpace } from '../src/earth-space.mjs'
import { cityOf, floorUnder, loftMap, loftsOf, tier, useLevel } from '../src/earth-lofts.mjs'
import { floorAt } from '../src/loft-plan.mjs'
import { drawn } from '../src/earth-rooms-art.mjs'
import { furnished } from '../src/indoors.mjs'
import { focusedLoose, looseView, take } from '../src/loose.mjs'
import { resumeTrails, saveTrail } from '../src/earth-save.mjs'
import { first, ignition, temper } from '../src/earth-garage.mjs'

const cities = ['nyc', 'monaco', 'utrecht', 'berlin']
function play(sector) {
  const g = createGame({ mode: 'earth', sector, seed: 12, hooks: fieldHooks({}, undefined) })
  deploy(g)
  land(g)
  g.actors.length = 0
  return g
}
const towers = (map) => map.shops.flatMap((room, i) => (loftsOf(map, room) ? [{ room, i, lofts: room.lofts }] : []))
const base = (map, p) => map.ground?.(p.x, p.z) ?? 0
function put(g, { room, i, lofts }, k, u, d) {
  const city = cityOf(g.baseSpace), at = room.local(u, d)
  Object.assign(g.player, { x: at.x, z: at.z, y: k ? lofts.lift + floorAt(k) : base(city, at), vy: 0 })
  if (k) g.player.loft = i * 8 + 2 * k
  else delete g.player.loft
  useLevel(g, g.player)
}
function walk(g, room, points) {
  const p = g.player
  for (const [u, d] of points) {
    const to = room.local(u, d)
    for (let n = 0; distance(p, to) > 0.1; n++) {
      if (n > 480) return false
      p.yaw = Math.atan2(p.x - to.x, p.z - to.z)
      g.actors.length = 0
      step(g, { forward: 1 }, 1 / 60)
    }
  }
  return true
}
const climbing = ({ stair: s }, k) => [[s.u - s.side * 1.1, k ? 0.85 : 1.25], [s.u, k ? 0.85 : 1.25], [s.u, s.to + 0.45], [s.u - s.side * 1.05, s.to + 0.45]]

test('Étages · chaque immeuble se monte et se redescend à pied, à la bonne hauteur', () => {
  let floors = 0
  for (const id of cities) {
    const g = play(id), city = g.baseSpace
    for (const t of towers(city)) {
      const { room, lofts } = t
      floors += lofts.count
      put(g, t, 0, 0, 1.3)
      for (let k = 0; k < lofts.count; k++) {
        assert.ok(walk(g, room, climbing(lofts, k)), id + ' ' + t.i + ' monte ' + k)
        assert.equal(tier(city, g.player), k + 1)
        assert.ok(Math.abs(g.player.y - lofts.lift - floorAt(k + 1)) < 0.02)
      }
      for (let k = lofts.count - 1; k >= 0; k--) assert.ok(walk(g, room, climbing(lofts, k).reverse()), id + ' ' + t.i + ' descend ' + k)
      assert.equal(g.player.loft, undefined)
      assert.equal(g.baseSpace, city)
      assert.ok(Math.abs(g.player.y - base(city, g.player)) < 0.02)
    }
  }
  assert.ok(floors >= 80, floors)
})
test('Étages · meubles dessinés, sans chevauchement, et aucun recoin fermé', () => {
  for (const id of cities) {
    const map = earthSpace(id)
    for (const { room, i, lofts } of towers(map)) {
      for (let k = 1; k <= lofts.count; k++) {
        const plan = lofts.floors[k], view = loftMap(map, i * 8 + 2 * k)
        for (const [n, a] of plan.fixtures.entries()) {
          assert.ok(drawn.includes(a[5]), a[5])
          assert.ok(Math.abs(a[0]) + a[2] / 2 <= room.width / 2 && a[1] - a[3] / 2 > 0 && a[1] + a[3] / 2 < room.depth)
          for (const c of plan.fixtures.slice(n + 1)) assert.ok(Math.abs(a[0] - c[0]) >= (a[2] + c[2]) / 2 || Math.abs(a[1] - c[1]) >= (a[3] + c[3]) / 2, a[5] + ' ' + c[5])
        }
        const q = 0.125, w = Math.ceil(room.width / q) + 1, h = Math.ceil(room.depth / q) + 1
        const open = (j) => {
          const p = room.local((j % w) * q - room.width / 2, Math.floor(j / w) * q)
          return !view.solid(p.x, p.z, 0.25)
        }
        const from = Math.round((lofts.stair.to + 0.45) / q) * w + Math.round((lofts.stair.u + room.width / 2) / q)
        const seen = new Set([from])
        for (const j of seen) for (const d of [1, -1, w, -w]) if (j + d >= 0 && j + d < w * h && !seen.has(j + d) && open(j + d)) seen.add(j + d)
        let free = 0
        for (let j = 0; j < w * h; j++) if (open(j)) free++
        assert.ok(seen.size > free * 0.96, id + ' ' + i + ' étage ' + k)
      }
    }
  }
})
test('Étages · un infecté de la rue monte, frappe, et ne frappe jamais à travers un plancher', () => {
  for (const id of cities) {
    const g = play(id), city = g.baseSpace, p = g.player
    const t = towers(city).at(id === 'utrecht' ? 3 : 0), { room, lofts } = t
    ;(g.earth.lofts ??= []).push(t.i)
    put(g, t, 1, lofts.stair.u - lofts.stair.side * 1.05, lofts.stair.to + 0.4)
    const below = room.local(lofts.stair.u - lofts.stair.side * 1.05, lofts.stair.to + 0.4)
    useLevel(g, {})
    const out = room.local(0, -6)
    const a = spawn(g, 'walker', city.street(out.x, out.z))
    useLevel(g, p)
    for (let n = 0; n < 45 * 60 && p.hp === 100; n++) {
      if (n % 120 === 0) g.noise = { x: p.x, z: p.z, until: g.time + 2.5 }
      step(g, {}, 1 / 60)
      g.actors.length = 1
      if (p.hp < 100) break
      if (tier(city, a) === 0) assert.ok(!(distance(a, p) < 0.9 && a.windup), 'à travers le plancher')
    }
    assert.ok(p.hp < 100, id + ' jamais rejoint')
    assert.ok(Math.abs(a.y - p.y) < 0.95)
    assert.ok(distance(below, p) < 3)
  }
})
test('Étages · fenêtres ouvertes au tir, dalles et murs pleins', () => {
  for (const id of ['nyc', 'monaco', 'berlin']) {
    const g = play(id), city = g.baseSpace, p = g.player
    const t = towers(city)[0], { room, lofts, i } = t
    const view = loftMap(city, i * 8 + 2), y = lofts.lift + floorAt(1)
    const [u] = lofts.floors[1].windows[0]
    const a = room.local(u, 0.6), b = room.local(u, -0.4)
    assert.ok(view.visible(a, b, y + 1.5, y + 1.5))
    assert.ok(!view.visible(a, b, y + 0.4, y + 0.4))
    const s = room.local(0, room.depth / 2)
    assert.ok(!view.visible(s, s, y + 0.5, y - 0.6), 'dalle')
    put(g, t, 1, u, 0.45)
    let hit = false
    for (const d of [-4, -5, -6, -8]) for (const v of [0, 2, -2, 4, -4]) {
      const at = room.local(u + v, d)
      if (hit || city.solid(at.x, at.z, 0.4)) continue
      useLevel(g, {})
      g.actors.length = 0
      const e = spawn(g, 'walker', at)
      useLevel(g, p)
      const far = distance(p, at), pitch = -Math.atan((p.y + 1.6 - base(city, at) - 1.1) / far)
      hit = traceShot(g, Math.atan2(p.x - at.x, p.z - at.z), pitch, weapons[g.weapon])?.hit === e
    }
    assert.ok(hit, id)
  }
})
test('Étages · le butin se prend sur place, pas depuis l’étage du dessous', () => {
  const g = play('nyc'), city = g.baseSpace
  let taken = 0
  for (const s of furnished(g)) {
    const key = s.key.match(/^s(\d+)k(\d)/)
    if (!key) continue
    const room = city.shops[+key[1]], k = +key[2]
    const stand = { ...s.stand, yaw: Math.atan2(s.stand.x - s.x, s.stand.z - s.z) }
    Object.assign(g.player, stand, { loft: +key[1] * 8 + 2 * k, y: room.lofts.lift + floorAt(k) })
    useLevel(g, g.player)
    const o = looseView(g).items.find((v) => v.key === s.key)
    if (!o) continue
    const near = focusedLoose(g)
    assert.ok(near, s.key)
    delete g.player.loft
    Object.assign(g.player, { y: room.lofts.lift })
    useLevel(g, g.player)
    assert.notEqual(focusedLoose(g)?.key, s.key)
    Object.assign(g.player, { loft: +key[1] * 8 + 2 * k, y: room.lofts.lift + floorAt(k) })
    useLevel(g, g.player)
    if (near.t === 'skin' && take(g, g.player, near)) {
      taken++
      assert.ok(!looseView(g).items.some((v) => v.key === near.key))
    }
  }
  assert.ok(taken >= 5, taken)
})
test('Étages · plancher réel sous un objet lancé, et les infectés de la rue mordent partout', () => {
  let g = play('nyc')
  const city = g.baseSpace
  const { room, lofts } = towers(city)[0]
  const at = room.local(-lofts.stair.side * 0.5, room.depth - 0.5)
  assert.ok(Math.abs(floorUnder(g, at.x, at.z, floorAt(1) + 0.3) - floorAt(1)) < 0.01)
  assert.equal(floorUnder(g, at.x, at.z, 0.4), 0)
  // Régression 0.26 : le plan du port refusait les coups dans un quart des rues.
  let bites = 0, n = 0
  for (let i = 0; i < 60; i++) {
    // Les morsures infectent : une partie neuve toutes les dix places.
    if (i % 10 === 0) g = play('nyc')
    const p = Object.assign(g.player, city.street((i * 37) % 160 - 80, (i * 53) % 160 - 80), { hp: 100, armor: 0 })
    const q = { x: p.x + 0.9, z: p.z }
    if (!clear(p, q, 0, 0, 0.3, g)) continue
    n++
    g.actors.length = 0
    g.time += 3
    const a = spawn(g, 'walker', q)
    for (let k = 0; k < 150 && p.hp === 100; k++) {
      step(g, {}, 1 / 60)
      g.actors.length = 1
    }
    if (p.hp < 100) bites++
    assert.ok(a)
  }
  assert.ok(n > 30 && bites === n, bites + '/' + n)
})
test('Étages · une traversée reprise garde l’étage ; un code faux ramène à la rue', () => {
  const box = new Map()
  const storage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v), removeItem: (k) => box.delete(k) }
  const g = play('utrecht'), city = g.baseSpace
  const t = towers(city)[2], s = t.lofts.stair
  put(g, t, 1, s.u - s.side * 1.05, s.to + 0.4)
  g.earth.trail.started = true
  assert.ok(saveTrail(g, storage))
  const back = createGame({ mode: 'earth', sector: 'utrecht', seed: 3, hooks: fieldHooks({}, undefined) })
  assert.ok(resumeTrails(back, storage))
  assert.equal(back.player.loft, g.player.loft)
  assert.equal(tier(back.baseSpace, back.player), 1)
  assert.ok(Math.abs(back.player.y - g.player.y) < 0.01)
  step(back, { forward: 1 }, 1 / 60)
  assert.equal(tier(back.baseSpace, back.player), 1)
  const key = [...box.keys()][0]
  const data = JSON.parse(box.get(key))
  data.state.player.loft = 8191
  box.set(key, JSON.stringify(data))
  const lost = createGame({ mode: 'earth', sector: 'utrecht', seed: 3, hooks: fieldHooks({}, undefined) })
  assert.ok(resumeTrails(lost, storage))
  assert.equal(lost.player.loft, undefined)
  assert.ok(!lost.baseSpace.solid(lost.player.x, lost.player.z, 0.3))
})

const beside = (car) => ({ x: car.x + Math.cos(car.yaw) * (car.w + 0.5), z: car.z - Math.sin(car.yaw) * (car.w + 0.5) })
function enter(g, car) {
  const p = Object.assign(g.player, beside(car), { hp: 100 })
  p.yaw = Math.atan2(p.x - car.x, p.z - car.z)
  p.y = base(cityOf(g.baseSpace), p)
  step(g, {}, 1 / 60)
  const prompt = g.prompt?.text
  step(g, { use: true }, 1 / 60)
  for (let i = 0; i < 280 && !g.vehicle; i++) {
    g.actors.length = 0
    step(g, {}, 1 / 60)
  }
  return prompt
}
test('Voitures garées · toutes ont un démarrage, un gabarit et un caractère propres', () => {
  const kinds = {}
  for (const id of cities)
    for (const car of earthSpace(id).parking.cars) {
      const key = ignition(car), again = ignition(car)
      assert.deepEqual(key, again)
      assert.ok(['keys', 'wires', 'dead'].includes(key.start) && key.fuel >= 5 && key.fuel <= 70)
      kinds[key.start] = (kinds[key.start] ?? 0) + 1
      const t = temper(car)
      assert.ok(t.top > 8 && t.top < 60 && t.accel > 0 && t.turn > 0, car.model)
    }
  assert.ok(kinds.keys > 20 && kinds.wires > 60 && kinds.dead > 10, JSON.stringify(kinds))
})
test('Voitures garées · prise, conduite, place libérée, puis la ville retrouve son plan', () => {
  for (const id of cities) {
    const g = play(id), city = g.baseSpace
    g.raid.bag.items.parts = 4
    let done = 0
    for (const [n, car] of city.parking.cars.entries()) {
      const out = beside(car)
      if (done === 3 || city.solid(out.x, out.z, 0.34)) continue
      enter(g, car)
      if (!g.vehicle) continue
      done++
      const v = g.vehicle
      assert.equal(v.id, first + n)
      assert.equal(v.lot, n)
      assert.ok(g.earth.away.includes(n))
      assert.equal(city.parking.carAt(car.x, car.z, 0.3), undefined)
      for (let i = 0; i < 60; i++) {
        g.actors.length = 0
        step(g, { forward: 1 }, 1 / 60)
      }
      for (let i = 0; i < 120; i++) step(g, { jump: true }, 1 / 60)
      step(g, { use: true }, 1 / 60)
      assert.equal(g.vehicle, null)
    }
    assert.ok(done >= 2, id + ' ' + done)
    // Une autre partie dans la même ville revoit toutes ses voitures.
    const other = play(id)
    step(other, {}, 1 / 60)
    assert.equal(other.earth.away?.length ?? 0, 0)
    const car = city.parking.cars[0]
    assert.ok(other.baseSpace.parking.carAt(car.x, car.z, 0.1))
  }
})
test('Voitures garées · la reprise garde la voiture où elle a été laissée', () => {
  const box = new Map()
  const storage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v), removeItem: (k) => box.delete(k) }
  const g = play('utrecht'), city = g.baseSpace
  g.raid.bag.items.parts = 4
  for (const car of city.parking.cars.filter((c) => c.x > -400)) {
    const out = beside(car)
    if (city.solid(out.x, out.z, 0.34)) continue
    enter(g, car)
    if (g.vehicle) break
  }
  const v = g.vehicle
  assert.ok(v)
  for (let i = 0; i < 90; i++) {
    g.actors.length = 0
    step(g, { forward: 1 }, 1 / 60)
  }
  for (let i = 0; i < 120; i++) step(g, { jump: true }, 1 / 60)
  step(g, { use: true }, 1 / 60)
  g.earth.trail.started = true
  assert.ok(saveTrail(g, storage))
  const back = createGame({ mode: 'earth', sector: 'utrecht', seed: 3, hooks: fieldHooks({}, undefined) })
  assert.ok(resumeTrails(back, storage))
  const same = back.vehicles.find((r) => r.id === v.id)
  assert.ok(same && distance(same, v) < 0.1 && Math.abs(same.fuel - v.fuel) < 0.5)
  assert.ok(back.earth.away.includes(v.lot))
})
