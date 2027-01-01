// Contrôle WebGL de trames autoritaires successives. Le trajet aux commandes
// et la reconnexion réelle sont couverts par tests/crossing-team.test.mjs.
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { join } from 'node:path'
import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { createTeam, teamStep, snapshot } from '../src/team.mjs'
import { provision, newBase } from '../src/outpost.mjs'

import { pilot, crewOrder, berths } from '../src/crossing.mjs'
import { hospitalTransfer } from '../src/channels.mjs'
import { spawn } from '../src/sim-actors.mjs'
const medic = process.argv.includes('--medic')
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

for (const p of g.squad) at(p.slot, pilot, p.slot * 0.66)
if (medic) {
  g.flightReport = { ...g.flightReport, transfer: { id: 164, litter: 2 } }
  hospitalTransfer(g)
  Object.assign(g.sos.ally, pilot)
  at(1, pilot, 0, 2.3)
  tick(1, [{ carry: true }, { carry: true }])
  assert.equal(g.sos.ally.carryPose, 'stretcher')
}
tick(1, [use, use, use, {}])
const station = frame()
assert.deepEqual(station.muster, [0, 1, 2])
tick(1, [{}, {}, {}, use])
tick(320, [{ forward: 1 }])
const aller = frame()
tick(185)
assert.equal(g.crossing.engine, 'failed')
tick(1, [{}, use])
tick(53)
const moteur = frame(1)
tick(207)
Object.assign(g.crossing, { z: -130, x: 2, yaw: Math.PI, stage: 'in', speed: 8 })
for (let i = 0; i < 9; i++) spawn(g, 'walker', { x: 5 + i, z: -66 - i })
teamStep(g, [{ forward: 1 }, {}, use])
for (let i = 0; i < 57; i++) teamStep(g, [{ forward: 1 }])
const vigie = frame(2)
assert.equal(vigie.crossing.flare.slot, 2)
const retour = frame()
const frames = { station, aller, moteur, vigie, retour }
if (medic) {
  assert.equal(g.crossing.patient.id, 164)
  Object.assign(g.crossing, { x: berths[0].x, z: berths[0].z, speed: 0, turn: 0 })
  tick(1, [use])
  assert.equal(g.crossing, null)
  assert.equal(g.sos.ally.carryPose, 'stretcher')
  g.time = g.mission.landing.time + 1.45
  frames.passerelle = frame()
  g.time += 2.5
  frames.quai = frame(2)
  frames.quai.player.yaw = Math.PI / 2
  frames.quai.player.pitch = -0.5
}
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
  for (const [name, state] of Object.entries(frames)) {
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
        if (game.sos?.transfer) {
          const a = game.sos.ally
          const model = engine.models.get(a)
          let cots = 0
          engine.scene.traverseVisible((m) => {
            if (m.name === 'brancard') ++cots
          })
          if (a.aboard && model?.visible) throw Error(name + ' · patient à terre et à bord')
          if (name === 'passerelle' || name === 'quai') {
            if (!model?.visible || !model.getObjectByName('brancard')?.visible)
              throw Error(name + ' · patient ou civière absent')
          }
          if (name !== 'station' && cots !== 1) throw Error(name + ' · ' + cots + ' civières visibles')
        }
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = 720
        drawMap(canvas.getContext('2d'), game, 'coop')
        return { status: readField(game, engine.settings).status, map: canvas.toDataURL('image/jpeg', 0.95) }
      },
      { name, state },
    )
    if (process.env.SHOT_DIR) {
      await writeFile(
        join(process.env.SHOT_DIR, 'vedette-' + name + '-plan.jpg'),
        Buffer.from(result.map.split(',')[1], 'base64'),
      )
      await page.screenshot({
        path: join(process.env.SHOT_DIR, 'vedette-' + name + '.jpg'),
        quality: 93,
        timeout: 60000,
      })
    }
    if (state.crossing)
      assert.ok(result.status.includes(crewOrder(state.crossing, state.player.slot)), result.status)

    console.log(name, result.status)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  await vite.close()
}
