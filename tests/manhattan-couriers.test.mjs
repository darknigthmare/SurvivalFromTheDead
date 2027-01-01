import test from 'node:test'
import assert from 'node:assert/strict'
import { createTeam, teamStep, snapshot } from '../src/team.mjs'
import { provision, newBase } from '../src/outpost.mjs'
import { decode, encode } from '../scripts/relay.mjs'
import { applyFrame } from '../src/online.mjs'
import { clear, distance } from '../src/sim-space.mjs'
import { stationsOf } from '../src/manhattan-layout.mjs'
import { shopAt } from '../src/earth-shops.mjs'
import { stepCouriers, validCouriers, courierGoal } from '../src/manhattan-couriers.mjs'
import { createActor } from '../src/models-actors.mjs'
import { equipCourier } from '../src/earth-signals.mjs'

const use = { use: true }
const packet = (g) => encode({ id: 'nyc19', g })
function launch() {
  const g = createTeam(['rifle', 'smg', 'rifle', 'smg'], 79, 'cargo', false, 'nyc')
  provision(g, newBase(), [])
  g.player.z = -6
  teamStep(g, [{ jump: true }])
  for (let i = 0; i < 2000 && g.phase === 'drop'; i++) teamStep(g)
  assert.equal(g.phase, 'earth')
  assert.equal(g.earth.locals.length, 6)
  g.actors = []
  g.horde = 0
  g.nextPack = 1e5
  return g
}
function tick(g, n = 1, cmd = []) {
  for (let i = 0; i < n; ++i) {
    g.actors = []
    teamStep(g, cmd)
  }
}
function gather(g, pos) {
  for (const p of g.squad) Object.assign(p, { x: pos.x, z: pos.z })
}
const target = (g, code) => stationsOf(g).find((v) => v.code === code)
const total = (g) => g.squad.reduce((n, p) => p.loot + n, 0)

test('Manhattan · un relais physique par réserve et par aller, même après la relève', () => {
  let g = launch()
  const previous = new Map()
  const counts = [0, 0, 0]
  for (let frame = 0; frame < 60 * 39; ++frame) {
    stepCouriers(g, 1 / 60)
    if (frame === 612) g = decode(packet(g)).g
    for (const a of g.earth.locals) {
      const old = previous.get(a.id)
      if (old) assert.ok(distance(old, a) < 0.025)
      previous.set(a.id, { x: a.x, z: a.z })
      assert.ok(clear(a, a, 0, 0, a.radius, g))
    }
    for (const [i, l] of g.manhattan.letters.entries()) {
      const pair = g.earth.locals.filter((a) => a.code === l.code)
      assert.equal(pair.filter((a) => a.satchel).length, 1)
      if (l.legs === counts[i]) continue
      counts[i]++
      assert.equal(l.legs, counts[i])
      assert.equal(pair[l.legs % 2].satchel, true)
      assert.ok(Math.abs(distance(...pair) - 0.96) < 0.01)
      for (const a of pair) {
        const shop = shopAt(g, a)
        assert.ok(shop?.rear)
        assert.ok((a.x - shop.x) * shop.tz - (a.z - shop.z) * shop.tx >= shop.depth)
      }
    }
  }
  assert.ok(counts.every((n) => n > 0))
  const [a] = g.earth.locals
  const mesh = createActor(a.kind, a.id)
  equipCourier(mesh, a)
  mesh.userData.courierSignal({ ...a, exchange: 1 }, g.time)
  mesh.userData.dispose()
})

for (const [code, reward] of [
  ['A', 160],
  ['B', 240],
  ['C', 100],
])
  test(
    'Manhattan · pli ' +
      code +
      ', quatre retraits concurrents, transporteur absent et reprise sans double prime',
    () => {
      let g = launch()
      tick(g, 26)
      const carrier = g.earth.locals.find((a) => a.code === code && a.satchel)
      gather(g, carrier)
      tick(g, 1, [use, use, use, use])
      const l = g.manhattan.letters.find((l) => l.code === code)
      assert.ok(l.taken)
      assert.equal(g.earth.locals.filter((a) => a.code === code && a.satchel).length, 0)
      const first = l.slot
      const view = {}
      applyFrame(view, JSON.parse(JSON.stringify(snapshot(g, 0))))
      const model = view.earth.locals.find((a) => a.id === carrier.id)
      g.squad[first].disconnected = true
      tick(g)
      assert.notEqual(l.slot, first)
      const second = l.slot
      applyFrame(view, JSON.parse(JSON.stringify(snapshot(g, 0))))
      assert.equal(
        view.earth.locals.find((a) => a.id === carrier.id),
        model,
      )
      assert.ok(validCouriers(g))
      const corrupt = JSON.parse(packet(g))
      corrupt.game.earth.locals.find((a) => a.code === code).satchel = true
      assert.throws(() => decode(JSON.stringify(corrupt)), /invalide/)
      g = decode(packet(g)).g
      const before = total(g)
      gather(g, target(g, code))
      tick(g, 1, [use])
      tick(g, 88)
      assert.notEqual(g.manhattan.room, 'street')
      const at = target(g, code)
      gather(g, at)
      Object.assign(g.squad[second], { x: 0, z: 11 })
      tick(g, 1, [use])
      tick(g, 137)
      assert.ok(g.earth.recovered.includes(code))
      assert.equal(total(g) - before, reward)
      assert.match(courierGoal(g), new RegExp('J' + (second + 1)))
      Object.assign(g.squad[second], { x: at.x, z: at.z })
      tick(g, 1, [use, use, use, use])
      assert.equal(total(g) - before, reward + 35)
      assert.ok(g.manhattan.letters.find((l) => l.code === code).filed)
      g = decode(packet(g)).g
      tick(g, 12, [use, use, use, use])
      assert.equal(total(g) - before, reward + 35)
    },
  )
