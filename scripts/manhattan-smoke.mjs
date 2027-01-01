// Deux entrées de secours issues du journal du poste. La vue est rendue
// depuis les instantanés de la simulation, sans transport réseau.
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { join } from 'node:path'
import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { createTeam, teamStep, snapshot } from '../src/team.mjs'
import { provision, newBase } from '../src/outpost.mjs'
import { wound } from '../src/sim-damage.mjs'
import { breach } from '../src/manhattan-layout.mjs'

const g = createTeam(['rifle', 'smg', 'rifle', 'rifle'], 153, 'cargo', false, 'nyc')
provision(g, { ...newBase(), runs: 1, nyc: [{ run: 1, exit: 'X', crew: 2, A: 1, B: 2 }] }, [])
const tick = (n) => {
  for (let i = 0; i < n; ++i) {
    g.actors = []
    teamStep(g)
  }
}
g.player.z = -6
teamStep(g, [{ jump: true }])
tick(390)
const frame = () => JSON.parse(JSON.stringify(snapshot(g, 0)))
const street = frame()
function enter(code, room, door) {
  const pos = g.earth.posts.find((v) => v.code === code)
  for (const p of g.squad) Object.assign(p, { x: pos.x, z: pos.z })
  teamStep(g, [{ use: true }])
  tick(85)
  assert.equal(g.manhattan.room, room)
  const { x, z } = breach(room, door)
  const s = Math.sign(x)
  for (const [i, p] of g.squad.entries()) {
    const [dx, dz] = [
      [2.78, 7.08],
      [1.94, 1.76],
      [-2.14, 3.8],
      [0.2, -2.14],
    ][i]
    Object.assign(p, {
      x: x + dx * s,
      z: z + dz,
      yaw: i ? (i === 2 ? -0.26 : 0.03) : s * 0.37,
      pitch: i ? 0 : -0.07,
      prompt: null,
    })
  }
  g.prompt = null
  return frame()
}
const clinic = enter('3', 'clinic', 1)
const p = g.squad[0]
p.armor = 0
for (const side of [1, -1])
  wound(g, { kind: 'rival', x: p.x + side * 2, z: p.z }, p, 15, false, {
    x: p.x + side * 0.37,
    z: p.z,
    y: 1.04,
  })
teamStep(g, [{ heal: true }])
tick(66)
const bandage = frame()
assert.equal(bandage.player.treatment.side, -1)
// Interrompre son propre pansement puis traiter le partenaire face à soi.
teamStep(g, [{ heal: true }])
const q = g.squad[1]
Object.assign(p, { x: 0, z: 10.8, yaw: 0, pitch: -0.28 })
Object.assign(q, { x: 0, z: 9.33, yaw: Math.PI, pitch: -0.2, armor: 0 })
for (const side of [-1, 1])
  wound(g, { kind: 'rival', x: q.x + side * 2, z: q.z }, q, 15, false, {
    x: q.x + side * 0.37,
    z: q.z,
    y: 1.04,
  })
teamStep(g, [{ aid: true }])
tick(66)
const assistant = frame()
assert.equal(assistant.player.assist.patient, 1)
assert.ok(assistant.player.assist.alternate)
assert.equal(assistant.mates[0].assist.progress, assistant.player.assist.progress)
for (const person of g.squad) Object.assign(person, { x: 0, z: 14.6 })
teamStep(g, [{ use: true }])
tick(85)
const tower = enter('4', 'tower', 2)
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
  const map = await page.evaluate(async (state) => {
    const { GameClient } = await import('/src/client.mjs')
    const { profile } = await import('/src/profile.mjs')
    const { Sound } = await import('/src/sound.mjs')
    const { applyFrame } = await import('/src/online.mjs')
    const { drawMap } = await import('/src/map.mjs')
    const { preparePort } = await import('/src/port-media.mjs')
    const { prepareWreck } = await import('/src/crash-art.mjs')
    const { prepareFleet } = await import('/src/fleet-art.mjs')
    const { preparePost } = await import('/src/outpost-art.mjs')
    await Promise.all([preparePort(), prepareWreck(), prepareFleet(), preparePost(), document.fonts.ready])
    const settings = profile().settings
    settings.quality = 'auto'
    window.engine = new GameClient(
      settings,
      new Sound(settings),
      () => {},
      () => {},
    )
    window.game = { net: { sample() {} } }
    document.querySelector('#mission').hidden = false
    document.querySelector('#lobby').hidden = true
    applyFrame(window.game, state)
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 720
    drawMap(canvas.getContext('2d'), window.game, 'coop')
    return canvas.toDataURL('image/jpeg', 0.95)
  }, street)
  if (process.env.SHOT_DIR)
    await writeFile(join(process.env.SHOT_DIR, 'journal.jpg'), Buffer.from(map.split(',')[1], 'base64'))
  for (const [label, state] of [
    ['dispensaire', clinic],
    ['soin', bandage],
    ['partenaire', assistant],
    ['immeuble', tower],
  ]) {
    const traces = await page.evaluate(
      async ({ label, state }) => {
        const { applyFrame } = await import('/src/online.mjs')
        const { readField } = await import('/src/field-report.mjs')
        const { game, engine } = window
        const tags = []
        const original = CanvasRenderingContext2D.prototype.fillText
        CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
          tags.push(String(text))
          return original.call(this, text, ...args)
        }
        applyFrame(game, state)
        if (label === 'partenaire') Object.assign(game.player, { yaw: 0, pitch: -0.28 })
        if (label === 'dispensaire') {
          engine.controls.lock = () => {}
          engine.start(game, false)
          engine.pause()
        }
        engine.scale = 1
        engine.render()
        engine.renderer.getContext().finish()
        CanvasRenderingContext2D.prototype.fillText = original
        const f = readField(game, engine.settings)
        return {
          tags,
          action: f.action,
          health: f.alert,
          mobile: readField(game, engine.settings, 'auto', true).action,
        }
      },
      { label, state },
    )
    if (process.env.SHOT_DIR)
      await page.screenshot({ path: join(process.env.SHOT_DIR, label + '.jpg'), quality: 93, timeout: 60000 })
    if (label === 'soin') {
      assert.match(traces.action, /Bras droit/)
      assert.match(traces.health, /Bras gauche/)
    } else if (label === 'partenaire') {
      assert.match(traces.action, /\[N\] Arrêter/)
      assert.match(traces.action, /\[R\] Bras/)
      assert.match(traces.mobile, /AIDE · Arrêter/)
      assert.match(traces.health, /J2.*Bras.*46 %/)
    } else assert.ok(traces.tags.some((t) => t.includes('PASSAGE')))
  }
  assert.deepEqual(errors, [])
  console.log('OK · journal tactique, passages de secours 3 et 4, choix du bras et compression en équipe')
} finally {
  await browser?.close()
  await vite.close()
}
