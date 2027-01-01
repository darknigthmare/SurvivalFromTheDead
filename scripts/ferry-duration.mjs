// Simulation continue sans mise en veille, sans GPU. Le test WSS en temps
// réel du service officiel reste séparé dans ferry-scale.mjs.
import assert from 'node:assert/strict'
import { broadcastCache, createTeam, dispatchFerry, teamStep, snapshot } from '../src/team.mjs'
import { unpackFormation } from '../src/team-patch.mjs'
import { largePacket } from './large-packet.mjs'
import { newBase, provision } from '../src/outpost.mjs'
import { encode, decode } from './relay.mjs'
import { connectSeats } from './ferry-wire.mjs'

const n = Number(process.argv[2] ?? 100)
const seconds = Number(process.argv[3] ?? 2700)
if (![16, 32, 64, 100].includes(n) || !Number.isSafeInteger(seconds) || seconds < 1)
  throw Error('Effectif ou durée invalide')
const protocol = process.argv.includes('--legacy') ? 1 : 2
const start = performance.now()
const times = [],
  perPacket = []
const wire = process.argv.includes('--wss') ? await connectSeats(n) : null
let frames = 0,
  bytes = 0,
  completed = 0,
  maxRSS = 0,
  rounds = 0,
  tick = 0,
  restarts = 0
function report() {
  const q = (values, ratio) => {
    const a = values.slice().sort((x, y) => x - y)
    return +(a[Math.floor(ratio * (a.length - 1))] ?? 0).toFixed(3)
  }
  console.log(
    JSON.stringify({
      n,
      protocol,
      simulation: tick / 60,
      wall: +((performance.now() - start) / 1000).toFixed(2),
      rounds,
      completed,
      restarts,
      frames,
      ...wire?.info(),
      bytes,
      maxRSS,
      stepP50: q(times, 0.5),
      stepP95: q(times, 0.95),
      broadcastP95: q(perPacket, 0.95),
    }),
  )
}
function pilot(p, t) {
  const plane = !!p.airborne,
    slot = p.slot
  return {
    yaw: plane ? 0 : Math.atan2(p.x, p.z + 76) + Math.cos(t / 151 + slot) * 0.44,
    forward: plane || Math.hypot(p.x, p.z + 76) > 3 ? 1 : 0,
    sprint: true,
    jump: plane,
    use: !plane && slot % 5 === (t / 6) % 5,
    fire: !plane && (t / 6 + slot) % 11 === 0,
    reload: !plane && p.ammo === 0,
    heal: !plane && p.hp < 40,
  }
}
async function broadcast(g, clients, t) {
  const begin = performance.now(),
    cache = broadcastCache(),
    strings = new Map()
  const pending = []
  for (const c of clients) {
    const raw = largePacket(snapshot(g, c.slot, cache), strings, (c.encoder ??= { version: protocol }))
    const decodeView = (data) => {
      const { state, patch } = JSON.parse(data)
      assert.equal(patch, protocol)
      unpackFormation(state, c.history)
      assert.equal(state.player.slot, c.slot)
      assert.ok(Number.isFinite(state.player.hp))
      assert.ok(state.mates.every((q) => q.slot % 2 === c.slot % 2))
      return Array.from({ length: 10 }, (_, i) => pilot(state.player, t + i * 6))
    }
    if (wire) pending.push(wire.transfer(raw, c.slot, decodeView).then((queue) => (c.queue = queue)))
    else c.queue = decodeView(raw)
    frames++
    bytes += Buffer.byteLength(raw)
  }
  await Promise.all(pending)
  perPacket.push(performance.now() - begin)
  maxRSS = Math.max(maxRSS, process.memoryUsage().rss)
}
try {
  while (tick < seconds * 60) {
    let g = createTeam(Array(n).fill('rifle'), 70 + ++rounds, 'cargo', true)
    provision(g, newBase(), [])
    dispatchFerry(g)
    const clients = Array.from({ length: n }, (_, i) => ({ history: {}, slot: i, cmd: {} }))
    const commands = clients.map((c) => c.cmd)
    for (let t = 0; !g.outcome && tick < seconds * 60; t++) {
      if (t % 60 === 0) await broadcast(g, clients, t)
      for (const c of clients) {
        if (t % 6 === 0) Object.assign(c.cmd, c.queue[(t % 60) / 6])
        else c.cmd.jump = c.cmd.use = c.cmd.reload = c.cmd.heal = false
      }
      const before = performance.now()
      teamStep(g, commands)
      times.push(performance.now() - before)
      tick++
      if (g.outcome) await broadcast(g, clients, t)
      if (tick % (60 * 300) === 0 && !g.outcome && g.squad.some((p) => p.hp && !p.left)) {
        g = decode(encode({ id: 'charge-' + rounds, g })).g
        restarts++
        for (const c of clients) {
          c.encoder = { version: protocol }
          c.history = {}
        }
      }
      g.events.length = 0
      if (tick % 3600 === 0 || tick === 600) report()
    }
    if (g.outcome) completed++
  }
  assert.equal(wire?.info().unconfirmed ?? 0, 0)
  report()
} finally {
  wire?.close()
}
