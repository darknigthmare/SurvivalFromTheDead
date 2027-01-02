import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame, deploy, land } from '../src/simulation.mjs'
import { bestExit, cachesOf, drawLayout, exitBonus, layoutsOf, trails } from '../src/port-routes.mjs'
import { exits, obstacles } from '../src/world-layout.mjs'
import { clear, navigator, street } from '../src/sim-space.mjs'
import { pickup, salvage } from '../src/salvage.mjs'
import { readWager } from '../src/wager.mjs'
import { profile, record } from '../src/profile.mjs'
import { carryAllowed } from '../src/field-actions.mjs'
import { districtsAt } from '../src/city-services.mjs'
import { catalog } from '../src/scavenger-inventory.mjs'

const ids = Object.keys(catalog)

function ground(mode = 'classic', seed = 543) {
  const g = createGame({ mode, seed })
  deploy(g)
  land(g)
  return g
}
const gap = (o, c) =>
  Math.hypot(Math.max(0, Math.abs(o.x - c.x) - o.w / 2), Math.max(0, Math.abs(o.z - c.z) - o.d / 2))

test('Pistes · chaque cache a un couvert, deux issues et un chemin vers sa sortie', () => {
  for (const t of trails) {
    const exit = exits.find((e) => e.name === t.exit)
    assert.ok(exit, t.exit)
    for (const c of layoutsOf(t).flat()) {
      const label = t.id + ' ' + c.x + ',' + c.z
      assert.deepEqual(street(c.x, c.z), { x: c.x, z: c.z }, label)
      assert.ok(
        obstacles.some((o) => o.kind !== 'sea' && gap(o, c) < 6),
        'couvert ' + label,
      )
      let ways = 0
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4
        if (clear(c, { x: c.x + Math.cos(a) * 9, z: c.z + Math.sin(a) * 9 }, 0, 0, 0.5)) ways++
      }
      assert.ok(ways >= 2, 'issues ' + label)
      assert.ok(Math.hypot(exit.x - c.x, exit.z - c.z) > 6, 'sortie dégagée ' + label)
      // Suivre réellement le champ de navigation jusqu'à la sortie.
      const next = navigator({})
      let at = { x: c.x, z: c.z },
        steps = 0
      while (Math.hypot(at.x - exit.x, at.z - exit.z) > 5 && steps++ < 400) {
        const n = next(at, exit, steps)
        if (Math.hypot(n.x - at.x, n.z - at.z) < 1e-6) break
        at = { x: n.x, z: n.z }
      }
      assert.ok(Math.hypot(at.x - exit.x, at.z - exit.z) <= 5, 'chemin ' + label)
    }
  }
})

test('Pistes · le Quai Nord ne rapporte aucune prime, les pistes paient davantage', () => {
  const quay = exits.find((e) => e.name === 'Quai Nord')
  const g = ground()
  for (const t of trails) g.trails[t.id] = [0, 1, 2]
  assert.equal(exitBonus(g, quay), 0)
  for (const t of trails)
    assert.equal(
      exitBonus(
        g,
        exits.find((e) => e.name === t.exit),
      ),
      90,
    )
  for (const t of trails) assert.ok(t.stock.every((c, i) => !i || c.cash > t.stock[i - 1].cash))
})

test('Pistes · trois dispositions distinctes, toutes tirées, sans toucher au reste de la partie', () => {
  for (const [rank, t] of trails.entries()) {
    assert.equal(t.layouts.length, 3)
    const drawn = [0, 0, 0]
    for (let seed = 0; seed < 600; seed++) drawn[drawLayout(seed, rank)]++
    assert.ok(Math.min(...drawn) > 130, t.id + ' ' + drawn)
    const spots = t.layouts.flat()
    for (const [i, a] of spots.entries())
      for (const b of spots.slice(i + 1)) assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 7.9, t.id + ' ' + a + ' ' + b)
  }
  // Deux pistes ne partagent jamais un emplacement, quelles que soient leurs dispositions.
  for (const a of trails)
    for (const b of trails)
      if (a !== b)
        for (const p of a.layouts.flat())
          for (const q of b.layouts.flat()) assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) > 7.9)
  const g = ground('classic', 42)
  for (const t of trails)
    for (const [stage, c] of cachesOf(g, t).entries())
      assert.ok(g.crates.some((k) => k.trail?.id === t.id && k.trail.stage === stage && k.x === c.x && k.z === c.z))
  assert.deepEqual(ground('classic', 42).trailPlan, g.trailPlan)
  delete g.trailPlan
  assert.deepEqual(cachesOf(g, trails[0])[0], { x: -31, z: -4, cash: 40, kind: 'ammo' })
})

test('Pistes · aucun tableau ni vanne ne capte la touche E devant une cache', () => {
  const g = ground()
  const devices = districtsAt(g).flatMap((d) => [...d.panels, ...d.hydrants])
  assert.ok(devices.length > 4)
  for (const t of trails)
    for (const c of layoutsOf(t).flat())
      for (const q of devices)
        assert.ok(Math.hypot(q.x - c.x, q.z - c.z) > 3.5, `${t.id} ${c.x},${c.z} près de ${q.x},${q.z}`)
})

test('Pistes · neuf caches en classique pour toute graine, aucune ailleurs', () => {
  for (const seed of [1, 42, 543, 9001]) {
    const g = ground('classic', seed)
    const marked = g.crates.filter((c) => c.trail)
    assert.equal(marked.length, 9)
    for (const c of marked)
      assert.ok(g.crates.every((o) => o === c || Math.hypot(o.x - c.x, o.z - c.z) >= 1.5))
  }
  assert.ok(ground('horde').crates.every((c) => !c.trail))
})

test('Pistes · une cache vidée en plusieurs fois compte une seule fois', () => {
  const g = ground()
  g.actors.length = 0
  const c = g.crates.find((c) => c.trail?.id === 'west' && c.trail.stage === 0)
  Object.assign(g.player, { x: c.x + 0.8, z: c.z, yaw: Math.PI / 2 })
  const counts = ids.map(() => 0)
  // Un dépôt seul n'ouvre pas la cache.
  const spare = ids.findIndex((id) => g.raid.bag.items[id])
  if (spare >= 0) {
    assert.ok(salvage(g, { id: c.id, rev: c.rev ?? 0, counts: counts.with(spare, -1) }))
    assert.deepEqual(g.trails.west, [])
  }
  assert.ok(salvage(g, { id: c.id, rev: c.rev ?? 0, cash: true, counts }))
  const loot = g.player.loot
  assert.equal(loot, 40)
  assert.deepEqual(g.trails.west, [0])
  assert.ok(g.crates.includes(c))
  pickup(g, c)
  assert.deepEqual(g.trails.west, [0])
  assert.equal(g.player.loot, loot)
  assert.equal(bestExit(g).bonus, 30)
})

test('Pistes · la prime est versée à la sortie de la piste, jamais en cas de mort', () => {
  for (const [outcome, name, bonus] of [
    ['extracted', 'Place du Fort', 110],
    ['extracted', 'Quai Nord', 50],
    ['dead', 'Place du Fort', 0],
  ]) {
    const g = ground()
    g.trails.west = [0, 1]
    g.player.loot = 100
    g.extraction = { exit: exits.find((e) => e.name === name), progress: 1 }
    g.outcome = outcome
    g.phase = 'end'
    const result = record(profile(), g)
    assert.equal(result.bonus, bonus, outcome + ' ' + name)
  }
})

test('Récepteur · sac, prime et menace suivent la partie, rien hors du mode classique', () => {
  const g = ground()
  g.player.loot = 180
  assert.match(readWager(g).text, /^SAC 180 CR {3}\/ {3}MENACE (CALME|AGITÉE|FORTE|CRITIQUE)$/)
  g.trails.east = [1]
  assert.match(readWager(g).text, /^SAC 180 \+30 CR/)
  g.extraction = { exit: exits.find((e) => e.name === 'Quai Nord'), progress: 0 }
  assert.equal(readWager(g).bonus, 0)
  assert.equal(readWager(ground('hardcore')), null)
  assert.match(readWager(ground('horde')).text, /^SAC 0 CR/)
})

test('Pistes · une cache reste sous son jalon, une caisse ordinaire se porte encore', () => {
  const g = ground()
  assert.equal(
    carryAllowed(
      g,
      g.player,
      g.crates.find((c) => c.trail),
    ),
    false,
  )
  assert.equal(
    carryAllowed(
      g,
      g.player,
      g.crates.find((c) => !c.trail),
    ),
    true,
  )
})
