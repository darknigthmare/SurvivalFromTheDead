import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { hostFiles } from '../scripts/relay.mjs'
import { provision, newBase } from '../src/outpost.mjs'
import { snapshot, createTeam, teamStep } from '../src/team.mjs'
import { applyFrame } from '../src/online.mjs'
import { clear, distance, navigator } from '../src/sim-space.mjs'
import { nySpace, stationsOf, breach, backStreets, rooms, interiorGates } from '../src/manhattan-layout.mjs'
import { trailSide, validJournal } from '../src/manhattan-journal.mjs'
import { frequencies } from '../src/field-report.mjs'

const dt = (g, n) => {
  for (let i = 0; i < n; ++i) {
    g.actors = []
    teamStep(g)
  }
}
function next(base, n) {
  const g = createTeam(Array(n).fill('rifle'), 95 + n, 'cargo', false, 'nyc')
  provision(g, base, [])
  g.player.z = -6
  teamStep(g, [{ jump: true }])
  dt(g, 385)
  assert.equal(g.phase, 'earth')
  return g
}
function near(g, code) {
  const pos = stationsOf(g).find((v) => v.code === code)
  assert.ok(pos, code)
  for (const p of g.squad) Object.assign(p, { x: pos.x, z: pos.z })
}
const act = (g, code) => {
  near(g, code)
  teamStep(g, [{ use: true }])
}
const move = (g, code) => {
  act(g, code)
  dt(g, 87)
}
const secure = (g, code) => {
  act(g, code)
  dt(g, 132)
  assert.ok(g.earth.recovered.includes(code))
}
const depart = (g, code) => {
  act(g, code)
  dt(g, 480)
  assert.equal(g.outcome, 'extracted')
}

test('Manhattan · le journal du poste s’ouvre sur les deux issues choisies par le groupe précédent', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'secours-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const files = hostFiles(dir)
  const first = next(files.base(), 2)
  assert.equal(first.earth.posts.length, 4)
  for (const [code, door] of [
    ['A', '2'],
    ['B', '1'],
  ]) {
    move(first, code)
    secure(first, code)
    move(first, door)
  }
  depart(first, 'X')
  files.settle({ id: 'alpha', g: first })
  files.settle({ id: 'alpha', g: first })
  const journal = hostFiles(dir).base()
  assert.deepEqual(journal.nyc, [{ run: 1, crew: 2, exit: 'X', A: 2, B: 1 }])
  let g = next(journal, 4)
  assert.deepEqual(
    frequencies(g)
      .filter((v) => v.id.startsWith('secours'))
      .map((v) => v.point.code),
    ['3', '4'],
  )
  for (const [entry, room, id, door] of [
    ['3', 'clinic', 'A', 2],
    ['4', 'tower', 'B', 1],
  ]) {
    const post = g.earth.posts.find((v) => v.code === id)
    const pos = g.earth.posts.find((v) => v.code === entry)
    assert.equal(distance(pos, backStreets(post)[door]), 0)
    g.squad[3].disconnected = true
    act(g, entry)
    dt(g, 75)
    assert.equal(g.manhattan.passage.ready, 3)
    assert.equal(g.manhattan.room, 'street')
    assert.ok(files.checkpoint({ id: 'bravo', g }))
    g = hostFiles(dir).resume().g
    dt(g, 87)
    assert.equal(g.manhattan.room, room)
    assert.ok(g.squad.every((p) => distance(p, interiorGates[door]) < 5))
    const client = {}
    applyFrame(client, JSON.parse(JSON.stringify(snapshot(g, 2))))
    assert.equal(trailSide(client.manhattan), door)
    assert.equal(client.baseSpace, g.baseSpace)
    assert.ok(client.manhattan.log.length)
    secure(g, id)
    move(g, String(3 - door))
  }
  move(g, 'C')
  secure(g, 'C')
  depart(g, 'Y')
  files.settle({ id: 'bravo', g })
  assert.equal(journal.nyc.length, 1)
  assert.deepEqual(hostFiles(dir).base().nyc[1], { run: 2, crew: 4, exit: 'Y', A: 1, B: 2 })
  assert.equal(validJournal([{ run: 1, exit: 'X', crew: 2, A: 4, B: 2 }]), false)
  const loss = next(files.base(), 2)
  loss.outcome = 'dead'
  files.settle({ id: 'charlie', g: loss })
  assert.equal(hostFiles(dir).base().nyc.length, 2)
})

test('Manhattan · brèches praticables depuis les deux côtés et aucun changement avant le premier sauvetage', (t) => {
  for (const room of ['clinic', 'tower'])
    for (const door of [1, 2]) {
      const gap = breach(room, door)
      const base = next({ ...newBase(), nyc: [{ run: 1, exit: 'X', crew: 2, A: door, B: door }] }, 2)
      move(base, room === 'clinic' ? '3' : '4')
      const a = { x: gap.x, z: gap.z + 2 },
        b = { x: gap.x, z: gap.z - 2 }
      assert.equal(clear(a, b, 1, 1, 0.38, base), true)
      assert.equal(clear(a, b, 1, 1, 0.38, { baseSpace: nySpace(room) }), false)
      assert.equal(clear(a, b, 1, 1, 0.38, { baseSpace: nySpace(room, 3 - door) }), false)
      const path = navigator(base),
        p = base.squad[0]
      const start = base.time
      for (const to of [a, b, rooms[room].point, interiorGates[door]]) {
        for (let i = 0; i < 1300 && distance(p, to) > 0.88; i++) {
          const point = path(p, to, base.time)
          base.actors = []
          teamStep(base, [{ forward: 1, sprint: true, yaw: Math.atan2(p.x - point.x, p.z - point.z) }])
        }
        assert.ok(distance(p, to) < 1, room + door + JSON.stringify(to))
      }
      t.diagnostic(
        room +
          ' ' +
          door +
          ' · accès, brèche, objectif et retour en ' +
          (base.time - start).toFixed(2) +
          ' s',
      )
    }
})
