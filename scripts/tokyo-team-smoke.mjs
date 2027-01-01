// Contrôle WebGL de trames autoritaires successives. Le trajet aux commandes
// et la reconnexion réelle sont couverts par tests/tokyo-team.test.mjs.
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { join } from 'node:path'
import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { createTeam, teamStep, snapshot } from '../src/team.mjs'
import { provision, newBase } from '../src/outpost.mjs'
import { destination, trainPosts } from '../src/tokyo-journey.mjs'
import { panels } from '../src/tokyo.mjs'
const g = createTeam(['rifle', 'smg', 'rifle'], 42, 'cargo', false, 'tokyo')
provision(g, newBase(), [])
const frame = () => JSON.parse(JSON.stringify(snapshot(g, 0)))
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
for (const name of 'IFBA') {
  at(0, panels[name])
  tick(1, [use])
  tick(Math.ceil(panels[name].duration * 60) + 120)
}
tick(660)
at(0, panels.X, -0.8, 3.8)
at(1, panels.X, 0.9, 0.6)
at(2, panels.A)
tick(1, [use])
const station = frame()
assert.match(station.tokyo.assembly, /2\/3/)
at(2, panels.X, -1.7)
tick(340)
at(0, trainPosts.D)
tick(1, [use])
at(0, trainPosts.R, -0.14, 0.42)
at(1, trainPosts.S)
at(2, trainPosts.R, -0.9, -0.5)
tick(1, [use, use])
tick(20)
const ballot = frame()
assert.deepEqual(ballot.tokyo.journey.votes, ['R', 'S', null])
tick(1, [{}, {}, use])
tick(2400)
for (const p of g.squad) at(p.slot, destination('R'), p.slot - 1)
tick(1, [use])
tick(75)
at(1, { x: 0.9, z: 485 })
at(2, { x: -1.6, z: 484 })
const ward = frame()
assert.equal(ward.tokyo.ward.route, 'R')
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
  await page.goto('http://127.0.0.1:' + vite.httpServer.address().port)
  await page.evaluate(async () => {
    const { GameClient } = await import('/src/client.mjs')
    const { profile } = await import('/src/profile.mjs')
    const { Sound } = await import('/src/sound.mjs')
    const assets = [
      ['port-media', 'preparePort'],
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
  for (const [name, state] of Object.entries({ station, ballot, ward })) {
    const result = await page.evaluate(
      async ({ name, state }) => {
        const { applyFrame } = await import('/src/online.mjs')
        const { readField } = await import('/src/field-report.mjs')
        const { drawMap } = await import('/src/map.mjs')
        const { game, engine } = window
        applyFrame(game, state)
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
        join(process.env.SHOT_DIR, 'tokyo-' + name + '-plan.jpg'),
        Buffer.from(result.map.split(',')[1], 'base64'),
      )
      await page.screenshot({
        path: join(process.env.SHOT_DIR, 'tokyo-' + name + '.jpg'),
        quality: 93,
        timeout: 60000,
      })
    }
    if (name === 'station') assert.match(result.status, /2\/3/)
    if (name === 'ballot') assert.match(result.status, /Attente J3/)
    console.log(name, result.status)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  await vite.close()
}
