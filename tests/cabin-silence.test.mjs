import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createActor } from '../src/models-actors.mjs'
import { createGame, step } from '../src/simulation.mjs'
import { turnPatient } from '../src/cabin-wake.mjs'
import { hearCabin, listenToCabin, cabinProfile, reachOfSound } from '../src/cabin-acoustics.mjs'
import { createTeam, teamStep, snapshot } from '../src/team.mjs'
import { applyFrame } from '../src/online.mjs'
import { provision, newBase } from '../src/outpost.mjs'
import { encode, decode } from '../scripts/relay.mjs'
import { wound } from '../src/sim-damage.mjs'

const dt = 1 / 60
const flights = ['cargo', 'civil', 'aid']
const start = (flight, seed = 1) => createGame({ flight, seed, cinema: false, halo: true })
const frame = (g) => JSON.parse(JSON.stringify(snapshot(g, 0)))

test('chaque appareil varie les emplacements et permet de rester silencieux jusqu’à la dernière alarme', () => {
  for (const flight of flights) {
    const initial = new Set()
    for (let i = 1; i < 40; i++) {
      const a = start(flight, i).actors[0]
      initial.add(a.z)
    }
    assert.ok(initial.size >= 4)
    for (const crouch of [false, true]) {
      const g = start(flight)
      const a = g.actors[0]
      const at = crouch ? cabinProfile(g).limit : a.bunk.alarm
      while (g.phaseTime < at - dt * 0.3 && !a.rise) step(g, { crouch }, dt)
      assert.ok(Math.abs(g.phaseTime - at) < dt)
      if (!a.rise) step(g, { crouch }, dt)
      assert.equal(a.bunk.trigger, 'alarme')
    }
  }
})

test('portées des pas, des bagages et du moteur par appareil, avec une seule percussion par bagage', () => {
  const ranges = []
  for (const flight of flights) {
    const g = start(flight)
    const { period, bags } = cabinProfile(g)
    const outer = reachOfSound(g, 'pas')
    ranges.push(outer)
    const testNoise = (t) => {
      g.phaseTime = t
      g.footPulse = []
      const a = { x: 0, z: outer * 0.8, bunk: { alarm: 35 } }
      const p = { hp: 100, x: 0, z: 0, speed: 4, crouch: 0 }
      let wake
      for (let i = 0; i < 60; i++) wake ??= listenToCabin(g, a, hearCabin(g, [p], dt), dt)
      return wake
    }
    assert.equal(testNoise(0), 'pas')
    assert.equal(testNoise(period * 0.5), undefined)
    assert.ok(reachOfSound(g, 'pas') < outer * 0.6)
    const [x, z] = bags[0]
    const p = { hp: 100, x, z, speed: 3, crouch: 0 }
    const sounds = []
    for (let i = 0; i < 100; i++) {
      g.phaseTime = i * dt
      sounds.push(...hearCabin(g, [p], dt).filter((o) => o.source === 'bagage'))
    }
    assert.equal(sounds.length, 1)
    assert.equal(g.events.filter((e) => e.type === 'bagFall').length, 1)
    assert.equal(listenToCabin(g, { x: x + 2, z, bunk: { alarm: 100 } }, sounds, dt), 'bagage')
  }
  assert.equal(new Set(ranges).size, flights.length)
})

test('les temps de réaction à 3 m distinguent marche, course et choc près du régime moteur maximal', () => {
  const results = []
  for (const flight of flights) {
    const g = start(flight)
    const { period, bags } = cabinProfile(g)
    const times = []
    for (const source of ['pas', 'course', 'bagage'])
      for (const origin of [0, period / 2]) {
        g.footPulse = []
        g.hearing = null
        const bag = source === 'bagage'
        const [x, z] = bag ? bags[0] : [0, 0]
        const target = { x: x + (bag ? 4 : 3), z: bag ? z - 0.25 : z, bunk: { alarm: 100 } }
        const p = { hp: 100, x, z, speed: source === 'course' ? 6 : 4, crouch: 0 }
        for (let i = 0; i < 120; i++) {
          g.phaseTime = origin + i * dt
          const sounds = hearCabin(g, [p], dt).filter((o) => o.source === source)
          if (listenToCabin(g, target, sounds, dt)) {
            times.push(i + 1)
            break
          }
        }
      }
    results.push(times)
  }
  assert.deepEqual(results, [
    [32, 63, 16, 31, 21, 21],
    [47, 94, 31, 31, 21, 21],
    [32, 63, 16, 31, 21, 21],
  ])
})

test('le silence est collectif et la relève du serveur conserve la chute et le décompte des pas', () => {
  for (const flight of flights) {
    const g = createTeam(['rifle', 'smg'], 36, flight)
    provision(g, newBase(), [])
    const low = [{ crouch: true }, { crouch: true }]
    for (let i = 0; i < 200; i++) teamStep(g, low)
    assert.ok(g.hearing.masked)
    assert.equal(g.actors[0].rise, 0)
    teamStep(g, [{ crouch: true }, {}])
    for (let i = 0; i < 30; i++) teamStep(g, [{ crouch: true }, {}])
    assert.ok(g.actors[0].rise > 0)
    const [x, z] = cabinProfile(g).bags[0]
    hearCabin(g, [{ x, z, hp: 100, speed: 4 }], dt)
    const copy = decode(encode({ id: 'bagage', g })).g
    assert.deepEqual(copy.footPulse, g.footPulse)
    for (let i = 0; i < 70; i++) {
      teamStep(g)
      teamStep(copy)
      assert.deepEqual(snapshot(g, 0).hearing, snapshot(copy, 0).hearing)
    }
    assert.deepEqual(snapshot(g, 0).actors, snapshot(copy, 0).actors)
  }
})

test('siège et brancard, continuité des os, de la tenue et des blessures jusqu’à la mort', () => {
  for (const flight of ['civil', 'aid']) {
    const g = start(flight)
    const p = g.flight.passengers.find((a) => a.section === 'cabine')
    const rig = createActor('passenger', p.id)
    const mesh = rig.children[0].children[0]
    const { impact, trauma } = p
    const body = () => {
      rig.position.set(p.x, p.y, p.z)
      rig.rotation.y = p.yaw
      rig.userData.animate({ ...p, time: g.time, world: g })
      return ['head', 'hand-1', 'hand1', 'ankle-1', 'ankle1'].map((j) =>
        rig.getObjectByName(j).getWorldPosition(new Vector3()),
      )
    }
    const before = body()
    assert.equal(turnPatient(g, 'cabine'), p)
    assert.equal(p.impact, impact)
    assert.equal(p.trauma, trauma)
    for (const [i, v] of body().entries()) assert.ok(v.distanceTo(before[i]) < 0.001)
    for (let i = 0; i < 235; i++) {
      if (i === 151) wound(g, g.player, p, 240)
      step(g, {}, dt)
      body()
      assert.equal(rig.children[0].children[0], mesh)
    }
    assert.ok(p.dead)
    rig.userData.dispose()
  }
})

test('à distance, l’identité du voyageur survit au changement de liste et à une reconnexion', () => {
  for (const flight of ['civil', 'aid']) {
    const g = createTeam(['rifle', 'smg'], 36, flight)
    provision(g, newBase(), [])
    const local = {}
    applyFrame(local, frame(g))
    const p = local.flight.passengers.find((a) => a.section === 'cabine')
    turnPatient(g, 'cabine')
    for (let i = 0; i < 15; i++) teamStep(g)
    applyFrame(local, frame(g))
    assert.equal(
      local.actors.find((a) => a.id === p.id),
      p,
    )
    assert.equal(p.converted, true)
    assert.ok(p.impact && p.trauma && p.rise > 0)
    const joined = {}
    applyFrame(joined, frame(g))
    assert.deepEqual(
      joined.actors.find((a) => a.id === p.id),
      p,
    )
  }
})
