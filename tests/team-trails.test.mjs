import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { deploy, land } from '../src/simulation.mjs'
import { createTeam, snapshot, teamStep } from '../src/team.mjs'
import { applyFrame } from '../src/online.mjs'
import { bestExit, cachesOf, exitBonus, PREMIUM, trails } from '../src/port-routes.mjs'
import { readWager } from '../src/wager.mjs'
import { profile, record } from '../src/profile.mjs'
import { provision, newBase } from '../src/outpost.mjs'
import { exits } from '../src/world-layout.mjs'
import { carryAllowed } from '../src/field-actions.mjs'
import { catalog } from '../src/scavenger-inventory.mjs'
import { encode, decode } from '../scripts/relay.mjs'
import { accountsAt } from '../scripts/accounts.mjs'

const ids = Object.keys(catalog)
function crew(n = 2, { assault = false, operation = 'port', seed = 543 } = {}) {
  const g = createTeam(Array(n).fill('rifle'), seed, 'cargo', assault, operation)
  provision(g, newBase(), [])
  deploy(g)
  land(g)
  Object.assign(g, { actors: [], actorBudget: 0, nextPack: 1e8, events: [] })
  return g
}
const cache = (g, id, stage) => g.crates.find((c) => c.trail?.id === id && c.trail.stage === stage)
// Regroupe l'équipe autour d'une cache, face à elle.
function gather(g, c) {
  for (const p of g.squad)
    if (!p.left) Object.assign(p, { x: c.x + 0.9, z: c.z + p.slot * 0.35, yaw: Math.PI / 2, pitch: 0 })
}
const only = (g, slot, input) => g.squad.map((p) => (p.slot === slot ? input : {}))
const loot = (g) => g.squad.map((p) => p.loot)
const frame = (g, slot, view = {}) => {
  applyFrame(view, JSON.parse(JSON.stringify(snapshot(g, slot))))
  return view
}

test('Escouade · neuf caches au port jusqu’à quatre, aucune en duel, à huit ou aux Douanes', () => {
  for (const n of [2, 3, 4]) {
    const g = crew(n)
    assert.equal(g.crates.filter((c) => c.trail).length, 9)
    for (const t of trails)
      for (const [stage, spot] of cachesOf(g, t).entries()) assert.equal(cache(g, t.id, stage).x, spot.x)
  }
  for (const g of [crew(4, { assault: true }), crew(8), crew(2, { operation: 'bunker' })]) {
    assert.equal(g.trails, undefined)
    assert.ok(g.crates.every((c) => !c.trail))
    assert.equal(snapshot(g, 0).trails, null)
  }
})

test('Escouade · à deux, trois et quatre, chaque cache est partagée une seule fois', () => {
  for (const n of [2, 3, 4]) {
    const g = crew(n)
    let paid = 0
    for (const t of trails)
      for (const [stage, { cash }] of cachesOf(g, t).entries()) {
        const c = cache(g, t.id, stage)
        gather(g, c)
        const before = loot(g)
        // Tout le monde appuie au même instant, puis insiste.
        for (let i = 0; i < 4; i++) {
          teamStep(
            g,
            g.squad.map(() => ({ use: true, yaw: Math.PI / 2 })),
          )
        }
        paid += cash
        assert.deepEqual(g.trails[t.id], Array.from({ length: stage + 1 }, (_, i) => i))
        const shares = loot(g).map((v, i) => v - before[i])
        assert.equal(
          shares.reduce((a, b) => a + b),
          cash,
          `${n} joueurs, ${t.id} ${stage + 1} : ${shares}`,
        )
        assert.ok(Math.max(...shares) - Math.min(...shares) <= 1, shares.join())
      }
    assert.equal(
      loot(g).reduce((a, b) => a + b),
      paid,
    )
  }
})

test('Escouade · vider une cache en plusieurs gestes ne la paie ni ne la compte deux fois', () => {
  const g = crew(3)
  const c = cache(g, 'west', 0)
  gather(g, c)
  const take = Object.keys(c.bag.items)[0]
  const order = (rest) => ({ id: c.id, rev: c.rev ?? 0, counts: ids.map(() => 0), ...rest })
  teamStep(g, only(g, 1, { salvage: order({ counts: ids.map((id) => Number(id === take)) }) }))
  assert.deepEqual(g.trails.west, [0])
  assert.deepEqual(loot(g), [0, 0, 0], 'les crédits attendent dans la caisse')
  const stale = order({ cash: true })
  teamStep(g, [{}, { salvage: stale }, { salvage: stale }])
  assert.deepEqual(loot(g), [14, 13, 13])
  teamStep(g, only(g, 2, { salvage: order({ cash: true }) }))
  assert.deepEqual(loot(g), [14, 13, 13])
  assert.deepEqual(g.trails.west, [0])
})

test('Escouade · un équipier déconnecté garde sa part, un départ n’en reçoit plus', () => {
  const g = crew(4)
  const [, offline, gone] = g.squad
  offline.disconnected = true
  Object.assign(gone, { left: true, hp: 0 })
  const c = cache(g, 'east', 2)
  gather(g, c)
  const use = { use: true, yaw: Math.PI / 2 }
  teamStep(g, only(g, 0, use))
  assert.deepEqual(loot(g), [37, 37, 0, 36])
  // Le retour en ligne ne rejoue rien, même devant la caisse.
  offline.disconnected = false
  for (let i = 0; i < 4; i++) teamStep(g, only(g, 1, use))
  assert.deepEqual(loot(g), [37, 37, 0, 36])
  assert.deepEqual(g.trails.east, [2])
})

test('Escouade · le relais conserve caches, dispositions et paiements, et refuse un doublon', () => {
  const g = crew(2)
  const c = cache(g, 'north', 0)
  gather(g, c)
  const use = { use: true, yaw: Math.PI / 2 }
  teamStep(g, only(g, 0, use))
  const paid = loot(g)
  const next = decode(encode({ id: 'pistes', g })).g
  assert.deepEqual(next.trails, g.trails)
  assert.deepEqual(next.trailPlan, g.trailPlan)
  assert.equal(next.crates.filter((c) => c.trail && c.cash).length, 8)
  // Le second poste reprend la main devant la même caisse.
  next.squad[0].left = true
  next.squad[0].hp = 0
  for (let i = 0; i < 4; i++) teamStep(next, only(next, 1, use))
  assert.deepEqual(loot(next), paid)
  assert.deepEqual(next.trails.north, [0])
  g.trails.north = [0, 0]
  assert.throws(() => decode(encode({ id: 'pistes', g })), /invalide/)
  // Une partie enregistrée avant les pistes reste lisible.
  delete g.trails
  delete g.trailPlan
  assert.ok(decode(encode({ id: 'pistes', g })).g)
})

test('Escouade · chaque poste reçoit la carte, le dilemme et les caches lointaines sans leur contenu', () => {
  const g = crew(3)
  const c = cache(g, 'west', 0)
  gather(g, c)
  teamStep(g, only(g, 0, { use: true, yaw: Math.PI / 2 }))
  Object.assign(g.squad[2], { x: 95, z: 95 })
  for (const slot of [0, 1, 2]) {
    const view = frame(g, slot)
    assert.deepEqual(view.trails, g.trails)
    for (const t of trails) assert.deepEqual(cachesOf(view, t), cachesOf(g, t))
    const marked = view.crates.filter((c) => c.trail)
    assert.equal(marked.filter((c) => !view.trails[c.trail.id].includes(c.trail.stage)).length, 8)
    for (const c of marked) assert.ok(!('bag' in c) && !('cash' in c) && !carryAllowed(view, view.player, c))
    assert.deepEqual(bestExit(view), { name: 'Place du Fort', bonus: PREMIUM, mark: 'O' })
    assert.match(readWager(view).text, /^SAC 1[34] \+30 CR {3}\/ {3}MENACE /)
    assert.ok(view.events.some((e) => e.type === 'radio' && /Piste des Remparts 1\/3/.test(e.text)))
  }
})

test('Escouade · la prime de sortie va à chaque évacué, une fois par partie', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'sftd-pistes-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const g = crew(2)
  g.trails.west = [0, 1]
  const fort = exits.find((e) => e.name === 'Place du Fort')
  for (const p of g.squad) Object.assign(p, { x: fort.x + p.slot, z: fort.z, loot: 20 })
  teamStep(g, [{}, {}])
  assert.match(g.squad[0].prompt.text, /Prime \+60 CR/)
  teamStep(g, [{ use: true }, {}])
  for (let i = 0; i < 500 && !g.outcome; i++) teamStep(g, [{}, {}])
  assert.equal(g.outcome, 'extracted')
  assert.equal(exitBonus(g), 60)
  const accounts = accountsAt(dir)
  for (const p of g.squad) {
    const account = accounts.open((p.slot + 1).toString().repeat(64))
    for (let i = 0; i < 2; i++) assert.equal(account.settle('partie', g, p).credits, 20 + 50 + 60)
    const view = frame(g, p.slot)
    assert.equal(record(profile(), view).bonus, 110)
  }
})
