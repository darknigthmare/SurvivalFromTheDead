import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import WebSocket from 'ws'
import { attachSquads } from '../scripts/squad-server.mjs'
import { createTeam, teamStep, snapshot, readCommand } from '../src/team.mjs'
import { applyFrame } from '../src/online.mjs'
import { exits } from '../src/world-layout.mjs'
import { spawn, wound } from '../src/sim-actors.mjs'

const tick = (g, n, inputs = []) => {
  for (let i = 0; i < n && !g.outcome; i++) teamStep(g, inputs)
}
function mission(weapons = ['rifle', 'smg']) {
  const g = createTeam(weapons, 12)
  tick(g, 90, [{ forward: 1, sprint: true, jump: true }, {}])
  assert.equal(g.phase, 'drop')
  tick(g, 380)
  assert.equal(g.phase, 'ground')
  g.actors.length = 0
  g.nextPack = Infinity
  return g
}
test('le serveur ignore la position, les crédits, les dégâts et borne les entrées', () => {
  const input = readCommand({
    forward: 9,
    right: -99,
    ammo: 200,
    x: 50,
    yaw: NaN,
    pitch: 2,
    credits: 999,
    fire: 'yes',
    use: true,
  })
  assert.equal(input.forward, 1)
  assert.equal(input.right, -1)
  assert.equal(input.fire, false)
  assert.equal(input.pitch, 1.47)
  assert.equal(input.use, true)
  for (const k of ['ammo', 'x', 'credits', 'yaw']) assert.equal(input[k], undefined)
})
test('une caisse commune reste unique avec deux interactions simultanées', () => {
  const g = mission(),
    [a, b] = g.squad
  const c = g.crates.find((c) => c.kind === 'treasure')
  for (const p of [a, b]) Object.assign(p, { x: c.x, z: c.z })
  g.crates = [c]
  const before = c.cash
  tick(g, 1, [{ use: true }, { use: true }])
  assert.equal(a.loot + b.loot, before)
  assert.equal(a.loot, before)
  assert.equal(g.crates.includes(c), false)
  assert.equal(a.gun, 'rifle')
  assert.equal(b.gun, 'smg')
})
test('réanimation interrompue hors de portée, puis reprise et départ groupé', () => {
  const g = mission(),
    [a, b] = g.squad
  Object.assign(b, { hp: 0, down: 25 })
  tick(g, 1, [{ use: true }])
  tick(g, 60)
  assert.ok(a.reviving > 0)
  a.z = 6
  tick(g, 1)
  assert.equal(a.reviving, 0)
  a.z = 0
  tick(g, 1, [{ use: true }])
  tick(g, 121)
  assert.equal(b.hp, 55)
  assert.equal(g.rescues, 1)
  Object.assign(a, { x: exits[0].x, z: exits[0].z })
  tick(g, 1, [{ use: true }])
  g.actors.length = 0
  tick(g, 480)
  assert.equal(g.outcome, null)
  assert.equal(g.extraction.progress, 0)
  Object.assign(b, { x: a.x + 1, z: a.z })
  tick(g, 480)
  assert.equal(g.outcome, 'extracted')
})
test('un équipier laissé à terre et une équipe éliminée terminent la partie', () => {
  for (const all of [false, true]) {
    const g = mission()
    Object.assign(g.squad[1], { hp: 0, down: 1 })
    if (all) g.squad[0].hp = 0
    tick(g, all ? 1 : 61)
    assert.equal(g.outcome, 'dead')
  }
})
test('les instantanés gardent les identités Three et les orientations locales', () => {
  const g = mission(),
    view = { events: [] }
  const feed = () => applyFrame(view, JSON.parse(JSON.stringify(snapshot(g, 1))))
  feed()
  const p = view.player,
    m = view.mates[0]
  p.yaw = 2
  g.squad[0].x = 7
  feed()
  assert.equal(view.player, p)
  assert.equal(view.mates[0], m)
  assert.equal(p.yaw, 2)
  assert.equal(m.x, 7)
  assert.equal(view.weapon, 'smg')
})
test('deux vrais WebSockets partagent une partie et peuvent se reconnecter', { timeout: 8000 }, async (t) => {
  const server = createServer()
  const { rooms } = attachSquads(server)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const host = '127.0.0.1:' + server.address().port
  const clients = []
  t.after(() => {
    for (const socket of clients) socket.terminate()
    server.close()
  })
  function client(code, weapon = 'rifle', resume) {
    const socket = new WebSocket('ws://' + host + '/escouade', { origin: 'http://' + host })
    clients.push(socket)
    socket.messages = []
    socket.on('message', (m) => socket.messages.push(JSON.parse(m)))
    socket.on('open', () => socket.send(JSON.stringify({ type: 'join', size: 2, weapon, code, resume })))
    return socket
  }
  const receive = async (socket, type) => {
    while (!socket.messages.some((m) => m.type === type)) await once(socket, 'message')
    return socket.messages.find((m) => m.type === type)
  }
  const a = client('PORT')
  await receive(a, 'lobby')
  const other = client('SUD25')
  await receive(other, 'lobby')
  assert.equal(rooms.size, 2)
  const b = client('PORT', 'shotgun')
  const ticket = (await receive(a, 'start')).ticket
  const va = (await receive(a, 'frame')).state
  const vb = (await receive(b, 'frame')).state
  assert.equal(vb.weapon, 'shotgun')
  assert.equal(va.mates[0].x, vb.player.x)
  assert.equal(va.time, vb.time)
  assert.equal(vb.mates[0].slot, 0)
  a.send(JSON.stringify({ type: 'input', forward: 1, x: 99, loot: 10000 }))
  while (!a.messages.some((m) => m.type === 'frame' && m.state.player.z < 6)) await once(a, 'message')
  a.close()
  await once(a, 'close')
  const rejoined = client('PORT', 'rifle', ticket)
  const resumed = (await receive(rejoined, 'frame')).state
  assert.equal(resumed.player.slot, 0)
  assert.equal(resumed.player.loot, 0)
  assert.ok(resumed.player.z < 6)
  assert.equal(resumed.player.x, va.player.x)
  rejoined.send(JSON.stringify({ type: 'leave' }))
  await once(rejoined, 'close')
  const room = [...rooms].find((r) => r.code === 'PORT')
  assert.equal(room.g.squad[0].left, true)
  assert.equal(snapshot(room.g, 1).mates.length, 0)
  const retired = client('PORT', 'rifle', ticket)
  const [code] = await once(retired, 'close')
  assert.equal(code, 1008)
  b.close()
  await once(b, 'close')
  room.seats[1].until = Date.now() - 1
  while (rooms.has(room)) await new Promise((resolve) => setTimeout(resolve, 10))
  assert.equal(rooms.has(room), false)
  assert.equal(rooms.size, 1)
})

test('les commandes absentes ou anormales ne se propagent pas à la simulation', () => {
  for (const data of [null, undefined, [], 18, { forward: Infinity, yaw: '2', pitch: [2], fire: 1 }]) {
    const cmd = readCommand(data)
    assert.equal(cmd.forward, 0)
    assert.equal(cmd.fire, false)
    assert.equal(cmd.yaw, undefined)
    assert.equal(cmd.pitch, undefined)
  }
  const g = createTeam(['smg', 'shotgun'], 45)
  teamStep(g, [{ forward: NaN, right: Infinity, pitch: NaN, yaw: Infinity }, null])
  assert.ok(g.squad.every((p) => [p.x, p.z, p.yaw, p.pitch].every(Number.isFinite)))
  const taps = readCommand({}, readCommand({ heal: true, use: true }))
  assert.ok(taps.heal && taps.use)
})

test('après le départ de J1, chaque parachutiste pilote sa trajectoire et le monde naît une fois', () => {
  const g = createTeam(['rifle', 'shotgun', 'smg'], 987)
  const [first, second, third] = g.squad
  Object.assign(first, { left: true, hp: 0 })
  Object.assign(second, { z: -5 })
  tick(g, 1, [{}, { jump: true }])
  assert.equal(g.phase, 'drop')
  const right = { yaw: -Math.PI / 2, forward: 1, sprint: true }
  const left = { yaw: Math.PI / 2, forward: 1, sprint: true }
  tick(g, 250, [{}, right, left])
  assert.ok(second.x > 20 && third.x < -20)
  tick(g, 120)
  assert.equal(g.phase, 'ground')
  assert.equal(g.player, second)
  assert.equal(g.events.filter((e) => e.type === 'land').length, 1)
  assert.equal(
    g.crates.filter((c) => c.kind === 'treasure' && Math.hypot(c.x - second.x, c.z - second.z) < 6).length,
    1,
  )
  for (const p of [second, third]) {
    assert.equal(p.y, 0)
    assert.equal(p.pitch, 0)
  }
  assert.deepEqual(
    snapshot(g, 2).mates.map((p) => p.slot),
    [1],
  )
})

test('le blessé du cargo atterrit près du parachutiste qui peut le relever', () => {
  const g = createTeam(['smg', 'rifle'], 98)
  const [a, b] = g.squad
  Object.assign(a, { hp: 0, down: 18 })
  Object.assign(b, { z: -6 })
  tick(g, 1, [{}, { jump: true }])
  tick(g, 362, [{}, { forward: 1, sprint: true }])
  assert.equal(g.phase, 'ground')
  assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 2.5)
  assert.equal(g.player, b)
  assert.ok(a.down > 17)
})

test('deux secouristes ne doublent pas la réanimation et peuvent tirer à côté d’un blessé', () => {
  const g = mission(['rifle', 'smg', 'shotgun'])
  const [a, b, c] = g.squad
  Object.assign(a, { hp: 0, down: 2 + 1 / 60 })
  Object.assign(c, { x: a.x + 1 })
  const ammo = b.ammo
  tick(g, 1, [{}, { fire: true }])
  assert.equal(b.ammo, ammo - 1)
  tick(g, 1, [{}, { use: true }, { use: true }])
  tick(g, 119)
  assert.equal(a.hp, 55)
  assert.equal(a.down, 0)
  assert.equal(g.outcome, null)
  assert.equal(g.rescues, 1)
  assert.equal(g.events.filter((e) => e.text === 'Équipier relevé').length, 1)
  assert.equal(b.reviving + c.reviving, 0)
})

test('une explosion pendant le tour de J1 laisse à J2 ses 25 secondes de secours', () => {
  const g = mission()
  const [a, b] = g.squad
  Object.assign(a, { x: 8, z: -14, yaw: Math.PI, pitch: -0.22 })
  Object.assign(b, { x: 10, z: -10, hp: 1, armor: 0 })
  tick(g, 1, [{ fire: true }, {}])
  assert.equal(b.hp, 0)
  assert.equal(b.down, 25)
  assert.equal(g.outcome, null)
  assert.equal(
    snapshot(g, 1).events.some((e) => e.type === 'damage' && e.slot === 1),
    true,
  )
})

test('la radio cesse de progresser si son utilisateur est hors combat ou déconnecté', () => {
  for (const lost of [{ disconnected: true }, { hp: 0, down: 20 }, { left: true, hp: 0 }]) {
    const g = mission()
    g.transmitter = 0
    Object.assign(g.mission, { transmitting: true, recovered: true, progress: 0.4 })
    Object.assign(g.squad[0], lost)
    tick(g, 1)
    assert.equal(g.mission.transmitting, false)
    assert.equal(g.mission.progress, 0)
    assert.equal(g.outcome, null)
  }
})

test('une place réservée pour reconnexion ne déplace pas le point de largage des joueurs connectés', () => {
  const g = createTeam(['rifle', 'smg'], 124)
  const [a, b] = g.squad
  a.disconnected = true
  b.z = -6
  tick(g, 1, [{}, { jump: true }])
  tick(g, 370, [
    { forward: 1, sprint: true },
    { forward: 1, yaw: -Math.PI / 2, sprint: true },
  ])
  assert.equal(g.phase, 'ground')
  assert.equal(g.player, b)
  assert.ok(b.x > 20)
  assert.equal(a.z, 0)
  assert.equal(snapshot(g, 1).mates.length, 1)
  assert.equal(g.events.filter((e) => e.type === 'land').length, 1)
  assert.ok(g.crates.some((c) => c.kind === 'treasure' && Math.hypot(c.x - b.x, c.z - b.z) < 6))
})

function embark(g, kind = 'car') {
  const v = g.vehicles.find((car) => car.kind === kind)
  for (const [i, p] of g.squad.entries()) {
    const side = (i % 2 ? 1 : -1) * (v.radius + 0.6),
      along = i < 2 ? 0.5 : -0.5
    Object.assign(p, {
      x: v.x + Math.cos(v.yaw) * side + Math.sin(v.yaw) * along,
      z: v.z - Math.sin(v.yaw) * side + Math.cos(v.yaw) * along,
    })
  }
  tick(
    g,
    1,
    g.squad.map(() => ({ use: true })),
  )
  return v
}

test('quatre équipiers à bord, une seule simulation du moteur, un seul tireur et quatre sorties distinctes', () => {
  const g = mission(['rifle', 'rifle', 'smg', 'shotgun'])
  const v = embark(g)
  const [a, b, c, d] = g.squad
  assert.deepEqual(v.seats, [0, 1, 2, 3])
  assert.deepEqual(
    g.squad.map((p) => p.role),
    ['driver', 'gunner', 'passenger', 'passenger'],
  )
  const cmd = readCommand({ forward: 1, fire: true, right: 1, v: 200, seat: 0, role: 'driver', vehicleId: 3 })
  tick(g, 60, [{ forward: 1 }, { yaw: 0 }, cmd, cmd])
  assert.ok(v.v > 6.9 && v.v < 7.1)
  assert.equal(v.yaw, Math.PI)
  assert.equal(a.driven, g.driven)
  for (const p of [b, c, d]) assert.equal(p.driven, 0)
  assert.equal(c.ammo, 40)
  assert.equal(d.ammo, 8)
  tick(g, 1, [{}, {}, { use: true }])
  assert.equal(c.vehicleId, v.id)
  tick(g, 44, [{ aim: true }])
  assert.equal(v.v, 0)
  for (const p of g.squad) assert.ok(p.x === v.x && p.z === v.z)
  const infected = spawn(g, 'walker', { x: v.x, z: v.z - 8 })
  tick(g, 1, [{}, { yaw: 0, pitch: Math.atan2(1.6 - v.gunHeight, 8), fire: true }])
  assert.equal(infected.hp, 0)
  assert.equal(b.ammo, 29)
  assert.equal(b.kills, 1)
  assert.equal(a.kills, 0)
  assert.ok(snapshot(g, 1).events.some((e) => e.type === 'kill'))
  assert.ok(!snapshot(g, 0).events.some((e) => e.type === 'kill'))
  tick(g, 120, [{}, { reload: true }])
  assert.equal(b.ammo, 30)
  tick(
    g,
    1,
    g.squad.map(() => ({ use: true })),
  )
  assert.deepEqual(v.seats, [null, null, null, null])
  for (const p of g.squad) {
    assert.equal(p.vehicleId, null)
    assert.equal(p.role, null)
    for (const q of g.squad) if (q !== p) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > 0.68)
  }
})

test('le changement de place respecte le véhicule complet et les places libérées', () => {
  const g = mission(['rifle', 'rifle', 'smg', 'shotgun'])
  const v = embark(g)
  tick(g, 1, [{ jump: true }])
  assert.equal(g.squad[0].role, 'driver')
  tick(g, 1, [{}, {}, { jump: true }])
  assert.deepEqual(v.seats, [2, 1, 0, 3])
  assert.equal(g.squad[2].role, 'driver')
  assert.equal(g.squad[0].role, 'passenger')
  tick(g, 1, [{}, {}, { use: true }])
  assert.equal(v.seats[0], null)
  tick(g, 1, [{}, { jump: true }])
  assert.equal(g.squad[1].role, 'driver')
  assert.deepEqual(v.seats, [1, null, 0, 3])
  v.v = 0.14
  v.drift = 0.04
  tick(g, 1, [{}, { jump: true }])
  assert.deepEqual(v.seats, [null, 1, 0, 3])
  assert.equal(v.v, 0)
  assert.equal(v.drift, 0)
})

test('la moto reste monoplace et le véhicule d’un autre joueur ne protège pas un piéton', () => {
  const g = mission()
  const v = embark(g, 'bike')
  assert.deepEqual(v.seats, [0])
  const [driver, walker] = g.squad
  assert.equal(driver.ridingBike, true)
  assert.equal(walker.role, null)
  const source = { kind: 'walker', x: v.x - 0.8, z: v.z }
  wound(g, source, walker, 20)
  assert.equal(v.hp, 100)
  assert.ok(walker.infection > 0)
  wound(g, source, driver, 20)
  assert.equal(v.hp, 99)
})

test('le pilote déconnecté freine, retrouve son siège puis le transmet en quittant', () => {
  const g = mission()
  const v = embark(g)
  const [driver, gunner] = g.squad
  tick(g, 55, [{ forward: 1 }])
  assert.ok(v.v > 5)
  driver.disconnected = true
  tick(g, 36, [{ forward: 1 }])
  assert.equal(v.v, 0)
  assert.deepEqual(v.seats, [0, 1, null, null])
  driver.disconnected = false
  tick(g, 30, [{ forward: 1 }])
  assert.ok(v.v > 2)
  driver.left = true
  driver.hp = 0
  tick(g, 1)
  assert.equal(driver.vehicleId, null)
  assert.equal(gunner.role, 'driver')
  assert.deepEqual(v.seats, [1, null, null, null])
  assert.equal(g.vehicle, v)
})

test('un pilote à terre quitte la coque, puis reçoit une réanimation et un bandage', () => {
  const g = mission()
  const v = embark(g),
    [a, b] = g.squad
  Object.assign(a, { hp: 0 })
  a.trauma.bleed = 8
  tick(g, 1)
  assert.equal(a.down, 25)
  assert.equal(a.vehicleId, null)
  assert.equal(v.seats[0], 1)
  assert.equal(b.role, 'driver')
  tick(g, 1, [{}, { use: true }])
  assert.equal(b.role, null)
  Object.assign(b, { x: a.x + 0.08, z: a.z })
  tick(g, 1, [{}, { use: true }])
  tick(g, 119)
  assert.equal(a.hp, 55)
  assert.equal(a.trauma.bleed, 0)
  assert.equal(g.rescues, 1)
})

test('les instantanés relient les véhicules aux sièges, sans écraser la visée locale du tireur', () => {
  const g = mission(),
    view = { events: [] }
  const feed = () => applyFrame(view, JSON.parse(JSON.stringify(snapshot(g, 1))))
  const v = embark(g)
  feed()
  const linked = view.vehicle
  assert.equal(linked, view.vehicles[0])
  assert.equal(linked.seats[0], view.mates[0].slot)
  view.player.yaw = 0.75
  g.squad[1].trauma.doses = 1
  g.squad[1].infection = 30
  g.fires = [{ x: 30, z: 30, radius: 1, life: 8, next: 1 }]
  g.phaseTime = 70
  tick(g, 1, [{ forward: 1 }, { antidote: true }])
  feed()
  assert.equal(view.player.infection, 0)
  assert.equal(view.player.trauma.doses, 0)
  assert.equal(view.player.trauma.immune, 45)
  assert.equal(view.fires.length, 1)
  assert.ok(view.rain > 0 && view.flood > 0)
  assert.equal(view.player.yaw, 0.75)
  assert.equal(view.vehicle, linked)
  assert.equal(view.vehicle.z, v.z)
  tick(g, 1, [{}, { use: true }])
  feed()
  assert.equal(view.vehicle, null)
  assert.equal(view.player.role, null)
  assert.equal(view.player.yaw, g.squad[1].yaw)
})

test(
  'un pilote retrouve par WebSocket son véhicule et son tireur après une coupure',
  { timeout: 8000 },
  async (t) => {
    const server = createServer()
    const { rooms } = attachSquads(server)
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const host = '127.0.0.1:' + server.address().port
    const clients = []
    t.after(() => {
      for (const socket of clients) socket.terminate()
      server.close()
    })
    function open(resume) {
      const socket = new WebSocket('ws://' + host + '/escouade', { origin: 'http://' + host })
      clients.push(socket)
      socket.on('message', (m) => {
        const { type, ticket, state } = JSON.parse(m)
        if (type === 'start') socket.ticket = ticket
        if (type === 'frame') socket.state = state
      })
      socket.on('open', () =>
        socket.send(JSON.stringify({ type: 'join', code: 'ROUTE', size: 2, weapon: 'rifle', resume })),
      )
      return socket
    }
    const wait = async (socket, condition) => {
      while (!condition(socket)) await once(socket, 'message')
    }
    const a = open()
    await once(a, 'message')
    const b = open()
    await wait(a, (s) => s.state)
    await wait(b, (s) => s.state)
    const room = [...rooms][0]
    // Mettre la partie existante sur le terrain sans attendre la durée du vol.
    const g = room.g
    g.squad[0].z = -5
    tick(g, 1, [{ jump: true }])
    tick(g, 369)
    g.actors.length = g.horde = 0
    g.nextPack = Infinity
    const v = g.vehicles[0]
    Object.assign(g.squad[0], { x: v.x - 1.6, z: v.z })
    Object.assign(g.squad[1], { x: v.x + 1.6, z: v.z })
    const use = (socket) => socket.send(JSON.stringify({ type: 'input', use: true, vehicleId: 99, seat: 3 }))
    use(a)
    await wait(a, (s) => s.state.player.role === 'driver')
    use(b)
    await wait(b, (s) => s.state.player.role === 'gunner')
    a.send(JSON.stringify({ type: 'input', forward: 1 }))
    await wait(a, (s) => s.state.vehicles[0].v > 1)
    a.close()
    await once(a, 'close')
    await wait(b, (s) => s.state.mates[0].disconnected && s.state.vehicles[0].v === 0)
    const resumed = open(a.ticket)
    await wait(resumed, (s) => s.state)
    assert.equal(resumed.state.player.role, 'driver')
    assert.equal(resumed.state.player.vehicleId, v.id)
    assert.equal(resumed.state.mates[0].role, 'gunner')
    assert.deepEqual(resumed.state.vehicles[0].seats, [0, 1, null, null])
    assert.equal(resumed.state.player.z, b.state.player.z)
    resumed.send(JSON.stringify({ type: 'leave' }))
    await wait(b, (s) => s.state.player.role === 'driver')
    assert.deepEqual(b.state.vehicles[0].seats, [1, null, null, null])
  },
)

test('une même explosion atteint chaque équipier mais frappe une seule fois la coque', () => {
  const g = mission(['rifle', 'rifle', 'smg', 'shotgun']),
    v = embark(g)
  const barrel = { kind: 'barrel', x: v.x + 2, z: v.z }
  for (const p of g.squad) {
    p.armor = 0
    const before = p.hp
    wound(g, barrel, p, 20)
    assert.equal(p.hp, before - 8)
  }
  assert.equal(v.hp, 88)
  wound(g, { ...barrel, x: barrel.x + 1 }, g.squad[0], 20)
  assert.equal(v.hp, 76)
})

test('l’évacuation attend que le dernier passager quitte le véhicule', () => {
  const g = mission()
  const v = embark(g)
  const [a, b] = g.squad
  Object.assign(v, { x: exits[0].x, z: exits[0].z })
  tick(g, 1, [{ use: true }])
  assert.equal(a.vehicleId, null)
  assert.equal(b.vehicleId, v.id)
  tick(g, 1, [{ use: true }])
  g.actors.length = 0
  tick(g, 500)
  assert.equal(g.extraction.progress, 0)
  assert.equal(g.outcome, null)
  tick(g, 1, [{}, { use: true }])
  assert.equal(b.vehicleId, null)
  tick(g, 479)
  assert.equal(g.outcome, 'extracted')
})
