import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Box3, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { createGame, deploy, land, step } from '../src/simulation.mjs'
import { loot, survivors } from '../src/match.mjs'
import { createTeam, teamStep, snapshot } from '../src/team.mjs'
import { fieldHooks } from '../src/vehicles.mjs'
import { applyFrame } from '../src/online.mjs'
import { encode, decode } from '../scripts/relay.mjs'
import { newBase, provision } from '../src/outpost.mjs'
import { clear, distance } from '../src/sim-space.mjs'
import { spawn } from '../src/sim-actors.mjs'
import { metroStops } from '../src/metro-layout.mjs'
import { descend, ascend } from '../src/metro.mjs'
import {
  convoy,
  floatplane,
  routes,
  tools,
  service,
  portAction,
  routeGoal,
  stepRoutes,
} from '../src/evac-routes.mjs'

const dt = 1 / 60,
  use = { use: true }
const tick = (g, n = 1, commands = []) => {
  for (let i = 0; i < n && !g.outcome; i++)
    if (g.squad) teamStep(g, commands)
    else step(g, commands[0] ?? {}, dt)
}
const frame = (g, i = 0) => {
  const game = {}
  applyFrame(game, JSON.parse(JSON.stringify(snapshot(g, i))))
  return game
}
function at(p, { x, z }, dx = 0, dz = 0) {
  Object.assign(p, { x: x + dx, z: z + dz, y: 0, vy: 0 })
}
function port(start = convoy, count = 1) {
  const g =
    count === 1 ? createGame({ seed: 113, hooks: fieldHooks() }) : createTeam(Array(count).fill('rifle'), 113)
  if (count === 1) {
    deploy(g)
    land(g)
  } else {
    provision(g, newBase(), ['gate'])
    g.squad[0].z = -6
    tick(g, 1, [{ jump: true }])
    tick(g, 365)
  }
  assert.equal(g.phase, 'ground')
  Object.assign(g, { actors: [], horde: 0, actorBudget: 0, nextPack: 1e6, phaseTime: 12 })
  for (const [i, p] of (g.squad ?? [g.player]).entries()) {
    at(p, start, i - (count - 1) * 0.5)
    assert(clear(p, p, 0, 0, p.radius, g))
  }
  return g
}

test('Convoi Est · délai exact à 60 Hz, attente, dernier départ et réouverture', () => {
  assert.deepEqual(service(0), { elapsed: 0, wait: 12, left: 0, open: false, canBoard: false })
  assert.equal(service(11.999).open, false)
  for (const period of [0, 60, 3600]) {
    assert.equal(service(period + 12).canBoard, true)
    assert.equal(service(period + 24 + 1e-10).canBoard, true)
    assert.equal(service(period + 24 + dt).canBoard, false)
    assert.equal(service(period + 32).open, false)
    assert.equal(service(period + 32).wait, 40)
  }
  const g = port()
  g.phaseTime = 6
  tick(g, 1, [use])
  assert(!g.extraction)
  assert.match(g.prompt.text, /Convoi dans/)
  g.phaseTime = 24
  tick(g, 1, [use])
  assert(!g.extraction)
  assert.match(g.prompt.text, /imminent/)
  g.phaseTime = 72 - dt
  tick(g, 1, [use])
  assert.equal(g.extraction.exit, convoy)
  assert.equal(g.extraction.progress, dt / 8)
})

test('Convoi Est · dernière réservation valide et conservation du butin', () => {
  const g = port()
  loot(g.match, 'local', 237)
  g.phaseTime = 24 - dt
  tick(g, 1, [use])
  tick(g, 478)
  assert(!g.outcome)
  assert.match(routeGoal(g), /Tenez 1 s/)
  tick(g)
  assert.equal(g.outcome, 'extracted')
  assert.equal(g.match.stash.local, 237)
  assert(!survivors(g.match).some((p) => p.id === 'local'))
  tick(g, 120)
  assert.equal(g.match.stash.local, 237)
})

test('Départ contesté · intrus dans la zone, éloignement, fenêtre manquée et autre issue', () => {
  const g = port()
  tick(g, 1, [use])
  tick(g, 140)
  assert(g.extraction.progress > 0.24)
  g.actorBudget = 1
  const a = spawn(g, 'walker', { x: 104, z: 78 })
  tick(g)
  assert(g.extraction.contested)
  assert.equal(g.extraction.progress, 0)
  assert.match(routeGoal(g), /Dégagez/)
  g.actors = []
  tick(g)
  assert.equal(g.extraction.progress, dt / 8)
  at(g.player, convoy, -6)
  tick(g)
  assert(!g.extraction)
  at(g.player, convoy)
  g.actorBudget = 0
  g.phaseTime = 21
  tick(g, 1, [use])
  g.phaseTime = 32 - dt
  g.extraction.progress = 1 - dt / 8
  tick(g)
  assert(!g.extraction)
  assert(!g.outcome)
  assert(g.events.some((e) => /Hydravion A/.test(e.text)))
  assert(a.hp > 0)
})

test('Cigale · kit, réparation interrompue, reprise, moteur et évacuation', () => {
  const g = port(floatplane)
  const p = g.player
  tick(g, 1, [use])
  assert.match(g.prompt.text, /Kit moteur requis/)
  assert(!g.extraction)
  at(p, tools)
  tick(g, 1, [use])
  assert(g.transport.kit)
  assert.match(routeGoal(g), /Réparez/)
  at(p, floatplane)
  tick(g, 1, [use])
  tick(g, 110)
  assert(g.transport.repair > 0.35)
  assert(!g.transport.repaired)
  at(p, floatplane, -5)
  tick(g)
  assert(g.transport.kit)
  assert.equal(g.transport.repair, 0)
  assert.equal(g.transport.technician, null)
  at(p, floatplane)
  tick(g, 1, [use])
  tick(g, 298)
  assert(!g.transport.repaired)
  tick(g)
  assert(g.transport.repaired)
  assert.equal(g.transport.technician, null)
  assert(!g.extraction)
  tick(g, 1, [use])
  assert.equal(g.extraction.exit, floatplane)
  tick(g, 479)
  assert.equal(g.outcome, 'extracted')
})

test('Conditions de mission · aucun transport ne court-circuite les modes', () => {
  for (const exit of routes)
    for (const mode of ['infected', 'rescue', 'endless', 'horde', 'signal', 'royale', 'siege', 'factions']) {
      const g = port(exit)
      g.mode = mode
      g.transport.repaired = true
      if (mode === 'siege') g.siege = { remaining: 6 }
      portAction(g, use)
      assert(!g.extraction, mode)
      if (['royale', 'infected', 'factions'].includes(mode)) continue
      if (mode === 'siege') g.siege.remaining = 0
      if (mode === 'signal') g.mission.transmitted = true
      if (mode === 'horde') g.player.infectedKills = g.quota
      if (mode === 'rescue') g.sos = { phase: 'saved' }
      if (mode === 'endless') g.wave = 4
      assert(portAction(g, use), mode)
      assert.equal(g.extraction.exit, exit)
    }
})

test('K · la traversée de M2 conserve le kit et suspend les horaires de surface', () => {
  const g = port(tools)
  tick(g, 1, [use])
  const clock = g.phaseTime
  assert(g.transport.kit)
  descend(g, metroStops[0])
  tick(g, 120)
  assert.equal(g.phase, 'metro')
  ascend(g, metroStops[1])
  assert.equal(g.phaseTime, clock)
  assert(g.transport.kit)
})

test('Coop · de deux à quatre passagers actifs dans le même cercle tout le long', () => {
  for (const n of [2, 3, 4]) {
    const g = port(convoy, n)
    const q = g.squad[n - 1]
    tick(g, 1, [use])
    tick(g, 75)
    assert.equal(frame(g, 1).extraction.exit, convoy)
    assert(g.extraction.progress > 0.15)
    q.disconnected = true
    tick(g)
    assert.equal(g.extraction.progress, 0)
    q.disconnected = false
    at(q, convoy, -6)
    tick(g)
    assert.equal(g.extraction.progress, 0)
    assert.match(routeGoal(frame(g)), /Tous à pied/)
    at(q, convoy)
    tick(g, 480)
    assert.equal(g.outcome, 'extracted')
  }
})

test('Coop · blessé sur l’épaule, transport au convoi et un seul sauvetage', () => {
  const g = port(convoy, 2)
  const q = g.squad[1]
  Object.assign(q, { hp: 0, down: 26 })
  tick(g, 1, [{ carry: true }])
  assert.equal(q.carryPose, 'shouldered')
  tick(g, 1, [use])
  tick(g, 479)
  assert.equal(g.outcome, 'extracted')
  assert.equal(g.rescues, 1)
})

test('Coop · kit partagé, relève du mécanicien, reprise du relais en cours de réparation et en évacuation', () => {
  let g = port(tools, 4)
  const resume = () => decode(encode({ id: 'cigale', g })).g
  tick(g, 1, [{}, use])
  assert(frame(g, 2).transport.kit)
  for (const p of g.squad) at(p, floatplane, p.slot - 1)
  tick(g, 1, [use, use, use, use])
  assert.equal(g.transport.technician, 0)
  tick(g, 32)
  g.squad[0].disconnected = true
  tick(g)
  assert.equal(g.transport.repair, 0)
  g.squad[0].disconnected = false
  tick(g, 1, [{}, {}, {}, use])
  assert.equal(g.transport.technician, 3)
  tick(g, 142)
  const progress = g.transport.repair
  g = resume()
  assert.equal(g.transport.repair, progress)
  tick(g, 157)
  assert(g.transport.repaired)
  tick(g, 1, [{}, {}, use])
  assert.equal(frame(g, 3).extraction.exit, floatplane)
  tick(g, 57)
  g = resume()
  tick(g, 422)
  assert.equal(g.outcome, 'extracted')
})

test('Embarquement · un passager motorisé ou un cinquième siège bloque le départ', () => {
  const g = port(convoy, 4)
  g.squad.push({ ...g.squad[3], slot: 4 })
  assert(portAction(g, use))
  assert(!g.extraction)
  g.squad.pop()
  assert(portAction(g, use))
  g.squad[3].vehicleId = 37
  assert.equal(stepRoutes(g, dt), 'waiting')
  assert.equal(g.extraction.progress, 0)
  g.squad[3].vehicleId = null
  assert.equal(stepRoutes(g, dt), 'waiting')
  assert(g.extraction.progress > 0)
})

test('Actifs 3D · coque double flotteur et convoi animables à taille réelle', async () => {
  const bytes = await readFile(new URL('../src/art/evac.glb', import.meta.url))
  assert(bytes.length < 1200000)
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '')
  const size = (name) => new Box3().setFromObject(scene.getObjectByName(name)).getSize(new Vector3())
  assert(size('Cigale').z >= 14)
  assert(size('Calanques').x > 8)
  assert(size('Pneu').y > 1.17)
  assert(size('Porte').x > 0.8)
  assert(size('Helice').y > 2.65)
  scene.traverse((o) => {
    if (!o.isMesh) return
    assert(o.material.isMeshStandardMaterial)
    assert(o.geometry.attributes.position.array.every(Number.isFinite))
  })
})

test('Port · courses continues vers C et de K à A, défense au fusil avec renforts actifs', (t) => {
  for (const destination of routes) {
    const g = port(destination === convoy ? { x: 78, z: 78 } : tools)
    const p = g.player
    g.actorBudget = 40
    const walk = () => {
      for (let i = 0; i < 600; i++) {
        if (distance(p, destination) < 0.44) return
        p.yaw = Math.atan2(p.x - destination.x, p.z - destination.z)
        tick(g, 1, [{ forward: 1, sprint: true }])
      }
      assert.fail('Zone inaccessible')
    }
    if (destination === floatplane) {
      tick(g, 1, [use])
      assert(g.transport.kit)
      walk()
      tick(g, 1, [use])
      tick(g, 299)
      assert(g.transport.repaired)
    } else walk()
    tick(g, 1, [use])
    assert.equal(g.extraction.exit, destination)
    assert(g.actors.length)
    const begin = g.time
    for (let i = 0; i < 600 && !g.outcome; i++) {
      const target = g.actors
        .filter((a) => a.hp && clear(p, a, 1.6, a.y + 1.32, 0, g))
        .sort((a, b) => distance(a, p) - distance(b, p))[0]
      if (target) {
        p.yaw = Math.atan2(p.x - target.x, p.z - target.z)
        p.pitch = Math.atan2(target.y + target.height * 0.78 - 1.6, distance(p, target))
      }
      tick(g, 1, [{ fire: !!target, aim: true }])
    }
    assert.equal(g.outcome, 'extracted')
    assert(p.ammo < 30)
    assert(p.infectedKills > 0)
    t.diagnostic(
      destination.name +
        ' · ' +
        p.infectedKills +
        ' infecté(s), ' +
        (g.time - begin + dt).toFixed(2) +
        ' s de défense',
    )
  }
})
