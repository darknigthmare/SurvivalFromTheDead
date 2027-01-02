import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame, deploy, land, step, pickup } from '../src/simulation.mjs'
import { loadout, commitEquipment, record, profile } from '../src/profile.mjs'
import { wound } from '../src/sim-damage.mjs'
import { tracker, readIdentity } from '../src/identity.mjs'
import { acousticPath, reverbSend, caption } from '../src/acoustics.mjs'
import { tactical } from '../src/tactical.mjs'
import { radio } from '../src/outpost.mjs'

test('Dead Identity, le matériel est récupérable une seule fois après une mort au port', () => {
  let p = profile()
  function start() {
    const g = createGame({ ...loadout(p), seed: 1 })
    commitEquipment(p, g)
    deploy(g)
    land(g)
    return g
  }
  const lost = start()
  lost.player.loot = 280
  lost.player.hp = 0
  lost.player.x = 6
  lost.player.z = -20
  lost.raid.bag.items = { parts: 3 }
  step(lost, {}, 1 / 60)
  record(p, lost)
  p = profile(JSON.parse(JSON.stringify(p)))
  assert.equal(p.memory.cash, 120)
  p.mode = 'coop'
  assert.equal(loadout(p).memory, null)
  p.mode = 'classic'
  const next = start()
  assert.equal(p.memory, null)
  const a = tracker(next)
  assert.equal(a.kind, 'armored')
  wound(next, next.player, a, 1000, true)
  const cache = tracker(next)
  assert.ok(cache.identity)
  assert.equal(cache.cash, 120)
  pickup(next, cache)
  assert.equal(tracker(next), undefined)
  assert.equal(next.raid.bag.items.parts, 3)
  assert.equal(next.player.loot, 120)
  next.outcome = 'extracted'
  record(p, next)
  record(p, next)
  assert.equal(p.identities, 1)
  assert.equal(tracker(start()), undefined)
  assert.equal(readIdentity({ x: 1, z: 2, items: { parts: 300 } }), null)
  assert.equal(readIdentity({ x: 500, z: 2, cash: 4 }), null)
})
test('Signal sonore localisé et vitre brisée, la perte et la direction suivent le monde', () => {
  const g = createGame({ seed: 5 })
  g.phase = 'ground'
  Object.assign(g.player, { x: 7, z: 1, yaw: 0 })
  const source = { type: 'enemyShot', x: 10, z: 1 }
  const blocked = acousticPath(g, source)
  assert.equal(blocked.direction, 'Droite')
  assert.equal(blocked.occluded, true)
  assert.match(caption(g, source), /étouffé/)
  g.destructibles.find((c) => c.x === 9 && c.z === 1).hp = 0
  ++g.coverVersion
  const opened = acousticPath(g, source)
  assert.equal(opened.occluded, false)
  assert.ok(opened.level > blocked.level)
  assert.ok(opened.cutoff > blocked.cutoff)
  assert.equal(opened.delay, opened.d / 343)
  g.player.yaw = Math.PI / 2
  assert.equal(acousticPath(g, source).direction, 'Derrière')
  assert.equal(caption(g, { type: 'breach', x: 77, z: 4 }), undefined)
  assert.ok(reverbSend({ phase: 'metro' }) > reverbSend(g))
  assert.ok(radio.x > 0)
})
test('Réglages antérieurs, réaffectation de K, palette et sous-titres même en silence', () => {
  const p = profile({
    settings: { keys: { heal: 'KeyK' }, palette: 'deutan', muted: true, captions: true, effects: 0 },
  })
  assert.equal(p.settings.keys.heal, 'KeyK')
  assert.notEqual(p.settings.keys.carry, 'KeyK')
  assert.equal(p.settings.palette, 'deutan')
  assert.notEqual(tactical('deutan').danger, tactical('default').danger)
  assert.equal(p.settings.effects, 0)
  assert.equal(profile(p).settings.captions, true)
  assert.equal(profile({ settings: { palette: 'rogue' } }).settings.palette, 'default')
})
