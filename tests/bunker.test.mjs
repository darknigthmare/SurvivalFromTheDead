import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame, deploy, land, step, traceShot, weapons } from '../src/simulation.mjs'
import { generator, archive, dossier, shafts, freight, drain, gates } from '../src/bunker-layout.mjs'
import { enterBunker } from '../src/bunker.mjs'
import { breakSpan } from '../src/bunker-structure.mjs'
import { fieldHooks } from '../src/vehicles.mjs'
import { wreck, relays, bunker, exits } from '../src/world-layout.mjs'
import { distance, clear, navigator } from '../src/sim-space.mjs'
import { canExtract } from '../src/mission.mjs'
import { spawn } from '../src/sim-actors.mjs'
import { damageCover } from '../src/sim-cover.mjs'
const dt = 1 / 60
function game(seed = 78) {
  const g = createGame({ mode: 'bunker', seed, hooks: fieldHooks() })
  deploy(g)
  land(g)
  return g
}
function vault() {
  const g = game()
  Object.assign(g.mission, { transmitted: true, recovered: true })
  enterBunker(g)
  return g
}
function quiet(g) {
  g.actors.length = 0
  g.horde = 0
}
function wait(g, n, input = {}) {
  for (let i = 0; i < n && !g.outcome; i++) step(g, input, dt)
}
function use(g, point) {
  Object.assign(g.player, { x: point.x, z: point.z })
  step(g, { use: true }, dt)
}
function shoot(g, p) {
  const player = g.player,
    d = distance(player, p)
  player.yaw = Math.atan2(player.x - p.x, player.z - p.z)
  player.pitch = Math.atan2((p.height ?? 1.6) * (p.plates ? 0.84 : 0.68) - player.y - 1.6, d)
}
function walk(g, to, { sprint = false, fight = false, radius = 1.2 } = {}) {
  const p = g.player,
    route = navigator(g),
    t = g.time
  let metres = 0
  while (!g.outcome && g.time - t < 72 && (distance(p, to) > radius || !clear(p, to, 1.3, 1.2, 0, g))) {
    if (!fight) quiet(g)
    const { x, z } = p
    const focus =
      fight &&
      g.actors
        .filter((a) => a.hp && !a.sleep && distance(p, a) < 12 && clear(p, a, 1.6, 1.2, 0, g))
        .sort((a, b) => distance(a, p) - distance(b, p))[0]
    const move = route(p, to, g.time)
    const angle = Math.atan2(p.x - move.x, p.z - move.z)
    if (focus) shoot(g, focus)
    else {
      p.yaw = angle
      p.pitch = 0
    }
    step(
      g,
      {
        forward: Math.cos(angle - p.yaw),
        right: -Math.sin(angle - p.yaw),
        sprint,
        fire: !!focus,
        aim: !!focus,
        heal: p.hp < 52,
      },
      dt,
    )
    metres += Math.hypot(p.x - x, p.z - z)
  }
  assert.ok(distance(p, to) <= radius, 'bloqué ' + JSON.stringify([to, p.x, p.z, p.hp, g.phase]))
  return metres
}
test('Sas 03 · verrou du port, accès à sens unique et sortie habituelle des autres missions', () => {
  const g = game()
  quiet(g)
  assert.equal(g.rivals, 0)
  assert.equal(g.weather.rain, 1)
  use(g, bunker)
  assert.ok(!g.extraction)
  use(g, wreck.radio)
  use(g, relays[0])
  wait(g, 360)
  assert.equal(g.mission.transmitted, true)
  for (const e of exits) assert.equal(canExtract(g, e), false)
  assert.equal(canExtract(g, bunker), true)
  use(g, bunker)
  assert.equal(g.extraction.exit, bunker)
  const p = g.player,
    bag = g.raid.bag
  wait(g, 479)
  assert.equal(g.phase, 'bunker')
  assert.equal(g.player, p)
  assert.equal(g.raid.bag, bag)
  assert.equal(g.match.players[0].state, 'alive')
  assert.equal(g.outcome, null)
  assert.equal(g.weather.rain, 0)
  for (const o of [...g.crates, ...g.actors])
    assert.ok(clear(o, o, 0, 0, o.radius ?? 0.4, g), [o.x, o.z, o.kind].join(','))
  const s = createGame({ mode: 'signal' })
  deploy(s)
  land(s)
  quiet(s)
  s.mission.transmitted = true
  use(s, bunker)
  wait(s, 479)
  assert.equal(s.outcome, 'extracted')
  assert.ok(!s.vault)
})
test('Le groupe alimente les deux portes. Les preuves et le dossier ne peuvent être comptés deux fois.', () => {
  const g = vault()
  quiet(g)
  const across = (b) => !clear({ x: b.x - 1, z: b.z - 1 }, { x: b.x + 1, z: b.z + 1 }, 1.6, 1.6, 0.38, g)
  for (const gate of gates) assert.ok(across(gate))
  use(g, dossier)
  assert.equal(g.vault.dossier, false)
  use(g, drain)
  assert.equal(g.extraction, null)
  use(g, generator)
  for (const gate of gates) assert.ok(!across(gate))
  quiet(g)
  use(g, archive)
  use(g, archive)
  use(g, dossier)
  use(g, dossier)
  assert.equal(g.player.loot, 245)
  assert.equal(g.vault.until - g.vault.taken, 62)
  assert.equal(g.match.players[0].loot, 245)
  wait(g, 730)
  assert.equal(g.vault.fallen, 0)
})
test('Le retard ou une sortie contestée condamne X sans bloquer la galerie de secours Y', () => {
  const g = vault()
  quiet(g)
  use(g, generator)
  use(g, dossier)
  quiet(g)
  g.vault.until = g.time + 9
  use(g, freight)
  quiet(g)
  wait(g, 100)
  assert.ok(g.extraction.progress > 0)
  const a = spawn(g, 'walker', { x: 47, z: 45 })
  a.cooldown = 30
  wait(g, 50)
  assert.equal(g.extraction.contested, true)
  wait(g, 395)
  assert.equal(g.vault.closed, true)
  assert.equal(g.extraction, null)
  use(g, freight)
  assert.equal(g.extraction, null)
  use(g, drain)
  Object.assign(g.player, { x: -46, z: 0 })
  wait(g, 1)
  assert.equal(g.extraction, null)
  use(g, drain)
  wait(g, 479)
  assert.equal(g.outcome, 'extracted')
  assert.equal(g.extraction.exit.kind, 'drain')
  assert.equal(g.match.stash.local, 155)
})
test('Deux étais, alerte, chute, débris et parcours de récupération après chaque effondrement', () => {
  const g = vault()
  quiet(g)
  const s = g.slabs[0]
  Object.assign(g.player, { x: s.x - 5, z: s.z, armor: 0 })
  for (const post of s.support) {
    shoot(g, post)
    assert.equal(traceShot(g, g.player.yaw, g.player.pitch, weapons.rifle).cover, post)
    wait(g, 19, { fire: true })
    assert.equal(post.hp, 0)
  }
  assert.ok(s.start)
  assert.ok(!s.fallen)
  assert.ok(clear(g.player, { x: s.x + 5, z: s.z }, 0, 0, 0.4, g))
  assert.ok(g.events.some((e) => e.type === 'siren'))
  const a = spawn(g, 'walker', { x: s.x, z: s.z })
  a.think = 10
  wait(g, 181)
  Object.assign(g.player, { x: s.x, z: s.z })
  wait(g, 12)
  assert.ok(s.fallen)
  assert.ok(!a.hp)
  assert.ok(g.player.hp > 0 && g.player.hp < 100)
  assert.ok(clear(g.player, g.player, 0, 0, 0.34, g))
  assert.equal(clear({ x: s.x - 5, z: s.z }, { x: s.x + 5, z: s.z }, 1, 1, 0.1, g), false)
  assert.equal(damageCover(g, g.destructibles.at(-1), 999), false)
  for (let i = 1; i < 3; i++) breakSpan(g, i)
  quiet(g)
  wait(g, 200)
  assert.equal(g.vault.fallen, 3)
  for (const point of [generator, archive, dossier, ...shafts]) {
    walk(g, point)
    if (point === generator) {
      step(g, { use: true }, dt)
      quiet(g)
    }
  }
})
test('Destruction extérieure · les deux auvents tombent sans condamner le relais et le sas', () => {
  const g = game()
  quiet(g)
  for (const [i, s] of g.slabs.entries()) {
    for (const p of s.support) assert.ok(clear(p, p, 0, 0, 0.4))
    breakSpan(g, i)
  }
  wait(g, 200)
  assert.ok(g.slabs.every((s) => s.fallen))
  for (const p of [bunker, ...relays]) assert.ok(clear(p, p, 0, 0, 0.34, g))
  walk(g, bunker)
})

function defendFor(g, n, options) {
  const p = g.player
  for (let i = 0; i < n && !g.outcome; i++) {
    if (!options.fight) quiet(g)
    const threat =
      options.fight &&
      g.actors
        .filter((a) => a.hp && !a.sleep && distance(p, a) < 22 && clear(p, a, 1.6, 1.2, 0, g))
        .sort((a, b) => distance(a, p) - distance(b, p))[0]
    if (threat) shoot(g, threat)
    step(g, { fire: !!threat, aim: !!threat, heal: p.hp < 52 }, dt)
  }
}
function expedition(g, o) {
  const start = g.time
  const p = g.player
  let metres = 0
  for (const point of [generator, ...(o.evidence ? [archive] : []), dossier, o.exit]) {
    metres += walk(g, point, o)
    step(g, { use: true }, dt)
    if (point === generator) assert.ok(g.vault.power)
    if (point === archive) assert.ok(g.vault.optional)
    if (point === dossier) assert.ok(g.vault.dossier)
    if (point === o.exit) assert.ok(g.extraction, JSON.stringify([point, p.x, p.z, g.vault]))
  }
  defendFor(g, 720, o)
  assert.equal(g.outcome, 'extracted')
  return [
    metres.toFixed(1) + ' m',
    (g.time - start).toFixed(2) + ' s',
    g.player.infectedKills + ' infectés éliminés',
    g.player.hp + ' PV',
  ].join(' · ')
}
test('Secteur Douanes · parcours directs et détour par les preuves avec les vraies commandes', (t) => {
  for (const [name, options] of [
    ['G → L → X · sprint', { sprint: true, exit: freight }],
    ['G → P → L → X · marche', { evidence: true, exit: freight }],
    ['G → L → Y · marche', { exit: drain }],
    ['G → P → L → X · sprint et combat', { sprint: true, fight: true, exit: freight, evidence: true }],
  ])
    t.diagnostic(name + ' · ' + expedition(vault(), options))
})
test('Raid continu du cargo aux douanes et sortie par le monte-charge', (t) => {
  const g = createGame({ mode: 'bunker', seed: 78, hooks: fieldHooks() })
  const o = { sprint: true, fight: true, exit: freight, evidence: true }
  for (let i = 0; i < 600 && g.phase === 'plane'; i++) {
    step(g, { forward: 1, sprint: true, jump: true }, dt)
  }
  while (g.phase === 'drop') step(g, { forward: 1, sprint: true, right: -1 }, dt)
  assert.equal(g.phase, 'ground')
  for (const [point, duration] of [
    [wreck.radio, 0],
    [relays[0], 360],
    [bunker, 479],
  ]) {
    walk(g, point, o)
    step(g, { use: true }, dt)
    defendFor(g, duration, o)
  }
  assert.equal(g.phase, 'bunker')
  t.diagnostic('du premier contrôle à la descente · ' + g.time.toFixed(2) + ' s')
  t.diagnostic('suite · ' + expedition(g, o))
})

test('Le tablier peut ensevelir un véhicule sans immobiliser le conducteur', () => {
  const g = game()
  quiet(g)
  const slab = g.slabs[0]
  const car = g.vehicles.find((v) => v.kind === 'car')
  Object.assign(car, { x: slab.x, z: slab.z })
  Object.assign(g.player, { x: slab.x - 1.6, z: slab.z })
  step(g, { use: true }, dt)
  assert.equal(g.player.vehicleId, car.id)
  breakSpan(g, 0)
  wait(g, 205)
  assert.ok(slab.fallen)
  assert.equal(g.player.vehicleId, null)
  assert.equal(g.vehicle, null)
  assert.ok(g.player.hp > 0)
  assert.ok(!g.vehicles.includes(car))
  assert.ok(clear(g.player, g.player, 0, 0, g.player.radius, g))
  assert.ok(!clear(slab, slab, 0, 0, 0.1, g))
  walk(g, bunker)
})
test('Les infectés dévient leur route après un effondrement', () => {
  const g = vault()
  quiet(g)
  breakSpan(g, 0)
  wait(g, 200)
  const s = g.slabs[0]
  Object.assign(g.player, { x: s.x + 3.7, z: s.z })
  const a = spawn(g, 'runner', { x: s.x - 3.7, z: s.z })
  g.noise = { ...g.player, until: g.time + 30 }
  wait(g, 68)
  assert.ok(!a.obstruction)
  assert.ok(a.x < s.x - 4, 'Le coureur est resté contre les gravats')
})
test('Le délai de X peut être prolongé après la saisie et ne réouvre pas un monte-charge fermé', () => {
  for (const late of [false, true]) {
    const g = vault()
    quiet(g)
    use(g, generator)
    use(g, dossier)
    quiet(g)
    const { until } = g.vault
    wait(g, late ? 2300 : 150)
    use(g, archive)
    assert.ok(g.vault.optional)
    assert.equal(g.vault.closed, late)
    assert.equal(g.vault.until, until + (late ? 0 : 24))
    assert.equal(canExtract(g, freight), !late)
    assert.equal(canExtract(g, drain), true)
  }
})

test('À chaque sortie les renforts arrivent hors de vue et ne se dupliquent pas', () => {
  for (const exit of shafts) {
    const g = vault()
    quiet(g)
    use(g, generator)
    use(g, dossier)
    quiet(g)
    use(g, exit)
    const count = g.actors.length
    assert.ok(count >= 1 && count <= 3)
    for (const a of g.actors)
      assert.ok(a.enlisted && distance(a, g.player) > 9.7 && !clear(g.player, a, 1.65, 1.8, 0, g))
    Object.assign(g.player, { x: exit.x + 4, z: exit.z })
    step(g, {}, dt)
    use(g, exit)
    assert.equal(g.actors.length, count)
  }
})
test('Le dossier et ses crédits sont perdus si le porteur meurt avant la sortie', () => {
  const g = vault()
  quiet(g)
  use(g, generator)
  use(g, dossier)
  assert.equal(g.player.loot, 155)
  g.player.hp = 0
  step(g, {}, dt)
  assert.equal(g.outcome, 'dead')
  assert.equal(g.deathSite, 'bunker')
  assert.ok(!g.match.stash.local)
})
