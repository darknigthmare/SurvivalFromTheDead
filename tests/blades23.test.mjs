import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { Scene } from 'three'
import { WebSocket } from 'ws'
import { sane } from './helpers/solid.mjs'
import { attachSquads } from '../scripts/squad-server.mjs'
import { decode, encode } from '../scripts/relay.mjs'
import { tuned } from '../src/armory.mjs'
import { bladeIds, blades, readBlade, swingTime, tired } from '../src/blade-catalog.mjs'
import { createActor } from '../src/models-actors.mjs'
import { bladeGeometry, bladeModels } from '../src/models-blades.mjs'
import { contactFit, contactRig } from '../src/models-contact.mjs'
import { applyFrame } from '../src/online.mjs'
import { newBase, provision } from '../src/outpost.mjs'
import { loadout, profile } from '../src/profile.mjs'
import { spawn } from '../src/sim-actors.mjs'
import { clear } from '../src/sim-space.mjs'
import { createGame, deploy, land, step } from '../src/simulation.mjs'
import { createTeam, snapshot, teamStep } from '../src/team.mjs'

const dt = 1 / 60
// Une allée dégagée du port, tournée vers le nord.
function lane(g, length = 13) {
  for (let z = 90; z > -60; z -= 3)
    for (let x = -60; x < 60; x += 3) {
      const a = { x, z }
      if ([-2, 0, 2].every((d) => clear({ x: x + d, z }, { x: x + d, z: z - length }, 0, 0, 0.4, g))) return a
    }
  assert.fail('aucune allée')
}
function port(blade, seed = 5) {
  const g = createGame({ blade, seed, cinema: false })
  deploy(g)
  land(g)
  Object.assign(g, { actors: [], horde: 0, events: [], nextPack: 1e6, postsSeen: 7, noise: null })
  Object.assign(g.player, lane(g), { yaw: 0, pitch: 0, stamina: 100 })
  return g
}
const target = (g, kind, ahead, side = 0, extra = {}) => {
  const a = spawn(g, kind, { x: g.player.x + side, z: g.player.z - ahead })
  // Cible de mesure : immobile, éveillée et face au joueur.
  return Object.assign(a, { hp: 900, speed: 0, think: 1e9, target: g.player, yaw: Math.PI, sleep: 0, latent: 0, cooldown: 1e9, ...extra })
}
function swing(g) {
  step(g, { melee: true }, dt)
  let n = 1
  while (g.player.melee && n < 400) {
    step(g, {}, dt)
    n++
  }
  return n * dt
}

test('Lames · neuf choix et le coup de crosse, chacun avec son compromis', () => {
  assert.equal(bladeIds.length, 10)
  assert.deepEqual([...bladeModels].sort(), bladeIds.filter((id) => id !== 'crosse').sort())
  for (const id of bladeIds) {
    const b = blades[id]
    assert.ok(b.name && b.note)
    assert.ok(b.damage >= 40 && b.damage <= 130 && b.reach >= 2 && b.reach <= 3 && b.time >= 0.35 && b.time <= 1.25)
    // Aucune arme ne domine une autre sur tous les plans.
    for (const other of bladeIds) {
      if (other === id) continue
      const o = blades[other]
      const better = [
        b.damage * (b.stealth || 1) >= o.damage * (o.stealth || 1),
        b.reach >= o.reach, b.time <= o.time, b.targets >= o.targets,
        b.cover >= o.cover, b.stamina <= o.stamina, b.noise <= o.noise, b.wake <= o.wake,
        b.facing <= o.facing,
      ]
      assert.ok(better.includes(false), id + ' domine ' + other)
    }
  }
})

test('Crosse par défaut · 55 dégâts, 2,5 m, 0,56 s et contact immédiat, sans souffle dépensé', () => {
  const g = port()
  assert.equal(g.player.blade, 'crosse')
  const a = target(g, 'walker', 2.3)
  step(g, { melee: true }, dt)
  assert.equal(a.hp, 845)
  assert.ok(Math.abs(swing(port()) - 0.56) < 3 * dt)
  assert.equal(g.player.stamina, 100)
  const far = port(),
    b = target(far, 'walker', 2.52)
  swing(far)
  assert.equal(b.hp, 900)
})

for (const id of bladeIds.filter((id) => id !== 'crosse'))
  test(blades[id].name + ' · contact différé, portée, durée, dégâts et nombre de cibles', () => {
    const b = blades[id]
    const g = port(id),
      a = target(g, 'walker', b.reach - 0.12)
    step(g, { melee: true }, dt)
    assert.equal(a.hp, 900, 'rien avant le passage de la lame')
    const hits = []
    for (let n = 2; g.player.melee && n < 200; n++) {
      step(g, {}, dt)
      if (a.hp < 900 && !hits.length) hits.push(n * dt)
    }
    assert.equal(a.hp, 900 - b.damage)
    assert.ok(Math.abs(hits[0] - b.time * b.contact) < 3 * dt)
    assert.ok(g.events.some((e) => e.type === 'melee' && e.blade === id))
    assert.ok(g.events.some((e) => e.type === 'bladeHit' && e.blade === id))
    const empty = port(id)
    step(empty, { melee: true }, dt)
    assert.ok(empty.player.stamina <= 100 - b.stamina + 0.5)
    assert.ok(Math.abs(swing(port(id)) - b.time) < 3 * dt)
    const out = port(id),
      far = target(out, 'walker', b.reach + 0.05)
    swing(out)
    assert.equal(far.hp, 900)
    const behind = port(id),
      rear = target(behind, 'walker', -1.2)
    swing(behind)
    assert.equal(rear.hp, 900)
    const crowd = port(id)
    const row = [-0.5, 0, 0.5, 0.2].map((x, i) => target(crowd, 'walker', 1.35 + i * 0.14, x))
    swing(crowd)
    const struck = row.filter((a) => a.hp < 900)
    assert.equal(struck.length, b.targets)
    assert.equal(Math.max(...struck.map((a) => 900 - a.hp)), b.damage)
  })

test('Bruit · le couteau reste discret, la masse s’entend', () => {
  const quiet = port('couteau')
  target(quiet, 'walker', 1.5)
  swing(quiet)
  assert.ok(!quiet.noise)
  const loud = port('masse')
  target(loud, 'walker', 1.5)
  step(loud, { melee: true }, dt)
  while (loud.player.melee && !loud.noise) step(loud, {}, dt)
  assert.ok(loud.noise.radius >= 0.5)
  assert.ok(blades.couteau.wake < blades.crosse.wake && blades.masse.noise > blades.batte.noise)
})

test('Couteau · frapper un corps assoupi ou de dos multiplie le coup, jamais de face', () => {
  const face = port('couteau'),
    a = target(face, 'walker', 1.4)
  swing(face)
  const back = port('couteau'),
    b = target(back, 'walker', 1.4, 0, { target: null, yaw: 0 })
  swing(back)
  assert.equal(900 - a.hp, 42)
  assert.equal(900 - b.hp, 105)
})

test('Masse · elle repousse, rompt une attaque et ouvre une cloison plus vite', () => {
  const g = port('masse'),
    a = target(g, 'walker', 1.6),
    z = a.z
  Object.assign(a, { windup: 0.3, strikeTarget: g.player })
  swing(g)
  assert.ok(a.z < z - 0.1)
  const wall = (id) => {
    const g = port(id)
    // Barricade neuve posée devant le joueur.
    const c = { id: 9000, kind: 'barricade', x: g.player.x, z: g.player.z - 1.3, w: 2, d: 0.3, h: 1.4, hp: 400, maxHp: 400 }
    g.destructibles.push(c)
    swing(g)
    assert.ok(g.events.some((e) => e.type === 'bladeHit' && e.hard))
    return 400 - c.hp
  }
  assert.equal(wall('masse'), blades.masse.cover)
  assert.equal(wall('batte'), blades.batte.cover)
})

test('À bout de souffle, le geste ralentit sans changer les dégâts', () => {
  const g = port('hache')
  g.player.stamina = 2
  const a = target(g, 'walker', 1.8)
  assert.ok(Math.abs(swing(g) - blades.hache.time * tired) < 3 * dt)
  assert.equal(a.hp, 900 - blades.hache.damage)
  assert.equal(swingTime({ blade: 'couteau' }), blades.couteau.time)
})

test('Avion · un siège protège toujours, aucune lame ne le traverse', () => {
  for (const id of ['sabre', 'masse']) {
    const g = createGame({ blade: id, seed: 2, cinema: false })
    assert.equal(g.phase, 'plane')
    g.actors = []
    let seat
    for (let z = -10; z < 10 && !seat; z += 0.25)
      for (const x of [-1.6, -1, 1, 1.6])
        if (!clear({ x: 0, z }, { x, z }, 1, 1, 0, g)) seat = { x, z }
    if (!seat) continue
    Object.assign(g.player, { x: 0, z: seat.z, yaw: seat.x > 0 ? -Math.PI / 2 : Math.PI / 2, pitch: 0 })
    const a = spawn(g, 'walker', seat)
    Object.assign(a, { hp: 500, speed: 0, think: 1e9, cooldown: 1e9 })
    swing(g)
    assert.equal(a.hp, 500)
  }
})

test('Profil · choix conservé, valeur inconnue ramenée à la crosse', () => {
  assert.equal(profile().blade, 'crosse')
  assert.equal(profile({ blade: 'hachette' }).blade, 'hachette')
  assert.equal(loadout(profile({ blade: 'hachette' })).blade, 'hachette')
  for (const bad of ['toString', '__proto__', 7, null, {}, ['sabre']]) {
    assert.equal(readBlade(bad), 'crosse')
    assert.equal(profile({ blade: bad }).blade, 'crosse')
    assert.equal(createGame({ blade: bad, seed: 1 }).player.blade, 'crosse')
  }
})

test('Escouade · arme vue par les équipiers, conservée par le relais, entrée falsifiée refusée', () => {
  const g = createTeam(['rifle', 'smg'], 36)
  provision(g, newBase(), [])
  g.squad[1].blade = 'sabre'
  const seen = {}
  applyFrame(seen, JSON.parse(JSON.stringify(snapshot(g, 0))))
  assert.equal(seen.mates[0].blade, 'sabre')
  assert.equal(decode(encode({ id: 'lames', g })).g.squad[1].blade, 'sabre')
  g.squad[1].blade = 'canon'
  assert.equal(decode(encode({ id: 'lames', g })).g.squad[1].blade, 'crosse')
  const run = (blade) => {
    const g = createTeam(['rifle', 'rifle'], 9)
    provision(g, newBase(), [])
    g.squad[0].z = -5
    teamStep(g, [{ jump: true }])
    for (let i = 0; i < 365; i++) teamStep(g)
    Object.assign(g, { actors: [], horde: 0, nextPack: 1e6 })
    const at = lane(g)
    Object.assign(g.squad[0], at, { x: at.x + 2 })
    Object.assign(g.squad[1], at, { yaw: 0, pitch: 0, blade, stamina: 100 })
    const a = spawn(g, 'walker', { x: at.x, z: at.z - 1.6 })
    Object.assign(a, { hp: 900, speed: 0, think: 1e9, cooldown: 1e9, target: g.squad[1], yaw: Math.PI })
    teamStep(g, [{}, { melee: true }])
    for (let i = 0; i < 80; i++) teamStep(g)
    return a.hp
  }
  assert.equal(run('sabre'), 900 - blades.sabre.damage)
})

test('Serveur · le choix du client est validé au salon puis appliqué à son siège', { timeout: 9000 }, async (t) => {
  const server = createServer()
  const { rooms } = attachSquads(server)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const host = '127.0.0.1:' + server.address().port,
    sockets = []
  t.after(() => {
    for (const s of sockets) s.terminate()
    server.close()
  })
  const join = (extra) => {
    const s = new WebSocket('ws://' + host + '/escouade', { origin: 'http://' + host })
    sockets.push(s)
    s.on('message', (m) => {
      const data = JSON.parse(m)
      if (data.type === 'frame') s.state = data.state
    })
    s.on('open', () => s.send(JSON.stringify({ type: 'join', size: 2, weapon: 'rifle', code: 'LAMES', ...extra })))
    return s
  }
  const a = join({ blade: 'masse', grenade: 'fumigene' })
  await once(a, 'message')
  const b = join({ blade: { id: 'masse', damage: 1e6 }, grenade: 'bombe' })
  while (!a.state || !b.state) await once(a.state ? b : a, 'message')
  const { g } = [...rooms][0]
  assert.deepEqual(g.squad.map((p) => [p.blade, p.grenade]), [['masse', 'fumigene'], ['crosse', 'frag']])
  assert.equal(b.state.mates[0].blade, 'masse')
})

test('Modèles · neuf armes finies, orientées vers l’extérieur et bornées', () => {
  for (const id of bladeModels) {
    const g = bladeGeometry(id)
    sane(g, 5000)
    assert.equal(bladeGeometry(id), g, 'géométrie partagée')
    g.computeBoundingBox()
    const { min, max } = g.boundingBox
    assert.ok(max.y - min.y > 0.25 && max.y - min.y < 1.05, id)
    // La paume tient un manche, pas le vide.
    assert.ok(min.y < -0.05 && max.y > 0.1)
  }
})

test('Mains · chaque geste reste fini, l’arme à feu revient et le rangement suit le corps', () => {
  const scene = new Scene(),
    rig = contactRig(scene)
  for (const blade of bladeModels)
    for (let u = 0.01; u < 1; u += 0.045) {
      const away = rig.update({ blade, melee: u, toss: 0 }, { aspect: 1.6, economy: true })
      assert.ok(away >= 0 && away <= 1)
      assert.ok(rig.group.visible)
      rig.group.updateMatrixWorld(true)
      rig.group.traverse((o) => assert.ok(o.matrixWorld.elements.every(Number.isFinite), blade + ' ' + o.name))
    }
  assert.equal(rig.update({ blade: 'crosse', melee: 0.4, toss: 0 }), 0)
  assert.equal(rig.group.visible, false)
  rig.dispose()
  assert.equal(scene.children.length, 0)
  const body = createActor('player', 3, tuned('rifle'))
  const fit = contactFit(body, true)
  for (const blade of ['crosse', ...bladeModels]) {
    fit({ blade, melee: 0, toss: 0 })
    const rest = body.getObjectByName('Arme rangée')
    assert.equal(!!rest, blade !== 'crosse')
    if (!rest) continue
    assert.ok(rest.visible)
    fit({ blade, melee: 0.45, toss: 0 })
    assert.equal(rest.visible, false)
    assert.ok(body.getObjectByName('Arme de contact en main').visible)
  }
})
