import { createTeam, teamStep } from '../src/team.mjs'
import { callBox, cabinet, site13, finish13 } from '../src/dispatch-layout.mjs'
import { newBase, provision } from '../src/outpost.mjs'
import { hostFiles } from './relay.mjs'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'

// Scope the fault to the interval in which the southbound convoy has left C
// but not reached the pick-up point. Both users are waiting at that point.
export function prepareDispatch(dir) {
  const g = createTeam(['rifle', 'smg'], 42, 'cargo', false, 'port')
  provision(g, newBase(), [])
  g.player.z = -6
  teamStep(g, [{ jump: true }])
  function ticks(n) {
    for (let i = 0; i < n; ++i) {
      teamStep(g)
      g.events.length = 0
    }
  }
  ticks(383)
  Object.assign(g, { actorBudget: 0, actors: [], nextPack: 1e6, horde: 0 })
  function use({ x, z }) {
    Object.assign(g.squad[0], { x, z })
    teamStep(g, [{ use: true }])
  }
  use(callBox)
  const s = site13(g)
  use(s.people[0])
  ticks(190)
  use(s.people[1])
  ticks(400)
  use(cabinet)
  ticks(330)
  assert.equal(s.stage, 'run')
  const stop = finish13(s)
  for (const p of g.squad) Object.assign(p, { x: stop.x + p.slot, z: stop.z })
  assert.ok(hostFiles(dir).checkpoint({ id: randomUUID(), g }))
}
