import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame, deploy, land, step, traceShot } from '../src/simulation.mjs'
import { ballistic, launchRival, launchRound, muzzle, stepRounds } from '../src/round-flight.mjs'
import { createTeam, snapshot, teamStep } from '../src/team.mjs'
import { createSpace } from '../src/sim-space.mjs'
import { obstacles } from '../src/world-layout.mjs'
import { spawn, updateActors, wound } from '../src/sim-actors.mjs'
import { fieldHooks } from '../src/vehicles.mjs'
import { weapons } from '../src/armory.mjs'

const dt = 1 / 60
// Terrain nu : seule la distance compte.
function field(g) {
  deploy(g)
  land(g)
  Object.assign(g, { nextPack: Infinity, destructibles: [], vehicles: [], baseSpace: createSpace([]) })
  g.actors.length = g.crates.length = 0
  if (!g.squad) g.hooks = {}
  Object.assign(g.player, { x: 0, y: 0, z: 40, yaw: 0, pitch: 0 })
  return g
}
const solo = (mode = 'hardcore') => field(createGame({ mode, seed: 4 }))
const gun = { ...weapons.rifle, range: 170 }
const target = (g, d) => {
  const a = spawn(g, 'walker', { x: 0, z: 40 - d })
  return Object.assign(a, { hp: 1e4, plates: 0 })
}
function flight(g, a) {
  launchRound(g, traceShot, gun, 0, -0.002, true, dt)
  let ticks = 1
  while (a.hp === 1e4 && g.rounds?.length && ticks < 60) {
    stepRounds(g, traceShot, dt)
    ticks++
  }
  return a.hp < 1e4 ? ticks : Infinity
}

test('Vol · l’impact attend la distance à 10, 50 et 150 m', (t) => {
  const g = solo()
  const ticks = [10, 50, 150].map((d) => {
    g.actors.length = 0
    return flight(g, target(g, d))
  })
  t.diagnostic('pas de simulation : ' + ticks.join(', '))
  for (const [i, d] of [10, 50, 150].entries()) assert.equal(ticks[i], Math.ceil(d / muzzle.assault / dt))
})

test('Vol · une cible qui traverse se vise en avance', () => {
  const walk = 7
  const shoot = (lead) => {
    const g = solo()
    const a = target(g, 90)
    a.x = -walk * (90 / muzzle.assault) - dt * walk + (lead ? 0 : 0.8)
    launchRound(g, traceShot, gun, 0, -0.002, true, dt)
    for (let i = 0; i < 12; i++) {
      a.x += walk * dt
      stepRounds(g, traceShot, dt)
    }
    return a.hp < 1e4
  }
  assert.ok(shoot(true), 'la cible arrive au point visé avec la balle')
  assert.ok(!shoot(false), 'déjà sur la ligne au départ, elle est passée à l’impact')
})

test('Vol · un mur arrête la balle et une cible derrière lui ne prend rien', () => {
  const g = solo()
  const wall = obstacles.find((o) => o.kind === 'building' && o.d < 20)
  Object.assign(g.player, { x: wall.x, z: wall.z + wall.d / 2 + 20 })
  const a = target(g, 0)
  Object.assign(a, { x: wall.x, z: wall.z - wall.d / 2 - 3 })
  launchRound(g, traceShot, gun, 0, 0, true, dt)
  for (let i = 0; i < 30; i++) stepRounds(g, traceShot, dt)
  assert.equal(a.hp, 1e4)
  assert.equal(g.rounds.length, 0)
})

test('Vol · le mode classique garde l’impact immédiat', () => {
  for (const mode of ['classic', 'horde', 'endless']) {
    const g = solo(mode)
    assert.equal(ballistic(g), false)
    const a = target(g, 80)
    launchRound(g, traceShot, gun, 0, -0.002, true, dt)
    assert.ok(a.hp < 1e4, mode)
    assert.equal(g.rounds, undefined)
  }
})

test('Vol · le serveur compte le même impact pour les deux postes, même si le tireur tombe', () => {
  const play = (fall) => {
    const g = field(createTeam(['rifle', 'rifle'], 9))
    const [shooter, mate] = g.squad
    Object.assign(shooter, { x: 0, z: 40, y: 0, yaw: 0, pitch: -0.002 })
    Object.assign(mate, { x: 6, z: 44, y: 0 })
    const a = target(g, 80)
    a.pace = 0
    teamStep(g, [{ fire: true, aim: true, yaw: 0, pitch: -0.002 }, {}])
    assert.equal(a.hp, 1e4, 'la balle est encore en vol')
    assert.equal(g.rounds.length, 1)
    // Une reprise du serveur conserve la balle.
    g.rounds = JSON.parse(JSON.stringify(g.rounds))
    if (fall) Object.assign(shooter, { hp: 0, down: 20 })
    for (let i = 0; i < 12 && a.hp === 1e4; i++) {
      g.events.length = 0
      teamStep(g, [{ yaw: 0, pitch: -0.002 }, {}])
    }
    assert.ok(a.hp < 1e4)
    const seen = [0, 1].map((slot) => snapshot(g, slot))
    assert.equal(seen[0].actors[0].hp, seen[1].actors[0].hp)
    assert.ok(seen[0].events.some((e) => e.type === 'hit') && !seen[1].events.some((e) => e.type === 'hit'))
  }
  play(false)
  play(true)
})

test('Vol · quitter la rue vide les balles en cours', () => {
  const g = solo()
  launchRound(g, traceShot, gun, 0, 0, true, dt)
  assert.equal(g.rounds.length, 1)
  g.phase = 'bunker'
  stepRounds(g, traceShot, dt)
  assert.equal(g.rounds.length, 0)
  step(g, {}, 0)
})

test('Vol · le mitrailleur dégage les flancs de son propre véhicule', () => {
  const g = createTeam(['rifle', 'rifle'], 9)
  deploy(g)
  land(g)
  g.actors.length = 0
  const v = g.vehicles.find((c) => c.kind === 'truck')
  const p = (g.player = g.squad[1])
  Object.assign(p, { vehicleId: v.id, role: 'gunner', x: v.x, z: v.z, y: v.gunHeight - 1.6 })
  // À droite de la caisse, au contact de la tôle.
  const yaw = v.yaw - Math.PI / 2,
    d = v.radius + 1
  const a = spawn(g, 'walker', { x: v.x - Math.sin(yaw) * d, z: v.z - Math.cos(yaw) * d })
  Object.assign(a, { hp: 1e4, plates: 0, lean: 0 })
  const pitch = Math.atan2(1.1 - v.gunHeight, d)
  launchRound(g, traceShot, gun, yaw, pitch, true, dt)
  assert.ok(a.hp < 1e4)
  p.vehicleId = null
  a.hp = 1e4
  launchRound(g, traceShot, gun, yaw, pitch, true, dt)
  assert.equal(a.hp, 1e4, 'un piéton, lui, touche bien le véhicule')
})

test('Vol · un coureur de face ne traverse jamais une balle bien visée', () => {
  for (const speed of [3, 7])
    for (let d = 8; d < 22; d += 0.05) {
      const g = solo()
      const a = target(g, d)
      launchRound(g, traceShot, gun, 0, -0.01, true, dt)
      for (let i = 0; i < 6; i++) {
        a.z += speed * dt
        stepRounds(g, traceShot, dt)
      }
      assert.ok(a.hp < 1e4, speed + ' m/s à ' + d.toFixed(2) + ' m')
    }
})

// Un rival immobile tire une seule balle bien visée sur sa cible, à 40 m.
const shooter = (g, d = 40) => Object.assign(spawn(g, 'rival', { x: 0, z: 40 - d }), { yaw: Math.PI, think: 1e9 })
const due = (d) => Math.ceil(d / muzzle.pistol / dt)

test('Vol · un rival touche à l’heure une cible immobile à 40 m, un pas de côté l’esquive', () => {
  const shoot = (stride) => {
    const g = solo()
    const p = g.player
    p.armor = 0
    launchRival(g, shooter(g), p, true, 23)
    for (let tick = 1; g.rounds.length && tick < 60; tick++) {
      g.events.length = 0
      stepRounds(g, traceShot, dt)
      if (p.hp < 100) return { tick, hp: p.hp, g }
      p.x += stride * dt
    }
    return { hp: p.hp, g }
  }
  const still = shoot(0)
  assert.equal(still.tick, due(40))
  assert.equal(still.hp, 91, 'mêmes dégâts qu’un tir immédiat')
  assert.ok(still.g.events.some((e) => e.type === 'damage'))
  for (const stride of [4.5, -4.5]) assert.equal(shoot(stride).hp, 100, 'pas de côté ' + stride)
})

test('Vol · les tirs des rivaux partent vraiment de leur arme, en extrême seulement', () => {
  for (const mode of ['hardcore', 'classic']) {
    const g = solo(mode)
    const a = shooter(g, 30)
    Object.assign(a, { target: g.player, cooldown: 0 })
    let fired = false
    for (let i = 0; i < 600 && !fired; i++) {
      g.events.length = 0
      updateActors(g, dt)
      fired = g.events.some((e) => e.type === 'enemyShot')
    }
    assert.ok(fired, mode)
    assert.equal(g.rounds?.length ?? 0, mode === 'hardcore' ? 1 : 0, mode)
    assert.equal(a.weapon.ammo, 11)
  }
})

test('Vol · un couvert refermé pendant le vol arrête la balle du rival', () => {
  const g = solo()
  launchRival(g, shooter(g), g.player, true, 23)
  stepRounds(g, traceShot, dt)
  const wall = { kind: 'barricade', x: 0, z: 25, w: 3.26, d: 0.56, h: 1.84, hp: 140, maxHp: 140, id: 1 }
  g.destructibles = [wall]
  g.coverVersion++
  for (let i = 0; i < 30; i++) stepRounds(g, traceShot, dt)
  assert.equal(g.player.hp, 100)
  assert.equal(wall.hp, 117)
  assert.equal(g.rounds.length, 0)
})

test('Vol · un rival touche infecté ou rival, et aucun joueur n’est crédité', () => {
  for (const kind of ['walker', 'rival']) {
    const g = solo()
    Object.assign(g.player, { x: 30 })
    const a = shooter(g)
    const b = Object.assign(spawn(g, kind, { x: 0, z: 40 }, 2), { hp: 5, armor: 0, plates: 0 })
    g.tension = null
    const rivals = g.rivals
    launchRival(g, a, b, true, 23)
    // Le tireur tombe et son corps disparaît : la balle reste la sienne.
    g.actors.splice(g.actors.indexOf(a), 1)
    for (let i = 1; i < due(40); i++) stepRounds(g, traceShot, dt)
    assert.equal(b.hp, 5, kind)
    stepRounds(g, traceShot, dt)
    assert.equal(b.hp, 0, kind)
    assert.equal(g.rivals, rivals - Number(kind === 'rival'))
    assert.equal(g.player.kills, 0)
    assert.ok(!g.events.some((e) => e.type === 'kill'))
    // Un infecté touché se retourne vers le rival.
    if (kind === 'walker') assert.equal(b.lastSeen.z, 0)
  }
})

test('Vol · un infecté passé entre les deux prend la balle du rival', () => {
  const g = solo()
  launchRival(g, shooter(g), g.player, true, 23)
  const a = target(g, 15)
  for (let i = 0; i < 30; i++) stepRounds(g, traceShot, dt)
  assert.equal(a.hp, 1e4 - 23)
  assert.equal(g.player.hp, 100)
})

test('Vol · à bord, la tôle absorbe la balle du rival comme un tir immédiat', () => {
  const play = (flight) => {
    const g = createGame({ mode: 'hardcore', seed: 4, hooks: fieldHooks() })
    deploy(g)
    land(g)
    g.actors.length = 0
    const v = g.vehicles.find((c) => c.id === 3)
    g.vehicle = v
    Object.assign(g.player, { x: v.x, z: v.z, armor: 0 })
    const a = spawn(g, 'rival', { x: v.x - Math.cos(v.yaw) * 6, z: v.z + Math.sin(v.yaw) * 6 })
    const before = v.hp
    if (flight) {
      launchRival(g, a, g.player, true, 23)
      for (let i = 0; i < 10; i++) stepRounds(g, traceShot, dt)
    } else wound(g, a, g.player, 9)
    return [g.player.hp, before - v.hp]
  }
  const direct = play(false)
  assert.ok(direct[0] > 91)
  assert.deepEqual(play(true), direct)
})

test('Vol · serveur à deux postes : chaque équipier reçoit sa balle, le relais la garde', () => {
  const g = field(createTeam(['rifle', 'rifle'], 9))
  const [near, far] = g.squad
  Object.assign(near, { x: -20, z: 60, y: 0, armor: 0 })
  Object.assign(far, { x: 0, z: 40, y: 0, armor: 0 })
  launchRival(g, shooter(g), far, true, 23)
  g.rounds = JSON.parse(JSON.stringify(g.rounds))
  for (let i = 1; i < due(40); i++) teamStep(g, [{}, {}])
  assert.equal(far.hp, 100)
  g.events.length = 0
  teamStep(g, [{}, {}])
  assert.equal(far.hp, 91)
  assert.equal(near.hp, 100)
  const seen = [0, 1].map((slot) => snapshot(g, slot).events.some((e) => e.type === 'damage'))
  assert.deepEqual(seen, [false, true])
  // La même balle manque l'équipier qui fait un pas de côté.
  launchRival(g, g.actors[0], far, true, 23)
  far.trauma.bleed = 0
  const hp = far.hp
  for (let i = 0; i < 20; i++) teamStep(g, [{}, { right: 1 }])
  assert.ok(far.x > 1)
  assert.equal(far.hp, hp)
  // Descendre dans le métro vide aussi les balles adverses.
  launchRival(g, g.actors[0], far, true, 23)
  g.phase = 'metro'
  stepRounds(g, traceShot, dt)
  assert.equal(g.rounds.length, 0)
  assert.equal(far.hp, hp)
})
