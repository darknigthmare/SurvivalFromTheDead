import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { sane } from './helpers/solid.mjs'
import { decode, encode } from '../scripts/relay.mjs'
import { resumeTrails, saveTrail } from '../src/earth-save.mjs'
import { Controls } from '../src/input.mjs'
import { throwableGeometry, throwableModels } from '../src/models-throwables.mjs'
import { contactRig } from '../src/models-contact.mjs'
import { applyFrame } from '../src/online.mjs'
import { newBase, provision } from '../src/outpost.mjs'
import { initialBindings, loadout, profile } from '../src/profile.mjs'
import { cloudRadius, hidden, smoke, veil } from '../src/senses.mjs'
import { spawn, updateActors } from '../src/sim-actors.mjs'
import { clear, distance } from '../src/sim-space.mjs'
import { createGame, deploy, land, step } from '../src/simulation.mjs'
import { createTeam, readCommand, snapshot, teamStep } from '../src/team.mjs'
import { createThrowArt, immersion } from '../src/throw-art.mjs'
import { grenadeIds, grenades, issued, pouch, readGrenade, release, throwTime } from '../src/throwable-catalog.mjs'
import { restock } from '../src/throwables.mjs'

const dt = 1 / 60
function lane(g, length = 20) {
  for (let z = 90; z > -60; z -= 3)
    for (let x = -60; x < 60; x += 3)
      if ([-2, 0, 2].every((d) => clear({ x: x + d, z }, { x: x + d, z: z - length }, 0, 0, 0.4, g))) return { x, z }
  assert.fail('aucune allée')
}
const calm = (g) => Object.assign(g, { actors: [], horde: 0, events: [], nextPack: 1e6, postsSeen: 7, noise: null })
function port(grenade, seed = 5) {
  const g = createGame({ grenade, seed, cinema: false })
  deploy(g)
  land(g)
  calm(g)
  Object.assign(g.player, lane(g), { yaw: 0, pitch: 0 })
  g.player.invulnerable = undefined
  return g
}
const dummy = (g, at, kind = 'walker', extra = {}) =>
  Object.assign(spawn(g, kind, at), { hp: 900, speed: 0, think: 1e9, cooldown: 1e9, sleep: 0, latent: 0, ...extra })
function toss(g, until = (g) => !g.throws.length && !g.player.toss) {
  const log = []
  step(g, { grenade: true }, dt)
  for (let i = 0; i < 600; i++) {
    log.push(...g.events)
    g.events.length = 0
    step(g, {}, dt)
    if (g.throws && until(g)) break
  }
  log.push(...g.events)
  return log
}
const of = (log, type) => log.find((e) => e.type === type)

test('Engins · cinq types, deux au départ, aucun en mode dépouillé', () => {
  assert.equal(grenadeIds.length, 5)
  assert.deepEqual([...throwableModels].sort(), [...grenadeIds].sort())
  assert.equal(createGame({ seed: 1 }).player.grenades, 2)
  for (const mode of ['hardcore', 'infected', 'zero']) assert.equal(issued(mode), 0)
  assert.equal(profile().grenade, 'frag')
  assert.equal(loadout(profile({ grenade: 'balise' })).grenade, 'balise')
  for (const bad of ['constructor', 3, null, ['frag']]) assert.equal(readGrenade(bad), 'frag')
})

test('Lancer · une pression, un engin, une main occupée ; réserve vide annoncée', () => {
  const g = port('fumigene')
  step(g, { grenade: true }, dt)
  let n = 1
  while (!g.throws?.length) {
    step(g, { fire: true, grenade: true }, dt)
    n++
  }
  assert.ok(Math.abs(n * dt - release * throwTime) < 3 * dt)
  assert.equal(g.player.grenades, 1)
  assert.ok(!g.events.some((e) => e.type === 'shot'), 'pas de tir pendant le lancer')
  g.player.grenades = 0
  while (g.player.toss) step(g, {}, dt)
  g.events.length = 0
  step(g, { grenade: true }, dt)
  assert.match(of(g.events, 'message').text, /Réserve vide/)
  assert.equal(g.throws.length, 1)
})

test('Avion · aucun engin dans la cabine contaminée', () => {
  const g = createGame({ seed: 3, cinema: false })
  step(g, { grenade: true }, dt)
  assert.match(g.events.find((e) => e.type === 'message')?.text ?? '', /cabine/)
  assert.equal(g.player.toss, 0)
  assert.equal(g.player.grenades, 2)
})

test('Arc · montée, chute, rebonds amortis et arrêt au sol, sans jamais traverser un mur', () => {
  const g = port('frag')
  g.player.pitch = 0.3
  step(g, { grenade: true }, dt)
  const path = []
  for (let i = 0; i < 300 && !(path.length && !g.throws.length); i++) {
    step(g, {}, dt)
    if (g.throws?.[0]) path.push({ ...g.throws[0] })
  }
  const top = Math.max(...path.map((p) => p.y))
  assert.ok(top > path[0].y + 0.5)
  assert.ok(path.every((p) => p.y >= 0.05))
  assert.ok(path.some((p, i) => i && path[i - 1].vy < -2 && p.vy > 0.5), 'rebond')
  assert.ok(Math.abs(path.length * dt - grenades.frag.fuse) < 3 * dt)
  assert.ok(distance(path.at(-1), g.player) > 8)
  // Face à un conteneur, l'engin revient du bon côté.
  const wall = port('fumigene')
  let spot
  for (let z = 90; z > -60 && !spot; z -= 1.5)
    for (let x = -60; x < 60 && !spot; x += 1.5)
      if (clear({ x, z }, { x, z: z - 2.5 }, 0, 0, 0.4, wall) && !clear({ x, z }, { x, z: z - 4 }, 2, 2, 0, wall)) spot = { x, z }
  Object.assign(wall.player, spot)
  let item
  toss(wall, (g) => {
    item = g.throws[0] ?? item
    if (g.throws[0]) assert.ok(clear(g.throws[0], g.throws[0], g.throws[0].y, g.throws[0].y, 0.02, g))
    return !g.throws.length
  })
  assert.ok(item.z > spot.z - 4)
})

test('Fragmentation · dégâts décroissants, mur protecteur, souffle rendu au lanceur', () => {
  const g = port('frag')
  const near = dummy(g, { x: g.player.x, z: g.player.z - 13 })
  const log = toss(g)
  const at = of(log, 'explosion')
  assert.equal(at.kind, 'grenade')
  assert.ok(g.noise.radius > 1)
  const measured = (gap) => {
    const h = port('frag')
    const a = dummy(h, { x: h.player.x, z: h.player.z - 60 })
    step(h, { grenade: true }, dt)
    while (!h.throws?.length || h.throws[0].fuse > 2 * dt) step(h, {}, dt)
    const item = h.throws[0]
    Object.assign(a, { x: item.x, z: item.z - gap })
    for (let i = 0; i < 4; i++) step(h, {}, dt)
    return 900 - a.hp
  }
  const [a, b, c] = [1, 4, 9].map(measured)
  assert.ok(a > b && b > 0 && c === 0, [a, b, c].join())
  assert.ok(a <= grenades.frag.damage)
  assert.ok(near.hp <= 900)
  // Un mur plein entre l'engin et le corps annule tout.
  const h = port('frag')
  let spot
  for (let z = 90; z > -60 && !spot; z -= 1.5)
    for (let x = -60; x < 60 && !spot; x += 1.5)
      if (
        !clear({ x, z }, { x, z: z - 5 }, 0.3, 0.3, 0, h) && !clear({ x, z }, { x, z: z - 5 }, 1.1, 1.1, 0, h) &&
        clear({ x, z }, { x, z }, 0, 0, 0.4, h) && clear({ x, z: z - 5 }, { x, z: z - 5 }, 0, 0, 0.4, h) &&
        // Un mur plein, pas une cloison que le souffle ouvrirait.
        !h.destructibles.some((c) => distance(c, { x, z: z - 2.5 }) < 7)
      ) spot = { x, z }
  const safe = dummy(h, { x: spot.x, z: spot.z - 5 })
  h.throws = [{ id: 1, kind: 'frag', ...spot, y: 0.06, vx: 0, vy: 0, vz: 0, base: 0, floor: 0, fuse: 0.01, place: '', still: true }]
  step(h, { grenade: true }, dt)
  h.throws = h.throws.filter((t) => t.place)
  const probe = port('frag')
  toss(probe, (g) => g.throws.length)
  h.throws.push({ id: 2, kind: 'frag', ...spot, y: 0.06, vx: 0, vy: 0, vz: 0, base: 0, floor: 0, fuse: 0.01, place: probe.throws[0].place, still: true })
  h.events.length = 0
  for (let i = 0; i < 3; i++) step(h, {}, dt)
  assert.ok(of(h.events, 'explosion'))
  assert.equal(safe.hp, 900)
})

test('Incendiaire · elle se brise au premier choc et allume des foyers, pas un cercle', () => {
  const g = port('incendiaire')
  g.weather.rain = 0
  const log = toss(g)
  const at = of(log, 'blaze')
  assert.ok(at)
  assert.ok(g.fires.length >= 3 && g.fires.length <= 5)
  const a = dummy(g, { x: g.fires[0].x, z: g.fires[0].z })
  const b = dummy(g, { x: g.fires[0].x, z: g.fires[0].z + 7 })
  for (let i = 0; i < 120; i++) step(g, {}, dt)
  assert.ok(a.hp < 900)
  assert.equal(b.hp, 900)
})

test('Fumigène · aucun dégât ; la fumée coupe vraiment le regard de l’infecté puis se dissipe', () => {
  const g = port('fumigene')
  const hp = g.player.hp
  toss(g, (g) => g.clouds?.length && !g.throws.length)
  const c = g.clouds[0]
  for (let i = 0; i < 130; i++) step(g, {}, dt)
  assert.ok(Math.abs(cloudRadius(c, g.time) - smoke.radius) < 1e-6)
  const back = { x: c.x, y: 0, z: c.z - 6 },
    front = { x: c.x, y: 0, z: c.z + 6 }
  assert.ok(hidden(g, back, front) && hidden(g, front, back))
  assert.equal(veil(g, { ...back, x: c.x + 9 }, { ...front, x: c.x + 9 }), 0)
  const hunt = (clouds) => {
    const h = port('fumigene')
    h.time = g.time
    h.clouds = clouds
    Object.assign(h.player, front, { crouch: 0 })
    const a = spawn(h, 'walker', back)
    Object.assign(a, { sleep: 0, latent: 0, think: 0, yaw: Math.PI, speed: 0 })
    h.noise = null
    h.time += dt
    updateActors(h, dt)
    return a.target === h.player
  }
  if (clear(back, front, 0, 0, 0.3, g)) {
    assert.equal(hunt([]), true)
    assert.equal(hunt([c]), false)
  }
  assert.equal(g.player.hp, hp)
  const edge = dummy(g, { x: c.x, z: c.z })
  for (let i = 0; i < smoke.life * 60; i++) step(g, {}, dt)
  assert.equal(edge.hp, 900)
  assert.equal(g.clouds.length, 0)
  assert.equal(hidden(g, back, front), false)
})

test('Aveuglante · étourdit ceux qui la voient, moins ceux qui tournent le dos, et le lanceur proche', () => {
  const g = port('aveuglante')
  step(g, { grenade: true }, dt)
  while (!g.throws?.length || g.throws[0].fuse > 2 * dt) step(g, {}, dt)
  const item = g.throws[0]
  // Yaw 0 regarde vers -z.
  const faces = dummy(g, { x: item.x + 1, z: item.z + 4 }, 'walker', { yaw: 0 })
  const turned = dummy(g, { x: item.x - 1, z: item.z + 4 }, 'walker', { yaw: Math.PI })
  for (let i = 0; i < 4; i++) step(g, {}, dt)
  assert.ok(faces.dazed > 3 && turned.dazed > 0 && turned.dazed < faces.dazed / 2, faces.dazed + ' ' + turned.dazed)
  assert.equal(faces.hp, 900)
  assert.equal(faces.target, null)
  for (let i = 0; i < 300; i++) step(g, {}, dt)
  assert.ok(!faces.dazed)
  const h = port('aveuglante')
  h.player.pitch = -1.2
  toss(h)
  assert.ok(h.player.dazzle > 1)
  for (let i = 0; i < 240; i++) step(h, {}, dt)
  assert.equal(h.player.dazzle, undefined)
})

test('Balise · elle passe par le leurre existant, avec sa propre durée', () => {
  const g = port('balise')
  toss(g, (g) => g.decoy)
  assert.ok(g.decoy.beacon && g.decoy.navigate)
  assert.ok(Math.abs(g.decoy.until - g.time - grenades.balise.lure) < 0.05)
  const a = spawn(g, 'walker', { x: g.decoy.x + 6, z: g.decoy.z })
  Object.assign(a, { sleep: 0, latent: 0, think: 0 })
  Object.assign(g.player, { x: g.player.x, z: g.player.z + 12 })
  const from = distance(a, g.decoy)
  for (let i = 0; i < 180; i++) step(g, {}, dt)
  assert.ok(distance(a, g.decoy) < from)
  for (let i = 0; i < 600; i++) step(g, {}, dt)
  assert.equal(g.decoy, null)
})

test('Caisses · réserve bornée à trois, décidée par le numéro de la caisse', () => {
  const g = port('frag'),
    p = g.player
  const crate = (id) => ({ id, kind: 'ammo' })
  assert.match(restock(g, p, crate(3)), /fragmentation/)
  assert.equal(p.grenades, pouch)
  assert.equal(restock(g, p, crate(4)), undefined)
  p.grenades = 0
  const once = crate(6)
  restock(g, p, once)
  restock(g, p, once)
  assert.equal(p.grenades, 1)
  assert.equal(restock(g, p, crate(5)), undefined)
  assert.equal(restock(g, p, { id: 6, kind: 'food' }), undefined)
})

test('Déterminisme · même graine et mêmes commandes, même état', () => {
  const run = () => {
    const g = createGame({ seed: 77, grenade: 'frag', cinema: false })
    deploy(g)
    land(g)
    for (let i = 0; i < 500; i++) step(g, { forward: i % 90 < 40, grenade: i === 30 || i === 200, yaw: i / 200 }, dt)
    return JSON.stringify([g.player.x, g.player.z, g.player.hp, g.player.grenades, g.throws, g.fires, g.actors.map((a) => [a.id, a.x, a.z, a.hp])])
  }
  assert.equal(run(), run())
})

function squad(operation) {
  const g = createTeam(['rifle', 'smg'], 36, 'cargo', false, operation)
  provision(g, newBase(), [])
  g.squad[0].z = -5
  teamStep(g, [{ jump: true }])
  for (let i = 0; i < 2000 && ['plane', 'drop'].includes(g.phase); i++) teamStep(g)
  return calm(g)
}
test('Escouade · commande par impulsion, engin attribué à son lanceur, vu en vol et relayé', () => {
  const held = readCommand({ grenade: true })
  assert.equal(held.grenade, true)
  assert.ok(!readCommand({ grenade: 'oui', kind: 'nuke' }).kind)
  const g = squad()
  const at = lane(g)
  Object.assign(g.squad[0], at, { x: at.x + 1.5 })
  Object.assign(g.squad[1], at, { yaw: 0, pitch: 0, grenade: 'fumigene' })
  teamStep(g, [{}, { grenade: true }])
  for (let i = 0; i < 40; i++) teamStep(g)
  assert.equal(g.throws[0].slot, 1)
  assert.deepEqual(g.squad.map((p) => p.grenades), [2, 1])
  const view = {}
  applyFrame(view, JSON.parse(JSON.stringify(snapshot(g, 0))))
  assert.equal(view.throws[0].kind, 'fumigene')
  assert.ok(view.mates[0].toss > 0)
  assert.equal(view.player.grenades, 2)
  const copy = decode(encode({ id: 'engins', g })).g
  assert.equal(JSON.stringify(copy.throws), JSON.stringify(g.throws))
  for (const h of [g, copy]) for (let i = 0; i < 160; i++) teamStep(h)
  assert.equal(g.clouds.length, 1)
  assert.equal(JSON.stringify(copy.clouds), JSON.stringify(g.clouds))
  assert.equal(copy.squad[1].grenades, 1)
  // Un fichier altéré perd ses engins impossibles, pas la partie.
  g.throws = [{ kind: 'frag', x: null }, { id: 1, kind: 'nuke', x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, fuse: 1, floor: 0, place: '' }]
  g.squad[0].grenades = 400
  const dirty = decode(encode({ id: 'engins', g })).g
  assert.equal(dirty.throws.length, 0)
  assert.equal(dirty.squad[0].grenades, pouch)
})

test('Éclats entre joueurs · équipier d’expédition touché à 40 %, lanceur en entier', () => {
  const lost = (slot) => {
    const g = squad()
    const at = lane(g)
    Object.assign(g.squad[0], at, { x: at.x + 2, armor: 0 })
    Object.assign(g.squad[1], at, { x: at.x - 2, armor: 0 })
    teamStep(g, [{}, { grenade: true }])
    for (let i = 0; i < 30; i++) teamStep(g)
    Object.assign(g.throws[0], { slot, ...at, y: 0.06, vx: 0, vy: 0, vz: 0, fuse: 0.01, still: true })
    const before = g.squad.map((p) => p.hp)
    teamStep(g)
    return g.squad.map((p, i) => before[i] - p.hp)
  }
  const [a, b] = lost(0)
  assert.ok(a > 0 && b > 0 && b < a * 0.6, a + ' / ' + b)
  const [c, d] = lost(1)
  assert.ok(d > 0 && c < d * 0.6, c + ' / ' + d)
})

test('Secteurs · l’engin vole et touche le sol dans chaque lieu de l’escouade', () => {
  for (const place of ['alps', 'paris', 'nyc', 'monaco', 'tokyo', 'bunker']) {
    const g = squad(place)
    const p = g.squad[0]
    p.grenade = 'fumigene'
    p.grenades = 2
    p.pitch = 0
    teamStep(g, [{ grenade: true }])
    let seen = 0
    for (let i = 0; i < 260 && !g.clouds?.length; i++) {
      teamStep(g)
      for (const t of g.throws ?? []) {
        seen++
        assert.ok([t.x, t.y, t.z].every(Number.isFinite), place)
      }
    }
    assert.ok(seen > 20, place + ' ' + g.phase)
    assert.equal(g.clouds.length, 1, place)
    assert.ok(Math.abs(g.clouds[0].y - p.y) < 6, place)
  }
})

test('Sauvegarde terrestre · réserve, fumée, feu et balise retrouvés', () => {
  const dossier = profile({ mode: 'earth', sector: 'utrecht', blade: 'hache', grenade: 'balise' })
  const fresh = () => {
    const g = createGame({ ...loadout(dossier), seed: 42 })
    deploy(g)
    land(g)
    return g
  }
  const g = fresh()
  const data = new Map()
  const storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)), removeItem: (k) => data.delete(k) }
  calm(g)
  g.earth.trail.started = true
  step(g, { grenade: true }, dt)
  for (let i = 0; i < 300 && !g.decoy; i++) step(g, {}, dt)
  assert.ok(g.decoy)
  g.clouds = [{ id: 9, x: g.player.x, y: 0, z: g.player.z, start: g.time, until: g.time + 15, place: g.decoy.place }]
  assert.ok(saveTrail(g, storage))
  const copy = fresh()
  assert.ok(resumeTrails(copy, storage))
  assert.equal(copy.player.blade, 'hache')
  assert.equal(copy.player.grenades, 1)
  assert.equal(copy.clouds.length, 1)
  assert.equal(typeof copy.decoy.navigate, 'function')
  for (let i = 0; i < 30; i++) step(copy, {}, dt)
  assert.equal(copy.clouds.length, 1)
})

test('Commandes · touche libre, réassignable, déplacée si l’ancien profil l’occupait', () => {
  const keys = Object.values(initialBindings)
  assert.equal(new Set(keys).size, keys.length)
  assert.equal(profile().settings.keys.grenade, 'Digit3')
  assert.equal(profile({ settings: { keys: { grenade: 'KeyB' } } }).settings.keys.grenade !== undefined, true)
  const old = { ...initialBindings, fire: undefined, flashlight: undefined }
  delete old.grenade
  const taken = Object.keys(old).find((k) => old[k])
  old[taken] = 'Digit3'
  const moved = profile({ settings: { keys: old } }).settings.keys
  assert.notEqual(moved.grenade, moved[taken])
  assert.ok(typeof Controls === 'function')
})

test('Modèles et effets · engins bornés, fumée en deux appels, tout est libéré', () => {
  for (const id of throwableModels) {
    sane(throwableGeometry(id), 6000)
    throwableGeometry(id).computeBoundingSphere()
    assert.ok(throwableGeometry(id).boundingSphere.radius < 0.25)
  }
  const scene = new Scene(),
    art = createThrowArt(scene)
  const g = {
    time: 4,
    throws: throwableModels.map((kind, i) => ({ id: i, kind, x: i, y: 1, z: 0 })),
    clouds: Array.from({ length: 8 }, (_, i) => ({ id: i, x: i * 9, y: 0, z: 0, start: 0, until: 15 })),
  }
  art.event({ type: 'flash', x: 0, y: 1, z: 0 }, 4)
  art.event({ type: 'explosion', kind: 'grenade', x: 0, y: 1, z: 0 }, 4)
  for (const economy of [false, true]) {
    art.update(g, { economy })
    const drawn = art.root.children.filter((o) => o.visible)
    assert.ok(drawn.length <= 7, drawn.length + ' appels')
  }
  // Sans éclairs autorisés, aucun halo additif n'apparaît.
  art.update(g, { flashes: false })
  assert.equal(art.root.children[1].visible, false)
  assert.ok(immersion(g, { x: 0, y: 1, z: 0 }) > 0.9)
  assert.equal(immersion(g, { x: 0, y: 1, z: 40 }), 0)
  art.update({ time: 30 })
  assert.ok(art.root.children.every((o) => !o.visible))
  art.dispose()
  assert.equal(scene.children.length, 0)
  const rig = contactRig(scene)
  for (const grenade of throwableModels) {
    rig.update({ blade: 'crosse', melee: 0, toss: 0.3, grenade }, { economy: true })
    assert.ok(rig.group.visible)
  }
})
