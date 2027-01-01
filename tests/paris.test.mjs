import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { createGame, deploy, land, step, weapons, traceShot } from '../src/simulation.mjs'
import { clear, distance, navigator, street } from '../src/sim-space.mjs'
import { fieldHooks } from '../src/vehicles.mjs'
import { profile, record } from '../src/profile.mjs'
import { spawn } from '../src/sim-actors.mjs'
import {
  clock,
  west,
  east,
  slip,
  switchboard,
  bypass,
  line,
  hatches,
  landing,
  stations,
} from '../src/paris-layout.mjs'
import { parisTarget, parisGoal } from '../src/paris.mjs'
const dt = 1 / 60

function arrive(seed = 113) {
  const g = createGame({ mode: 'paris', seed, hooks: fieldHooks() })
  deploy(g)
  land(g)
  return g
}
function tick(g, n, input = {}) {
  for (let i = 0; i < n && !g.outcome; i++) step(g, input, dt)
}
function calm(g) {
  g.actors = []
  g.horde = 0
}
function at(g, target, use = true) {
  Object.assign(g.player, { x: target.x, z: target.z })
  tick(g, 1, { use })
}
function open(g, sites) {
  for (const site of [...sites, ...g.actors, ...g.crates]) {
    assert.ok(clear(site, site, 0, 0, site.radius ?? 0.48, g), 'obstacle à ' + site.x + ',' + site.z)
    assert.ok(distance(street(site.x, site.z, g), site) < 0.02)
  }
}

test('Last Republic · les trois avions mènent dans Paris au saut libre et en descente rapide', () => {
  for (const halo of [false, true])
    for (const flight of ['cargo', 'civil', 'aid']) {
      const g = createGame({ mode: 'paris', flight, seed: 375, hooks: fieldHooks(), halo })
      assert.equal(g.phase, 'plane')
      deploy(g)
      assert.equal(g.phase, 'drop')
      assert.ok(g.paris)
      assert.ok(!g.flight && !g.alps)
      if (flight === 'aid') g.flightReport.manifest = ['supply', 'medical']
      const control = { forward: 1, sprint: true }
      for (let i = 0; i < 60 * 90 && g.phase === 'drop'; i++) step(g, control, dt)
      assert.equal(g.phase, 'paris')
      assert.ok(g.flared)
      assert.equal(g.player.y, 0)
      assert.ok(clear(g.player, g.player, 0, 0, g.player.radius, g))
      assert.equal(g.vehicles.length, 0)
      assert.ok(!g.transport)
      assert.equal(g.crates.filter((c) => c.flight).length, flight === 'aid' ? 2 : 0)
      assert.equal(g.rivals, 0)
      assert.equal(parisTarget(g), clock)
      assert.ok(g.actors.every((a) => distance(g.player, a) > 12))
    }
})

test('Surface et galeries · les stations, apparitions et réserves rejoignent les deux graphes', () => {
  const g = arrive()
  const count = () => g.baseSpace.road.reduce((s, n) => s + n, 0)
  assert.equal(g.actors.length, 24)
  assert.equal(g.crates.length, 22)
  assert.ok(count() >= 16000)
  open(g, [...stations, ...hatches, landing])
  calm(g)
  at(g, hatches[0])
  assert.ok(g.paris.below)
  assert.ok(count() > 2800)
  assert.equal(g.crates.length, 7)
  open(g, [...hatches, bypass])
  // Le standard est décalé de 20 cm du centre de la case de navigation.
  assert.ok(clear(line, line, 0, 0, 0.48, g))
  assert.ok(distance(street(line.x, line.z, g), line) < 0.21)
  // Le guetteur à moins de 12 m d’U1 est retiré à la première descente.
  assert.equal(g.actors.length, 8)
  assert.ok(g.actors.every((a) => distance(g.player, a) > 11.9))
})

test('Les accès conservent les caisses, les ennemis et le butin sans duplication', () => {
  const g = arrive()
  calm(g)
  const bag = g.raid.bag
  const p = g.player
  at(
    g,
    g.crates.find((c) => c.kind === 'treasure'),
  )
  const surface = g.crates
  const cash = p.loot
  assert.ok(cash > 0)
  at(g, hatches[0])
  assert.ok(g.paris.below)
  const crypt = g.crates
  assert.notEqual(crypt, surface)
  calm(g)
  tick(g, 71)
  at(g, hatches[2])
  assert.ok(!g.paris.below)
  assert.equal(g.crates, surface)
  assert.equal(p.loot, cash)
  assert.equal(g.raid.bag, bag)
  // Aucun rebond lors de l’action tenue à la trémie.
  tick(g, 15, { use: true })
  assert.ok(!g.paris.below)
  tick(g, 60)
  at(g, hatches[1])
  assert.equal(g.crates, crypt)
  assert.equal(g.actors.length, 0)
  assert.equal(g.paris.descents, 2)
})

test('Un poursuivant blessé franchit U1 avec délai et garde son identité', () => {
  const g = arrive()
  calm(g)
  const h = hatches[0]
  const enemy = spawn(g, 'runner', { x: h.x, z: h.z + 4 })
  enemy.hp = 9
  at(g, h)
  assert.ok(g.paris.below)
  assert.equal(g.paris.pursued, 1)
  assert.equal(g.paris.hidden.actors.length, 0)
  assert.equal(g.paris.pending[0], enemy)
  tick(g, 82, { forward: 1 })
  assert.ok(!g.actors.includes(enemy))
  tick(g, 4, { forward: 1 })
  assert.equal(g.paris.pending.length, 0)
  assert.ok(g.actors.includes(enemy))
  assert.equal(enemy.hp, 9)
  assert.equal(g.actors.filter((a) => a.id === enemy.id).length, 1)
})

test('Fréquences · verrou, reprise, disjoncteur de secours, cumul et contrats', () => {
  const g = arrive()
  const p = g.player,
    q = g.paris
  calm(g)
  for (const target of [west, east, slip]) {
    at(g, target)
    assert.match(g.prompt.text, /Récepteur/)
  }
  at(g, clock)
  assert.ok(q.receiver)
  at(g, east)
  assert.match(g.prompt.text, /Disjoncteur/)
  at(g, slip)
  assert.match(g.prompt.text, /signal/)
  at(g, west)
  assert.equal(q.recording, west)
  assert.equal(g.wave, 2)
  assert.ok(g.actors.every((a) => distance(a, p) > 11))
  calm(g)
  tick(g, 149)
  assert.ok(q.copy > 0.49 && q.copy < 0.51)
  at(g, { x: west.x + 3, z: west.z }, false)
  assert.ok(!q.recording)
  assert.equal(q.copy, 0)
  assert.equal(p.loot, 0)
  at(g, west)
  assert.equal(g.wave, 2)
  assert.equal(g.actors.length, 0)
  tick(g, 298)
  assert.ok(!q.west)
  tick(g, 1)
  assert.ok(q.west)
  assert.equal(p.loot, 120)
  assert.equal(parisTarget(g), slip)
  at(g, hatches[0])
  calm(g)
  at(g, bypass)
  assert.ok(q.powered)
  assert.equal(parisTarget(g), hatches[2])
  tick(g, 70)
  at(g, hatches[1])
  at(g, east)
  tick(g, 149)
  assert.equal(g.wave, 2)
  assert.ok(q.east && q.double)
  assert.equal(p.loot, 340)
  at(g, east)
  assert.equal(p.loot, 340)
  at(g, slip)
  assert.equal(g.extraction.exit, slip)
  assert.equal(g.wave, 4)
  assert.match(parisGoal(g), /Vedette/)
  calm(g)
  at(g, { x: 5, z: slip.z }, false)
  assert.ok(!g.extraction)
  at(g, slip)
  assert.equal(g.wave, 4)
  tick(g, 478)
  assert.ok(!g.outcome)
  tick(g, 1)
  assert.equal(g.outcome, 'extracted')
  assert.equal(g.match.stash.local, 340)
  const saved = profile()
  assert.equal(record(saved, g).secured, 340)
  assert.equal(record(saved, g), undefined)
  const copy = profile(JSON.parse(JSON.stringify(saved)))
  assert.equal(copy.capital, 1)
  assert.equal(copy.duplex, 1)
})

test('Ligne directe · le code requiert le récepteur, trois secondes et un contact continu', () => {
  const g = arrive()
  const q = g.paris
  calm(g)
  at(g, hatches[1])
  calm(g)
  at(g, line)
  assert.match(g.prompt.text, /Récepteur/)
  tick(g, 70)
  at(g, hatches[1])
  at(g, clock)
  tick(g, 70)
  at(g, hatches[1])
  at(g, line)
  tick(g, 89)
  assert.equal(parisTarget(g), line)
  at(g, { x: line.x - 3, z: line.z }, false)
  assert.equal(q.recording, null)
  assert.equal(q.copy, 0)
  at(g, line)
  tick(g, 178)
  assert.ok(!q.secure)
  tick(g, 1)
  assert.ok(q.secure)
  at(g, line)
  assert.equal(q.recording, null)
  assert.equal(g.player.loot, 0)
  at(g, hatches[2])
  at(g, slip)
  assert.match(g.prompt.text, /signal/)
  assert.equal(g.wave, 1)
})

test('Le palais coupe les tirs et la mort sous le quai perd les crédits', () => {
  const g = arrive()
  calm(g)
  at(g, clock)
  at(g, switchboard)
  at(g, east)
  tick(g, 149)
  assert.ok(g.paris.east)
  assert.equal(g.wave, 1)
  at(g, { x: 0, z: 20 }, false)
  const far = spawn(g, 'walker', { x: 0, z: -58 })
  assert.equal(traceShot(g, 0, 0, weapons.rifle)?.hit, undefined)
  far.x = 0
  far.z = 18.4
  assert.equal(traceShot(g, 0, 0, weapons.rifle)?.hit, far)
  at(g, hatches[0])
  assert.ok(g.paris.below)
  g.player.hp = 0
  tick(g, 1)
  assert.equal(g.outcome, 'dead')
  assert.equal(g.deathSite, 'paris')
  assert.equal(g.match.stash.local, undefined)
  assert.equal(record(profile(), g).secured, 0)
})

test('L’horloge GLB exportée conserve les trois nœuds, les quatre matériaux et son échelle', () => {
  const data = readFileSync(new URL('../src/art/paris.glb', import.meta.url))
  assert.equal(data.subarray(0, 4).toString(), 'glTF')
  const gltf = JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)).toString())
  for (const fragment of ['Jules', 'Cadrans', 'Flèche'])
    assert.ok(gltf.nodes.some((n) => n.name.includes(fragment)))
  assert.equal(gltf.materials.length, 4)
  const positions = gltf.meshes.flatMap((m) => m.primitives.map((p) => gltf.accessors[p.attributes.POSITION]))
  const h = Math.max(...positions.map((a) => a.max[1])) - Math.min(...positions.map((a) => a.min[1]))
  assert.ok(h > 11.8 && h < 12.1)
})

// L’itinéraire ne change jamais les coordonnées du joueur. Les seuils de
// pression sont des diagnostics de trajectoire à 10 Hz (caméra 66°, 16:9).
function expedition(path, combat) {
  const g = arrive()
  const p = g.player,
    q = g.paris
  const fov = Math.atan((Math.tan((Math.PI * 66) / 360) * 16) / 9)
  const log = [],
    seen = new Set()
  let metres = 0,
    frame = 0,
    peak = 0,
    first = null,
    close = 0,
    damaged = false
  function sample() {
    let visible = 0
    for (const a of g.actors) {
      if (!a.hp) continue
      const range = distance(a, p)
      if (range > 48 || !clear(p, a, p.y + 1.6, a.y + a.height * 0.75, 0, g)) continue
      if (!a.sleep && range < 12) close += 0.1
      const ang = Math.atan2(p.x - a.x, p.z - a.z) - p.yaw
      if (Math.abs(Math.atan2(Math.sin(ang), Math.cos(ang))) > fov) continue
      visible++
      first ??= g.time
      if (g.time <= 5) seen.add(a.id)
    }
    peak = Math.max(peak, visible)
  }
  function input(control = {}) {
    if (!combat) calm(g)
    const { x, z } = p
    if (combat) {
      const threat = g.actors
        .filter((a) => a.hp && !a.sleep && distance(p, a) < 22 && clear(p, a, p.y + 1.6, a.y + 1.42, 0, g))
        .sort((a, b) => distance(a, p) - distance(b, p))[0]
      if (threat) {
        p.yaw = Math.atan2(p.x - threat.x, p.z - threat.z)
        p.pitch = Math.atan2(
          threat.y + (threat.plates ? threat.height * 0.84 : 1.49) - p.y - 1.6,
          distance(p, threat),
        )
        control = {
          ...control,
          forward: 0,
          right: 0,
          fire: true,
          melee: p.ammo === 0 && distance(p, threat) < 2 && !p.reload,
        }
      } else if (p.ammo < 10) control.reload = true
      if (p.hp < 72) control.heal = true
    }
    if (combat && frame++ % 6 === 0) sample()
    const layer = q.below
    step(g, control, dt)
    if (layer === q.below) metres += Math.hypot(p.x - x, p.z - z)
    assert.notEqual(g.outcome, 'dead')
    if (p.hp < 100) damaged = true
  }
  for (const place of path) {
    const route = navigator(g)
    let limit = 60 * 65
    while (distance(p, place) > 1.21 && --limit > 0) {
      const n = route(p, place, g.time)
      p.yaw = Math.atan2(p.x - n.x, p.z - n.z)
      input({ forward: 1, sprint: combat })
    }
    assert.ok(limit > 0, place.name)
    input({ use: true })
    log.push(place.code + ' ' + g.time.toFixed(2))
    for (let i = 0; i < 60 * 6 && q.recording; i++) input()
    assert.ok(!q.recording)
  }
  for (let i = 0; i < 60 * 10 && !g.outcome; i++) input()
  assert.equal(g.outcome, 'extracted')
  assert.equal(g.extraction.exit.id, 'seine')
  assert.ok(q.receiver)
  assert.equal(q.west, path.includes(west))
  assert.equal(q.east, path.includes(east))
  assert.equal(q.double, q.west && q.east)
  assert.equal(q.secure, path.includes(line))
  assert.equal(q.waves.has('double'), q.double && !q.secure)
  assert.equal(g.match.stash.local, q.double ? 340 : 120)
  return {
    log,
    metres: +metres.toFixed(1),
    time: +g.time.toFixed(2),
    kills: p.infectedKills,
    opening: seen.size,
    peak,
    first: first?.toFixed(1),
    close: +close.toFixed(1),
    damaged,
  }
}

for (const path of [
  [clock, west, slip],
  [clock, switchboard, east, slip],
  [clock, west, hatches[0], hatches[2], slip],
  [clock, west, hatches[0], bypass, hatches[1], east, slip],
  [clock, west, hatches[0], bypass, line, hatches[1], east, slip],
  [clock, switchboard, east, hatches[1], hatches[0], west, slip],
]) {
  test('Last Republic · parcours au contrôleur ' + path.map((s) => s.code).join(' → '), (t) => {
    const walk = expedition(path, false)
    const fight = expedition(path, true)
    assert.ok(walk.time > 63 && walk.time < 136)
    assert.ok(fight.time < walk.time)
    assert.ok(fight.kills > 0)
    assert.ok(fight.opening < 7)
    assert.ok(fight.metres > 246 && fight.metres < 524)
    t.diagnostic(JSON.stringify({ walk, fight }))
  })
}
