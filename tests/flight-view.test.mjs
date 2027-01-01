import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createActor } from '../src/models-actors.mjs'
import { createGame } from '../src/simulation.mjs'
import { GameClient } from '../src/client.mjs'
import { applyFrame } from '../src/online.mjs'
import { tuned } from '../src/armory.mjs'

// The client receives 10 packets per second, but displays 60 frames.
// Keep the camera at a fixed distance on an empty track and let the actual
// renderer path choose its quality level, smoothing and pose update rate.
const nop = () => {}
function runTrial(d, eco, phase, clock) {
  const b = { id: 1, kind: 'walker', x: 0, y: 0, z: 0, speed: 1.6 },
    model = createActor(b.kind, b.id)
  const g = createGame({ flight: 'civil', seed: 179, cinema: false, halo: true })
  Object.assign(g, {
    net: true,
    destructibles: [],
    baseSpace: { visible: () => true },
    actors: [b],
    crates: [],
    time: 0,
    phase,
    flight: phase === 'plane' ? { kind: 'civil' } : null,
  })
  Object.assign(g.player, { x: d, z: 0, down: true })
  const last = new Map()
  let count = 0,
    contacts = 0,
    held = 0,
    worst = 0
  const animate = model.userData.animate
  model.userData.animate = (o) => {
    count++
    animate(o)
  }
  const client = {
    game: g,
    scene: new T.Scene(),
    camera: new T.PerspectiveCamera(),
    gunCamera: new T.PerspectiveCamera(),
    renderer: { domElement: { width: 100, height: 100 }, clear: nop, render: nop },
    settings: { fov: 74 },
    scale: 1,
    controls: { hold: {} },
    world: { update: nop },
    destruction: { update: nop },
    effects: { update: nop },
    hazards: nop,
    skydive: nop,
    models: new Map([[b, model]]),
    economy: eco,
    gun: { userData: { spec: tuned('rifle', {}) } },
    selectCity: nop,
    lamp: new T.SpotLight(),
    flash: new T.PointLight(),
    photo: { expose: nop },
    hud: { draw: nop },
    counter: {},
  }
  for (let tick = 0; tick < 60 * 2; tick++) {
    clock.now = 1000 + (tick * 1000) / 60
    if (tick % 6 === 0) {
      const next = { ...b, z: b.z - 0.16 }
      applyFrame(g, {
        time: g.time + 0.1,
        phase: g.phase,
        player: { ...g.player, z: next.z },
        actors: [next],
        mates: [],
        crates: [],
        events: [],
      })
    }
    GameClient.prototype.render.call(client)
    for (const s of [-1, 1]) {
      const q = model.getObjectByName('ankle' + s).getWorldPosition(new T.Vector3())
      if (Math.abs(q.y - 0.117) > 0.00001) {
        last.delete(s)
        continue
      }
      const anchor = last.get(s) ?? q
      if (!last.has(s)) {
        contacts++
        last.set(s, q)
      }
      const diff = Math.hypot(anchor.x - q.x, anchor.z - q.z)
      if (diff < 0.001) held++
      worst = Math.max(worst, diff)
    }
  }
  model.userData.dispose()
  assert.ok(Math.abs(model.position.z + 3.2) < 0.001, 'la trajectoire a bien été parcourue')
  assert.ok(contacts >= 6 && held > 90)
  assert.equal(count, 120, 'une pose par image')
  assert.ok(worst < 0.001, phase + ' à ' + d + ' m, économie ' + eco + ', dérive de ' + worst + ' m')
}

test('les appuis suivent les trames interpolées à 5, 14 et 25 m dans les deux profils, en vol et au sol', (t) => {
  const clock = { now: 1000 }
  t.mock.method(performance, 'now', () => clock.now)
  const dimensions = ['innerWidth', 'innerHeight']
  for (const name of dimensions) {
    const before = Object.getOwnPropertyDescriptor(globalThis, name)
    t.after(() => {
      if (before) Object.defineProperty(globalThis, name, before)
      else delete globalThis[name]
    })
    Object.defineProperty(globalThis, name, { value: 100, configurable: true })
  }
  for (const phase of ['plane', 'ground'])
    for (const eco of [false, true]) for (const d of [5, 14, 25]) runTrial(d, eco, phase, clock)
})
