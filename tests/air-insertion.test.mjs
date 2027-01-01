import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, step, deploy } from '../src/simulation.mjs'
import { exitPose, aircraftMotion, releaseTime } from '../src/exit-path.mjs'
import { layers, weatherVolume } from '../src/cloud-banks.mjs'
import { terraceAt, terraces, glideWind, ropeEnd } from '../src/terraces.mjs'
import { stations } from '../src/flight-layout.mjs'
import { clear, walkingSpace } from '../src/sim-space.mjs'
import { createTeam, snapshot, teamStep } from '../src/team.mjs'
import { applyFrame } from '../src/online.mjs'
import { fieldHooks } from '../src/vehicles.mjs'
const dt = 1 / 60

test('Les deux bancs de nuages sont distincts, franchis sous voile et en chute libre', () => {
  const noise = weatherVolume()
  assert.equal(noise.image.data.length, 32 ** 3)
  assert.ok(new Set(noise.image.data).size > 250)
  assert.ok(layers[0].center - layers[0].half > layers[1].center + layers[1].half)
  for (const manual of [true, false]) {
    const g = createGame({ halo: true, seed: 7965 })
    deploy(g)
    const passes = new Set()
    for (let i = 0; g.phase === 'drop' && i < 1800; i++) {
      step(g, { jump: manual && i === 110 }, dt)
      const p = g.player
      for (const b of layers)
        if (Math.abs(p.y - b.center) < b.half) {
          passes.add(b)
          assert.equal(p.descent.stage, manual ? 'glide' : 'fall')
        }
    }
    assert.equal(passes.size, 2)
  }
  noise.dispose()
})

for (const flight of ['cargo', 'civil', 'aid']) {
  test('Franchissement · regard, déplacement, dégagement et reprise · ' + flight, () => {
    for (const late of [false, true]) {
      const g = createGame({ flight, halo: true, cinema: false, seed: 37 })
      const p = g.player
      const f = g.flight
      Object.assign(p, { yaw: 0.63, pitch: -0.29 })
      if (!late)
        if (f) Object.assign(p, { x: -1.14 * f.side, z: stations[1] + 0.24 })
        else p.z = -4.11
      if (late) g.phaseTime = f?.duration ?? 24
      const at = { ...p }
      step(g, { jump: !late }, dt)
      assert.equal(g.phase, 'drop')
      const a = g.insert
      const edge = exitPose(g, p)
      assert.ok(Math.hypot(edge.x - a.x - at.x, edge.y - a.y - at.y, edge.z - a.z - at.z) < 1e-6)
      assert.equal(at.pitch, p.pitch)
      assert.equal(at.yaw, p.yaw)
      let last = edge,
        cleared = false
      for (let i = 0; i < 240; i++) {
        step(g, {}, dt)
        const pose = exitPose(g, p)
        const q = pose ?? p
        assert.ok(Math.hypot(q.x - last.x, q.y - last.y, q.z - last.z) < 0.63)
        if (!pose) break
        const local = aircraftMotion(g)
        const x = q.x - local.x,
          z = q.z - local.z
        if (f && Math.abs(x) > 2.08 && Math.abs(x) < 2.35 && pose.age < 0.03) {
          assert.ok(Math.abs(z - stations[1]) < 0.07)
          cleared = true
        } else if (!f && z < -8.13) cleared = true
        if (releaseTime(g) < 0) assert.ok(pose.y >= local.y - 0.001)
        if (i % 20 === 0) {
          const copy = JSON.parse(JSON.stringify({ insert: a, phaseTime: g.phaseTime }))
          assert.deepEqual(exitPose(copy, p), pose)
        }
        last = pose
      }
      assert.equal(cleared, true)
      assert.ok(!exitPose(g, p))
    }
  })
}

test('Porte 2 · la commande anticipée ouvre la voile après avoir franchi le cadre', () => {
  for (const flight of ['civil', 'aid']) {
    const g = createGame({ flight, halo: true, cinema: false, seed: 98 })
    const p = g.player
    const f = g.flight
    f.opened = true
    Object.assign(p, { x: 1.21 * f.side, z: stations[0] })
    step(g, { jump: true }, dt)
    assert.equal(g.phase, 'drop')
    assert.equal(g.insert.exit.side, f.side)
    step(g, { jump: true }, dt)
    assert.equal(p.descent.pending, true)
    assert.equal(p.descent.openedAt, 0)
    while (releaseTime(g) < 0) {
      assert.equal(p.descent.open, 0)
      step(g, {}, dt)
    }
    assert.ok(p.descent.open > 0)
    assert.equal(p.descent.automatic, false)
  }
})

test('Un barrage au pied de la corde garde le joueur sur la dalle et l’autre côté reste libre', () => {
  const b = terraces[2]
  const g = createGame({ halo: true, cinema: false, seed: 56 })
  const p = g.player
  deploy(g)
  g.phaseTime = 17
  Object.assign(p, { x: b.box.x, z: b.box.z, y: b.box.h + 0.01 })
  Object.assign(p.descent, { altitude: p.y, speed: 5, open: 1, openedAt: 400, entry: 45 })
  step(g, {}, dt)
  g.actors.length = 0
  assert.equal(p.parkour?.terrace, b.id)
  g.destructibles.push({ ...ropeEnd(b.lines[0]), w: 1, d: 1, h: 2, hp: 100 })
  g.coverVersion++
  for (let i = 0; i < 180; ++i) step(g, { forward: 1 }, dt)
  assert.equal(p.parkour.kind, 'roof')
  assert.equal(p.y, b.box.h)
  assert.ok(g.events.some((e) => e.text?.startsWith('Rappel bloqué')))
  for (let i = 0; i < 480 && p.parkour; i++) {
    const l = b.lines[1]
    step(g, { right: -1, forward: Math.max(-1, Math.min(1, (p.z - l.z) * 2)) }, dt)
  }
  assert.equal(p.y, 0)
  assert.equal(p.parkour, null)
})

test('Le vent près du mur dévie le parachute et se calme en fin de freinage', () => {
  const g = { halo: true, seed: 87, weather: { rain: 0.56 } }
  const p = { x: -32, z: 9 }
  const high = glideWind(g, p, { elapsed: 9, altitude: 32 })
  const low = glideWind(g, p, { elapsed: 9, altitude: 14 })
  assert.ok(low.z > high.z)
  assert.ok(low.x < high.x)
  assert.equal(Math.abs(glideWind(g, p, { elapsed: 9, altitude: 15, ground: 15 }).x), 0)
})

function steer(p, target, tick) {
  const d = p.descent,
    wind = d.wind ?? { x: 0, z: 0 }
  const speed = d.open ? 10.5 : 8
  const dx = (target.x - p.x) * 1.7 - wind.x
  const dz = (target.z - p.z) * 1.7 - wind.z
  const scale = Math.max(speed, Math.hypot(dx, dz))
  return { right: dx / scale, forward: -dz / scale, jump: tick === 310 }
}

test('Les huit toits et leurs seize rappels rejoignent une rue praticable sans saut de position', (t) => {
  for (const roof of terraces) {
    for (const line of roof.lines) {
      const g = createGame({ halo: true, cinema: false, seed: 7965, hooks: fieldHooks() })
      const p = g.player
      p.z = -4.27
      step(g, { jump: true }, dt)
      let n = 0
      while (g.phase === 'drop' && n++ < 2200) {
        const { x, z } = p
        step(g, steer(p, roof.box, n), dt)
        assert.ok(Math.hypot(p.x - x, p.z - z) < 0.25, roof.name)
      }
      assert.equal(g.phase, 'ground')
      assert.equal(p.parkour?.terrace, roof.id, roof.name)
      assert.equal(terraceAt(p).id, roof.id)
      assert.equal(p.y, roof.box.h)
      assert.ok(clear(p, p, p.y, p.y, p.radius, walkingSpace(g)))
      const time = g.time
      // Les manœuvres sont chronométrées hors combat.
      g.actors.length = 0
      p.yaw = Math.atan2(-line.dx, -line.dz)
      for (let i = 0; i < 420 && p.parkour; i++) step(g, { forward: 1 }, dt)
      assert.equal(p.parkour, null, roof.name)
      assert.equal(p.y, 0)
      assert.equal(p.vy, 0)
      assert.ok(clear(p, p, 0, 0, p.radius, walkingSpace(g)))
      assert.equal(p.x, ropeEnd(line).x)
      assert.equal(p.z, ropeEnd(line).z)
      t.diagnostic(
        roof.name +
          ' · ' +
          (line.dx < 0 ? 'O' : line.dx > 0 ? 'E' : 'N') +
          ' · chute ' +
          (n * dt).toFixed(2) +
          ' s · rue ' +
          (g.time - time).toFixed(2) +
          ' s',
      )
    }
  }
})

test('Deux toits au même saut · reprise au milieu du vol et attente du dernier joueur', () => {
  const g = createTeam(['rifle', 'smg'], 79, 'cargo', false, 'port')
  g.halo = true
  g.player.z = -5
  teamStep(g, [{ jump: true }])
  const targets = [terraces[2], terraces[7]]
  let n = 0,
    waiting = 0
  while (g.phase === 'drop' && n++ < 2100) {
    teamStep(
      g,
      g.squad.map((p, i) => steer(p, targets[i].box, n)),
    )
    if (g.squad[0].descent.landed && !g.squad[1].descent.landed) waiting++
    if (n === 20) {
      const client = {}
      applyFrame(client, JSON.parse(JSON.stringify(snapshot(g, 1))))
      assert.deepEqual(exitPose(client, client.player), exitPose(g, g.squad[1]))
    }
  }
  assert.equal(g.phase, 'ground')
  assert.ok(waiting > 10)
  for (const [i, p] of g.squad.entries()) {
    assert.equal(p.y, targets[i].box.h)
    assert.equal(p.parkour.terrace, targets[i].id)
  }
})
