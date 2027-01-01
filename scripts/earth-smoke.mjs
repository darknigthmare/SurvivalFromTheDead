// Run against either Vite or the packaged web build using a new browser profile.
import { chromium } from 'playwright-core'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { createGame, deploy, land, step } from '../src/simulation.mjs'
import { saveTrail } from '../src/earth-save.mjs'
import { navigator } from '../src/sim-space.mjs'
import { stops } from '../src/earth-trail.mjs'

const url = process.argv[2] || 'http://127.0.0.1:3000/'
const g = createGame({ mode: 'earth', sector: 'utrecht', seed: 25 })
deploy(g)
land(g)
step(g, { use: true }, 1 / 60)
const nav = navigator(g)
for (let i = 0; i < 60 * 10; i++) {
  const p = g.player,
    q = nav(p, stops[1], g.time)
  p.yaw = Math.atan2(p.x - q.x, p.z - q.z)
  step(g, { forward: 1, sprint: true }, 1 / 60)
}
const data = {}
assert.ok(
  saveTrail(g, {
    getItem: (id) => data[id],
    setItem: (k, v) => {
      data[k] = v
    },
  }),
)
const [key] = Object.keys(data)
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1080, height: 710 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.addInitScript((data) => {
    for (const [k, v] of Object.entries(data)) if (!localStorage.getItem(k)) localStorage.setItem(k, v)
    const proto = CanvasRenderingContext2D.prototype,
      draw = proto.fillText
    proto.fillText = function (text, ...args) {
      if (this.canvas.id === 'hud' && /^T1\s+·/.test(text)) window.earthHud = text
      draw.call(this, text, ...args)
    }
  }, data)
  const shot = async (label) => {
    if (process.env.SHOT_DIR)
      await page.screenshot({ path: join(process.env.SHOT_DIR, label + '.jpg'), quality: 92 })
  }
  await page.goto(url)
  const select = async () => {
    await page.click('#select-mode')
    await page.click('[data-action="mode-earth"]')
    await page.click('[data-geo="utrecht"]')
    const button = page.locator('[data-action="resumetrail"]')
    await button.waitFor()
    assert.match(await button.textContent(), /Reprendre Utrecht/)
  }
  await select()
  for (const [width, height] of [
    [390, 830],
    [834, 390],
    [1080, 710],
  ]) {
    await page.setViewportSize({ width, height })
    const after = await page.locator('dialog[open]').evaluate((o) => o.scrollWidth - o.clientWidth)
    assert.ok(after <= 1, 'Débordement sur ' + width)
    await shot('utrecht-atlas-' + width)
  }
  await page.click('[data-action="resumetrail"]')
  await page.waitForFunction(() => window.earthHud, undefined, { timeout: 75000 })
  await shot('utrecht-resume')
  await page.keyboard.press('p')
  await page.waitForFunction((k) => JSON.parse(localStorage.getItem(k))?.revision > 1, key, {
    timeout: 45000,
  })
  const checkpoint = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)
  assert.equal(checkpoint.state.earth.trail.index, 1)
  assert.equal(checkpoint.state.player.x, g.player.x)
  assert.equal(checkpoint.state.player.z, g.player.z)
  await page.reload()
  await select()
  assert.deepEqual(errors, [])
  console.log('OK · Atlas, reprise T1, sauvegarde en pause, rechargement et carte mobile')
} finally {
  await browser.close()
}
