import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createActor } from '../src/models-actors.mjs'
import { createGame, step, deploy, land } from '../src/simulation.mjs'
import { createTeam, teamStep, snapshot } from '../src/team.mjs'
import { spawn, updateActors, wound } from '../src/sim-actors.mjs'
import { encode, decode } from '../scripts/relay.mjs'
import { provision, newBase } from '../src/outpost.mjs'
import { damageCover } from '../src/sim-cover.mjs'
import { followScent, advanceCondition } from '../src/survival.mjs'
import { gripLoss, strikingArm } from '../src/infected-injury.mjs'
import { batter } from '../src/sim-breach.mjs'
import { distance } from '../src/sim-space.mjs'
import { patrol } from '../src/heights-patrol.mjs'
import { sites, rise, run } from '../src/heights-layout.mjs'
import { roadGate } from '../src/heights-transit.mjs'
import { portals } from '../src/heights-layout.mjs'
import { distantPulse } from '../src/distant-horde.mjs'
import { flightPath } from '../src/halo.mjs'
import { recordFlight } from '../src/flight.mjs'
const dt = 1 / 60

function field() {
  const g = createGame({ seed: 11, cinema: false })
  deploy(g)
  land(g)
  Object.assign(g, { actors: [], horde: 0, vehicles: [], destructibles: [], events: [], front: null })
  g.coverVersion++
  Object.assign(g.player, { x: 0, z: 0 })
  return g
}
function tick(g, n = 1) {
  for (let i = 0; i < n; ++i) {
    g.time += dt
    updateActors(g, dt)
  }
}
function air(g, n = 1, input = {}) {
  for (let i = 0; i < n; ++i) step(g, input, dt)
}

test('Air · les deux avions permettent deux fermetures distinctes et un sauvetage en amont', () => {
  for (const flight of ['civil', 'aid']) {
    const g = createGame({ flight, seed: 0, cinema: false, halo: true })
    const f = g.flight
    air(g, 340)
    const a = f.passengers.find((a) => a.fever)
    assert.ok(a && a.fever < 0.3 && a.seated && !a.converted)
    assert.ok(f.vent.active)
    g.player.yaw = Math.PI
    air(g, 1, { use: true })
    assert.match(g.prompt.text, /Isoler/)
    air(g, 29)
    assert.ok(f.vent.travel > 0.3)
    g.player.yaw = 0
    air(g)
    assert.equal(f.vent.travel, 0)
    assert.equal(f.vent.owner, null)
    for (const [stop, due] of [
      [1210, 15],
      [1820, 30],
    ]) {
      g.player.yaw = Math.PI
      air(g, 1, { use: true })
      air(g, 68)
      assert.equal(f.vent.isolated, due)
      assert.equal(f.vent.saved, due / 15)
      air(g, stop - Math.round(g.time / dt))
      assert.equal(f.infected.length, 1)
      assert.equal(f.passengers.length, 4)
    }
    assert.equal(a.fever, 0)
    recordFlight(g)
    assert.equal(g.flightReport.isolations, 2)
  }
})

test('Air · coopération, une seule main sur le levier, permutation du pilote et reprise au milieu du mouvement', () => {
  let g = createTeam(['rifle', 'smg'], 36, 'civil')
  provision(g, newBase(), [])
  const both = (use = false) => g.squad.map(() => ({ yaw: Math.PI, use }))
  for (let i = 0; i < 345; ++i) teamStep(g, both())
  teamStep(g, both(true))
  for (let i = 0; i < 23; ++i) teamStep(g, both())
  assert.ok(g.flight.vent.travel > 0.34 && g.flight.vent.travel < 0.37)
  const owner = g.flight.vent.owner
  assert.ok([0, 1].includes(owner))
  teamStep(
    g,
    both().map((c, i) => (i === owner ? { yaw: 0 } : c)),
  )
  assert.equal(g.flight.vent.owner, null)
  teamStep(
    g,
    both(true).map((c, i) => (i === owner ? { yaw: 0 } : c)),
  )
  assert.equal(g.flight.vent.owner, 1 - owner)
  for (let i = 0; i < 31; ++i) teamStep(g, both())
  g = decode(encode({ id: 'circuit', g })).g
  assert.equal(snapshot(g, owner).flight.vent.owner, 1 - owner)
  for (let i = 0; i < 39; ++i) teamStep(g, both())
  assert.equal(g.flight.vent.saved, 1)
  assert.equal(g.flight.vent.active, false)
})

test('Air · changement de statut continu, mêmes tissus, même squelette, même place', () => {
  const g = createGame({ flight: 'civil', seed: 0, cinema: false })
  air(g, 720)
  const a = g.flight.passengers.find((a) => a.fever)
  assert.ok(a.fever > 0.5 && !a.converted && a.coughed)
  const actor = createActor(a.kind, a.id)
  const animate = () => {
    actor.position.set(a.x, a.y, a.z)
    actor.rotation.y = a.yaw
    actor.userData.animate({ ...a, world: g, time: g.time })
    return actor.getObjectByName('head').getWorldPosition(new Vector3())
  }
  let previous = animate()
  for (let i = 0; i < 191; ++i) {
    air(g)
    const now = animate()
    assert.ok(now.distanceTo(previous) < 0.029, now.distanceTo(previous))
    previous = now
  }
  assert.equal(a.converted, true)
  assert.equal(
    g.actors.find((x) => x.id === a.id),
    a,
  )
  assert.ok(a.rise > 0)
  assert.ok(a.fever > 0.99)
  actor.userData.dispose()
})

test('Blessures · le bras intact prend le relais, deux bras touchés affaiblissent la prise', () => {
  const g = field(),
    p = g.player
  const a = spawn(g, 'walker', { x: 0, z: -5 })
  const side = strikingArm(a)
  const hit = (s) => wound(g, p, a, 14, false, { x: s * 0.223, y: 1.04, z: a.z })
  hit(side)
  assert.equal(strikingArm(a), -side)
  assert.equal(gripLoss(a), 0)
  hit(-side)
  assert.ok(gripLoss(a) > 0.1)
  wound(g, p, a, 15, false, { x: 0.12, y: 0.34, z: a.z })
  const leg = a.injuries.legR
  wound(g, p, a, 4, false, { x: 0.02, y: 1.17, z: a.z })
  assert.equal(a.injuries.legR, leg)
  assert.ok(a.injuries.armL && a.injuries.armR && a.injuries.torso && a.limp)
})

test('Dormeur · les pas voisins ouvrent les yeux, un arrêt interrompt le réveil', () => {
  const g = field(),
    p = g.player
  const a = spawn(g, 'sleeper', { x: 0, z: -6 })
  p.speed = 3.1
  p.crouch = 0
  tick(g, 42)
  assert.equal(a.sleep, 1)
  assert.ok(a.suspicion > 0.38)
  p.speed = 0
  tick(g, 72)
  assert.equal(a.sleep, 1)
  assert.ok(!a.suspicion)
  p.speed = 3.1
  tick(g, 94)
  assert.ok(a.sleep < 1 && a.sleep > 0)
})

test('Piste · la trace de sang récente prime sur une sueur faible et survit au pansement, sans traverser une paroi', () => {
  const g = field(),
    p = g.player
  p.trauma.bleed = 8
  advanceCondition(g, p, dt)
  const sample = g.scents.at(-1)
  assert.ok(sample.blood)
  const a = spawn(g, 'walker', { x: 0, z: -6 })
  p.trauma.bleed = 0
  p.z = 64
  g.scents.push({ ...sample, z: -4, strength: 0.3, blood: false })
  assert.equal(followScent(g, a), sample)
  tick(g, 12)
  assert.ok(a.tracking > g.time)
  g.destructibles.push({ x: 0, z: -2, h: 1, w: 3, d: 0.5, hp: 3 })
  g.coverVersion++
  assert.equal(followScent(g, a).blood, false)
  g.time += 10
  assert.equal(followScent(g, a), null)
})

test('Vol · les vols civils empruntent des trajectoires distinctes selon le vent et insèrent le joueur à la coordonnée de saut', () => {
  const offsets = []
  for (const flight of ['civil', 'aid'])
    for (const seed of [0, 2]) {
      const g = createGame({ flight, seed, halo: true, cinema: false })
      g.phaseTime = g.flight.duration / 2
      const here = flightPath(g)
      offsets.push(here.x.toFixed(2))
      deploy(g)
      assert.equal(g.player.x, here.x)
    }
  assert.equal(new Set(offsets).size, 4)
})

test('Choc de plaque · rotation amortie sans blessure, impulsion physique ni perte de vie', () => {
  const g = field(),
    p = g.player,
    a = spawn(g, 'armored', { x: 0, z: -5 })
  const actor = createActor(a.kind, a.id)
  const pose = () => {
    actor.userData.animate({ ...a, time: g.time, world: g })
    return actor.getObjectByName('chest').rotation.x
  }
  const x = pose(),
    hp = a.hp
  wound(g, p, a, 65, false, { x: 0, y: a.height * 0.68, z: a.z })
  assert.equal(a.hp, hp)
  assert.ok(a.deflect)
  assert.ok(!a.injuries && !a.pushZ)
  g.time += 0.041
  assert.ok(Math.abs(pose() - x) > 0.067)
  tick(g, 30)
  assert.ok(!a.deflect)
  actor.userData.dispose()
})

test('Brèche · la poussée exige deux assaillants actifs sur la même face', () => {
  for (const situation of ['seul', 'groupe', 'opposé', 'interrompu']) {
    const g = field(),
      c = { x: 0, z: -3, h: 2.5, w: 3, d: 0.19, hp: 200, maxHp: 200, kind: 'shutter', id: 1 }
    g.destructibles = [c]
    g.coverVersion++
    const a = spawn(g, 'walker', { x: 0, z: -4 })
    Object.assign(a, { obstruction: c, waypoint: c, cooldown: 0 })
    const b = spawn(g, 'walker', { x: 0.5, z: situation === 'opposé' ? -2 : -4 })
    Object.assign(b, {
      obstruction: situation === 'seul' ? null : c,
      waypoint: c,
      stagger: situation === 'interrompu' ? 1 : 0,
    })
    batter(g, a)
    assert.equal(c.hp, 200)
    assert.ok(a.ram)
    g.time += 0.28
    batter(g, a)
    assert.equal(g.events.find((e) => e.type === 'breach').group, situation === 'groupe')
    assert.equal(c.hp, situation === 'groupe' ? 179 : 182)
  }
})

test('Blessure en course et descente de Bellevue · genou à terre et reprise sur la marche', () => {
  const g = field(),
    a = spawn(g, 'runner', { x: 0, z: -5 })
  a.speed = 3.82
  const height = a.height
  wound(g, g.player, a, 16, false, { x: 0.12, y: 0.27, z: -5 })
  assert.ok(a.stumble)
  tick(g, 20)
  assert.ok(a.height < height * 0.7)
  assert.equal(a.z, -5)
  tick(g, 35)
  assert.equal(a.height, height)
  const site = sites[0],
    x = site.x + 1.17
  g.phase = 'heights'
  g.heights = { floor: 0, damage: {} }
  const begin = site.z - run / 2 - 1.15,
    end = site.z + run / 2 + 1.15
  Object.assign(a, { x, z: begin + 4, flight: { x, begin, end, from: 1, to: 0 }, y: 1.55, floor: 1 })
  for (let i = 0; i < 60; ++i) {
    g.time += dt
    patrol(g, dt)
    assert.equal(a.z, begin + 4)
    assert.equal(a.y, 1.55)
  }
  for (let i = 0; i < 35; ++i) {
    g.time += dt
    patrol(g, dt)
  }
  assert.ok(a.z > begin + 4 && a.y < 1.55 && !a.stumble)
  assert.ok(a.flight.tripped)
})

test('Reprise d’un secteur · même blessure et position mémorisée, aucune frappe périmée après deux relèves', () => {
  let g = createTeam(['rifle', 'smg'], 36, 'cargo')
  provision(g, newBase(), [])
  g.squad[0].z = -5
  teamStep(g, [{ jump: true }])
  for (let i = 0; i < 380 && g.phase === 'drop'; i++) teamStep(g)
  const p = (g.player = g.squad[0])
  const a = spawn(g, 'walker', { x: 0, z: -6 })
  a.yaw = 0
  wound(g, p, a, 18, false, { x: -0.22, y: 1.19, z: -6 })
  wound(g, p, a, 16, false, { x: 0.1, y: 0.3, z: -6 })
  const id = a.id
  const injuries = structuredClone(a.injuries)
  assert.ok(injuries.armL && injuries.legR)
  assert.deepEqual(snapshot(g, 1).actors.find((x) => x.id === id).injuries, injuries)
  Object.assign(a, { target: p, windup: 0.74, strikeTarget: p })
  const gate = portals[0]
  const pose = (point) => {
    g.player = g.squad[0]
    for (const p of g.squad) Object.assign(p, { x: point.x + p.slot, z: point.z, floor: 0, y: 0 })
  }
  pose(gate)
  roadGate(g, { use: true })
  assert.equal(g.phase, 'heights')
  for (let i = 0; i < 2; ++i) {
    for (let n = 0; n < 11; ++n) {
      g.time += 1
      distantPulse(g)
    }
    const q = g.heights.city.actors.find((x) => x.id === id)
    assert.ok(!q.strikeTarget && !q.windup && !q.pushZ)
    assert.equal(q.hp, a.hp)
    assert.deepEqual(q.injuries, injuries)
    g = decode(encode({ id: 'memoire', g })).g
    assert.equal(
      distance(
        q,
        g.heights.city.actors.find((x) => x.id === id),
      ),
      0,
    )
  }
  pose(gate.entry)
  roadGate(g, { use: true })
  const found = g.actors.filter((x) => x.id === id)
  assert.equal(found.length, 1)
  assert.ok(found[0].limp)
  assert.deepEqual(found[0].injuries, injuries)
})

test('Appui mesuré · paume du rampeur et cheville après une perte de jambe à trois cadences', (t) => {
  for (const hz of [30, 60, 120])
    for (const crawl of [0, 1]) {
      const actor = createActor('walker', 11)
      const bone = actor.getObjectByName(crawl ? 'hand1' : 'ankle1')
      let previous,
        streak = 0,
        best = 0,
        grounded = 0
      for (let i = 0; i <= hz * 3; i++) {
        const time = i / hz
        actor.position.z = -time * 0.53
        actor.userData.animate({ time, speed: 0.53, crawl, lost: crawl ? 13 : 4 })
        actor.updateMatrixWorld(true)
        const point = bone.localToWorld(crawl ? new Vector3(-0.035, -0.054, -0.014) : new Vector3())
        if (Math.abs(point.y - (crawl ? 0.004 : 0.117)) < 0.001) ++grounded
        if (previous && previous.distanceTo(point) < 0.00025) best = Math.max(best, ++streak)
        else streak = 0
        previous = point
      }
      t.diagnostic(
        hz +
          ' Hz · ' +
          (crawl ? 'paume' : 'cheville') +
          ' · ' +
          (best / hz).toFixed(3) +
          ' s · ' +
          grounded +
          ' contacts',
      )
      assert.ok(best / hz > 0.22)
      assert.ok(grounded > hz * 0.56)
      actor.userData.dispose()
    }
})

test('Vitrine du port · trébuchement après franchissement réel et reprise, jamais avant rupture', () => {
  for (const kind of ['runner', 'walker']) {
    const g = field()
    const c = {
      kind: 'glass',
      id: 10,
      x: 0,
      z: -4,
      w: 2.9,
      d: 0.16,
      h: 2.35,
      hp: 15,
      maxHp: 15,
      brokenAt: null,
    }
    g.destructibles = [c]
    g.coverVersion++
    const a = spawn(g, kind, { x: 0, z: -5.2 })
    a.cooldown = 4
    a.yaw = Math.PI
    a.think = 0
    tick(g, 12)
    assert.ok(a.z < c.z && !a.stumble)
    damageCover(g, c, 16, g.player)
    for (let n = 0; n < 100 && a.z < c.z; n++) tick(g)
    assert.ok(a.z >= c.z)
    assert.equal(!!a.stumble, kind === 'runner')
    assert.equal(g.player.hp, 100)
    const hp = a.hp
    tick(g, 61)
    assert.equal(a.hp, hp)
    assert.ok(!a.stumble && a.z > c.z)
  }
})

test('Visage · peur au voisinage d’un infecté, orientation des yeux, respiration et indépendance des morphologies', () => {
  const a = createActor('passenger', 1),
    b = createActor('passenger', 13)
  const near = (actor) => actor.children[0].getObjectForDistance(1)
  assert.ok(near(a).geometry === near(b).geometry, 'deux passagers du même corps partagent leurs tampons')
  const head = (actor) => actor.getObjectByName('head')
  assert.notDeepEqual(head(a).scale, head(b).scale)
  const eyes = (actor) => {
    const shader = { uniforms: {}, vertexShader: '', fragmentShader: '' }
    near(actor).material.onBeforeCompile(shader)
    return shader.uniforms.gaze.value
  }
  const left = eyes(a),
    right = eyes(b)
  const q = { x: 0.8, z: -0.46, hp: 64 }
  const world = { flight: {}, actors: [q] }
  const jaw = a.getObjectByName('jaw'),
    chest = a.getObjectByName('chest')
  let min = 0,
    max = -10,
    breath = 0
  for (let n = 0; n < 80; ++n) {
    a.userData.animate({ world, time: n / 60, seated: 1, fever: 0.75 })
    b.userData.animate({ world: { flight: {}, actors: [] }, time: n / 60, seated: 1 })
    min = Math.min(min, jaw.rotation.x)
    max = Math.max(max, jaw.rotation.x)
    breath = Math.max(breath, Math.abs(chest.rotation.x - b.getObjectByName('chest').rotation.x))
  }
  assert.ok(max - min > 0.058)
  assert.ok(breath > 0.04)
  assert.ok(left.x > 0.8 && left.w < right.w)
  q.x = -0.8
  for (let n = 80; n < 120; ++n) a.userData.animate({ world, time: n / 60, seated: 1 })
  assert.ok(left.x < -0.79)
  a.userData.dispose()
  b.userData.dispose()
})

test('Déplacement de la horde · un deuxième grimpeur réserve une autre réception ou attend sa place', () => {
  const g = field()
  Object.assign(g.player, { x: -4, z: -23 })
  const a = spawn(g, 'climber', { x: -4, z: -16 })
  const b = spawn(g, 'climber', { x: -4, z: -16.9 })
  a.think = b.think = 0
  let crossed = false
  for (let n = 0; n < 260; ++n) {
    tick(g)
    if (a.vault && b.vault) assert.ok(distance(a.vault.end, b.vault.end) >= a.radius + b.radius)
    if (a.climb || b.climb) crossed = true
  }
  assert.ok(crossed)
  assert.ok(Math.min(a.z, b.z) < -20)
})
