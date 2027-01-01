import { test } from 'node:test'
import assert from 'node:assert/strict'
import { startDrill, leaveDrill } from '../src/dodge.mjs'
import { families } from '../src/dodge-record.mjs'
import { strikes } from '../src/infected-attack.mjs'
import { openStorage } from '../src/storage.mjs'
import { createVisit, visitStep } from '../src/refuge.mjs'
import { profile } from '../src/profile.mjs'
import { startWatch } from '../src/watch.mjs'

const tick = (g, input = {}) => visitStep(g, input, 1 / 60)
function advance(g, stage, input = {}) {
  let left = 60 * 14
  while (g.drill.stage !== stage && --left > 0) tick(g, input)
  assert.ok(left > 0, 'étape attendue ' + stage + ' depuis ' + g.drill.stage)
}
test('Esquive · apprentissage au poste droit, accès solo et refus des séances inconnues', () => {
  const g = createVisit()
  Object.assign(g.player, { x: 3, z: 2.9 })
  tick(g, { use: true })
  assert.ok(g.events.some((e) => e.page === 'drillInfo'))
  assert.equal(startDrill(g, 'prototype'), false)
  assert.equal(startDrill({ ...g, net: {} }, 'runner'), false)
  assert.equal(startDrill({ ...g, prep: {} }, 'runner'), false)
  startWatch(g)
  assert.equal(startDrill(g, 'brute'), false)
})

for (const kind of families) {
  test('Esquive · contact puis retrait contre ' + kind + ' sans dégâts, tir ni dépense', () => {
    const p = profile({ kit: true, vest: true, credits: 573 })
    const g = createVisit(p)
    const source = structuredClone(p)
    const player = { ...g.player }
    const visitors = g.actors
    let saves = 0
    assert.equal(
      startDrill(g, kind, p.dodges, () => saves++),
      true,
    )
    const d = g.drill
    advance(g, 'strike')
    assert.equal(g.actors[0].kind, kind)
    const t = g.time
    advance(g, 'recover', { fire: true, melee: true })
    assert.ok(Math.abs(g.time - t - strikes[kind].prepare) <= 1 / 60)
    assert.equal(d.hit, true)
    assert.equal(g.player.hp, 100)
    assert.equal(g.player.ammo, player.ammo)
    assert.equal(g.shots, 0)
    for (let j = 0; j < 4; j++) {
      advance(g, 'strike')
      advance(g, 'recover', { forward: -1 })
      assert.equal(d.hit, false)
      assert.equal(d.method, 'Hors de portée')
      assert.ok(d.gap > 0)
    }
    advance(g, 'done')
    assert.equal(saves, 5)
    assert.deepEqual(p.dodges[kind], { attempts: 5, evaded: 4, best: 4 })
    source.dodges[kind] = p.dodges[kind]
    assert.deepEqual(p, source)
    assert.equal(g.events.filter((e) => e.page === 'drillResult').length, 1)
    tick(g, { use: true })
    assert.equal(g.events.filter((e) => e.page === 'drillResult').length, 1)
    leaveDrill(g)
    assert.equal(g.actors, visitors)
    assert.deepEqual(g.player, player)
    assert.equal(g.drill, undefined)
  })
}
test('Esquive · huit familles, records relus depuis le stockage et reprise du stand', () => {
  const data = new Map()
  const storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) }
  const store = openStorage(storage),
    p = store.profile,
    g = createVisit(p)
  startDrill(g, 'cycle', p.dodges, () => assert.ok(store.save()))
  for (const kind of families) {
    advance(g, 'strike')
    assert.equal(g.drill.kind, kind)
    advance(g, 'recover', { right: 1 })
  }
  advance(g, 'done')
  const loaded = openStorage(storage).profile
  assert.deepEqual(loaded.dodges, p.dodges)
  assert.ok(families.every((k) => loaded.dodges[k].attempts === 1))
  assert.equal(loaded.games, 0)
  assert.equal(loaded.credits, 250)
  leaveDrill(g)
  tick(g, { fire: true })
  assert.equal(g.shots, 1)
})
test('Esquive · répétition libre, saut, pas de côté et interruption avant contact', () => {
  const g = createVisit()
  startDrill(g, 'free')
  const d = g.drill
  advance(g, 'strike')
  tick(g, { jump: true })
  advance(g, 'recover')
  assert.equal(d.method, 'Saut')
  advance(g, 'strike')
  for (let j = 0; j < 10; j++) tick(g, { right: 1 })
  advance(g, 'recover')
  assert.equal(d.method, 'Hors de l’angle')
  for (let n = 0; n < 8; n++) {
    advance(g, 'strike')
    advance(g, 'recover', { forward: -1 })
  }
  advance(g, 'strike')
  tick(g, { use: true })
  assert.equal(d.attempts, 10)
  assert.equal(d.stage, 'done')
  assert.equal(d.records.brute.attempts, 1)
})
test('Esquive · profils anciens, records invalides et valeurs incohérentes', () => {
  const p = profile({
    dodges: {
      walker: { attempts: 3, evaded: 29, best: 33 },
      brute: { attempts: -9, evaded: 5, best: '1' },
      fake: { best: 1 },
    },
  })
  assert.deepEqual(p.dodges.walker, { attempts: 3, evaded: 3, best: 3 })
  assert.deepEqual(p.dodges.brute, { attempts: 0, evaded: 0, best: 0 })
  assert.deepEqual(p.dodges.sleeper, profile(null).dodges.sleeper)
  assert.equal(p.dodges.fake, undefined)
})
