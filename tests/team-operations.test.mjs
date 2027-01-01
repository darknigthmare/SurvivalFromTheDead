import { boardingWait, readyForScene } from '../scripts/boarding.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { WebSocket } from 'ws'
import { createTeam, teamStep, snapshot } from '../src/team.mjs'
import { operationVote } from '../src/operations.mjs'
import { attachSquads } from '../scripts/squad-server.mjs'
import { provision, newBase } from '../src/outpost.mjs'
import { encode, decode } from '../scripts/relay.mjs'
import { applyFrame } from '../src/online.mjs'
import { distance, clear, navigator } from '../src/sim-space.mjs'
import { bunker, wreck, relays, exits } from '../src/world-layout.mjs'
import { canExtract } from '../src/mission.mjs'
import { generator, archive, dossier, freight, drain, gates } from '../src/bunker-layout.mjs'
import { breakSpan } from '../src/bunker-structure.mjs'
import { spawn } from '../src/sim-actors.mjs'
import { clinic, register, cable, heli, grade, fuse, fires } from '../src/alps-layout.mjs'

const tick = (g, n) => {
  for (let i = 0; i < n && !g.outcome; i++) teamStep(g)
}
const own = (g, n, input = { use: true }) =>
  teamStep(
    g,
    g.squad.map((p) => (p.slot === n ? input : {})),
  )
const at = (p, point, offset = 0) =>
  Object.assign(p, { x: point.x + offset, z: point.z, y: p.thermal ? grade(point.z) : 0 })
const pose = (g, point) => g.squad.forEach((p) => at(p, point, (p.slot - (g.squad.length - 1) / 2) * 0.79))
const noEnemies = (g) => {
  g.actors = []
  g.horde = 0
  g.nextPack = 1e8
}
const copy = (g) => decode(encode({ id: 'm10', g })).g
const frame = (g, n, view = {}) => {
  applyFrame(view, JSON.parse(JSON.stringify(snapshot(g, n))))
  return view
}
function begin(n = 2, op = 'bunker') {
  const g = createTeam(['rifle', 'smg', 'shotgun', 'rifle'].slice(0, n), 79, 'cargo', false, op)
  provision(g, newBase(), ['lab', 'lab'])
  g.squad[0].z = -6
  own(g, 0, { jump: true })
  assert.equal(g.phase, 'drop')
  if (op === 'alps') assert.ok(g.alps)
  for (let i = 0; i < 375 && g.phase === 'drop'; i++) teamStep(g)
  assert.equal(g.phase, op === 'alps' ? 'alps' : 'ground')
  return g
}
function descend(n = 2) {
  const g = begin(n)
  noEnemies(g)
  g.mission.recovered = g.mission.transmitted = true
  pose(g, bunker)
  own(g, 0)
  tick(g, 479)
  assert.equal(g.phase, 'bunker')
  noEnemies(g)
  return g
}

test('Choix de la destination indépendant du vol, égalité au premier vote et duels au port', async (t) => {
  assert.equal(operationVote([{ operation: 'bunker' }, { operation: 'alps' }]), 'bunker')
  assert.equal(operationVote([{ operation: 'alps' }, { operation: 'alps' }], true), 'port')
  assert.equal(operationVote([{ operation: 'invalid' }]), 'port')
  const { seats } = await connect(t, ['port', 'bunker', 'bunker'])
  for (const seat of seats) {
    assert.equal(seat.lobby.operation, 'bunker')
    assert.equal(seat.state.operation, 'bunker')
    assert.equal(seat.state.mode, 'coop')
    assert.equal(seat.state.flight.kind, 'aid')
    assert.ok(!seat.state.alps)
  }
})
async function connect(t, operations, saved, syncScenes = false, autoDeploy = []) {
  const server = createServer()
  const host = saved
    ? {
        code: 'MASSILIA',
        size: operations.length,
        key: 'local',
        saved,
        files: { checkpoint() {}, settle() {}, base: newBase },
      }
    : undefined
  const squads = attachSquads(server, null, host)
  const seats = []
  t.after(() => {
    for (const s of seats) s.ws.terminate()
    squads.close()
    server.close()
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = '127.0.0.1:' + server.address().port
  for (const [i, operation] of operations.entries()) {
    const ws = new WebSocket('ws://' + address + '/escouade', { origin: 'http://' + address })
    const seat = { ws }
    seats.push(seat)
    seat.ready = new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('Aucune trame du serveur')), 5000)
      ws.on('message', (raw) => {
        const msg = JSON.parse(raw)
        if (msg.type === 'lobby') seat.lobby = msg
        if (msg.type === 'start') seat.ticket = msg.ticket
        if (msg.type === 'frame') {
          clearTimeout(timer)
          seat.state = msg.state
          resolve()
        }
      })
    })
    await once(ws, 'open')
    ws.send(
      JSON.stringify({
        type: 'join',
        code: 'MASSILIA',
        size: operations.length,
        weapon: 'rifle',
        flight: i === 1 ? 'cargo' : 'aid',
        syncScenes,
        halo: syncScenes,
        autoDeploy: autoDeploy[i],
        key: 'local',
        operation,
      }),
    )
  }
  await Promise.all(seats.map((s) => s.ready))
  return { seats, squads, address }
}

test('Transmission de J2, descente à quatre, patient porté et stocks nominatifs', () => {
  const g = begin(4)
  noEnemies(g)
  assert.equal(g.weather.rain, 1)
  assert.equal(g.rivals, 0)
  for (const e of exits) assert.equal(canExtract(g, e), false)
  at(g.squad[1], wreck.radio)
  own(g, 1)
  assert.ok(g.mission.recovered)
  at(g.squad[1], relays[0])
  own(g, 1)
  tick(g, 360)
  assert.ok(g.mission.transmitted)
  assert.ok(canExtract(g, bunker))
  pose(g, bunker)
  g.squad[2].x += 9
  own(g, 0)
  tick(g, 500)
  assert.equal(g.phase, 'ground')
  assert.equal(g.extraction.progress, 0)
  pose(g, bunker)
  g.squad[3].hp = 0
  teamStep(g)
  assert.ok(g.squad[3].down)
  own(g, 2, { carry: true })
  assert.equal(g.squad[3].carriedBy, 2)
  const bags = g.squad.map((p) => p.raid)
  tick(g, 487)
  assert.equal(g.phase, 'bunker')
  assert.ok(!g.outcome)
  assert.equal(g.squad[3].carriedBy, 2)
  assert.equal(g.squad[3].x, g.squad[2].x)
  assert.ok(g.actors.length >= 18)
  assert.ok(g.actors.length <= 21)
  for (const [i, p] of g.squad.entries()) {
    assert.equal(p.raid, bags[i])
    assert.ok(clear(p, p, 0, 0, p.radius, g))
  }
  noEnemies(g)
  own(g, 2, { carry: true })
  own(g, 2)
  tick(g, 120)
  assert.equal(g.squad[3].hp, 55)
  assert.equal(g.rescues, 1)
  const crate = g.crates.find((c) => c.kind === 'medical')
  for (const p of g.squad) at(p, crate)
  teamStep(
    g,
    g.squad.map(() => ({ use: true })),
  )
  assert.equal(
    g.squad.reduce((v, p) => v + p.loot, 0),
    25,
  )
  assert.equal(g.squad.filter((p) => p.loot).length, 1)
})

test('Un seul dossier, une seule prime, regroupement obligatoire puis extraction X', () => {
  for (const size of [2, 3, 4]) {
    const g = descend(size)
    const all = g.squad.map(() => ({ use: true }))
    for (const e of [generator, archive, dossier]) {
      pose(g, e)
      teamStep(g, all)
      noEnemies(g)
    }
    assert.equal(g.vault.until - g.vault.taken, 62)
    assert.equal(
      g.squad.reduce((v, p) => v + p.loot, 0),
      245,
    )
    at(g.squad[1], freight)
    own(g, 1)
    noEnemies(g)
    tick(g, 480)
    assert.ok(!g.outcome)
    assert.equal(g.extraction.ready, 1)
    pose(g, freight)
    tick(g, 150)
    const blocker = spawn(g, 'walker', { x: 47, z: 45 })
    blocker.cooldown = 80
    const before = g.extraction.progress
    tick(g, 10)
    assert.ok(g.extraction.contested)
    assert.equal(g.extraction.progress, before)
    noEnemies(g)
    g.squad.at(-1).disconnected = true
    tick(g, 10)
    assert.equal(g.extraction.progress, 0)
    g.squad.at(-1).disconnected = false
    tick(g, 479)
    assert.ok(!g.outcome)
    teamStep(g)
    assert.equal(g.outcome, 'extracted')
    assert.equal(
      g.squad.reduce((v, p) => v + p.loot, 0),
      315,
    )
  }
})
test('Effondrement en groupe, blessé accessible, expiration de X et repli par Y', () => {
  const g = descend(3)
  at(g.squad[0], generator)
  own(g, 0)
  noEnemies(g)
  at(g.squad[1], dossier)
  own(g, 1)
  noEnemies(g)
  const slab = g.slabs[2]
  pose(g, slab)
  g.squad[1].hp = 15
  g.squad[1].armor = 0
  for (const p of g.squad) p.armor = 0
  tick(g, 695)
  assert.ok(slab.fallen)
  assert.equal(g.vault.fallen, 1)
  assert.ok(g.squad[1].down)
  assert.ok(g.squad[2].hp < 100)
  for (const p of g.squad) assert.ok(clear(p, p, 0, 0, p.radius, g))
  at(g.squad[0], g.squad[1])
  own(g, 0)
  tick(g, 120)
  assert.equal(g.squad[1].hp, 55)
  at(g.squad[2], freight)
  own(g, 2)
  noEnemies(g)
  tick(g, 1550)
  assert.ok(g.vault.closed)
  assert.equal(g.extraction, null)
  pose(g, drain)
  own(g, 2)
  noEnemies(g)
  tick(g, 479)
  assert.equal(g.outcome, 'extracted')
  assert.equal(g.extraction.exit.kind, 'drain')
})

test('Relève et restauration des murs, des étais et du compte à rebours', async (t) => {
  let g = begin(2)
  noEnemies(g)
  g.mission.recovered = g.mission.transmitted = true
  pose(g, bunker)
  own(g, 0)
  tick(g, 150)
  g = copy(g)
  assert.equal(g.extraction.exit, bunker)
  tick(g, 329)
  assert.equal(g.phase, 'bunker')
  noEnemies(g)
  const gate = gates[0]
  const view = frame(g, 1)
  assert.ok(!clear(gate, gate, 0, 0, 0.2, view))
  at(g.squad[0], generator)
  own(g, 0)
  noEnemies(g)
  frame(g, 1, view)
  assert.ok(clear(gate, gate, 0, 0, 0.2, view))
  at(g.squad[1], dossier)
  own(g, 1)
  noEnemies(g)
  breakSpan(g, 0)
  tick(g, 166)
  assert.ok(g.slabs[0].drop > 0.1)
  const data = encode({ id: 'relève', g })
  assert.ok(data.length < 70000)
  assert.ok(!data.includes('baseSpace'))
  g = decode(data).g
  assert.equal(
    g.slabs[1].support[1],
    g.destructibles.find((c) => c.id === g.slabs[1].support[1].id),
  )
  tick(g, 30)
  assert.ok(g.slabs[0].fallen)
  pose(g, freight)
  own(g, 0)
  noEnemies(g)
  tick(g, 60)
  const state = copy(g)
  assert.equal(state.extraction.exit, freight)
  assert.equal(frame(state, 0).extraction.exit, freight)
  const { seats } = await connect(t, ['alps', 'port'], { g: state, id: 'relève' })
  for (const s of seats) {
    assert.equal(s.lobby.operation, 'bunker')
    assert.equal(s.state.phase, 'bunker')
    assert.equal(s.state.slabs[0].fallen, true)
    assert.equal(s.state.vault.until, g.vault.until)
    assert.ok(s.state.extraction.progress > g.extraction.progress)
  }
})

test('White Death · froid personnel, guide volontaire et transmission automatique de l’escorte', () => {
  let g = begin(4, 'alps')
  noEnemies(g)
  assert.ok(g.alps.noor)
  assert.ok(g.squad.every((p) => p.z > 60 && p.y === grade(p.z)))
  assert.equal(g.vehicles.length, 0)
  const [p, q, r, s] = g.squad
  at(p, fires[0])
  at(q, { x: 0, z: 49 })
  at(r, clinic, 0.5)
  at(s, clinic, -1.05)
  own(g, 2)
  assert.equal(g.alps.guide, 2)
  tick(g, 260)
  const v = frame(g, 0)
  assert.equal(v.alps.heat, 100)
  assert.ok(frame(g, 1).alps.heat < v.alps.heat)
  assert.equal(frame(g, 1).mates.length, 3)
  const savedNoor = v.alps.noor
  frame(g, 0, v)
  assert.equal(v.alps.noor, savedNoor)
  assert.ok(v.baseSpace.road.length)
  own(g, 3)
  assert.equal(g.alps.guide, 3)
  s.hp = 0
  teamStep(g)
  assert.equal(g.alps.guide, 2)
  assert.ok(s.down)
  own(g, 2, { carry: true })
  assert.equal(s.carryPose, 'shouldered')
  const before = r.z
  for (let i = 0; i < 30; i++) own(g, 2, { forward: 1 })
  assert.ok(r.z < before - 0.67)
  assert.equal(r.y, grade(r.z))
  assert.equal(s.y, r.y)
  own(g, 2, { carry: true })
  own(g, 2)
  tick(g, 119)
  assert.equal(s.hp, 55)
  g = copy(g)
  assert.ok(g.alps.arrivals instanceof Set)
  assert.equal(typeof g.alps.patientRoute, 'function')
  assert.ok(g.baseSpace.road.length)
})

test('White Death · copie à deux, fusible à distance et regroupement avec Noor aux deux issues', () => {
  for (const exit of [cable, heli]) {
    let g = begin(3, 'alps')
    noEnemies(g)
    at(g.squad[1], clinic)
    own(g, 1)
    if (exit === cable) {
      at(g.squad[2], fuse)
      own(g, 2)
      assert.equal(g.alps.powered, true)
    }
    at(g.squad[0], register, -0.8)
    at(g.squad[1], register, 0.8)
    at(g.alps.noor, register, 1.3)
    own(g, 0)
    assert.equal(g.alps.reader, 0)
    noEnemies(g)
    tick(g, 90)
    at(g.squad[0], fuse)
    teamStep(g)
    assert.equal(g.alps.reader, 1)
    assert.ok(g.alps.copy > 0.3)
    g = copy(g)
    tick(g, 150)
    assert.equal(g.alps.registry, true)
    assert.equal(
      g.squad.reduce((v, p) => v + p.loot, 0),
      160,
    )
    pose(g, exit)
    at(g.squad[0], register)
    at(g.alps.noor, exit, 1)
    own(g, 1)
    noEnemies(g)
    assert.equal(g.extraction.exit, exit)
    assert.equal(frame(g, 2).extraction.exit, exit)
    tick(g, 500)
    assert.ok(!g.outcome)
    assert.equal(g.extraction.ready, 2)
    pose(g, exit)
    tick(g, 110)
    assert.ok(g.extraction.progress > 0.19)
    g = copy(g)
    assert.equal(g.extraction.exit, exit)
    tick(g, 370)
    assert.equal(g.outcome, 'extracted')
  }
})

test('Le groupe d’une voiture ensevelie retrouve une position jouable', () => {
  const g = begin(3)
  noEnemies(g)
  const slab = g.slabs[0]
  const car = g.vehicles.find((v) => v.kind === 'truck')
  at(car, slab)
  car.yaw = 0
  for (const p of g.squad) {
    at(p, car, -1.4)
    own(g, p.slot)
    assert.equal(p.vehicleId, car.id)
  }
  breakSpan(g, 0)
  tick(g, 197)
  assert.ok(!g.vehicles.includes(car))
  for (const p of g.squad) {
    assert.equal(p.vehicleId, null)
    assert.ok(p.hp)
    assert.ok(clear(p, p, 0, 0, p.radius, g))
  }
})

test('Un binôme peut évacuer au déversoir avec un partenaire blessé', () => {
  const g = descend(2)
  pose(g, generator)
  own(g, 1)
  noEnemies(g)
  pose(g, dossier)
  own(g, 0)
  noEnemies(g)
  pose(g, drain)
  g.squad[0].hp = 0
  teamStep(g)
  own(g, 1, { carry: true })
  assert.equal(g.squad[0].carriedBy, 1)
  own(g, 1)
  noEnemies(g)
  tick(g, 479)
  assert.equal(g.outcome, 'extracted')
  assert.equal(g.rescues, 1)
  assert.equal(g.extraction.exit, drain)
})

async function waitFor(check) {
  for (let n = 0; n < 180; n++) {
    if (check()) return
    await new Promise((resolve) => setTimeout(resolve, 25))
  }
  assert.fail('Le serveur n’a pas confirmé le changement d’état')
}
for (const op of ['alps', 'bunker'])
  test(
    op + ' · partie à quatre, relève, perte du réseau, reconnexion par ticket et blessé évacué',
    async (t) => {
      let g = op === 'alps' ? begin(4, op) : descend(4)
      noEnemies(g)
      if (op === 'alps') {
        at(g.squad[0], clinic)
        own(g, 0)
        at(g.squad[0], register)
        at(g.alps.noor, register, 1)
        own(g, 0)
        noEnemies(g)
        tick(g, 242)
        assert.ok(g.alps.registry)
        at(g.alps.noor, heli, 1.3)
        pose(g, heli)
      } else {
        for (const e of [generator, archive, dossier]) {
          at(g.squad[0], e)
          own(g, 0)
          noEnemies(g)
        }
        pose(g, drain)
      }
      g.squad[3].hp = 0
      teamStep(g)
      own(g, 2, { carry: true })
      assert.equal(g.squad[3].carriedBy, 2)
      own(g, 0)
      noEnemies(g)
      tick(g, 35)
      assert.equal(g.extraction.ready, 4)
      g = copy(g)
      const { seats, address } = await connect(t, Array(4).fill('port'), { g, id: 'four' })
      const seat = seats[1]
      assert.ok(seat.ticket)
      seat.ws.terminate()
      await waitFor(() => g.squad[1].disconnected && g.extraction?.ready === 3)
      assert.equal(g.extraction.progress, 0)
      const peer = new WebSocket('ws://' + address + '/escouade', { origin: 'http://' + address })
      seat.ws = peer
      let frame
      peer.on('message', (raw) => {
        const msg = JSON.parse(raw)
        if (msg.type === 'frame') frame = msg.state
      })
      await once(peer, 'open')
      peer.send(JSON.stringify({ type: 'join', resume: seat.ticket }))
      await waitFor(() => frame?.extraction?.ready === 4)
      assert.equal(frame.phase, op)
      assert.equal(g.squad[3].carriedBy, 2)
      assert.equal(g.squad[1].disconnected, false)
      assert.equal(frame.player.slot, 1)
      // Les dernières trames et la clôture du salon restent à la charge du serveur.
      tick(g, 429)
      await waitFor(() => frame?.outcome)
      assert.equal(frame.outcome, 'extracted')
      assert.equal(g.rescues, 1)
    },
  )

for (const op of ['alps', 'bunker'])
  test(op + ' · parcours continu de quatre équipiers sans combat', (t) => {
    const g = op === 'alps' ? begin(4, op) : descend(4)
    noEnemies(g)
    const start = g.time
    const metres = [0, 0, 0, 0]
    const path = op === 'alps' ? [fuse, clinic, register, cable] : [generator, archive, dossier, freight]
    for (const [index, goal] of path.entries()) {
      const routes = g.squad.map(() => navigator(g))
      function there(p) {
        return distance(p, goal) < 1.17 && clear(p, goal, 1.3, 1.2, 0, g)
      }
      for (let i = 0; i < 60 * 75 && !g.squad.every(there); i++) {
        const from = g.squad.map(({ x, z }) => ({ x, z }))
        const inputs = g.squad.map((p, j) => {
          if (there(p)) return {}
          const point = routes[j](p, goal, g.time)
          p.yaw = Math.atan2(p.x - point.x, p.z - point.z)
          return { forward: 1 }
        })
        teamStep(g, inputs)
        for (const p of g.squad) metres[p.slot] += distance(from[p.slot], p)
      }
      assert.ok(
        g.squad.every(there),
        'Trajet bloqué · ' + JSON.stringify([goal, ...g.squad.map(({ x, z }) => [x, z])]),
      )
      own(g, index)
      noEnemies(g)
      if (goal === clinic) assert.equal(g.alps.guide, 1)
      if (goal === register) {
        for (let i = 0; i < 900 && !g.alps.registry; i++) own(g, index)
        assert.ok(g.alps.registry)
      }
    }
    for (let i = 0; i < 960 && !g.outcome; i++) own(g, 3)
    assert.equal(g.outcome, 'extracted')
    assert.equal(g.extraction.ready, 4)
    t.diagnostic(
      'Marche des quatre · ' +
        metres.map((m) => m.toFixed(1) + ' m').join(' / ') +
        ' · ' +
        (g.time - start).toFixed(2) +
        ' s',
    )
  })

test('Chaque siège conserve son secours HALO validé par le serveur', async (t) => {
  const { seats } = await connect(t, ['port', 'port', 'port'], null, true, [135, -24, 100])
  assert.deepEqual(seats.map((s) => s.state.player.autoDeploy), [135, 75, 100])
})

test('Le survol attend les deux confirmations WebSocket. Un doublon ou la mauvaise scène ne suffisent pas', async (t) => {
  const { seats } = await connect(t, ['port', 'port'], null, true)
  const [a, b] = seats
  const ack = (s, stage) => s.ws.send(JSON.stringify({ type: 'loaded', stage }))
  assert.equal(a.state.warming, 2)
  assert.equal(a.state.time, 0)
  ack(a, 'plane')
  ack(a, 'plane')
  ack(b, 'refuge')
  await waitFor(() => a.state.warming === 1)
  assert.equal(a.state.intro, 5.4)
  assert.equal(b.state.phaseTime, 0)
  ack(b, 'plane')
  await waitFor(() => !a.state.warming && a.state.intro < 5.4)
  assert.equal(a.state.phaseTime, 0)
  b.ws.send(JSON.stringify({ type: 'input', jump: true }))
  await waitFor(() => a.state.phaseTime > 0)
  assert.equal(a.state.intro, 0)
  assert.equal(a.state.phase, 'plane')
})
test('Synchronisation bornée entre le refuge et la soute, sans remettre à zéro un vol repris', () => {
  const a = { peer: {}, syncScenes: true },
    b = { peer: {}, syncScenes: true }
  const room = { seats: [a, b, { peer: {} }], g: { phase: 'refuge', phaseTime: 0 } }
  assert.equal(boardingWait(room, 100), true)
  assert.equal(readyForScene(room, a, 'refuge'), true)
  assert.equal(readyForScene(room, b, 'refuge'), true)
  assert.equal(boardingWait(room, 120), false)
  room.g.phase = 'plane'
  assert.equal(boardingWait(room, 200), true)
  assert.equal(readyForScene(room, a, 'refuge'), false)
  a.peer = null
  assert.equal(boardingWait(room, 201), true)
  assert.equal(room.scene.pending.size, 1)
  assert.equal(boardingWait(room, 30200), false)
  assert.equal(boardingWait(room, 30201), false)
  assert.equal(b.peer.renderUntil, 0)
  assert.equal(boardingWait({ seats: [b], g: { phase: 'plane', phaseTime: 3 } }, 1), false)
})

test('Tokyo · entrée à trois en vol humanitaire, majorité hors du port, cargaison dupliquée exclue', async (t) => {
  const { seats } = await connect(t, ['tokyo', 'nyc', 'tokyo'], null, true)
  for (const s of seats) {
    assert.equal(s.lobby.operation, 'tokyo')
    assert.equal(s.state.operation, 'tokyo')
    assert.equal(s.state.mode, 'coop')
    assert.equal(s.state.phase, 'plane')
    assert.equal(s.state.flight.kind, 'aid')
    assert.equal(s.state.warming, 3)
    assert.equal(s.state.tokyo, undefined)
    assert.equal(s.state.mates.length, 2)
    s.ws.send(JSON.stringify({ type: 'loaded', stage: 'plane' }))
  }
  await waitFor(() => seats.every((s) => !s.state.warming))
  assert.equal(operationVote([{ operation: 'tokyo' }], true), 'port')
})
