import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame, deploy, land, step } from '../src/simulation.mjs'
import { calm, nextWave, stepTension, threat, createTension } from '../src/tension.mjs'
import { spawn } from '../src/sim-actors.mjs'

const idle = { forward: 0, right: 0 }
function ground(mode = 'classic', seed = 543) {
  const g = createGame({ mode, seed })
  deploy(g)
  land(g)
  return g
}
function run(g, seconds, each) {
  for (let i = 0; i < seconds * 60 && g.phase !== 'end'; i++) {
    step(g, idle, 1 / 60)
    each?.(g)
  }
}

test('Rythme · le premier renfort garde son délai et les vagues désactivées le restent', () => {
  const g = ground()
  assert.equal(g.nextPack, 10)
  g.nextPack = Infinity
  g.actors.length = 0
  g.player.hp = 1e9
  run(g, 60)
  assert.equal(g.wave, 1)
})

test('Rythme · les autres modes gardent leur cadence', () => {
  for (const mode of ['horde', 'hardcore', 'endless']) {
    const g = ground(mode)
    assert.equal(g.tension, undefined)
    assert.equal(g.trails, undefined)
    assert.equal(threat(g), null)
  }
})

test('Rythme · une forte pression ouvre une accalmie, jamais deux de suite', () => {
  const g = ground()
  g.tension.value = 0.9
  const calm = nextWave(g)
  assert.equal(calm.amount, 0)
  assert.ok(calm.wait >= 8 && calm.wait <= 14)
  const after = nextWave(g)
  assert.ok(after.amount >= 2, 'une arrivée suit toujours une accalmie')
})

test('Rythme · un joueur immobile subit des poussées et ne reste jamais à l’abri', () => {
  const g = ground()
  let peaks = 0,
    last = 0,
    gap = 0,
    wave = g.wave
  run(g, 150, () => {
    g.player.hp = 100
    for (const a of g.actors) if (a.kind !== 'rival' && g.actors.length > 26) a.hp = 0
    if (g.wave !== wave) {
      gap = Math.max(gap, g.phaseTime - last)
      last = g.phaseTime
      wave = g.wave
    }
    peaks = g.tension?.peaks ?? peaks
  })
  assert.ok(peaks >= 1)
  assert.ok(g.wave >= 6, 'vagues : ' + g.wave)
  assert.ok(gap < 30, 'plus long silence : ' + gap)
})

test('Rythme · un joueur blessé reçoit moins d’infectés, jamais aucun', () => {
  const g = ground()
  g.tension.heat = 1
  const full = nextWave(g).amount
  g.player.hp = 20
  const weak = nextWave(g).amount
  assert.ok(weak < full && weak >= 2)
})

test('Rythme · appeler l’extraction interrompt l’accalmie', () => {
  const g = ground()
  g.tension.state = 'relief'
  g.nextPack = g.phaseTime + 14
  g.extraction = { exit: { x: 0, z: -34 }, progress: 0 }
  stepTension(g, 1 / 60)
  assert.equal(g.tension.state, 'build')
  assert.ok(g.nextPack <= g.phaseTime + 3)
})

test('Rythme · bruit et butin échauffent la rue, sans blesser personne', () => {
  const quiet = ground(),
    loud = ground()
  for (const g of [quiet, loud]) g.actors.length = 0
  loud.player.loot = 300
  for (let i = 0; i < 60 * 20; i++) {
    loud.noise = { x: 0, z: 0, until: loud.time + 1, radius: 1 }
    for (const g of [quiet, loud]) stepTension(g, 1 / 60)
  }
  assert.ok(loud.tension.heat > quiet.tension.heat + 0.25)
  assert.equal(loud.player.hp, quiet.player.hp)
  assert.equal(loud.actors.length, 0)
})

test('Rythme · même graine et mêmes gestes, même partie', () => {
  const states = [0, 1].map(() => {
    const g = ground('classic', 99)
    run(g, 45)
    return JSON.stringify([g.seed, g.wave, g.tension, g.actors.map((a) => [a.kind, a.x, a.z])])
  })
  assert.equal(states[0], states[1])
})

test('Rythme · la menace affichée ne clignote pas autour d’un seuil', () => {
  const g = ground()
  g.tension = createTension()
  let changes = 0,
    previous = threat(g).level
  for (let i = 0; i < 200; i++) {
    g.tension.value = 0.5 + (i % 2 ? 0.012 : -0.012)
    const { level } = threat(g)
    if (level !== previous) changes++
    previous = level
  }
  assert.ok(changes <= 2)
  g.tension.value = 1
  assert.equal(threat(g).text, 'CRITIQUE')
  spawn(g, 'walker', { x: 1, z: 1 })
})

test('Rythme · aucun infecté ne sort d’une rue pendant l’accalmie annoncée', () => {
  for (const seed of [3, 42, 1000]) {
    const g = ground('classic', seed)
    const known = new Set()
    let quiet = 0
    for (let i = 0; i < 200 * 60 && g.phase === 'ground'; i++) {
      Object.assign(g.player, { hp: 100, armor: 100, infection: 0 })
      const before = calm(g)
      step(g, { forward: Math.sin(i / 400) > 0 ? 1 : 0, right: 0 }, 1 / 60)
      if (g.phase !== 'ground') break
      const during = before && calm(g)
      if (during) quiet++
      for (const a of g.actors) {
        if (during) assert.ok(known.has(a.id), `graine ${seed}, ${g.phaseTime.toFixed(1)} s, ${a.kind}`)
        known.add(a.id)
      }
    }
    assert.ok(quiet > 60 * 8, 'accalmies vécues : ' + quiet)
  }
})

test('Rythme · une arme à petit chargeur n’est pas à court de munitions d’office', () => {
  for (const weapon of ['rifle', 'belvedere', 'narval']) {
    const g = createGame({ mode: 'classic', seed: 7, weapon })
    deploy(g)
    land(g)
    g.actors.length = 0
    for (let i = 0; i < 600; i++) stepTension(g, 1 / 60)
    assert.ok(g.tension.value < 0.01, weapon)
  }
})
