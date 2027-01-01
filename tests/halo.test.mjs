import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame, step, deploy, land } from '../src/simulation.mjs'
import { createTeam, teamStep, snapshot } from '../src/team.mjs'
import { applyFrame } from '../src/online.mjs'
import { height, flightPath, AUTO, INTRO } from '../src/halo.mjs'
import { clear } from '../src/sim-space.mjs'
import { profile, loadout, commitEquipment, record } from '../src/profile.mjs'
import { rescuePoint, followContact, helpContact } from '../src/channels.mjs'
import { stations } from '../src/flight-layout.mjs'
const dt = 1 / 60

test('Les anciens profils découvrent le survol et mémorisent le choix express', () => {
  assert.equal(profile({ mode: 'classic' }).halo, true)
  assert.equal(profile({ halo: false }).halo, false)
})
test('Le survol ne consomme ni le temps de survie ni les actions du joueur', () => {
  for (const flight of ['cargo', 'civil', 'aid']) {
    const g = createGame({ halo: true, flight, seed: 66 })
    const initial = JSON.stringify(g.player)
    for (let j = 0; j < 310; j++) step(g, {}, dt)
    assert.ok(g.intro > 0 && g.intro < 0.3)
    assert.equal(g.phaseTime, 0)
    assert.equal(g.time, 0)
    step(g, { fire: true, jump: true }, dt)
    assert.equal(g.intro, 0)
    assert.equal(JSON.stringify(g.player), initial)
    step(g, { forward: 1 }, dt)
    assert.equal(g.phaseTime, dt)
    if (g.flight) assert.equal(g.flight.altitude, flightPath(g).altitude)
  }
})
test('HALO · chute, prise au vent, freinage et contact au sol, à soixante pas par seconde', (t) => {
  for (const [name, opts] of Object.entries({
    express: { express: true },
    secours: {},
    plongeon: { sprint: true },
    manuel: { open: 300 },
    précoce: { open: 1 },
    freiné: { open: 300, aim: true },
  })) {
    const g = createGame({ mode: 'classic', halo: !opts.express, seed: 7643 })
    const path = flightPath(g)
    deploy(g)
    const p = g.player,
      d = p.descent
    assert.equal(p.x, path.x)
    assert.equal(p.z, path.z)
    assert.equal(p.y, height(path.altitude))
    const stages = new Set(),
      log = []
    let ticks = 0,
      max = 0
    while (g.phase === 'drop' && ticks < 4800) {
      const prior = d.altitude
      step(g, { jump: ticks === opts.open, sprint: opts.sprint, aim: opts.aim }, dt)
      max = Math.max(d.speed, max)
      if (!stages.has(d.stage)) log.push([d.stage, Math.ceil(d.altitude)])
      stages.add(d.stage)
      assert.ok(d.altitude <= prior)
      assert.ok(d.open >= 0 && d.open <= 1)
      ++ticks
    }
    assert.equal(g.phase, 'ground')
    assert.equal(p.y, 0)
    assert.equal(d.automatic, !opts.open)
    assert.equal(d.open, 1)
    if (opts.express) assert.ok(Math.abs(ticks - 360) <= 1)
    else {
      for (const k of ['fall', 'opening', 'glide', 'flare', 'landed'])
        assert.ok(stages.has(k), name + ' ' + k)
      if (!opts.open) assert.ok(d.openedAt <= AUTO && d.openedAt > AUTO - 7)
    }
    t.diagnostic(
      name +
        ' · ' +
        (ticks * dt).toFixed(2) +
        ' s · pic ' +
        (max * 3.6).toFixed(1) +
        ' km/h · ' +
        log.map(([k, a]) => k + ' ' + a).join(', '),
    )
  }
})
test('Les trois vols arrivent sur chaque terrain, y compris après un virage à pleine vitesse', () => {
  for (const mode of ['classic', 'alps', 'paris'])
    for (const flight of ['cargo', 'civil', 'aid'])
      for (const side of [-1, 0, 1]) {
        const g = createGame({ mode, flight, seed: 11, halo: true })
        g.phaseTime = 13
        deploy(g)
        let ticks = 0
        while (g.phase === 'drop' && ticks++ < 2400)
          step(g, { right: side, forward: side ? 1 : 0, sprint: side === 1 }, dt)
        assert.equal(g.phase, mode === 'classic' ? 'ground' : mode)
        assert.ok(clear(g.player, g.player, 0.6, 0.6, 0.27, g), mode + ' ' + flight + ' ' + side)
        assert.equal(g.events.filter((e) => e.type === 'land').length, 1)
      }
})
test('L’escouade conserve ses voiles indépendantes, attend la dernière et initialise une seule mission', () => {
  for (const op of ['port', 'bunker', 'alps']) {
    const g = createTeam(['rifle', 'smg'], 12, 'cargo', false, op)
    g.halo = true
    g.intro = INTRO
    teamStep(g, [])
    assert.equal(g.time, 0)
    teamStep(g, [{ jump: true }])
    assert.equal(g.intro, 0)
    g.player.z = -6
    teamStep(g, [{ jump: true }])
    assert.equal(g.phase, 'drop')
    let n = 0,
      waiting = 0
    while (g.phase === 'drop' && n++ < 2000) {
      teamStep(g, [{ jump: n === 40 }, { sprint: true }])
      if (g.squad[1].descent.landed && g.phase === 'drop') waiting++
      if (n === 100) {
        const client = {}
        applyFrame(client, JSON.parse(JSON.stringify(snapshot(g, 0))))
        assert.equal(client.player.descent.automatic, false)
        assert.equal(client.mates[0].descent.stage, 'fall')
        assert.equal(client.halo, true)
      }
    }
    assert.ok(waiting > 30)
    assert.equal(g.phase, op === 'alps' ? 'alps' : 'ground')
    assert.equal(g.events.filter((e) => e.type === 'land').length, 1)
    assert.ok(g.squad.every((p) => p.descent.landed))
  }
})
test('Aster 07 · continuité du premier blessé, garde de Saint-Roch et inventaire à usage unique', () => {
  const g = createGame({ flight: 'aid', mode: 'classic', seed: 1 })
  g.actors = []
  const a = g.flight.passengers[0],
    p = g.player
  p.x = 0
  p.z = a.z
  step(g, { use: true }, dt)
  for (let i = 0; i < 590; i++) step(g, {}, dt)
  assert.equal(g.flight.saved, 1)
  p.x = -1.1 * g.flight.side
  p.z = stations[1]
  step(g, { jump: true }, dt)
  assert.equal(g.phase, 'drop')
  land(g)
  assert.equal(g.sos.ally.id, a.id)
  assert.equal(g.sos.transfer.litter, a.litter)
  const abandoned = profile()
  record(abandoned, { ...g, outcome: 'dead' })
  assert.equal(abandoned.abandoned, 1)
  assert.equal(abandoned.carePack, false)
  Object.assign(p, { x: g.sos.ally.x, z: g.sos.ally.z })
  helpContact(g, { use: true })
  const target = rescuePoint(g)
  assert.equal(target.name, 'Saint-Roch')
  Object.assign(p, target)
  Object.assign(g.sos.ally, target)
  for (let i = 0; i < 125; i++) followContact(g, dt)
  p.z -= 7
  followContact(g, dt)
  assert.equal(g.sos.time, 0)
  p.z += 7
  for (let i = 0; i < 310; i++) followContact(g, dt)
  assert.equal(g.sos.phase, 'saved')
  const data = profile()
  const original = loadout(data).medkits
  g.outcome = 'extracted'
  record(data, g)
  record(data, g)
  assert.equal(data.admissions, 1)
  assert.equal(loadout(profile(data)).medkits, original + 1)
  commitEquipment(data, g)
  assert.equal(loadout(data).medkits, original)
})
