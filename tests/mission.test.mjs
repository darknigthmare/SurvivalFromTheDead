import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, step } from '../src/simulation.mjs'
import { exits, wreck } from '../src/world-layout.mjs'
import { bunker, canExtract, missionStep, objective, reports } from '../src/mission.mjs'
import { profile, buy, commitEquipment, loadout, record, claim } from '../src/profile.mjs'
import { clear, distance, navigator } from '../src/sim-space.mjs'

function ticks(g, n, input = {}) {
  for (let i = 0; i < n; ++i) step(g, input, 1 / 60)
}

function start(p = profile({ mode: 'signal' })) {
  const g = createGame({ ...loadout(p), seed: 217 })
  g.player.z = -5
  ticks(g, 1, { jump: true })
  ticks(g, 361)
  assert.equal(g.phase, 'ground')
  // Isoler les délais de mission des attaques sans changer le pas de simulation.
  g.actors.length = g.horde = 0
  g.nextPack = Infinity
  return g
}

function use(g, point, offset = 0) {
  const pos = { x: point.x, z: point.z + offset }
  assert.ok(clear(pos, pos, 0, 0, g.player.radius), 'accès libre à l’objectif')
  Object.assign(g.player, pos)
  ticks(g, 1, { use: true })
}

function send(g) {
  assert.equal(objective(g), wreck.radio)
  use(g, wreck.radio)
  const relay = reports[g.mission.chapter]
  assert.equal(objective(g), relay)
  use(g, relay, 1)
  assert.ok(g.mission.transmitting)
  assert.ok(g.noise.until > g.time)
  ticks(g, 359)
  assert.equal(g.mission.transmitted, false)
  ticks(g, 1)
  assert.equal(g.mission.transmitted, true)
  assert.equal(objective(g), null)
}

test('Signal perdu exige la boîte noire et six secondes de liaison ininterrompue', () => {
  const g = start()
  assert.equal(g.outcome, null)
  use(g, exits[0])
  assert.equal(g.extraction, null)
  use(g, bunker)
  assert.equal(g.extraction, null)
  use(g, reports[0], 1)
  assert.equal(g.mission.transmitting, false)
  use(g, wreck.radio)
  use(g, reports[1], 1)
  assert.equal(g.mission.transmitting, false)
  use(g, reports[0], 1)
  ticks(g, 120)
  assert.ok(g.mission.progress > 0)
  g.player.z += 4
  ticks(g, 1)
  assert.equal(g.mission.progress, 0)
  assert.equal(g.mission.transmitting, false)
  assert.equal(canExtract(g), false)
  use(g, reports[0], 1)
  ticks(g, 360)
  assert.ok(canExtract(g))
  use(g, bunker)
  assert.equal(g.extraction.exit, bunker)
  ticks(g, 300)
  g.player.z += 6
  ticks(g, 1)
  assert.equal(g.extraction, null)
  assert.ok(g.mission.transmitted)
  assert.equal(g.outcome, null)
})

test('trois relais distincts, huit secondes au sas et une seule inscription par partie', () => {
  let p = profile({ mode: 'signal' })
  assert.equal(new Set(reports.map((r) => r.x + ',' + r.z)).size, 3)
  for (const [i, r] of reports.entries()) {
    const g = start(p)
    assert.equal(g.mission.chapter, i)
    send(g)
    use(g, bunker)
    ticks(g, 478)
    assert.equal(g.outcome, null)
    ticks(g, 1)
    assert.equal(g.outcome, 'extracted')
    assert.equal(record(p, g).archive, r)
    assert.equal(record(p, g), undefined)
    p = profile(JSON.parse(JSON.stringify(p)))
    assert.equal(p.archives, i + 1)
    assert.equal(p.bunkers, i + 1)
  }
  assert.equal(start(p).mission.chapter, 0)
  const balance = p.credits
  claim(p, 8)
  claim(p, 8)
  assert.equal(p.credits, balance + 480)
})

test('une mort après la transmission ne débloque ni bande ni prime', () => {
  const p = profile({ mode: 'signal' })
  const g = start(p)
  send(g)
  g.player.hp = 0
  ticks(g, 1)
  assert.equal(g.outcome, 'dead')
  assert.equal(record(p, g).archive, undefined)
  assert.equal(p.archives, 0)
  assert.equal(p.credits, 250)
})

test('le bunker respecte les règles de chaque mode et la transmission reste facultative hors Signal', () => {
  for (const mode of ['classic', 'hardcore', 'horde', 'royale']) {
    const g = start(profile({ mode }))
    assert.equal(canExtract(g), ['classic', 'hardcore'].includes(mode))
    assert.equal(canExtract(g, bunker), false)
    send(g)
    if (mode === 'horde') {
      assert.equal(canExtract(g, bunker), false)
      g.player.infectedKills = g.quota
    }
    assert.equal(canExtract(g, bunker), mode !== 'royale')
    assert.equal(canExtract(g, exits[3]), mode !== 'royale')
  }
})

test('la météo distingue le grain périodique de la pluie permanente et retarde le tonnerre', () => {
  for (const mode of ['signal', 'classic']) {
    const g = start(profile({ mode }))
    const at = (t) => {
      g.phaseTime = t
      missionStep(g, 1 / 60)
      return g.weather.rain
    }
    assert.equal(at(1), mode === 'signal' ? 1 : 0)
    assert.equal(at(60), 1)
    assert.equal(g.weather.flash, 1)
    g.events.length = 0
    at(61)
    assert.equal(g.events.length, 0)
    at(61.5)
    assert.equal(g.events.filter((e) => e.type === 'thunder').length, 1)
    assert.equal(at(106), mode === 'signal' ? 1 : 0)
    assert.equal(at(180), 1)
  }
})

test('profil antérieur, départ extrême et conservation des renforts pour la sortie suivante', () => {
  const p = profile({ mode: 'hardcore', games: 3, credits: 250, claimed: [0, 2], settings: { third: true } })
  assert.equal(p.archives, 0)
  assert.ok(p.settings.third && p.settings.radar && p.settings.help && p.settings.flashes)
  assert.deepEqual(p.claimed, [0, 2])
  buy(p, 'insurance')
  assert.equal(p.credits, 250)
  for (const key of ['vest', 'kit', 'insurance']) buy(p, key)
  assert.equal(p.credits, 65)
  const g = createGame(loadout(p))
  assert.equal(g.player.reserve, g.player.ammo)
  assert.equal(g.player.armor, 0)
  assert.equal(g.player.medkits, 1)
  commitEquipment(p, g)
  assert.equal(p.games, 4)
  assert.ok(p.vest && p.kit && p.insurance)
  g.outcome = 'victory'
  record(p, g)
  assert.equal(p.hardcore, 1)
  p.mode = 'classic'
  const next = createGame(loadout(p))
  commitEquipment(p, next)
  assert.equal(next.insured, 'vest')
  assert.ok(!p.vest && !p.kit && !p.insurance)
  next.outcome = 'dead'
  record(p, next)
  assert.ok(p.vest && !p.kit && !p.insurance)
})

test('assurance d’une trousse seule, consommation en cas de succès', () => {
  for (const outcome of ['dead', 'extracted']) {
    const p = profile()
    buy(p, 'kit')
    buy(p, 'insurance')
    const g = createGame(loadout(p))
    commitEquipment(p, g)
    assert.equal(g.insured, 'kit')
    g.outcome = outcome
    record(p, g)
    assert.equal(p.kit, outcome === 'dead')
    assert.equal(p.insurance, false)
  }
})

test('Signal perdu se joue de la soute aux douanes avec les vagues et les collisions actives', () => {
  const pilot = profile({ mode: 'signal' })
  for (const report of reports) {
    const g = createGame({ ...loadout(pilot), seed: 217 })
    const p = g.player
    const navigate = navigator()
    commitEquipment(pilot, g)
    // Seuls le regard et les commandes pilotent le personnage. Le pilote
    // suit les rues à pied et défend chaque console avec l'arme de départ.
    for (let i = 0; i < 80 * 60 && !g.outcome; i++) {
      const input = { heal: p.hp < 60 }
      if (g.phase === 'plane') {
        Object.assign(input, { forward: 1, sprint: true, use: !!g.prompt, jump: p.z < -4 })
      } else if (g.phase === 'drop') {
        p.yaw = Math.PI / 4
        Object.assign(input, { forward: 1, sprint: true })
      } else {
        const target = objective(g) ?? bunker
        if (distance(p, target) > 1.77) {
          const dir = navigate(p, target, g.time)
          p.yaw = Math.atan2(p.x - dir.x, p.z - dir.z)
          input.forward = 1
          input.sprint = true
        } else {
          input.use = !g.extraction && !g.mission.transmitting
          const enemy = g.actors
            .filter((a) => a.hp && distance(p, a) < 12 && clear(p, a, 1.6, 1.55))
            .sort((a, b) => distance(a, p) - distance(b, p))[0]
          if (enemy) {
            p.yaw = Math.atan2(p.x - enemy.x, p.z - enemy.z)
            p.pitch = 0
            input.fire = true
          } else input.reload = p.ammo < 20
        }
      }
      step(g, input, 1 / 60)
    }
    assert.equal(g.outcome, 'extracted', report.title)
    assert.ok(p.infectedKills > 0)
    assert.equal(record(pilot, g).archive, report)
  }
  assert.equal(pilot.bunkers, reports.length)
})
