import { test } from 'node:test'
import assert from 'node:assert/strict'
import { profile, record } from '../src/profile.mjs'
import { createGame, deploy, land, step } from '../src/simulation.mjs'
import { fieldHooks } from '../src/vehicles.mjs'
import { controlRelay } from '../src/factions.mjs'
import { pilotJournal } from '../src/pilot.mjs'
import { perks } from '../src/careers.mjs'
import { orders } from '../src/field-report.mjs'
import { clear, distance, street, walkingSpace } from '../src/sim-space.mjs'

const dt = 1 / 60
function battle(choice, seed = 3) {
  const p = profile({ alpineFile: 3, base: { pilotLog: choice ? [choice] : [] } })
  const g = createGame({ mode: 'factions', seed, cinema: false, hooks: fieldHooks(p.base) })
  deploy(g)
  land(g)
  return { g, p }
}
function hold(g, n) {
  for (let i = 0; i < n; i++) {
    g.time += dt
    controlRelay(g, dt)
  }
}
function approach(g, a = g.player, x = 0, z = 1) {
  Object.assign(a, { x: g.war.position.x + x, z: g.war.position.z + z })
}

test('Factions · Samia attire la horde réellement générée vers une rue dégagée', () => {
  for (const seed of [0, 3, 17]) {
    const { g } = battle('relay', seed)
    const roster = g.actors.filter((a) => a.kind !== 'rival')
    assert.ok(roster.length > 0 && roster.length === g.horde)
    assert.match(orders(g), /Samia/)
    approach(g)
    for (let i = 0; i < 119; i++) step(g, {}, dt)
    assert.ok(!g.decoy)
    step(g, {}, dt)
    const signal = g.decoy
    assert.equal(signal.source, 'samia')
    assert.ok(g.pilotSupport.delivered)
    assert.ok(g.events.some((e) => e.type === 'radio' && e.text.includes('Balise en rue')))
    const map = walkingSpace(g)
    assert.ok(distance(signal, g.war.position) >= 9)
    assert.deepEqual(street(signal.x, signal.z, map), { x: signal.x, z: signal.z })
    assert.ok(clear({ x: signal.originX, z: signal.originZ }, signal, 0, 0, 0.48, map))
    const heard = roster.filter((a) => a.hp && distance(a, signal) < 32)
    const initial = heard.map((a) => distance(a, signal))
    for (let i = 0; i < 140; i++) step(g, {}, dt)
    assert.ok(heard.some((a) => a.waypoint === signal))
    assert.ok(heard.some((a, i) => a.hp && distance(a, signal) < initial[i] - 0.7))
    assert.ok(g.war.blue <= g.time + dt)
  }
})

test('Factions · un leurre déjà lancé garde son cycle, la balise de Samia ne revient pas', () => {
  const { g } = battle('relay')
  approach(g)
  g.raid.bag.items.parts = 3
  g.player.yaw = -Math.PI / 2
  step(g, { decoy: true }, dt)
  const playerSignal = g.decoy
  assert.ok(playerSignal && !playerSignal.source)
  hold(g, 120)
  assert.equal(g.decoy, playerSignal)
  assert.equal(g.pilotSupport.delivered, false)
  assert.match(orders(g), /déjà actif/)
  g.time = playerSignal.until
  step(g, {}, dt)
  assert.equal(g.decoy.source, 'samia')
  assert.equal(g.raid.bag.items.parts, 1)
  g.time = g.decoy.until
  step(g, {}, dt)
  hold(g, 130)
  assert.ok(!g.decoy)
  assert.equal(g.events.filter((e) => e.text?.includes('Balise en rue')).length, 1)
})

test('Factions · Lina soigne uniquement les Remnants vivants et proches, même pendant une contestation', () => {
  const { g } = battle('seal')
  const [near, far, fallen] = g.actors.filter((a) => a.side === 1)
  const enemy = g.actors.find((a) => a.side === 2)
  const infected = g.actors.find((a) => !a.side)
  approach(g)
  approach(g, near, 1, 1.3)
  approach(g, far, 10, 1)
  approach(g, fallen, -1, 2)
  approach(g, enemy, 3, 1)
  approach(g, infected, -2, 1.5)
  fallen.hp = 0
  fallen.dead = 0.42
  for (const a of [near, far, enemy, infected]) a.hp = 42
  g.player.hp = 90
  const before = g.player.loot
  hold(g, 119)
  assert.equal(near.hp, 42)
  hold(g, 1)
  assert.equal(near.hp, 67)
  assert.equal(g.player.hp, 100)
  assert.equal(fallen.hp, 0)
  for (const a of [enemy, far, infected]) assert.equal(a.hp, 42)
  assert.equal(g.player.loot, before)
  assert.equal(g.war.status, 'disputé')
  assert.equal(g.war.blue + g.war.red, 0)
  assert.match(g.pilotSupport.report, /2 blessés/)
  near.hp = 3
  hold(g, 130)
  assert.equal(near.hp, 3)
  assert.equal(g.events.filter((e) => e.type === 'heal').length, 1)
})

test('Factions · les alliés seuls, les sorties de zone et les véhicules ne valident pas la présence personnelle', () => {
  const { g } = battle('seal')
  const ally = g.actors.find((a) => a.side === 1)
  approach(g, ally)
  hold(g, 140)
  assert.equal(g.pilotSupport.presence, 0)
  approach(g)
  for (const reason of [
    { x: g.player.x + 8 },
    { vehicleId: 0 },
    { y: 1.55 },
    { parkour: { busy: true } },
    { down: 1 },
  ]) {
    hold(g, 91)
    assert.ok(g.pilotSupport.presence > 1)
    const original = { ...g.player }
    Object.assign(g.player, reason)
    hold(g, 1)
    assert.equal(g.pilotSupport.presence, 0)
    g.player = original
  }
  hold(g, 120)
  assert.equal(g.pilotSupport.delivered, false)
  assert.match(orders(g), /Pas de blessé/)
  ally.hp = 97
  hold(g, 1)
  assert.equal(ally.hp, 100)
  assert.equal(g.pilotSupport.delivered, true)
})

test('Factions · choix archivé distinct de la livraison au prochain vol et journal réversible', () => {
  for (const choice of ['seal', 'relay']) {
    const { g, p } = battle(choice)
    approach(g)
    g.player.hp = 61
    hold(g, 120)
    assert.equal(g.pilotSupport.choice, choice)
    assert.equal(g.pilotFlight, undefined)
    record(p, Object.assign(g, { outcome: 'victory' }))
    const saved = profile(JSON.parse(JSON.stringify(p)))
    assert.equal(saved.base.nextPilot, choice)
    const next = createGame({ mode: 'classic', seed: 1, hooks: fieldHooks(saved.base) })
    assert.equal(next.pilotFlight.choice, choice)
    saved.base.nextPilot = null
    saved.base.pilotLog = [choice === 'relay' ? 'seal' : 'relay', choice, null, 'toString']
    assert.match(pilotJournal(saved.base), choice === 'relay' ? /Samia attire/ : /Lina rend/)
    const another = createGame({ mode: 'factions', seed: 7, hooks: fieldHooks(saved.base) })
    assert.equal(another.pilotSupport.choice, choice)
  }
})

test('Factions · aucun avantage sans dossier valide, en escouade ou en réseau', () => {
  const { g } = battle(null)
  approach(g)
  g.player.hp = 51
  hold(g, 160)
  assert.equal(g.pilotSupport, undefined)
  assert.equal(g.player.hp, 51)
  assert.ok(!g.decoy)
  assert.doesNotMatch(orders(g), /Lina|Samia/)
  const base = { pilotReady: true, pilotLog: ['relay'], nextPilot: 'relay' }
  for (const block of [{ net: true }, { squad: [] }, { mode: 'royale' }]) {
    const match = { mode: 'factions', ...block }
    perks(match, base)
    assert.equal(match.pilotSupport, undefined)
  }
  for (const bad of [{ pilotReady: false }, { pilotLog: ['x', '__proto__', 8] }]) {
    const match = { mode: 'factions' }
    perks(match, { ...base, ...bad })
    assert.equal(match.pilotSupport, undefined)
  }
})
