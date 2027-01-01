import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, deploy, land, step } from '../src/simulation.mjs'
import { panels, trainState } from '../src/tokyo.mjs'
import { profile, record } from '../src/profile.mjs'
import { navigator, clear, distance } from '../src/sim-space.mjs'
import { readField } from '../src/field-report.mjs'
import { trainPosts, destination } from '../src/tokyo-journey.mjs'

import { wardLayout } from '../src/tokyo-layout.mjs'
function onward(g, route, live = false) {
  const p = g.player,
    r = g.tokyo.journey
  assert.ok(r)
  assert.equal(g.outcome, null)
  const gps = (channel = 'auto') => readField(g, { diegetic: true }, channel)
  assert.ok(Number.isFinite(gps().pointer.metres))
  const frame = (action = {}) => {
    if (!live) g.actors = []
    step(g, action, 1 / 60)
    assert.notEqual(g.outcome, 'dead')
  }
  for (let n = 0; n < 224 && r.stage === 'boarding'; n++) frame()
  assert.equal(r.stage, 'isolate')
  assert.equal(g.outcome, null)
  const go = (post) => {
    const nav = navigator(g)
    let budget = 1800
    while (distance(p, post) > 0.88 && --budget) {
      const target = nav(p, post, g.time)
      p.yaw = Math.atan2(p.x - target.x, p.z - target.z)
      frame({ forward: 1, sprint: true })
    }
    assert.ok(budget, JSON.stringify({ x: p.x, z: p.z, post }))
    frame({ use: true })
  }
  go(trainPosts.D)
  assert.ok(r.sealed)
  for (const id of ['R', 'S']) {
    const dial = gps(id)
    assert.equal(dial.channel, id)
    assert.equal(dial.pointer.metres, Math.ceil(distance(p, trainPosts[id])))
  }
  assert.equal(clear({ x: -13, z: -85.35 }, { x: -9, z: -85.35 }, 1, 1, 0, g), false)
  go(trainPosts[route])
  assert.equal(r.route, route)
  assert.equal(gps(route).channel, 'auto')
  assert.match(gps().status, /km\/h/)
  assert.ok(r.speed > 0 && r.metres > 0 && r.open === 0)
  assert.equal(g.outcome, null)
  if (route === 'S') assert.ok(g.crates.some((c) => c.kind === 'treasure'))
  const to = destination(route)
  for (let i = 0; i < 60 * 39 && r.stage !== 'arrival'; i++) {
    const opp =
      live &&
      g.actors
        .filter((a) => a.hp && clear(p, a, 1.6, 1.35, 0, g))
        .sort((a, b) => distance(a, p) - distance(b, p))[0]
    if (opp) {
      p.yaw = Math.atan2(p.x - opp.x, p.z - opp.z)
      p.pitch = Math.atan2(-0.26, distance(opp, p))
    }
    frame(opp ? { aim: true, fire: true } : {})
  }
  assert.equal(r.stage, 'arrival')
  assert.equal(r.speed, 0)
  assert.equal(r.open, 1)
  assert.match(gps().status, /Y/)
  assert.equal(g.outcome, null)
  assert.ok(clear({ x: to.x, z: -85.41 }, to, 1, 1, 0.33, g))
  const { hp, reserve, medkits, loot } = p
  go(to)
  assert.equal(g.outcome, null)
  assert.equal(r.stage, 'district')
  assert.equal(g.tokyo.ward.route, route)
  assert.deepEqual([p.hp, p.reserve, p.medkits, p.loot], [hp, reserve, medkits, loot])
  const { posts } = wardLayout(route)
  const q = g.tokyo.ward
  const path = route === 'R' ? (live ? 'HNMTZ' : 'HVTZ') : live ? 'JNMTZ' : 'JVTZ'
  const start = g.time
  let metres = 0
  const results = []
  for (const id of path) {
    const t = posts[id],
      nav = navigator(g)
    let guard = 220 * 60
    while (!g.outcome && !q.done[id] && --guard) {
      const enemy =
        live &&
        g.actors
          .filter((a) => a.hp && distance(p, a) < 17 && clear(p, a, 1.5, 1.35, 0.04, g))
          .sort((a, b) => distance(a, p) - distance(b, p))[0]
      const cmd = { heal: p.hp < 58 }
      const { x, z } = p
      if (enemy && (p.ammo || p.reserve)) {
        p.yaw = Math.atan2(p.x - enemy.x, p.z - enemy.z)
        p.pitch = Math.atan2(-0.3, distance(enemy, p))
        cmd.fire = cmd.aim = true
      } else {
        p.pitch = 0
        cmd.reload = p.ammo < 9
        if (distance(p, t) > 1.21) {
          const waypoint = nav(p, t, g.time)
          p.yaw = Math.atan2(p.x - waypoint.x, p.z - waypoint.z)
          cmd.forward = 1
          cmd.sprint = true
        } else cmd.use = !g.extraction
      }
      frame(cmd)
      metres += Math.hypot(p.x - x, p.z - z)
    }
    assert.ok(guard, JSON.stringify({ id, x: p.x, z: p.z, state: q.done }))
    results.push(id + ' ' + Math.round(metres) + ' m / ' + (g.time - start).toFixed(2) + ' s')
  }
  console.log(route + path, start.toFixed(2), results.join(', '), p.hp, p.reserve, p.kills)
  assert.equal(g.outcome, 'extracted')
}
function game() {
  const g = createGame({ mode: 'tokyo', seed: 132 })
  deploy(g)
  land(g)
  return g
}
function tick(g, action = {}, n = 1) {
  for (let i = 0; i < n && !g.outcome; i++) {
    g.actors = []
    step(g, action, 1 / 60)
  }
}
const shut = (g, x) => !clear({ x, z: 10 }, { x, z: 17 }, 1, 1, 0.32, g)
test('Tokyo · action interrompue en quittant le poste, annulation au tir, aucun gain en double', () => {
  const g = game()
  assert.equal(g.rivals, 0)
  Object.assign(g.player, { x: 21, z: 36 })
  tick(g, { use: true })
  assert.equal(g.tokyo.work, null)
  Object.assign(g.player, { x: 0, z: 48 })
  tick(g, { use: true })
  tick(g, { forward: -1 }, 40)
  assert.equal(g.tokyo.work, null)
  assert.equal(g.tokyo.radio, false)
  Object.assign(g.player, { x: 0, z: 48 })
  tick(g, { use: true })
  tick(g, { fire: true })
  assert.equal(g.tokyo.work, null)
  tick(g, { use: true })
  tick(g, {}, 50)
  assert.equal(g.tokyo.radio, true)
  Object.assign(g.player, { x: 21, z: 36 })
  tick(g, { use: true })
  tick(g, {}, 195)
  assert.ok(shut(g, 0))
  tick(g, {}, 100)
  assert.ok(!shut(g, 0))
  assert.ok(shut(g, -51))
  tick(g, { use: true })
  tick(g, {}, 230)
  assert.equal(g.player.loot, 100)
})
for (const order of ['IGALX', 'IFBAX'])
  test('Tokyo · marche au départ du parvis via ' + order, (t) => {
    const g = game(),
      p = g.player
    let metres = 0
    for (const code of order) {
      const to = panels[code],
        route = navigator(g)
      let budget = 4700
      while (!g.outcome && distance(p, to) > 1.21 && --budget) {
        const { x, z } = p,
          v = route(p, to, g.time)
        p.yaw = Math.atan2(p.x - v.x, p.z - v.z)
        tick(g, { forward: 1, sprint: true })
        metres += Math.hypot(p.x - x, p.z - z)
      }
      assert.ok(budget > 0, JSON.stringify({ code, x: p.x, z: p.z }))
      if (code === 'X') while (trainState(g).open < 1 && --budget) tick(g)
      tick(g, { use: true })
      assert.equal(g.tokyo.work?.code, code)
      tick(g, {}, Math.ceil(to.duration * 60) + 1)
      if ('BG'.includes(code)) {
        tick(g, {}, 100)
        assert.equal(shut(g, 0), false)
        assert.equal(shut(g, -51), code === 'G')
      }
      if (code === 'A') assert.equal(g.tokyo.outage, order.includes('L'))
    }
    assert.equal(g.tokyo.journey.stage, 'boarding')
    assert.equal(p.loot, order.includes('F') ? 330 : 280)
    t.diagnostic('Arrivée à X en ' + g.time.toFixed(2) + ' s')
    onward(g, order.includes('F') ? 'R' : 'S')
    assert.equal(g.outcome, 'extracted')
    const data = profile()
    record(data, g)
    record(data, g)
    assert.equal(data.lastTrain, 1)
    assert.equal(data.quietRail, Number(order.includes('F')))
    t.diagnostic(Math.round(metres) + ' m avant X, total ' + g.time.toFixed(2) + ' s, ' + p.loot + ' CR')
  })
test('Tokyo · HALO au-dessus du parvis sans toit de Massilia', () => {
  const g = createGame({ mode: 'tokyo', halo: true, cinema: false, seed: 7 })
  g.player.z = -6
  step(g, { jump: true }, 1 / 60)
  for (let i = 0; i < 2800 && g.phase === 'drop'; i++) step(g, { forward: 1 }, 1 / 60)
  assert.equal(g.phase, 'tokyo')
  assert.ok(g.player.z > 20)
  assert.ok(g.actors.length >= 7)
})

for (const path of ['IGALX', 'IFBAX'])
  test('Tokyo · ' + path + ' avec infectés actifs et tirs simulés', (t) => {
    const g = game(),
      p = g.player
    let index = 0,
      last = '',
      route = navigator(g)
    for (let frame = 0; frame < 60 * 155 && !g.outcome && !g.tokyo.journey; frame++) {
      const q = g.tokyo
      const complete = { I: q.radio, F: q.fuse, G: q.doors, B: q.doors, A: q.signal, L: q.called != null }
      if (complete[path[index]]) index++
      const code = path[index],
        goal = panels[code]
      if (last !== code) {
        route = navigator(g)
        last = code
      }
      const d = distance(p, goal)
      const opponent = g.actors
        .filter((a) => a.hp && distance(p, a) < 17 && clear(p, a, 1.5, 1.34, 0.04, g))
        .sort((a, b) => distance(p, a) - distance(p, b))[0]
      const cmd = { heal: p.hp < 58 }
      if (opponent && !q.work) {
        p.yaw = Math.atan2(p.x - opponent.x, p.z - opponent.z)
        p.pitch = Math.atan2(-0.32, distance(opponent, p))
        cmd.fire = cmd.aim = true
      } else if (!q.work) {
        p.pitch = 0
        cmd.reload = p.ammo < 9
        if (d > 1.3) {
          const v = route(p, goal, g.time)
          p.yaw = Math.atan2(p.x - v.x, p.z - v.z)
          cmd.forward = 1
          cmd.sprint = true
        } else if (code !== 'X' || trainState(g).open === 1) cmd.use = true
      }
      step(g, cmd, 1 / 60)
    }
    onward(g, path.includes('F') ? 'S' : 'R', true)
    t.diagnostic(
      JSON.stringify({ path, time: g.time, poste: last, hp: p.hp, kills: p.kills, reserve: p.reserve }),
    )
    assert.equal(g.outcome, 'extracted')
    assert.ok(p.kills > 0)
  })

import { rideView } from '../src/tokyo-exit.mjs'

test('Tokyo · entrée par le seuil X, fermeture depuis l’intérieur puis départ sans modifier le reçu', () => {
  for (const x of [0.51, 5, 9.49]) {
    const g = {
      player: { yaw: 0.3, loot: 280 },
      railFilm: { time: 0, x, z: -78, yaw: 0.3 },
      outcome: 'extracted',
    }
    let inside = false,
      closed = false
    for (let i = 0; i < 380; i++) {
      g.railFilm.time = i / 60
      const frame = rideView(g)
      if (frame.z < -83 && frame.z > -84) {
        assert.ok(Math.abs(frame.x - 5.15) < 0.02)
        assert.equal(frame.open, 1)
      }
      if (frame.z < -85) inside = true
      if (frame.open < 1) assert.ok(inside)
      if (frame.open === 0) closed = true
      if (frame.offset > 0) assert.ok(closed)
    }
    assert.ok(inside && closed)
    assert.ok(rideView(g).offset > 14)
    assert.equal(g.player.loot, 280)
    assert.equal(g.outcome, 'extracted')
  }
})
