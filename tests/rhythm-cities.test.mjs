import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame, deploy, land, step } from '../src/simulation.mjs'
import { createTeam, snapshot, teamStep } from '../src/team.mjs'
import { calm, movement, stepTension } from '../src/tension.mjs'
import { provision, newBase } from '../src/outpost.mjs'
import { stationsOf } from '../src/manhattan-layout.mjs'
import { panels } from '../src/tokyo.mjs'
import { wardLayout } from '../src/tokyo-layout.mjs'
import { enterWard } from '../src/tokyo-ward.mjs'
import { applyFrame } from '../src/online.mjs'
import { encode, decode } from '../scripts/relay.mjs'

const dt = 1 / 60
// Une Escouade posée dans une ville, sans infecté de départ.
function crew(operation, n = 2) {
  const g = createTeam(Array(n).fill('rifle'), 42, 'cargo', false, operation)
  provision(g, newBase(), [])
  g.player.z = -6
  teamStep(g, [{ jump: true }])
  for (let i = 0; i < 400 && g.phase === 'drop'; i++) teamStep(g)
  assert.equal(g.phase, operation === 'tokyo' ? 'tokyo' : 'earth')
  return clean(g)
}
function solo(mode, sector) {
  const g = createGame({ mode, sector, seed: 42 })
  deploy(g)
  land(g)
  return clean(g)
}
const clean = (g) => Object.assign(g, { actors: [], horde: 0, events: [] })
const people = (g) => g.squad ?? [g.player]
const put = (g, at) => {
  for (const p of people(g))
    Object.assign(p, { x: at.x + (p.slot ?? 0) * 0.7, z: at.z, y: g.baseSpace.ground?.(at.x, at.z) ?? 0 })
}
const advance = (g, inputs = []) => (g.squad ? teamStep(g, inputs) : step(g, inputs[0] ?? {}, dt))
// Les infectés sont retirés à mesure : on suit ce que la mission envoie.
function run(g, seconds, each, keep) {
  const heard = []
  for (let i = 0; i < seconds * 60 && !g.outcome; i++) {
    for (const p of people(g)) Object.assign(p, { infection: 0 })
    const born = g.nextId
    advance(g)
    const fresh = g.actors.filter((a) => a.id > born)
    heard.push(...g.events.filter((e) => e.type === 'radio').map((e) => e.text))
    each?.(g, fresh)
    if (!keep) clean(g)
  }
  return heard
}
// Chaque ville déclenche ici sa propre alarme, par son vrai geste de mission.
const cities = {
  'Manhattan en Escouade': {
    make: () => crew('nyc'),
    ring(g) {
      put(g, stationsOf(g).find((v) => v.code === 'X'))
      g.earth.recovered = ['A', 'B']
      advance(g, [{ use: true }])
    },
    count: 7,
  },
  'Monaco en Escouade': {
    make: () => crew('monaco'),
    ring(g) {
      put(g, g.earth.posts[2])
      advance(g, [{ use: true }])
    },
    count: 4,
  },
  'Monaco en solo': {
    make: () => solo('earth', 'monaco'),
    ring(g) {
      put(g, g.earth.posts[2])
      advance(g, [{ use: true }])
    },
    count: 4,
  },
  'Tokyo en Escouade': { make: () => crew('tokyo'), ring: diesel, count: 6 },
  'Tokyo en solo': { make: () => solo('tokyo'), ring: diesel, count: 6 },
}
function diesel(g) {
  g.tokyo.radio = true
  put(g, panels.G)
  g.tokyo.work = { code: 'G', elapsed: panels.G.duration - dt / 2, ...(g.squad ? { slot: 0 } : {}) }
  advance(g)
}
// Après l'appel X, l'équipe s'éloigne : sinon l'évacuation se termine.
const leave = (g) => {
  if (g.extraction) put(g, { x: g.extraction.exit.x + 30, z: g.extraction.exit.z })
}

test('Villes · sans alarme, la tension se lit mais n’invente aucun infecté', () => {
  for (const [name, { make }] of Object.entries(cities)) {
    const g = make()
    assert.equal(movement(g), 'build', name)
    const wave = g.wave
    let born = 0
    // Sur place : les rencontres des quartiers ne naissent qu'en chemin.
    const heard = run(g, 60, (g, fresh) => (born += fresh.length))
    assert.equal(born, 0, name)
    assert.equal(g.wave, wave, name)
    assert.ok(!heard.some((t) => /Poussée|Accalmie/.test(t)), name)
    assert.equal(g.nextPack > 0, true)
  }
})

test('Villes · une alarme fait une poussée, puis une vraie accalmie, puis la rue gronde', () => {
  for (const [name, { make, ring, count }] of Object.entries(cities)) {
    const g = make()
    ring(g)
    assert.equal(movement(g), 'surge', name)
    assert.equal(g.tension.peaks, 1, name)
    assert.ok(g.actors.length >= 2 && g.actors.length <= count, name + ' ' + g.actors.length)
    leave(g)
    // Les portes de Tokyo s'ouvrent derrière l'alarme : la gare a ses propres corps.
    if (g.tokyo) Object.assign(g.tokyo, { doors: 1 })
    clean(g)
    const seen = []
    let quiet = 0
    const heard = run(g, 32, (g, fresh) => {
      const now = movement(g)
      if (seen.at(-1) !== now) seen.push(now)
      if (calm(g)) {
        quiet++
        assert.equal(fresh.length, 0, name)
      }
    })
    assert.deepEqual(seen, ['surge', 'relief', 'build'], name)
    assert.ok(quiet > 8 * 60 - 5, name + ' ' + quiet)
    assert.equal(g.tension.peaks, 1, name)
    assert.ok(!heard.some((t) => /Poussée|Accalmie/.test(t)), name)
  }
})

test('Villes · une alarme vient toujours, même en accalmie ou équipe cachée, sans radio en double', () => {
  for (const [name, { make, ring }] of Object.entries(cities)) {
    const arrivals = (setup) => {
      const g = make()
      setup(g)
      ring(g)
      const radio = g.events.filter((e) => e.type === 'radio').map((e) => e.text)
      assert.equal(new Set(radio).size, radio.length, name)
      assert.ok(radio.length <= 2, name + ' ' + radio)
      assert.equal(movement(g), 'surge', name)
      return g.actors.length
    }
    const usual = arrivals(() => {})
    assert.ok(usual >= 2, name)
    const resting = arrivals((g) =>
      Object.assign(g.tension, { state: 'relief', calmFrom: 0, until: 1e9, born: g.nextId }),
    )
    assert.equal(resting, usual, name)
    const hidden = arrivals((g) => {
      for (const p of people(g)) Object.assign(p, { crouch: 1, speed: 0 })
    })
    assert.equal(hidden, usual, name)
  }
})

test('Villes · équipe blessée, alarme réduite et jamais nulle ; rue brûlante, alarme plus forte', () => {
  for (const name of ['Manhattan en Escouade', 'Tokyo en Escouade', 'Tokyo en solo']) {
    const { make, ring } = cities[name]
    const size = (setup) => {
      const g = make()
      setup(g)
      ring(g)
      return g.actors.length
    }
    const usual = size(() => {})
    const weak = size((g) => people(g).forEach((p) => (p.hp = 20)))
    const hot = size((g) => {
      for (const p of people(g)) p.loot = 400
      Object.assign(g, { phaseTime: 240, noise: { x: 0, z: 0, until: g.time + 60, radius: 1 } })
      g.tension.noise = 1
      stepTension(g, dt)
    })
    assert.ok(weak >= 2 && weak < usual, name + ' ' + weak)
    assert.ok(hot > usual && hot <= Math.ceil(usual * 1.25) + 1, name + ' ' + hot)
  }
})

test('Villes · Monaco et Manhattan en solo : un blessé appelle moins de corps, jamais aucun', () => {
  for (const sector of ['monaco', 'nyc'])
    for (const code of ['C', 'X']) {
      const size = (hp) => {
        const g = solo('earth', sector)
        g.player.hp = hp
        if (code === 'X') g.earth.recovered = ['A', 'C']
        put(g, g.earth.posts.find((v) => v.code === code))
        step(g, { use: true }, dt)
        return g.actors.length
      }
      const usual = size(100),
        weak = size(20)
      assert.ok(weak >= 1 && weak < usual, sector + ' ' + code + ' ' + weak + ' / ' + usual)
    }
})

test('Villes · la patrouille de la sirène V suit la même règle dans les quartiers de Tokyo', () => {
  for (const route of ['R', 'S']) {
    const g = solo('tokyo')
    Object.assign(g.tokyo, { radio: true, power: 'B', called: 0, signal: true, journey: { stage: 'arrival', route } })
    enterWard(g)
    const { posts } = wardLayout(route)
    g.tokyo.ward.done[route === 'R' ? 'H' : 'J'] = true
    for (const code in posts) g.tokyo.ward.visited[code] = true
    clean(g)
    put(g, posts.V)
    step(g, { use: true }, dt)
    assert.equal(g.tokyo.ward.pass, 'V')
    assert.ok(g.actors.length >= 2)
    assert.equal(movement(g), 'surge')
  }
})

test('Villes · un nouveau corps ou un appel de secours met fin à l’accalmie', () => {
  for (const wake of [(g) => ++g.nextId, (g) => (g.extraction = { exit: panels.X, progress: 0 })]) {
    const g = solo('tokyo')
    Object.assign(g.tension, { state: 'relief', calmFrom: 0, until: 1e9, born: g.nextId })
    stepTension(g, dt)
    assert.equal(movement(g), 'relief')
    wake(g)
    stepTension(g, dt)
    assert.equal(movement(g), 'build')
  }
})

test('Villes · les deux postes lisent le même moment, le relais le conserve', () => {
  const g = crew('tokyo')
  diesel(g)
  for (const slot of [0, 1]) {
    const view = {}
    applyFrame(view, JSON.parse(JSON.stringify(snapshot(g, slot))))
    assert.equal(movement(view), 'surge')
    assert.deepEqual(Object.keys(view.tension), ['low', 'phase'])
  }
  const next = decode(encode({ id: 'ville', g })).g
  assert.deepEqual(next.tension, g.tension)
  teamStep(next, [])
  assert.equal(movement(next), 'surge')
})

test('Villes · Utrecht, Paris et les Alpes gardent leur mission sans rythme', () => {
  for (const g of [solo('earth', 'utrecht'), solo('paris'), solo('alps')]) {
    assert.equal(g.tension, undefined)
    assert.equal(movement(g), null)
  }
})
