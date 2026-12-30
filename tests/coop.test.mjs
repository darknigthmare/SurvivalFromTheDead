import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import WebSocket from 'ws'
import { attachSquads } from '../scripts/squad-server.mjs'
import { createTeam, teamStep, snapshot, readCommand } from '../src/team.mjs'
import { applyFrame } from '../src/online.mjs'
import { exits } from '../src/world-layout.mjs'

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
