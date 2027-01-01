// Extended solo smoke. Keep all actors, contacts, injuries, loot and the
// clock live for the complete round trip. No reload or forced placement.
import assert from 'node:assert/strict'
import { createGame, deploy, land, step } from '../src/simulation.mjs'
import { distance, navigator } from '../src/sim-space.mjs'
import { stops } from '../src/earth-trail.mjs'
import { resumeTrails, trailSummary } from '../src/earth-save.mjs'

const options = { mode: 'earth', sector: 'utrecht', seed: 42 }
const g = createGame(options)
const data = new Map()
let writes = 0
const storage = {
  getItem: (key) => data.get(key),
  setItem(key, value) {
    data.set(key, value)
    writes++
  },
  removeItem: (key) => data.delete(key),
}
const prior = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage })
try {
  deploy(g)
  land(g)
  const p = g.player
  const checkpoints = []
  const frames = 30
  for (const stop of [...stops, stops[0]]) {
    const nav = navigator(g)
    let budget = 1800 * frames
    while (!g.outcome && distance(p, stop) > 1.3 && budget-- > 0) {
      const v = nav(p, stop, g.time)
      p.yaw = Math.atan2(p.x - v.x, p.z - v.z)
      const heal = (p.hp < 52 || p.infection > 49) && p.medkits > 0
      step(g, { forward: 1, sprint: true, heal }, 1 / frames)
      assert.ok(!g.baseSpace.solid(p.x, p.z, 0.32))
    }
    assert.ok(!g.outcome && budget > 0)
    step(g, { use: true }, 1 / frames)
    const metres = trailSummary(storage)
    assert.equal(metres, Math.round(g.earth.trail.distance))
    checkpoints.push({
      code: stop.code,
      metres,
      seconds: Math.round(g.time),
      hp: p.hp,
      infection: Math.round(p.infection),
      kits: p.medkits,
      armour: p.armor,
      infected: g.actors.length,
      writes,
    })
  }
  assert.ok(g.earth.trail.done && g.earth.trail.distance > 10400)
  assert.ok(writes > g.time / 10)
  const fresh = createGame(options)
  assert.ok(resumeTrails(fresh, storage))
  assert.equal(fresh.player.hp, p.hp)
  assert.equal(fresh.player.infection, p.infection)
  assert.equal(fresh.actors.length, g.actors.length)
  assert.deepEqual(fresh.raid, g.raid)
  assert.deepEqual(fresh.earth.trail, g.earth.trail)
  console.table(checkpoints)
} finally {
  if (prior) Object.defineProperty(globalThis, 'localStorage', prior)
  else delete globalThis.localStorage
}
