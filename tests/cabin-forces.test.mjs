import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import { createGame, step } from '../src/simulation.mjs'
import { createTeam, teamStep, snapshot } from '../src/team.mjs'
import { newBase, provision } from '../src/outpost.mjs'
import { recoveryCapture } from '../src/models-capture.mjs'
import { createActor } from '../src/models-actors.mjs'
import { cargo, supply } from '../src/cargo-layout.mjs'
import { cargoFloor } from '../src/air-contact.mjs'
import { rows } from '../src/flight-layout.mjs'
import { wakeCabin, turnPatient } from '../src/cabin-wake.mjs'
import { cabinProfile, hearCabin } from '../src/cabin-acoustics.mjs'
import { cabinInertia } from '../src/cabin-dynamics.mjs'
import { cabinBags } from '../src/cabin-baggage.mjs'
import { encode, decode } from '../scripts/relay.mjs'

const dt = 1 / 60
const flights = ['cargo', 'civil', 'aid']
const sides = [-1, 1]
const start = (flight) => createGame({ flight, seed: 1, cinema: false, halo: true })
const palm = (model, s) =>
  model.getObjectByName('hand' + s).localToWorld(new Vector3(-s * 0.035, -0.054, -0.014))
function checkWake(g, a, model, occupied = false) {
  const x = a.x,
    z = a.z,
    seat = a.rest === 'seat'
  if (occupied) Object.assign(g.player, { x: Math.sign(x) * 0.25, z })
  g.noise = { x, z, until: 0.22 }
  let samples = 0
  const previous = []
  for (let i = 0; i < 190; i++) {
    g.phaseTime = g.time = i * dt
    wakeCabin(g, dt)
    if (!a.rest) break
    model.position.set(a.x, a.y, a.z)
    model.rotation.y = a.yaw
    model.userData.animate({ ...a, time: g.time, world: g })
    if (a.rise < (seat ? 0.2 : 0.224) || a.rise > (seat ? 0.313 : 0.272)) continue
    for (const [j, s] of sides.entries()) {
      const q = palm(model, s)
      if (previous[j])
        assert.ok(Math.hypot(previous[j].x - q.x, previous[j].z - q.z) < 0.001, 'glissement de la paume')
      previous[j] = q
      if (seat && g.flight) {
        const rail = Math.sign(x) * (s === Math.sign(x) ? 1.336 : 0.699)
        assert.ok(Math.abs(q.x - rail) < 0.036)
        assert.ok(Math.abs(q.z - z + 0.083) < 0.257)
        assert.ok(Math.abs(q.y - 0.6875) < 0.001)
      } else if (seat) {
        assert.ok(Math.abs(q.x) > 1.106 && Math.abs(q.x) < 1.502)
        const u = (Math.abs(q.x) - 1.106) / 0.396
        const y =
          cargo.seat -
          0.039 * Math.sin(Math.PI * u) * Math.cos(((q.z - z) * Math.PI) / 0.579) +
          0.003 * Math.cos(23 * u)
        assert.ok(Math.abs(q.y - y) < 0.001)
      } else {
        const y = a.litter ? 0.724 : cargoFloor(g, q.z)
        assert.ok(Math.abs(q.y - y) < 0.001, 'hauteur contre le sol ou le lit')
      }
    }
    samples++
  }
  assert.ok(samples >= (occupied ? 48 : 5), 'appui maintenu pendant la charge')
  assert.equal(a.rest, undefined)
}

test('mains sur chaque siège côté allée et chaque toile disponible des deux côtés, avec et sans attente', () => {
  const model = createActor('walker', 11)
  for (const flight of ['cargo', 'civil']) {
    for (const side of sides) {
      const seats =
        flight === 'civil'
          ? rows
          : Array.from(
              { length: 16 },
              (_, i) => cargo.hinge + (cargo.floor * 1.25) / 12 + cargo.pitch * (i + 0.5),
            ).filter((z) => Math.abs(z - (side < 0 ? supply.z : 4.81)) >= 0.72)
      for (const [i, z] of seats.entries()) {
        const g = start(flight)
        const a = g.actors[0]
        const x = side * Math.abs(a.x),
          angle = flight === 'cargo' ? (side * Math.PI) / 2 : 0
        Object.assign(a, { x, seatOrigin: x, z, yaw: angle })
        Object.assign(a.bunk, { x, z, angle })
        checkWake(g, a, model, i % 2 === 0)
      }
    }
  }
  model.userData.dispose()
})

test('appuis pendant le réveil sur la rampe et au sol, sur le siège et le brancard contaminés', () => {
  for (const [flight, index] of [
    ['cargo', 1],
    ['aid', 0],
    ['civil', null],
    ['aid', null],
  ]) {
    const g = start(flight)
    const a = index === null ? turnPatient(g, 'cabine') : g.actors[index]
    const model = createActor(a.converted ? 'passenger' : a.kind, a.id)
    checkWake(g, a, model)
    model.userData.dispose()
  }
})

test('la pente agit sur les bagages sans caméra, avec rebond et reprise exacte sur les trois vols', () => {
  for (const flight of flights) {
    const g = start(flight)
    const root = new Group()
    const render = cabinBags(root, {})
    let far = 0,
      rebound = false
    for (let i = 0; i < 430; i++) {
      g.phaseTime += dt
      hearCabin(g, [g.player], dt)
      render(g)
      for (const [j, b] of g.hearing.bags.entries()) {
        const [x, z] = cabinProfile(g).bags[j]
        far = Math.max(far, Math.hypot(b.x - x, b.z - z))
        rebound ||= b.bump != null
        const object = root.getObjectByName('bagage-' + j)
        assert.equal(object.position.x, b.x)
        assert.ok(Math.abs(object.position.z + 0.118 - b.z) < 0.0001)
        assert.ok(Math.abs(b.x) < (flight === 'cargo' ? 0.92 : flight === 'aid' ? 0.68 : 0.5))
      }
    }
    assert.ok(far > 0.33, flight)
    // The wider cargo bay leaves enough runout for this first gust.
    if (flight !== 'cargo') assert.ok(rebound, flight)
    const server = createTeam(['rifle', 'smg'], 36, flight)
    provision(server, newBase(), [])
    const commands = [{ crouch: true }, { crouch: true }]
    for (let i = 0; i < 260; i++) teamStep(server, commands)
    const copy = decode(encode({ id: 'turbulence', g: server })).g
    for (let i = 0; i < 170; i++) {
      teamStep(server, commands)
      teamStep(copy, commands)
    }
    assert.deepEqual(snapshot(server, 0).hearing, snapshot(copy, 0).hearing)
  }
})

test('la charge verticale fait fléchir les genoux tout en gardant les chevilles en appui', () => {
  const g = start('cargo')
  const actor = createActor('walker', 34)
  let deepest = 0,
    side = 0,
    base
  for (let i = 0; i < 330; i++) {
    g.phaseTime = g.time = i * dt
    actor.userData.animate({ time: g.time, world: g })
    const hips = actor.getObjectByName('hips').getWorldPosition(new Vector3())
    base ??= hips
    deepest = Math.max(deepest, base.y - hips.y)
    side = Math.max(side, Math.abs(hips.x - base.x))
    for (const s of sides) {
      const ankle = actor.getObjectByName('ankle' + s).getWorldPosition(new Vector3())
      assert.ok(Math.abs(ankle.y - 0.117) < 0.001)
    }
  }
  assert.ok(side > 0.021 && deepest > 0.02)
  actor.userData.dispose()
})

test('le sprint dérive pendant le roulis, le profil bas préserve la ligne dans les trois cabines', () => {
  for (const flight of flights) {
    const g = start(flight)
    const low = start(flight)
    const origin = flight === 'cargo' ? 2.74 : flight === 'civil' ? 3.31 : 3.88
    for (const run of [g, low]) {
      run.actors = []
      run.phaseTime = run.time = origin
      run.player.z = 5.43
      for (let i = 0; i < 22; i++) step(run, { forward: 1, sprint: run === g, crouch: run === low }, dt)
    }
    assert.ok(Math.abs(cabinInertia(g).bank) > 0.02)
    assert.ok(Math.abs(g.player.x) > 0.04, flight)
    assert.ok(Math.abs(low.player.x) < 0.001)
  }
})

test('FAIR 1 · reprise après réception, étendue des bras et transfert du poids identiques à 30, 60 et 120 Hz', () => {
  const first = recoveryCapture(0, new Float32Array(11))
  const extension = recoveryCapture(0.1, new Float32Array(11))
  const stable = recoveryCapture(1, new Float32Array(11))
  assert.ok(first[10] > 0.3 && Math.abs(stable[10]) < 0.001)
  assert.ok(extension[4] - first[4] > 0.75 && extension[6] < extension[9])
  const poses = []
  for (const hz of [30, 60, 120]) {
    const g = start('cargo')
    const actor = createActor('walker', 41)
    let lowest = 1
    const anchors = new Map()
    const sample = []
    for (let frame = 0; frame < 3 * hz; frame++) {
      g.phaseTime = g.time = 2 + frame / hz
      actor.userData.animate({ time: g.time, world: g })
      const hips = actor.getObjectByName('hips').getWorldPosition(new Vector3())
      lowest = Math.min(lowest, hips.y)
      for (const s of sides) {
        const ankle = actor.getObjectByName('ankle' + s).getWorldPosition(new Vector3())
        if (!anchors.has(s)) anchors.set(s, ankle)
        assert.ok(ankle.distanceTo(anchors.get(s)) < 0.001)
        if (frame % (hz / 30) === 0) sample.push(palm(actor, s))
      }
    }
    assert.ok(lowest < 0.81)
    poses.push(sample)
    actor.userData.dispose()
  }
  for (let i = 0; i < poses[0].length; i++)
    for (const p of poses.slice(1)) assert.ok(p[i].distanceTo(poses[0][i]) < 0.001)
})
