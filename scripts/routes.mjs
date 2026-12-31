import assert from 'node:assert/strict'
import { createGame, deploy, land, step } from '../src/simulation.mjs'
import { fieldHooks } from '../src/vehicles.mjs'
import { districts, exits } from '../src/world-layout.mjs'
import { distance, navigator } from '../src/sim-space.mjs'

// Variante de mesure sans adversaires, du centre de la carte au départ des secours.
// La vitesse, le souffle, les collisions, les caisses et les exigences d'extraction sont ceux du jeu.
function measure(site, exit, sprint) {
  const g = createGame({ mode: 'classic', seed: 217, hooks: fieldHooks({}) })
  deploy(g)
  land(g)
  const p = g.player
  g.nextPack = Infinity
  let elapsed = 0,
    meters = 0,
    arrival
  function tick(input) {
    g.actors.length = 0
    const was = { x: p.x, z: p.z }
    step(g, input, 1 / 60)
    elapsed++
    meters += distance(p, was)
  }
  for (const target of [site, exit].filter(Boolean)) {
    const guide = navigator(g)
    while (distance(p, target) > 0.4 && elapsed < 60 * 90) {
      const next = guide(p, target, elapsed / 60)
      p.yaw = Math.atan2(p.x - next.x, p.z - next.z)
      tick({ forward: 1, sprint })
    }
    assert.ok(
      distance(p, target) <= 0.4,
      target.name + ' non atteint depuis ' + (site?.id ?? 'le centre') + ' · ' + p.x + ', ' + p.z,
    )
    if (target === site) {
      assert.ok(g.visited.includes(site.id))
      assert.ok(g.crates.some((c) => distance(c, p) < 1))
      arrival = elapsed
      tick({ use: true })
    }
  }
  const call = elapsed
  tick({ use: true })
  while (!g.outcome && elapsed - call < 540) tick({})
  assert.equal(g.outcome, 'extracted')
  return {
    trajet: site?.name ?? 'Direct',
    sortie: exit.name,
    allure: sprint ? 'course' : 'marche',
    metres: +meters.toFixed(1),
    site_s: arrival ? +(arrival / 60).toFixed(2) : null,
    appel_s: +(call / 60).toFixed(2),
    fin_s: +(elapsed / 60).toFixed(2),
  }
}
const results = []
for (const site of [null, ...districts]) {
  const end = site
    ? [...exits].sort((a, b) => distance(site, a) - distance(site, b)).slice(0, 1)
    : [exits[0], exits[3]]
  for (const endpoint of end) {
    for (const sprint of [true, false]) {
      results.push(measure(site, endpoint, sprint))
    }
  }
}
console.table(results)
