import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { accountsAt } from '../scripts/accounts.mjs'
import { accountFor } from '../src/online.mjs'
import { startWatch, roster, earnHire } from '../src/watch.mjs'
import { createVisit, visitStep } from '../src/refuge.mjs'
import { readBase } from '../src/base.mjs'

test('missions de recrutement, garde, affectation et conversation dans le refuge', () => {
  for (const id of ['medic', 'quartermaster', 'mechanic']) {
    const b = readBase({ power: 3, lab: true, garage: true, arsenal: true, request: id })
    const mission = {
      visited: ['hospital', 'market', 'police'],
      driven: 104,
      mode: 'classic',
      outcome: 'dead',
    }
    assert.equal(earnHire(b, mission), undefined)
    mission.outcome = 'extracted'
    assert.ok(earnHire(b, mission))
    assert.equal(b.duty, id)
    assert.deepEqual(readBase(b), b)
    assert.equal(earnHire(b, mission), undefined)
    const g = createVisit()
    g.base = b
    roster(g)
    const [friend] = g.actors
    Object.assign(g.player, { x: friend.x, z: friend.z + 1 })
    visitStep(g, { use: true }, 1 / 60)
    assert.equal(g.events[0].page, 'dialogue')
    assert.equal(g.speaker.person, id)
  }
})

test('veille de nuit, issue et retour à la grille avec et sans intervention du joueur', () => {
  for (const intervene of [true, false]) {
    const g = createVisit()
    assert.ok(startWatch(g))
    assert.ok(!startWatch(g))
    for (let i = 0; i < 60 * 50 && !g.watch.done; i++) {
      const a = g.actors.find((a) => a.hp)
      if (a) g.player.yaw = Math.atan2(g.player.x - a.x, g.player.z - a.z)
      visitStep(g, { fire: intervene && !!a }, 1 / 60)
    }
    assert.ok(g.watch.done)
    assert.equal(g.events.filter((e) => e.page === 'watchResult').length, 1)
    if (intervene) {
      assert.equal(g.watch.kills, 15)
      assert.equal(g.watch.life, 100)
    } else assert.equal(g.watch.life, 0)
  }
})
test('les bilans du serveur survivent au redémarrage, sans doublons ni clé dans les fichiers', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'massilia-test-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const storage = new Map()
  const store = { getItem: (k) => storage.get(k), setItem: (k, v) => storage.set(k, v) }
  const secret = accountFor('local', store)
  assert.equal(secret, accountFor('local', store))
  assert.notEqual(secret, accountFor('remote', store))
  assert.equal(accountsAt(dir).open('invalid'), undefined)
  const p = { infectedKills: 7, loot: 200 }
  const acc = accountsAt(dir).open(secret)
  acc.settle('A', { outcome: 'extracted' }, p)
  const back = accountsAt(dir).open(secret)
  assert.equal(back.settle('A', { outcome: 'extracted' }, p).credits, 250)
  const ended = back.settle('B', { outcome: 'dead' }, p)
  assert.deepEqual([ended.credits, ended.games, ended.evacs, ended.kills], [250, 2, 1, 14])
  const saves = readdirSync(dir)
  assert.equal(saves.length, 2)
  for (const name of saves) assert.ok(!readFileSync(join(dir, name), 'utf8').includes(secret))
  const filename = saves.find((n) => n.endsWith('.json'))
  writeFileSync(join(dir, filename), '{x')
  assert.equal(back.summary().restored, true)
  assert.equal(back.summary().games, 1)
})
