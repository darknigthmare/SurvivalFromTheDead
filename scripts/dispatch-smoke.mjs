// Contrôle WebGL de trames autoritaires successives. Le trajet aux commandes
// et la reconnexion réelle sont couverts par tests/dispatch.test.mjs.
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { join } from 'node:path'
import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { createTeam, teamStep, snapshot } from '../src/team.mjs'
import { provision, newBase } from '../src/outpost.mjs'

import { callBox, cabinet, site13 } from '../src/dispatch-layout.mjs'

const g = createTeam(['rifle', 'smg', 'rifle', 'pistol'], 42, 'cargo', false, 'port')
provision(g, newBase(), [])
const frame = (i = 0) => JSON.parse(JSON.stringify(snapshot(g, i)))
const use = { use: true }
const tick = (n = 1, keys = []) => {
  for (let i = 0; i < n; ++i) {
    g.events.length = 0
    g.actors = []
    teamStep(g, keys)
  }
}
const at = (i, { x, z }, dx = 0, dz = 0) =>
  Object.assign(g.squad[i], { x: x + dx, z: z + dz, yaw: 0, pitch: 0 })
g.player.z = -6
tick(1, [{ jump: true }])
tick(390)

for (const p of g.squad) at(p.slot, callBox, p.slot * 1.6, p.slot ? 7 : 0)
tick(1, [use])
const s = site13(g)
assert.ok(s)
at(0, callBox, 0, 2.4)
const station = frame()
at(0, s.people[0], -0.9, 1.56)
g.player.pitch = -0.32
g.player.yaw = -0.48
const care = frame()
tick(1, [use])
tick(210)
at(0, s.people[1], 0, 1.1)
tick(1, [use])
tick(428)
at(0, cabinet)
tick(1, [use])
tick(126)
at(0, cabinet, -1.85, -6)
g.player.yaw = -2.63
const gate = frame()
at(0, cabinet)
tick(232)
assert.equal(s.route, 'S')
const car = g.vehicles.find((v) => v.kind === 'car')
Object.assign(car, { x: 115, z: 52, yaw: Math.PI })
at(0, car, -1.55)
tick(1, [use])
assert.equal(g.player.role, 'driver')
at(1, car, 1.66)
at(2, car, -1.66)
at(3, car, 1.66, 1.14)
tick(1, [{}, use, use, use])
assert.equal(car.seats.filter((s) => s != null).length, 4)
tick(54, [{ forward: 1 }])
const vehicle = frame()
tick(520)
const south = frame()
Object.assign(south.player, {
  x: 103.5,
  z: 123,
  y: 0,
  yaw: -0.64,
  pitch: -0.09,
  vehicleId: null,
  seat: null,
  role: null,
})
const errors = []
let browser
const vite = await createServer({ configFile: false, server: { host: '127.0.0.1', port: 3182, hmr: false } })
try {
  await vite.listen()
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto('http://127.0.0.1:' + vite.httpServer.address().port, { timeout: 125000 })
  await page.evaluate(async () => {
    const { GameClient } = await import('/src/client.mjs')
    const { profile } = await import('/src/profile.mjs')
    const { Sound } = await import('/src/sound.mjs')
    const assets = [
      ['port-media', 'preparePort'],
      ['evac-art', 'prepareEvac'],
      ['crash-art', 'prepareWreck'],
      ['fleet-art', 'prepareFleet'],
      ['outpost-art', 'preparePost'],
    ]
    await Promise.all(assets.map(async ([name, fn]) => (await import('/src/' + name + '.mjs'))[fn]()))
    const settings = profile().settings
    settings.quality = 'auto'
    const engine = (window.engine = new GameClient(
      settings,
      new Sound(settings),
      () => {},
      () => {},
    ))
    engine.controls.lock = () => {}
    window.game = { net: { sample() {} } }
    document.querySelector('#mission').hidden = false
    document.querySelector('#lobby').hidden = true
  })
  for (const [name, state] of Object.entries({ station, care, gate, vehicle, south })) {
    const result = await page.evaluate(
      async ({ name, state }) => {
        const { applyFrame } = await import('/src/online.mjs')
        const { readField } = await import('/src/field-report.mjs')
        const { drawMap } = await import('/src/map.mjs')
        const { game, engine } = window
        const { yaw, pitch } = state.player
        applyFrame(game, state)
        Object.assign(game.player, { yaw, pitch })
        if (name === 'station') {
          engine.start(game, false)
          engine.pause()
        }
        engine.scale = 1
        engine.render()
        engine.renderer.getContext().finish()
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = 720
        drawMap(canvas.getContext('2d'), game, 'coop')
        return { status: readField(game, engine.settings).status, map: canvas.toDataURL('image/jpeg', 0.95) }
      },
      { name, state },
    )
    if (process.env.SHOT_DIR) {
      await writeFile(
        join(process.env.SHOT_DIR, 'secours-' + name + '-plan.jpg'),
        Buffer.from(result.map.split(',')[1], 'base64'),
      )
      await page.screenshot({
        path: join(process.env.SHOT_DIR, 'secours-' + name + '.jpg'),
        quality: 93,
        timeout: 120000,
      })
    }
    console.log(name, result.status)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  await vite.close()
}
