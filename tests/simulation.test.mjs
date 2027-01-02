import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, step, weapons, EXTRACTION_TIME, PLANE_TIME, DROP_TIME } from '../src/simulation.mjs'
import { spawn } from '../src/sim-actors.mjs'
import { clear, distance } from '../src/sim-space.mjs'
import { exits, obstacles } from '../src/world-layout.mjs'
import { survivors } from '../src/match.mjs'
import { add, weight } from '../src/scavenger-inventory.mjs'
import { createRaid, empty, makeCrate } from '../src/scavenger-raid.mjs'

const tick = (g, input = {}) => step(g, input, 1 / 60)
const forward = { forward: 1, sprint: true }

function until(g, condition, maxSeconds, input = () => ({})) {
  for (let i = 0; i < maxSeconds * 60 && !condition(); ++i) tick(g, input())
  assert.ok(condition(), 'Délai dépassé à ' + g.time.toFixed(2) + ' s, phase ' + g.phase)
}

function jumpAndLand(g, steering) {
  until(
    g,
    () => g.prompt?.action === 'jump',
    3,
    () => forward,
  )
  tick(g, { jump: true })
  assert.equal(g.phase, 'drop')
  assert.ok(g.player.y > 50)
  until(g, () => g.phase === 'ground', DROP_TIME + 0.1, steering)
  assert.equal(g.player.y, 0)
}

function nearestEnemy(g) {
  const p = g.player
  const enemy = g.actors.filter((a) => a.hp).sort((a, b) => distance(p, a) - distance(p, b))[0]
  if (!enemy) return {}
  p.yaw = Math.atan2(p.x - enemy.x, p.z - enemy.z)
  return { fire: distance(p, enemy) < 15, heal: p.hp < 46 }
}

test('vol contaminé, saut libre, ravitaillement et extraction unique avec le butin', () => {
  const g = createGame({ seed: 1 })
  const p = g.player
  tick(g, { jump: true })
  assert.equal(g.phase, 'plane')
  assert.ok(g.actors.every((a) => a.kind !== 'rival'))
  until(
    g,
    () => g.prompt?.action === 'use',
    1,
    () => forward,
  )
  tick(g, { use: true })
  assert.ok(p.loot > 0)
  const cabinLoot = p.loot
  jumpAndLand(g)
  until(
    g,
    () => Boolean(g.extraction),
    6,
    () => ({ ...forward, use: g.prompt?.action === 'use' }),
  )
  assert.ok(p.loot > cabinLoot)
  assert.equal(g.match.stash.local, undefined)
  const called = g.time
  until(
    g,
    () => g.phase === 'end',
    EXTRACTION_TIME + 0.1,
    () => ({
      forward: Number(p.z > exits[0].z),
      heal: p.hp < 46,
    }),
  )
  assert.ok(g.time - called > EXTRACTION_TIME - 0.04)
  assert.equal(g.outcome, 'extracted')
  assert.equal(g.match.stash.local, p.loot)
  assert.equal(g.raid.settled, false)
  assert.ok(weight(g.raid.bag) > 0)
  assert.ok(g.rivals > 0)
  tick(g, { use: true })
  assert.equal(g.match.stash.local, p.loot)
  assert.equal(g.events.filter((e) => e.type === 'end').length, 1)
})

test('évacuation automatique et parachute dirigé vers un bâtiment, atterrissage dégagé', () => {
  const g = createGame({ seed: 16 })
  until(g, () => g.phase === 'drop', PLANE_TIME + 0.1)
  assert.ok(g.player.hp < 100)
  assert.ok(g.events.some((e) => e.type === 'damage'))
  until(
    g,
    () => g.phase === 'ground',
    DROP_TIME + 0.1,
    () => ({ forward: 1, right: -1 }),
  )
  const p = g.player
  assert.ok(p.x < -5 && p.z < -5)
  for (const o of obstacles) {
    assert.ok(Math.abs(o.x - p.x) >= o.w / 2 + p.radius || Math.abs(o.z - p.z) >= o.d / 2 + p.radius)
  }
})

test('quitter la balise annule le sauvetage et la mort perd le butin', () => {
  const g = createGame({ seed: 0 })
  jumpAndLand(g)
  until(
    g,
    () => Boolean(g.extraction),
    6,
    () => ({ ...forward, use: true }),
  )
  assert.ok(g.player.loot > 0)
  until(
    g,
    () => !g.extraction,
    1,
    () => ({ forward: -1 }),
  )
  assert.equal(g.phase, 'ground')
  until(g, () => g.phase === 'end', 45)
  assert.equal(g.outcome, 'dead')
  assert.equal(g.player.hp, 0)
  assert.equal(g.match.stash.local, undefined)
  assert.ok(g.events.some((e) => e.type === 'growl'))
})

test('le dernier survivant gagne en royale sans extraction anticipée', () => {
  const g = createGame({ mode: 'royale', seed: 0 })
  until(
    g,
    () => g.phase === 'end',
    100,
    () => ({ ...nearestEnemy(g), use: true }),
  )
  assert.ok(g.player.rivalKills > 0)
  assert.equal(g.outcome, 'victory')
  assert.equal(g.rivals, 0)
  assert.equal(survivors(g.match).length, 0)
  assert.ok(!g.events.some((e) => e.type === 'call'))
})

test('horde sans adversaire humain, quota puis appel et défense de la balise', () => {
  const g = createGame({ mode: 'horde', seed: 123 })
  assert.equal(g.rivals, 0)
  until(
    g,
    () => g.player.infectedKills >= g.quota,
    60,
    () => nearestEnemy(g),
  )
  until(
    g,
    () => g.phase === 'end',
    30,
    () => {
      const input = nearestEnemy(g)
      if (g.player.z >= exits[0].z) {
        g.player.yaw = 0
        Object.assign(input, forward)
      }
      return { ...input, use: Boolean(g.prompt) }
    },
  )
  assert.ok(g.wave >= 2)
  assert.equal(g.outcome, 'extracted')
})

test('aucune balise disponible en horde avant le quota ni en royale', () => {
  for (const mode of ['horde', 'royale']) {
    const g = createGame({ mode, seed: 1 })
    jumpAndLand(g)
    until(
      g,
      () => distance(g.player, exits[0]) < 2,
      6,
      () => ({ ...forward, use: true }),
    )
    tick(g, { use: true })
    assert.equal(g.extraction, null)
  }
})

// Fixed encounters isolate the spatial rules from all the other combatants.
function encounter() {
  const g = createGame({ mode: 'horde', seed: 4 })
  jumpAndLand(g)
  g.actors = []
  g.horde = 0
  return g
}

test('les murs arrêtent les tirs et la horde rejoint la cible en les contournant', () => {
  const g = encounter()
  const p = g.player
  Object.assign(p, { x: 10, z: -23, yaw: -Math.PI / 2 })
  const infected = spawn(g, 'runner', { x: 19, z: -23 })
  assert.equal(clear(p, infected, 1.6, 1.6), false)
  const before = infected.hp
  tick(g, { fire: true })
  assert.equal(infected.hp, before)
  const initialHp = p.hp
  let around = false
  until(
    g,
    () => p.hp < initialHp,
    8,
    () => {
      if (infected.z > -17 || infected.z < -29) around = true
      return {}
    },
  )
  assert.ok(around)
  assert.ok(distance(p, infected) < 2)
})

test('tir à la tête, cadence et rechargement sans duplication de cartouches', () => {
  const g = encounter()
  const p = g.player
  const walker = spawn(g, 'walker', { x: 0, z: -6 })
  tick(g, { fire: true })
  tick(g, { fire: true })
  assert.equal(walker.hp, 0)
  assert.ok(g.events.some((e) => e.type === 'kill' && e.headshot))
  const impact = g.events.find((e) => e.type === 'hit')
  assert.deepEqual([impact.x, impact.y, impact.z], [0, 1.6, -6])
  assert.equal(p.ammo, weapons.rifle.mag - 1)
  const total = p.ammo + p.reserve
  tick(g, { reload: true })
  assert.ok(p.reload > 0)
  until(
    g,
    () => !p.reload,
    2,
    () => ({ fire: true }),
  )
  assert.equal(p.ammo, weapons.rifle.mag)
  assert.equal(p.ammo + p.reserve, total)
})

test('un tir attire les infectés hors de vue sans infliger de dégâts à distance', () => {
  const g = encounter()
  const p = g.player
  const walker = spawn(g, 'walker', { x: 0, z: -39 })
  p.yaw = Math.PI
  const hp = p.hp
  for (let i = 0; i < 60; ++i) tick(g)
  assert.equal(distance(p, walker), 39)
  tick(g, { fire: true })
  until(g, () => distance(p, walker) < 37, 3)
  assert.equal(p.hp, hp)
})

test('la mêlée reste utilisable à court de munitions', () => {
  const g = encounter()
  const p = g.player
  p.ammo = p.reserve = 0
  const walker = spawn(g, 'walker', { x: 0, z: -1.7 })
  tick(g, { fire: true })
  assert.ok(g.events.some((e) => e.type === 'empty'))
  tick(g, { melee: true })
  assert.ok(walker.hp > 0)
  until(g, () => !p.melee, 1)
  tick(g, { melee: true })
  assert.equal(walker.hp, 0)
  assert.equal(p.infectedKills, 1)
})

test('le sac de 15 kg laisse la pile excédentaire, les crédits ne sont versés qu’une fois', () => {
  const g = encounter()
  const p = g.player,
    bag = g.raid.bag
  assert.equal(bag.capacity, 15)
  assert.ok(add(bag, 'parts', 49))
  const box = g.crates.find((c) => c.kind === 'ammo')
  const quantity = box.bag.items.ammo
  p.x = box.x
  p.z = box.z
  tick(g, { use: true })
  const cash = p.loot
  assert.ok(cash > 0)
  assert.equal(bag.items.ammo, 15)
  assert.equal(box.bag.items.ammo, quantity - 15)
  assert.ok(g.crates.includes(box))
  tick(g, { use: true })
  assert.equal(p.loot, cash)
  assert.equal(bag.items.ammo, 15)
  p.ammo = p.reserve = 0
  tick(g, { fire: true })
  until(g, () => !p.reload, 2)
  assert.equal(p.ammo, 15)
  assert.equal(bag.items.ammo, undefined)
  tick(g, { use: true })
  assert.equal(p.loot, cash)
  assert.equal(bag.items.ammo + box.bag.items.ammo + p.ammo, quantity)
})

test('les équipements de départ, l’eau et les rations sont réellement consommés', () => {
  const raid = createRaid()
  for (const id of ['armor', 'water', 'food']) add(raid.bag, id)
  const g = createGame({ raid, armor: 25 })
  const p = g.player
  assert.equal(g.raid, raid)
  assert.equal(p.armor, 50)
  assert.equal(raid.bag.items.armor, undefined)
  tick(g, { ration: true })
  assert.equal(raid.bag.items.food, 1)
  p.stamina = 25
  tick(g, { ration: true })
  assert.ok(p.stamina >= 85)
  assert.equal(raid.bag.items.water, undefined)
  p.hp = 75
  tick(g, { ration: true })
  assert.ok(p.hp > 75 && p.hp < 100)
  assert.ok(empty(raid.bag))
})

test('une morsure initie NEX-13 et un soin du sac traite même à pleine santé', () => {
  const g = encounter()
  const p = g.player
  Object.assign(p, { infection: 0, medkits: 0 })
  add(g.raid.bag, 'medkit')
  spawn(g, 'walker', { x: 0, z: -1 })
  until(g, () => p.infection > 0, 2)
  const exposure = p.infection
  tick(g, { fire: true })
  assert.ok(p.infection > exposure)
  p.hp = 100
  tick(g, { heal: true })
  assert.ok(empty(g.raid.bag))
  assert.equal(p.infection, 0)
  p.infection = 99.99
  until(g, () => g.outcome === 'dead', 1)
  assert.equal(p.infection, 100)
})

test('un rival se soigne et fouille, puis son sac et ses seules balles restantes sont récupérables', () => {
  const g = createGame({ seed: 1 })
  jumpAndLand(g)
  const rival = g.actors.find((a) => a.kind === 'rival')
  g.actors = [rival]
  Object.assign(rival, { x: 0, z: -18, hp: 50, think: 0 })
  const box = { ...makeCrate(2), kind: 'treasure', cash: 80, x: 0, z: -19 }
  g.crates = [box]
  tick(g)
  assert.ok(rival.hp > 50)
  assert.equal(rival.bag.items.medkit, undefined)
  assert.equal(rival.bag.items.parts, 5)
  assert.ok(empty(box.bag))
  assert.equal(g.crates.length, 0)
  until(g, () => g.events.some((e) => e.type === 'enemyShot'), 3)
  const rounds = rival.weapon.ammo + rival.weapon.reserve
  const credits = rival.loot
  until(
    g,
    () => !rival.hp,
    2,
    () => ({ fire: true }),
  )
  assert.ok(empty(rival.bag))
  assert.equal(rival.weapon.ammo + rival.weapon.reserve, 0)
  assert.equal(g.crates.length, 1)
  g.player.z = rival.z
  tick(g, { use: true })
  assert.equal(g.player.loot, credits)
  assert.deepEqual(g.raid.bag.items, { ammo: rounds, parts: 5, tape: 1, wood: 1 })
  assert.equal(g.crates.length, 0)
})
test('le leurre consomme les pièces une fois et détourne les infectés, puis expire', () => {
  const g = encounter()
  const walker = spawn(g, 'walker', { x: 0, z: -5 })
  tick(g, { decoy: true })
  assert.ok(!g.decoy)
  add(g.raid.bag, 'parts', 4)
  tick(g, { decoy: true })
  tick(g, { decoy: true })
  assert.equal(g.raid.bag.items.parts, 2)
  assert.equal(g.decoy.z, -16)
  until(g, () => walker.z < -6, 4)
  until(g, () => !g.decoy, 6)
  const before = walker.z
  until(g, () => walker.z > before + 0.5, 1.5)
})

test('chaque arme conserve sa cadence quel que soit le rythme du rendu', () => {
  for (const [weapon, gun] of Object.entries(weapons)) {
    for (const fps of [30, 60, 144]) {
      const g = createGame({ weapon, seed: 1 })
      // Une arme de fortune ne part pas du poste : la mettre en main.
      g.weapon = weapon
      g.player.ammo = 500
      let ticks = 0
      for (let frame = 1; frame <= fps * 10; frame++) {
        while (ticks < Math.floor((frame * 60) / fps)) {
          tick(g, { fire: true })
          ticks++
        }
      }
      // Ten seconds with a held trigger, including the shot at t=0.
      const count = ['auto', 'pump'].includes(gun.mode)
        ? Math.ceil(gun.rate * 10)
        : gun.mode === 'burst'
          ? 3
          : 1
      assert.equal(500 - g.player.ammo, count, weapon + ' à ' + fps + ' images/s')
    }
  }
})

test('le bateau du quai nord sécurise le butin après huit secondes et exige un nouvel appel après sortie', () => {
  const boat = exits.find((e) => e.kind === 'boat')
  assert.ok(boat)
  assert.ok(clear({ x: 0, z: 0 }, boat, 0, 0, 0.34))
  const g = createGame({ seed: 17, mode: 'horde' })
  jumpAndLand(g)
  g.player.z = boat.z
  tick(g, { use: true })
  assert.equal(g.extraction, null)
  g.player.infectedKills = g.quota
  tick(g)
  assert.match(g.prompt.text, /bateau/)
  tick(g, { use: true })
  assert.equal(g.extraction.exit, boat)
  g.player.z += 6
  tick(g)
  assert.equal(g.extraction, null)
  g.player.z = boat.z
  tick(g, { use: true })
  for (let i = 1; i < EXTRACTION_TIME * 60 - 1; ++i) tick(g, nearestEnemy(g))
  assert.equal(g.outcome, null)
  tick(g)
  assert.equal(g.outcome, 'extracted')
})
