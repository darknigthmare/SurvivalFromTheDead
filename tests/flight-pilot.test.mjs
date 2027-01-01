import { test } from 'node:test'
import assert from 'node:assert/strict'
import { profile, loadout, record } from '../src/profile.mjs'
import { createGame, deploy, step, weapons } from '../src/simulation.mjs'
import { fieldHooks } from '../src/vehicles.mjs'
import { pilotLanding, pilotJournal } from '../src/pilot.mjs'
import { flightResult } from '../src/flight-panel.mjs'
import { flightHud } from '../src/halo-hud.mjs'

const dt = 1 / 60
const reload = (p) => profile(JSON.parse(JSON.stringify(p)))
const start = (p, flight = 'cargo', mode = 'classic', halo = true) =>
  createGame({
    ...loadout(p),
    flight,
    mode,
    seed: 1151,
    hooks: fieldHooks(p.base),
    halo,
    cinema: false,
  })
function ready(choice) {
  const p = profile({ alpineFile: 3 })
  const g = start(p)
  g.pilot = { played: true, choice }
  g.outcome = 'extracted'
  record(p, g)
  return reload(p)
}

for (const [choice, name] of [
  ['relay', 'Samia'],
  ['seal', 'Lina'],
]) {
  test(
    'Vol 07 · ' +
      name +
      ' intervient sur les trois vols, deux appels et une livraison unique après remise au sol',
    () => {
      for (const flight of ['cargo', 'civil', 'aid'])
        for (const halo of [false, true]) {
          const p = ready(choice)
          assert.equal(p.base.nextPilot, choice)
          assert.match(pilotJournal(p.base), new RegExp('Prochain vol.*' + name))
          const g = start(p, flight, 'classic', halo)
          const grant = choice === 'relay' ? weapons[g.weapon].mag : 2
          const value = () => (choice === 'relay' ? g.player.reserve : g.player.trauma.doses)
          const before = value()
          const heard = []
          function tick() {
            step(g, {}, dt)
            heard.push(...g.events.filter((e) => e.type === 'radio' && e.text?.startsWith(name)))
            g.events.length = 0
          }
          for (let i = 0; i < 80; i++) tick()
          assert.equal(heard.length, 1)
          assert.equal(value(), before)
          deploy(g)
          for (let i = 0; i < 20; i++) tick()
          assert.equal(heard.length, 2)
          assert.equal(value(), before)
          assert.equal(g.pilotFlight.response, heard[1].text)
          if (halo) {
            const messages = []
            flightHud(g, {
              label: (text) => messages.push(text),
              rect: () => {},
              key: () => '',
              settings: {},
              x: 400,
              w: 800,
              h: 450,
              edge: 16,
            })
            assert.ok(messages.includes(heard[1].text))
          }
          for (let i = 0; i < 2700 && g.phase === 'drop'; i++) tick()
          assert.equal(g.phase, 'ground')
          assert.equal(value(), before + grant)
          assert.equal(heard.length, 2)
          pilotLanding(g, 999)
          assert.equal(value(), before + grant)
          assert.match(flightResult(g.flightReport, g.player.descent), new RegExp('Vol 07.*' + name))
          record(p, Object.assign(g, { outcome: 'dead' }))
          const after = reload(p)
          assert.equal(after.base.nextPilot, null)
          assert.ok(!start(after).pilotFlight)
          assert.ok(after.base.pilotLog.includes(choice))
        }
    },
  )
}
test('Vol 07 · reprise des archives 0.12, décès en cabine et modes sans avantages', () => {
  let p = profile({ alpineFile: 3, base: { pilotLog: ['relay', 'seal'] } })
  assert.equal(p.base.nextPilot, 'seal')
  const g = start(p)
  g.player.hp = 0
  step(g, {}, dt)
  record(p, g)
  p = reload(p)
  assert.equal(p.base.nextPilot, 'seal')
  for (const mode of ['coop', 'royale', 'hardcore', 'zero', 'infected', 'earth']) {
    assert.ok(!start(p, 'cargo', mode).pilotFlight)
  }
  for (const nextPilot of ['relay', null, '__proto__', 42]) {
    const raw = profile({ alpineFile: 3, base: { pilotLog: ['relay', 'seal'], nextPilot } })
    assert.equal(raw.base.nextPilot, null)
    assert.ok(!start(raw).pilotFlight)
  }
  assert.equal(
    profile({ alpineFile: 2, base: { pilotLog: ['relay'], nextPilot: 'relay' } }).base.nextPilot,
    null,
  )
})
