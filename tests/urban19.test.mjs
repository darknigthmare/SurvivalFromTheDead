import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Object3D } from 'three'
import { createGame, deploy, land, traceShot } from '../src/simulation.mjs'
import { projectile } from '../src/combat-ballistics.mjs'
import { profile, loadout } from '../src/profile.mjs'
import { bootUse } from '../src/earth-parking.mjs'
import { saveTrail, resumeTrails } from '../src/earth-save.mjs'
import { createTeam, snapshot } from '../src/team.mjs'
import { eyeLine } from '../src/stance.mjs'
import { distance } from '../src/sim-space.mjs'
import { point } from '../src/vehicle-impact.mjs'
import {
  districtsAt,
  lit,
  pressure,
  cityUse,
  supply,
  strikeService,
  switched,
  serviceMask,
} from '../src/city-services.mjs'
import { parkedVehicles, parkedImpact, streetTick, validStreetState } from '../src/street-damage.mjs'
import { soles, sheltered } from '../src/street-rain.mjs'
import { ambience, drizzle } from '../src/microclimate.mjs'
import { approachEyes, handover } from '../src/cabin-join.mjs'
function game(sector = 'nyc') {
  const dossier = profile({ mode: 'earth', sector })
  const g = createGame({ ...loadout(dossier), seed: 42 })
  deploy(g)
  land(g)
  return g
}
function shoot(g, target, damage = 20) {
  const p = g.player
  return projectile(
    g,
    traceShot,
    { damage, range: 55 },
    Math.atan2(p.x - target.x, p.z - target.z),
    Math.atan2(target.y - p.y - eyeLine(p), distance(target, p)),
    true,
  )
}
function stand(g, q) {
  const map = g.baseSpace
  for (let i = 0; i < 30; i++) {
    const x = q.x + 1.23 * Math.cos(i),
      z = q.z + 1.23 * Math.sin(i)
    if (!map.solid(x, z, 0.4)) {
      Object.assign(g.player, { x, z, y: map.ground?.(x, z) ?? 0 })
      return
    }
  }
  assert.fail('Approche du mobilier urbain')
}
test('Électricité · le relais attire les rôdeurs, la lampe brisée reste éteinte après réenclenchement', () => {
  const g = game()
  const zone = districtsAt(g)[0],
    box = zone.panels.find((p) => p.off)
  const selected = zone.lamps.filter((q) => q.feed === box.id)
  assert.ok(selected.length > 1)
  const other = zone.lamps.find((q) => q.feed !== box.id)
  assert.ok(selected.every((q) => serviceMask(g).has(q.id)))
  stand(g, box)
  Object.assign(g.actors[0], { x: g.player.x, z: g.player.z })
  assert.ok(cityUse(g, { use: true }))
  assert.equal(g.actors[0].rally.x, box.x)
  assert.ok(selected.every((p) => lit(supply(g), p)))
  strikeService(g, selected[0])
  strikeService(g, box)
  assert.equal(switched(supply(g), box), false)
  assert.ok(cityUse(g, { use: true }))
  assert.equal(lit(supply(g), selected[0]), false)
  assert.equal(lit(supply(g), selected[1]), true)
  assert.ok(lit(supply(g), other))
})
test('Eau · un projectile perce la borne, le réseau isolé ne jaillit plus, la remise en pression se tarit', () => {
  const g = game()
  const zone = districtsAt(g)[0]
  g.actors = []
  const q = zone.hydrants.find((p) => zone.panels.every((b) => distance(b, p) > 4))
  stand(g, q)
  const hit = shoot(g, q)
  assert.equal(hit?.fixture?.id, q.id)
  const net = supply(g)
  assert.equal(pressure(net, q, g.time), 1)
  assert.ok(cityUse(g, { use: true }))
  assert.equal(pressure(net, q, g.time), 0)
  strikeService(g, q)
  assert.equal(net.pipes.length, 1)
  assert.equal(pressure(net, q, g.time), 0)
  assert.ok(cityUse(g, { use: true }))
  assert.equal(pressure(net, q, g.time + 22.5), 0.5)
  assert.equal(pressure(net, q, g.time + 24), 0)
})
test('Stationnement · impacts réels dans les volumes, fuite progressive, vitrage indépendant et explosion unique', () => {
  const g = game()
  g.actors = []
  const v = parkedVehicles(g.baseSpace).find(
    (v) => !v.truck && !g.baseSpace.solid(...Object.values(point(v, 3, 1.4)), 0.42),
  )
  Object.assign(g.player, point(v, 3, 1.4))
  const contact = shoot(g, { ...point(v, 0.99, 1.4), y: 0.355 })
  assert.equal(contact?.vehicle?.id, v.id)
  const car = g.earth.damage[v.id]
  assert.equal(car.puncture, 8)
  const before = car.wheels[3]
  streetTick(g, 0.6)
  assert.ok(car.wheels[3] < before && car.wheels[3] > 0)
  streetTick(g, 4)
  assert.deepEqual(car.wheels, [100, 100, 100, 0])
  const hit = (x, y, z, damage) => parkedImpact(g, v, { ...point(v, x, z), y }, damage)
  hit(0.91, 1.31, -0.27, 10)
  assert.equal(car.panes, 2)
  hit(-0.91, 1.31, -0.27, 10)
  assert.equal(car.panes, 3)
  assert.ok(!car.burn)
  hit(0, 0.92, 2, 130)
  assert.ok(car.burn)
  assert.ok(!v.burn)
  g.time += 5
  streetTick(g, 0.1)
  assert.ok(!car.wreck)
  const life = g.player.hp
  g.time += 0.21
  streetTick(g, 0.1)
  assert.ok(car.wreck)
  assert.ok(g.player.hp < life)
  assert.equal(car.fuel, 0)
  streetTick(g, 0.1)
  assert.equal(g.events.filter((e) => e.type === 'explosion').length, 1)
  Object.assign(g.player,v.boot)
  assert.equal(bootUse(g,{use:true}),false)
  assert.equal(game().earth.damage, undefined)
})
test('Extinction · seul un jet alimenté refroidit une fuite proche', () => {
  const g = game(),
    zone = districtsAt(g)[0],
    q = zone.hydrants[1]
  const v = parkedVehicles(g.baseSpace)[0]
  const car = parkedImpact(g, v, { ...point(v, 0, v.length * 0.43), y: 0.82 }, 300)
  assert.ok(car.burn)
  strikeService(g, q)
  Object.assign(car, { x: q.x + 3, z: q.z })
  const net = supply(g)
  net.drained.push(q.feed)
  streetTick(g, 0.1)
  assert.ok(car.burn)
  net.drained = []
  streetTick(g, 0.1)
  assert.ok(!car.burn)
  g.time += 8
  streetTick(g, 0.1)
  assert.ok(!car.wreck)
})
test('Utrecht · transmission de la coupure, de la fuite et des dégâts au réveil', () => {
  const g = game('utrecht')
  Object.assign(g.earth.trail, { started: true, index: 1 })
  const zone = districtsAt(g).find((z) => z.panels.length)
  strikeService(g, zone.lamps[0])
  strikeService(g, zone.hydrants[0])
  const v = parkedVehicles(g.baseSpace)[0]
  if (v) parkedImpact(g, v, { ...point(v, 0.86, 1.4), y: 0.39 }, 21)
  let data
  const storage = { getItem: () => data, setItem: (k, x) => (data = x) }
  assert.ok(saveTrail(g, storage))
  const fresh = createGame({ mode: 'earth', sector: 'utrecht' })
  assert.ok(resumeTrails(fresh, storage))
  assert.deepEqual(fresh.earth.services, g.earth.services)
  assert.deepEqual(fresh.earth.damage, g.earth.damage)
  fresh.earth.services.pipes[0].x = NaN
  assert.equal(validStreetState(fresh.earth), false)
})
test('Quatre postes · les circuits survivent au changement de destinataire', () => {
  const g = createTeam(Array(4).fill('rifle'), 113)
  g.phase = 'ground'
  const zone = districtsAt(g)[0]
  strikeService(g, zone.lamps[0])
  strikeService(g, zone.hydrants[1])
  for (let i = 0; i < 4; i++) {
    const frame = JSON.parse(JSON.stringify(snapshot(g, i)))
    assert.deepEqual(frame.services, g.services)
  }
})
test('Sous le toit · le pied gauche mouillé marque le sol sec, le droit reste propre', () => {
  const g = game()
  const room = g.baseSpace.shops.find((q) => q.rear)
  const walking = soles(),
    left = new Object3D(),
    right = new Object3D()
  const mark = (foot, p) => {
    foot.position.set(p.x, 0.114, p.z + 0.0675)
    walking.land(g, foot, 1, false, 0.8)
  }
  const entrance = room.local(0, -1)
  Object.assign(g.player, entrance)
  assert.ok(drizzle(g) > 0)
  assert.ok(!sheltered(g, entrance))
  mark(left, entrance)
  Object.assign(g.player, room.cache)
  assert.equal(ambience(g).wet, 0)
  assert.ok(sheltered(g, room.rear.cache))
  mark(right, room.cache)
  mark(left, room.cache)
  mark(left, room.rear.cache)
  const [a, b, c] = walking.prints
  assert.equal(walking.prints.length, 3)
  assert.ok(a.strength > b.strength && b.strength > c.strength)
})
test('Raccord de la soute · continuité à la reprise et fondu bref en cas de saut', () => {
  const g = { player: { pitch: 0.2, z: 5 }, intro: 0 }
  const c = new PerspectiveCamera(73)
  c.position.set(-0.31, 1.54, 5.13)
  c.rotation.set(0.16, 0.18, -0.034)
  const pose = c.clone()
  approachEyes(g, c)
  assert.deepEqual(c.position, pose.position)
  assert.equal(c.fov, pose.fov)
  g.intro = 0.016
  approachEyes(g, c)
  assert.ok(c.position.distanceTo(pose.position) < 0.0001)
  assert.ok(c.quaternion.angleTo(pose.quaternion) < 0.0002)
  const client = { gunCamera: new PerspectiveCamera() }
  g.phase = 'plane'
  g.intro = 1.6
  const settings = { motion: true }
  assert.equal(handover(client, g, settings, 0).lift, 1)
  g.intro = 0
  assert.equal(handover(client, g, settings, 20).cut, 1)
  assert.ok(handover(client, g, settings, 190).cut < 0.5)
  assert.equal(handover(client, g, settings, 340).lift, 0)
  assert.equal(client.gunCamera.position.length(), 0)
})
