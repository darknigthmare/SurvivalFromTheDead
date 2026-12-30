import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'

// Deux profils de navigateur et le serveur de production, sur un port éphémère.
const server = spawn(process.execPath, ['scripts/serve.mjs', '--listen', '--no-browser'], {
  cwd: process.env.COOP_PACKAGE || process.cwd(),
  env: { ...process.env, PORT: '0', HOST: '127.0.0.1' },
  stdio: ['ignore', 'pipe', 'inherit'],
})
let browser
try {
  const [line] = await Promise.race([
    once(server.stdout, 'data'),
    once(server, 'exit').then(() => {
      throw Error('Serveur arrêté')
    }),
  ])
  const match = String(line).match(/port (\d+) (\?salon=([0-9A-F]{6})2)/)
  assert.ok(match, 'Le serveur doit indiquer une invitation valide')
  const [, port, invite, code] = match
  const errors = []
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--enable-unsafe-swiftshader'],
  })
  async function connect(slot) {
    const page = await browser.newPage({ viewport: { width: 920, height: 532 } })
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text().slice(0, 200))
    })
    const states = []
    page.on('websocket', (socket) =>
      socket.on('framereceived', ({ payload }) => {
        const m = JSON.parse(payload)
        if (m.type === 'frame')
          states.push({
            id: m.state.player.slot,
            time: m.state.time,
            mates: m.state.mates.length,
            phase: m.state.phase,
          })
      }),
    )
    await page.addInitScript(() => {
      const original = CanvasRenderingContext2D.prototype.fillText
      window.seen = []
      CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
        if (this.canvas.id === 'hud' && /VOL CONTAMINÉ|Rejoignez une balise|PV/.test(text))
          window.seen.push(text)
        return original.call(this, text, ...args)
      }
    })
    await page.goto('http://127.0.0.1:' + port + (slot ? '/' + invite : '/'))
    const click = (id) =>
      page
        .locator('[data-action="' + id + '"]:visible')
        .first()
        .click()
    if (slot) {
      assert.equal(await page.inputValue('#teamCode'), code)
      assert.equal(await page.inputValue('#teamSize'), '2')
    } else {
      await click('modes')
      await click('mode-coop')
      await click('deploy')
      await page.fill('#teamCode', code)
    }
    await click('join')
    if (!slot)
      await page.waitForFunction(
        () => document.querySelector('#teamStatus')?.textContent.includes('1 / 2'),
        null,
        { timeout: 60000 },
      )
    if (!slot) assert.match(await page.textContent('#teamProfile'), /Compte [A-F0-9]{8}/)
    return { page, states }
  }
  const players = [await connect(0), await connect(1)]
  await Promise.all(
    players.map(async ({ page, states }, slot) => {
      await page.waitForFunction(() => window.seen.includes('VOL CONTAMINÉ'), null, { timeout: 60000 })
      assert.equal(states[0].id, slot)
      assert.equal(states[0].mates, 1)
    }),
  )
  console.log('OK · salon privé et deux vues de la soute')
  const { page } = players[0]
  await page.keyboard.down('w')
  await page.keyboard.down('Shift')
  await page.waitForTimeout(2400)
  await page.keyboard.press('Space')
  await page.keyboard.up('Shift')
  await page.keyboard.up('w')
  await Promise.all(
    players.map(async ({ page, states }, i) => {
      await page.waitForFunction(() => window.seen.includes('Rejoignez une balise'), null, { timeout: 55000 })
      assert.ok(states.some((s) => s.phase === 'ground'))
      assert.ok(await page.evaluate(() => window.seen.some((s) => s.includes('PV'))))
      if (process.env.SHOT_DIR)
        await page.screenshot({ path: process.env.SHOT_DIR + '/duo-' + i + '.jpg', quality: 92 })
    }),
  )
  assert.equal(players[0].states[0].time, players[1].states[0].time)
  assert.deepEqual(errors, [])
  console.log('OK · escouade synchronisée sur le port, HUD de chaque équipier')
} finally {
  await browser?.close()
  server.kill()
}
