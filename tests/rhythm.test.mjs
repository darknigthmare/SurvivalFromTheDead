import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame, deploy, land, step } from '../src/simulation.mjs'
import { calm, movement, nextWave, rhythms, stepTension, tensionView, threat, createTension } from '../src/tension.mjs'
import { Score, score } from '../src/rhythm-score.mjs'
import { createTeam, snapshot, teamStep } from '../src/team.mjs'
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
  for (const mode of ['signal', 'rescue', 'royale']) {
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

test('Rythme · Survie extrême, Nuit des hordes et Sans répit soufflent sans jamais s’arrêter', () => {
  for (const [mode, silence] of [
    ['hardcore', 27],
    ['horde', 24],
    ['endless', 22],
  ]) {
    const g = ground(mode)
    let last = 0,
      gap = 0,
      wave = g.wave
    run(g, 150, () => {
      Object.assign(g.player, { hp: 100, infection: 0 })
      for (const a of g.actors) if (g.actors.length > 26) a.hp = 0
      if (g.wave === wave) return
      gap = Math.max(gap, g.phaseTime - last)
      last = g.phaseTime
      wave = g.wave
    })
    assert.ok(g.tension.peaks >= 1, mode)
    assert.ok(g.wave >= 8, mode + ' vagues : ' + g.wave)
    assert.ok(gap < silence, mode + ' silence : ' + gap)
  }
})

test('Rythme · Sans répit grossit encore quand la rue est déjà brûlante', () => {
  const g = ground('endless')
  g.tension.heat = 1
  const sizes = [4, 12, 20].map((wave) => {
    Object.assign(g, { wave })
    Object.assign(g.tension, { state: 'build', since: g.phaseTime, value: 0 })
    return nextWave(g).amount
  })
  assert.ok(sizes[0] < sizes[1] && sizes[1] < sizes[2], sizes.join())
  assert.ok(sizes[2] <= rhythms.endless.size[1] + 10)
})

function crew(size = 4, assault = false) {
  const g = createTeam(Array(size).fill('rifle'), 77, 'cargo', assault)
  deploy(g)
  land(g)
  g.actors.length = 0
  return g
}

test('Escouade · une seule tension, sans avantage pour un joueur isolé', () => {
  const g = crew()
  assert.ok(g.tension)
  for (const p of g.squad) Object.assign(p, { hp: 100, x: 0, z: 0 })
  const lone = g.squad[3]
  Object.assign(lone, { x: 60, z: 40, hp: 10 })
  for (let i = 0; i < 8; i++) spawn(g, 'walker', { x: 60 + i * 0.4, z: 42 })
  for (let i = 0; i < 60 * 6; i++) stepTension(g, 1 / 60)
  assert.ok(g.tension.value < rhythms.coop.peak, 'seul : ' + g.tension.value)
  // La même pression sur tout le groupe ouvre l'accalmie, même si l'un reste loin.
  for (const p of g.squad.slice(0, 3)) Object.assign(p, { x: 60, z: 40, hp: 30 })
  Object.assign(lone, { x: -60, z: -10, hp: 100 })
  for (let i = 0; i < 60 * 8; i++) stepTension(g, 1 / 60)
  assert.ok(g.tension.value >= rhythms.coop.peak, 'groupe : ' + g.tension.value)
  assert.equal(nextWave(g).amount, 0)
  // Un départ ne laisse pas de fantôme dans la moyenne.
  for (const p of g.squad) p.left = p !== lone
  for (let i = 0; i < 60 * 20; i++) stepTension(g, 1 / 60)
  assert.ok(g.tension.value < 0.2)
})

test('Escouade · le départ d’un équipier valide n’est pas une blessure', () => {
  const g = crew(2)
  const [fit, hurt] = g.squad
  hurt.hp = 40
  for (let i = 0; i < 30; i++) stepTension(g, 1 / 60)
  fit.left = true
  for (let i = 0; i < 30; i++) stepTension(g, 1 / 60)
  assert.equal(g.tension.wound, 0)
})

test('Escouade · tous lisent la même menace, l’échéance reste au serveur', () => {
  const g = crew(3)
  g.tension.value = 0.8
  const views = g.squad.map((p) => JSON.parse(JSON.stringify(snapshot(g, p.slot))))
  for (const v of views) {
    assert.deepEqual(v.tension, { low: 3, phase: 'build' })
    assert.equal(threat(v).text, 'CRITIQUE')
    assert.equal(movement(v), 'build')
    assert.equal(v.nextPack, undefined)
  }
  for (let i = 0; i < 60; i++) teamStep(g, [])
  assert.ok(g.tension.value > 0)
  // Le duel d'équipes et les grands salons gardent leur cadence fixe.
  assert.equal(tensionView(crew(4, true)), null)
  assert.equal(crew(8).tension, undefined)
})

test('Partition · chaque phase a sa nappe, son signe et son sous-titre, sans hésiter', () => {
  for (const part of Object.values(score)) {
    assert.ok(part.caption && part.bed.length && part.cue.length)
    for (const [, , gain] of part.bed) assert.ok(gain > 0 && gain < 0.3)
  }
  const s = new Score()
  assert.equal(s.read('build', 0), null)
  assert.equal(s.read('surge', 20), 'surge')
  assert.equal(s.read('relief', 24), null, 'la poussée reste audible')
  assert.equal(s.read('relief', 30), 'relief')
  assert.equal(s.read('surge', 30.5), 'surge', 'un danger passe toujours')
  assert.equal(s.read(null, 31), null)
  assert.equal(s.read('relief', 2), 'relief')
  const g = ground()
  assert.equal(movement(g), 'build')
  Object.assign(g.tension, { state: 'relief', calmFrom: g.phaseTime + 4 })
  assert.equal(movement(g), 'surge')
  g.phaseTime += 5
  assert.equal(movement(g), 'relief')
  assert.equal(movement({ ...g, phase: 'plane' }), null)
})
