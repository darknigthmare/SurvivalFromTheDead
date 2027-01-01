// Images déterministes de deux situations du port avec le vrai moteur WebGL.
// Le transport et la charge disposent d’essais séparés.
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { createTeam, dispatchFerry, teamStep, snapshot } from '../src/team.mjs'
import { finishFerry } from '../src/team-ferry.mjs'

const g = createTeam(Array(8).fill('rifle'), 505, 'cargo', true)
dispatchFerry(g)
g.squad[0].z = g.squad[1].z = -5
teamStep(g, [{ jump: true }, { jump: true }])
for (let i = 0; i < 370; i++) teamStep(g)
g.actors = []
g.nextPack = 1e5
g.horde = 0
Object.assign(g.squad[0], { x: -6.45, z: -78, yaw: 0, pitch: -0.08 })
Object.assign(g.squad[1], { x: 6.45, z: -78, yaw: 0 })
const use = { use: true }
teamStep(g, [use])
teamStep(g, [{}, use])
assert.equal(g.duel.pact.state, 'live')
const dock = JSON.parse(JSON.stringify(snapshot(g, 0)))
for (const p of g.squad) Object.assign(p, { x: p.slot - 3.5, z: -75 })
teamStep(g, [use, use, use, use])
finishFerry(g, 16)
assert.equal(g.duel.departed.length, 3)
const vessel = JSON.parse(JSON.stringify(snapshot(g, 0)))
const errors = []
let browser
const vite = await createServer({ configFile: false, server: { host: '127.0.0.1', port: 3182, hmr: false } })
try {
  await vite.listen()
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto('http://127.0.0.1:' + vite.httpServer.address().port)
  const shot = async (label) => {
    if (process.env.SHOT_DIR)
      await page.screenshot({ path: join(process.env.SHOT_DIR, label + '.jpg'), quality: 93, timeout: 60000 })
    const output = await page.evaluate(() => window.captions)
    assert.ok(output.some((t) => t.includes(label === 'pacte' ? 'Trêve' : 'À BORD')))
  }
  await page.evaluate(async (state) => {
    const { GameClient } = await import('/src/client.mjs')
    const { profile } = await import('/src/profile.mjs')
    const { Sound } = await import('/src/sound.mjs')
    const { applyFrame } = await import('/src/online.mjs')
    const { preparePort } = await import('/src/port-media.mjs')
    const { prepareWreck } = await import('/src/crash-art.mjs')
    const { prepareFleet } = await import('/src/fleet-art.mjs')
    const { preparePost } = await import('/src/outpost-art.mjs')
    await Promise.all([preparePort(), prepareWreck(), prepareFleet(), preparePost()])
    const settings = profile().settings
    settings.quality = 'auto'
    const engine = (window.engine = new GameClient(
      settings,
      new Sound(settings),
      () => {},
      () => {},
    ))
    const game = (window.game = { net: { sample() {} } })
    window.captions = []
    const original = CanvasRenderingContext2D.prototype.fillText
    CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
      window.captions.push(String(text))
      return original.call(this, text, ...args)
    }
    document.querySelector('#mission').hidden = false
    document.querySelector('#lobby').hidden = true
    applyFrame(game, state)
    engine.controls.lock = () => {}
    engine.start(game, false)
    engine.pause()
    await document.fonts.ready
    await new Promise((resolve) => setTimeout(resolve, 300))
    engine.scale = 1
    engine.render()
    engine.renderer.getContext().finish()
  }, dock)
  await shot('pacte')
  await page.evaluate(async (state) => {
    const { applyFrame } = await import('/src/online.mjs')
    const { playDeparture } = await import('/src/ferry-departure.mjs')
    applyFrame(window.game, state)
    window.captions = []
    window.cancelDeparture = playDeparture(window.game, () => {})
    window.game.ferryFilm.elapsed = 1.6
    window.engine.render()
    window.engine.renderer.getContext().finish()
  }, vessel)
  await shot('vedette')
  assert.deepEqual(errors, [])
  console.log('OK · Deux signatures, bornes VHF et manifeste de trois places')
} finally {
  await browser?.close()
  await vite.close()
}
