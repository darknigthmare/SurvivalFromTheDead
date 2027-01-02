import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { ShaderLib, Vector3 } from 'three'
import { createGame, step, PLANE_TIME, DROP_TIME, traceShot, weapons } from '../src/simulation.mjs'
import { createActor } from '../src/models.mjs'
import { flightResult } from '../src/flight-panel.mjs'
import { approach } from '../src/flight-aid.mjs'
import { sections, stations, rows, pallets } from '../src/flight-layout.mjs'
import { profile, loadout } from '../src/profile.mjs'
import { distance } from '../src/sim-space.mjs'

const tick = (g, input = {}, frames = 1) => {
  for (let i = 0; i < frames; i++) step(g, input, 1 / 60)
}
function position(g, x, z) {
  Object.assign(g.player, { x, z })
}
function prepare(flight, seed = 1) {
  const g = createGame({ flight, seed })
  // Isolate scripted events and interactions from the first attacker.
  g.actors.splice(0)
  return g
}

test('sélection persistante des trois départs solo et cargo commun en escouade', () => {
  for (const flight of ['cargo', 'civil', 'aid']) {
    const p = profile({ flight })
    assert.equal(loadout(p).flight, flight)
    p.mode = 'coop'
    assert.equal(loadout(p).flight, 'cargo')
    assert.ok(!createGame({ flight, mode: p.mode }).flight)
  }
  assert.equal(profile({ flight: 'inconnu' }).flight, 'cargo')
  const g = createGame({ seed: 17 })
  assert.equal(g.phase, 'plane')
  assert.equal(g.player.z, 6)
  assert.equal(PLANE_TIME, 24)
  tick(g, { jump: true })
  assert.equal(g.phase, 'plane')
  tick(g, {}, 660)
  assert.equal(g.actors.length, 2)
  position(g, 0, -4)
  tick(g, { jump: true })
  assert.equal(g.phase, 'drop')
  assert.match(flightResult(g.flightReport), /Cargo(.*)Rampe arrière/)
})

test('infection adjacente au foyer initial, propagation sans doublons, parachute de secours et atterrissage', () => {
  for (const flight of ['civil', 'aid'])
    for (let seed = 0; seed < 6; seed++) {
      const g = createGame({ flight, seed })
      const f = g.flight
      assert.equal(f.duration, flight === 'aid' ? 45 : 38)
      assert.equal(f.passengers.length, 4)
      assert.equal(g.actors.length, 1)
      const start = f.infected[0]
      assert.ok(sections.includes(start))
      tick(g, {}, 898)
      assert.deepEqual(f.infected, [start])
      tick(g, {}, 4)
      assert.equal(f.infected.length, start === 'cabine' ? 3 : 2)
      assert.equal(f.passengers.length, 5 - f.infected.length)
      tick(g, {}, 900)
      assert.equal(new Set(f.infected).size, 3)
      assert.equal(f.passengers.length, 2)
      assert.equal(g.actors.length, 3)
      // Remaining stationary in the aisle can be lethal on the longer flight.
      tick(g, { heal: true })
      tick(g, {}, 420)
      tick(g, { heal: true })
      tick(g, {}, f.duration * 60 - 2224)
      assert.equal(g.phase, 'drop', flight + ' ' + seed)
      assert.ok(g.player.hp > 0)
      assert.equal(g.flightReport.exit, 'secours')
      assert.equal(g.flightReport.fire, true)
      assert.equal(g.flightReport.leak, true)
      assert.equal(g.flightReport.saved, 0)
      assert.ok(!g.flight && !g.actors.length && !g.crates.length)
      tick(g, {}, DROP_TIME * 60 + 2)
      assert.equal(g.phase, 'ground')
    }
})

test('les sièges bloquent le déplacement mais les deux issues restent accessibles en marchant de chaque côté', () => {
  assert.equal(rows.length * 4, 44)
  for (const flight of ['civil', 'aid'])
    for (const seed of [1, 2])
      for (const door of [0, 1]) {
        const g = createGame({ flight, seed })
        const sign = g.flight.side * (door ? -1 : 1)
        const z = stations[door]
        for (let i = 0; g.player.z > z && i < 260; i++) tick(g, { forward: 1 })
        assert.ok(Math.abs(g.player.z - z) < 0.1)
        tick(g, { right: sign }, 13)
        assert.ok(Math.abs(g.player.x) > 0.76)
        if (!door) {
          tick(g, { jump: true })
          assert.equal(g.phase, 'plane')
          tick(g, { use: true })
          tick(g, {}, 17)
          assert.ok(g.flight.crank > 0)
          tick(g, { right: -sign }, 10)
          assert.equal(g.flight.crank, 0)
          tick(g, { right: sign }, 10)
          tick(g, { use: true })
          tick(g, {}, 94)
          assert.ok(g.flight.opened)
        }
        assert.equal(g.prompt.action, 'jump')
        tick(g, { jump: true })
        assert.equal(g.phase, 'drop')
        assert.equal(g.flightReport.exit, door ? '1' : '2')
      }
  const g = prepare('civil')
  position(g, 0, rows[2])
  tick(g, { right: 1 }, 35)
  assert.ok(g.player.x > 0.2 && g.player.x < 0.4)
})

test('la brèche aspire vers le bon bord et le feu peut être éteint depuis l’allée', () => {
  for (const seed of [1, 2]) {
    const g = prepare('civil', seed),
      f = g.flight
    position(g, 0, stations[0])
    tick(g, {}, 475)
    assert.equal(g.player.x, 0)
    assert.equal(f.pressure, 1)
    tick(g, {}, 49)
    assert.ok(g.player.x * f.side < -0.5)
    assert.ok(f.pressure < 1)
    position(g, 0, 7)
    tick(g, {}, 510)
    g.actors.length = 0
    position(g, 0, -7.42)
    tick(g, {}, 64)
    const health = g.player.hp + g.player.armor
    assert.ok(health < 125)
    position(g, 0, -5.7)
    assert.ok(!f.extinguished)
    tick(g, { use: true })
    assert.ok(f.extinguished)
    tick(g, {}, 40)
    assert.equal(f.blaze, 0)
    position(g, 0, -7.42)
    tick(g, {}, 60)
    assert.equal(g.player.hp + g.player.armor, health)
  }
})

test('un sauvetage est compté uniquement après l’arrivée à la porte', () => {
  const g = prepare('civil')
  for (const a of [...g.flight.passengers]) {
    position(g, 0, a.z)
    tick(g, { use: true })
    assert.ok(a.rescued)
  }
  assert.equal(g.flight.saved, 0)
  assert.equal(g.player.loot, 0)
  tick(g, {}, 409)
  assert.equal(g.flight.saved, 4)
  assert.equal(g.player.loot, 140)
  assert.equal(g.flight.passengers.length, 0)
  position(g, 0, 9)
  tick(g, {}, 600)
  assert.equal(g.flight.saved, 4)
  // An empty row is no longer a spawn point after evacuation.
  assert.equal(g.actors.length, 0)
  g.player.hp = 0
  tick(g)
  assert.equal(g.phase, 'end')
  assert.equal(g.flightReport.exit, null)
  assert.match(flightResult(g.flightReport), /Vol interrompu/)
})

test('Aster 07 · soins, interruption, manifeste et livraison unique de caisses ouvrables', () => {
  const g = prepare('aid')
  const f = g.flight
  position(g, 0, f.passengers[0].z)
  tick(g, { use: true })
  tick(g, {}, 50)
  assert.ok(f.task)
  position(g, 0, 9)
  tick(g)
  assert.ok(!f.task && !f.passengers[0].rescued)
  for (const a of [...f.passengers, ...f.pallets].sort((a, b) => b.z - a.z)) {
    position(g, 0, a.z)
    tick(g, { use: true })
    tick(g, {}, a.litter ? 78 : 45)
    assert.ok(a.launched || a.rescued)
  }
  tick(g, {}, 360)
  assert.equal(f.saved, 4)
  assert.equal(g.player.loot, 80)
  assert.equal(g.player.medkits, 4)
  assert.deepEqual(
    f.supplies,
    pallets.map((a) => a.kind),
  )
  position(g, -1.1 * f.side, stations[1])
  tick(g, { jump: true })
  assert.equal(g.flightReport.supplies, 3)
  assert.equal(g.flightReport.saved, 4)
  tick(g, { forward: 1 }, DROP_TIME * 60 + 2)
  assert.equal(g.phase, 'ground')
  approach(g)
  assert.equal(g.flightReport.delivered, 3)
  assert.match(flightResult(g.flightReport), /3 \/ 3 largués/)
  const crates = g.crates.filter((c) => c.flight)
  assert.equal(crates.length, 3)
  for (const c of crates) {
    assert.ok(distance(c, g.player) < 15)
    assert.equal(c.cash, 0)
    assert.ok(g.crates.every((d) => d === c || distance(c, d) > 1.5))
  }
  const c = crates.find((c) => c.kind === 'ammo')
  const reserve = g.raid.bag.items.ammo ?? 0
  position(g, c.x, c.z)
  tick(g, { use: true })
  assert.equal(g.raid.bag.items.ammo, reserve + 40)
  assert.ok(!g.crates.includes(c))
})

test('les lits Blender se chargent sans ressource externe et conservent leurs sous-ensembles', async () => {
  const data = await readFile(new URL('../src/art/medevac.glb', import.meta.url))
  assert.equal(data.toString('ascii', 0, 4), 'glTF')
  assert.equal(data.readUInt32LE(4), 2)
  assert.equal(data.readUInt32LE(8), data.length)
  const gltf = JSON.parse(data.toString('utf8', 20, 20 + data.readUInt32LE(12)))
  assert.ok(gltf.buffers.every((b) => !b.uri))
  for (const name of ['Moniteur', 'Écran', 'Tubulure', 'Poche', 'Réserve'])
    assert.ok(
      gltf.nodes.some((n) => n.name === name),
      name,
    )
  assert.ok(data.length < 350000)
})

test('les passagers se lèvent du lit ou du siège et conservent un regard indépendant', () => {
  for (let i = 0; i < 4; i++) {
    const actor = createActor('passenger', i)
    const lod = actor.children[0]
    const near = lod.getObjectForDistance(1)
    const far = lod.getObjectForDistance(28)
    assert.equal(near.skeleton, far.skeleton)
    assert.ok(near.geometry.index.count < 3 * 15000)
    assert.ok(far.geometry.index.count < 3 * 4200)
    const shader = { ...ShaderLib.standard, uniforms: {} }
    near.material.onBeforeCompile(shader)
    const { gaze } = shader.uniforms
    assert.equal(gaze.value.w, 1)
    const pose = (seated, time, litter) => {
      actor.userData.animate({ time, seated, litter })
      actor.updateMatrixWorld(true)
      assert.ok(near.skeleton.bones.every((b) => b.matrixWorld.elements.every(Number.isFinite)))
      return near.skeleton.getBoneByName('head').getWorldPosition(new Vector3())
    }
    const standing = pose(0, 0.1)
    const initial = gaze.value.clone()
    const sitting = pose(1, 0.6)
    const lying = pose(1, 0.9, i + 1)
    assert.ok(standing.y > sitting.y && sitting.y > lying.y)
    assert.ok(lying.z > 0.53)
    assert.notEqual(initial.x, gaze.value.x)
    const rise = pose(0.53, 1.3, i + 1)
    assert.ok(rise.y > lying.y && rise.z < lying.z)
    actor.userData.dispose()
  }
})

test('un tir au thorax rencontre les dossiers, les têtes au-dessus restent exposées', () => {
  const g = createGame({ flight: 'civil', seed: 0 })
  const a = g.actors[0]
  tick(g, {}, 275)
  assert.ok(!a.rest)
  position(g, 1.42, stations[0])
  Object.assign(a, { x: 1.42, z: stations[1] })
  const low = Math.atan(-1.04 / (stations[0] - stations[1]))
  assert.equal(traceShot(g, 0, low, weapons.rifle), undefined)
  assert.equal(traceShot(g, 0, 0, weapons.rifle)?.hit, a)
  g.player.x = a.x = 0
  assert.equal(traceShot(g, 0, low, weapons.rifle)?.hit, a)
})

test('trajet jouable sous dépressurisation avec les commandes seules, quatre blessés et trois colis', () => {
  for (let seed = 0; seed < 6; seed++) {
    const g = createGame({ seed, flight: 'aid' }),
      f = g.flight,
      p = g.player
    // The patient is prone and can be shot in place, below the old eye-level shot.
    const a = g.actors[0]
    for (let i = 0; i < 47 && a.hp; i++) {
      p.yaw = Math.atan2(p.x - a.x, p.z - a.z)
      p.pitch = Math.atan2(a.y + a.height * 0.59 - 1.6, distance(a, p))
      tick(g, { fire: true, aim: true })
    }
    p.yaw = p.pitch = 0
    assert.equal(p.kills, 1)
    function walkTo(z) {
      for (let i = 0; p.z > z + 0.05 && i < 122; i++)
        tick(g, { forward: 1, right: Math.abs(p.x) < 0.06 ? 0 : -Math.sign(p.x) })
      assert.ok(Math.abs(p.z - z) < 0.1)
    }
    for (const a of [...f.passengers, ...f.pallets].sort((a, b) => b.z - a.z)) {
      walkTo(a.z)
      tick(g, { use: true })
      tick(g, {}, a.litter ? 78 : 45)
      assert.ok(a.rescued || a.launched)
    }
    walkTo(stations[1])
    tick(g, { right: -f.side }, 20)
    tick(g, {}, 113)
    tick(g, { jump: true })
    assert.equal(g.phase, 'drop')
    assert.ok(g.flightReport.leak)
    assert.equal(g.flightReport.saved, 4)
    assert.equal(g.flightReport.supplies, 3)
    assert.equal(g.flightReport.exit, '1')
  }
})
