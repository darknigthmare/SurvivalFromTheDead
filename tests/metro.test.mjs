import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Box3, Vector3 } from 'three'
import { createGame, deploy, land, step } from '../src/simulation.mjs'
import { distance, clear, street, move } from '../src/sim-space.mjs'
import { metroStops, breaker, leaks, terminal, service, current, platform } from '../src/metro-layout.mjs'
import { metroGoal } from '../src/metro.mjs'

const dt = 1 / 60
function entry(mode = 'classic', i = 0) {
  const g = createGame({ mode, seed: 1151 })
  deploy(g)
  land(g)
  const s = metroStops[i]
  Object.assign(g.player, { x: s.x + s.direction * 1.52, z: s.z })
  step(g, {}, dt)
  return g
}
function descend(g, clearActors = true) {
  step(g, { use: true }, dt)
  assert.equal(g.phase, 'metro')
  if (clearActors) {
    g.actors = []
    g.horde = 0
  }
  return g
}
function walk(g, x, z, sprint = false) {
  const p = g.player
  for (let n = 0; n < 1500; n++) {
    if (Math.hypot(p.x - x, p.z - z) < 0.11) return
    p.yaw = Math.atan2(p.x - x, p.z - z)
    step(g, { forward: 1, sprint }, dt)
    assert.equal(g.phase, 'metro')
  }
  assert.fail('Trajet bloqué vers ' + [x, z] + ' depuis ' + [p.x, p.z])
}
function wait(g, frames) {
  for (let i = 0; i < frames; i++) step(g, {}, dt)
}

test('deux accès et retour, sans perte des positions, de la mission ni du contenu du sac', () => {
  for (const [i, s] of metroStops.entries()) {
    const g = entry('classic', i)
    const { actors, crates, destructibles, mission, raid } = g
    assert.match(g.prompt.text, /Descendre/)
    descend(g, false)
    assert.notEqual(g.actors, actors)
    assert.equal(g.actors.length, 12)
    assert.equal(g.crates.length, 10)
    for (const o of [...g.actors, ...g.crates]) {
      assert(clear(o, o, 0, 0, o.radius || 0.38, g))
      assert(distance(street(o.x, o.z, g), o) < 1.1)
    }
    const threats = g.actors
    walk(g, s.lift.x, 7.8)
    step(g, { use: true }, dt)
    assert.equal(g.phase, 'ground')
    assert(distance(g.player, s) < 2.45)
    assert.equal(g.actors, actors)
    assert.equal(g.crates, crates)
    assert.equal(g.destructibles, destructibles)
    assert.equal(g.mission, mission)
    assert.equal(g.raid, raid)
    descend(g, false)
    assert.equal(g.actors, threats)
  }
})
test('navette M2, deux réserves à double accès, trajet direct et boucle de ravitaillement', (t) => {
  for (const [label, sprint, detour] of [
    ['marche', false, false],
    ['course', true, false],
    ['réserves', false, true],
  ]) {
    const g = descend(entry())
    const run = (x, z) => walk(g, x, z, sprint)
    run(-54, 3.8)
    run(-39, 3.8)
    run(-39, 6.83)
    for (const s of [-1, 1]) {
      if (detour) {
        const x = s * 20
        run(x - 4, 6.83)
        run(x - 4, 14.4)
        step(g, { use: true }, dt)
        run(x - 4, 11.31)
        run(x + 4, 11.31)
        run(x + 4, 14.4)
        step(g, { use: true }, dt)
        run(x + 4, 6.83)
      }
      if (s === -1) {
        run(breaker.x, 6.83)
        step(g, { use: true }, dt)
        assert(g.metro.power)
      }
    }
    run(39, 6.83)
    run(39, 3.8)
    run(54, 3.8)
    run(54, -2.36)
    assert.equal(g.player.hp, 100)
    if (detour) assert(g.player.loot >= 80)
    t.diagnostic(label + ' sans combat, du Fort au quai de Saint-Roch en ' + g.phaseTime.toFixed(2) + ' s')
    run(54, 7.75)
    step(g, { use: true }, dt)
    assert.equal(g.phase, 'ground')
    assert(distance(g.player, metroStops[1]) < 2.45)
    descend(g)
    assert(g.metro.power)
  }
})
test('les coffres vides restent vides et une dose médicale suit le joueur en surface', () => {
  const g = descend(entry())
  const c = g.crates.find((o) => o.kind === 'medical')
  Object.assign(g.player, { x: c.x, z: c.z })
  step(g, { use: true }, dt)
  assert.equal(g.player.loot, 25)
  assert.equal(g.player.trauma.doses, 1)
  Object.assign(g.player, metroStops[0].lift)
  step(g, { use: true }, dt)
  assert.equal(g.phase, 'ground')
  descend(g)
  Object.assign(g.player, { x: c.x, z: c.z })
  step(g, { use: true }, dt)
  assert.equal(g.player.loot, 25)
  assert.equal(g.player.trauma.doses, 1)
  g.player.infection = 54
  step(g, { antidote: true }, dt)
  assert.equal(g.player.infection, 0)
  assert.equal(g.player.trauma.doses, 0)
})
test('électricité temporisée, réarmement, galerie abritée et bord du quai', () => {
  const g = descend(entry())
  const p = g.player
  Object.assign(p, { x: leaks[0].x, z: leaks[0].z })
  g.metro.clock = 0.06
  assert(current(g.metro, 0))
  step(g, {}, dt)
  assert(p.hp < 100)
  const hp = p.hp
  wait(g, 20)
  assert.equal(p.hp, hp)
  g.metro.clock = 3.02
  wait(g, 30)
  assert.equal(p.hp, hp)
  assert(!current(g.metro, 0))
  assert(!clear(p, { x: p.x, z: 6 }, 1.6, 1.15, 0.06, g))
  assert(clear({ x: -36, z: 6 }, { x: 36, z: 6 }, 0, 0, 0.4, g))
  move(p, 0, -12, false, g)
  assert(Math.abs(p.z - (platform.front + p.radius)) < 1e-6)
  g.metro.power = true
  wait(g, 250)
  assert.equal(p.hp, hp)
})
test('la rame exige le courant, le signal ou le quota selon le mode et un quai tenu 8 secondes', () => {
  for (const mode of ['classic', 'signal', 'royale', 'hardcore', 'horde']) {
    const g = descend(entry(mode, 1))
    Object.assign(g.player, { x: terminal.x, z: terminal.z })
    step(g, { use: true }, dt)
    assert(!g.extraction)
    g.metro.power = true
    if (['signal', 'horde', 'royale'].includes(mode)) {
      step(g, { use: true }, dt)
      assert(!g.extraction)
      assert.match(metroGoal(g), /Train fermé/)
    }
    if (mode === 'royale') continue
    g.mission.transmitted = true
    g.player.infectedKills = g.quota
    g.metro.clock = 20
    step(g, { use: true }, dt)
    assert(g.extraction)
    assert.match(metroGoal(g), /Rame dans/)
    wait(g, 120)
    assert.equal(g.extraction.progress, 0)
    g.player.z = 1.53
    step(g, {}, dt)
    assert(!g.extraction)
    g.player.z = -2.3
    g.metro.clock = 12
    step(g, { use: true }, dt)
    wait(g, 479)
    assert.equal(g.phase, 'metro')
    wait(g, 1)
    assert.equal(g.outcome, 'extracted')
    assert.equal(g.match.players[0].state, 'extracted')
  }
})
test('le métro refuse véhicule, transmission, siège actif et coop sans groupe serveur', () => {
  for (const mode of ['coop', 'siege']) {
    const g = entry(mode)
    step(g, { use: true }, dt)
    assert.equal(g.phase, 'ground')
  }
  const g = entry()
  g.vehicle = { hp: 40 }
  step(g, { use: true }, dt)
  assert.equal(g.phase, 'ground')
  g.vehicle = null
  g.mission.transmitting = true
  step(g, { use: true }, dt)
  assert.equal(g.phase, 'ground')
})
test('horaires de quai et portes physiques de la rame au même repère', async () => {
  for (let i = 0; i < 1800; i++) {
    const t = i / 60,
      s = service(t)
    assert(s.wait >= 0 && s.wait <= 25)
    assert.equal(service(t + s.wait + 4).x, terminal.x)
    assert.equal(service(t + s.wait + 4).doors, 1)
    if (s.doors > 0) assert.equal(s.x, terminal.x)
  }
  const bytes = await readFile(new URL('../src/art/metro.glb', import.meta.url))
  const { scene } = await new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    '',
  )
  const box = new Box3().setFromObject(scene)
  const v = box.getSize(new Vector3())
  assert(v.x > 19 && v.x < 20.01 && v.y > 3.6 && v.z < 3.51)
  assert(box.max.z + platform.rail < platform.front)
  for (const id of ['Port', 'Starboard']) assert(scene.getObjectByName(id))
  scene.traverse((o) => {
    if (o.isMesh) {
      assert(o.material.isMeshStandardMaterial)
      assert(o.geometry.attributes.color)
    }
  })
})

test('un tir ne traverse pas les murs, un infecté blessé peut être achevé sur le quai', () => {
  const g = descend(entry(), false)
  const walker = g.actors.find((a) => a.kind === 'walker')
  g.actors = [walker]
  g.horde = 1
  Object.assign(g.player, { x: -10, z: 6.7, yaw: 0, pitch: 0 })
  Object.assign(walker, { x: -10, z: -1 })
  step(g, { fire: true }, dt)
  assert.equal(walker.hp, 70)
  assert.equal(g.player.ammo, 29)
  Object.assign(g.player, { x: -54, z: -2.1, yaw: -Math.PI / 2, pitch: -0.05 })
  Object.assign(walker, { x: -48, z: -2.1 })
  for (let n = 0; n < 36 && walker.hp > 0; n++) step(g, { fire: true }, dt)
  assert.equal(walker.hp, 0)
  assert.equal(g.horde, 0)
  assert.equal(g.player.infectedKills, 1)
  assert.equal(g.match.players[0].state, 'alive')
})

test('la navette attendue arrive, et l’électrocution mortelle exclut toute évacuation', () => {
  const g = descend(entry(), false)
  const p = g.player
  Object.assign(p, { x: terminal.x, z: terminal.z })
  const sleeper = g.actors.find((a) => a.kind === 'sleeper' && a.x > 60)
  g.actors = [sleeper]
  g.horde = 1
  g.metro.power = true
  g.metro.clock = 8
  step(g, { use: true }, dt)
  wait(g, 180)
  assert(g.extraction.progress > 0)
  assert(!sleeper.sleep)
  wait(g, 480)
  assert.equal(g.outcome, 'extracted')
  assert(g.player.hp < 100)
  const h = descend(entry())
  Object.assign(h.player, { x: leaks[0].x, z: leaks[0].z, hp: 1, armor: 0 })
  h.metro.clock = 0.06
  step(h, {}, dt)
  assert.equal(h.outcome, 'dead')
  assert.equal(h.match.players[0].state, 'dead')
  assert.equal(h.match.stash.local, undefined)
})
