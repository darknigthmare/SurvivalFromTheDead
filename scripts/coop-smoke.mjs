import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'

// Deux profils de navigateur et le serveur de production, sur un port éphémère.
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const visit = process.argv.includes('--hub')
const temp = mkdtempSync(join(tmpdir(), 'massilia-test-'))
const server = spawn(process.execPath, ['scripts/serve.mjs', '--listen', '--no-browser'], {
  cwd: process.env.COOP_PACKAGE || process.cwd(),
  env: {
    ...process.env,
    MASSILIA_LEDGER: '',
    MASSILIA_DATA: temp,
    MASSILIA_RELAY: join(temp, 'test.massilia'),
    PORT: '0',
    HOST: '127.0.0.1',
  },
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
  const match = String(line).match(/port (\d+) (\?salon=([0-9A-F]{6})2#cle=[a-f0-9]{48})/)
  assert.ok(match, 'Le serveur doit indiquer une invitation valide')
  const [, port, invite, code] = match
  const errors = []
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    // Laisser SwiftShader calculer les deux scènes WebGL. Sur un hôte sans
    // GPU, partager aussi le rendu des deux HUD peut bloquer le clavier.
    args: [
      '--enable-unsafe-swiftshader',
      '--disable-gpu-rasterization',
      '--disable-accelerated-2d-canvas',
      '--disable-gpu-compositing',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
    ],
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
            gate: m.state.post?.base.gate,
            time: m.state.time,
            z: m.state.player.z,
            x: m.state.player.x,
            ready: m.state.player.ready,
            locker: m.state.player.locker,
            hp: m.state.player.hp,
            mates: m.state.mates.length,
            phase: m.state.phase,
          })
      }),
    )
    if (visit)
      await page.addInitScript(() => {
        // Pilotage sur les trames de la simulation, indépendant de la cadence WebGL.
        const Base = window.WebSocket
        window.WebSocket = class extends Base {
          constructor(...args) {
            super(...args)
            this.addEventListener('message', (event) => {
              const { state } = JSON.parse(event.data)
              if (!state) return
              this.walking = state.phase === 'refuge'
              if (!this.walking || !window.march) return
              const { x, z, ready } = state.player
              const step = { type: 'input', yaw: 0 }
              if (z > 1.15) step.forward = Math.min(1, (z - 0.6) / 4)
              else if (z < -0.5) step.forward = Math.max(-1, (z - 0.6) / 4)
              else if (x < 6.1) step.right = 1
              else if (!ready && !this.waiting) {
                step.use = true
                this.waiting = true
              }
              super.send(JSON.stringify(step))
            })
          }
          send(s) {
            if (!this.walking || JSON.parse(s).type !== 'input') super.send(s)
          }
        }
      })
    await page.addInitScript(() => {
      const original = CanvasRenderingContext2D.prototype.fillText
      window.seen = []
      CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
        // Le terminal écrit sur sa propre texture, le mode classique sur le HUD.
        if (/REFUGE|VOL CONTAMINÉ|Rejoignez une balise|PV/.test(text)) window.seen.push(text)
        return original.call(this, text, ...args)
      }
    })
    await page.goto('http://127.0.0.1:' + port + '/' + invite)
    const click = (id) =>
      page
        .locator('[data-action="' + id + '"]:visible')
        .first()
        .click()
    assert.equal(await page.inputValue('#teamCode'), code)
    assert.equal(await page.inputValue('#teamSize'), '2')
    await page.waitForSelector('#postVote')
    await page.selectOption('#postVote', 'gate')
    if (visit) {
      await page.check('#teamVisit')
      await page.selectOption('#locker', 'deposit')
    }
    await page.selectOption('#teamJump', 'express')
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
  if (visit) {
    for (const { page, states } of players) {
      await page.waitForFunction(() => window.seen.some((s) => s.startsWith('REFUGE')), null, {
        timeout: 75000,
      })
      assert.ok(states[0].locker)
      if (process.env.SHOT_DIR)
        await page.screenshot({
          path: process.env.SHOT_DIR + '/refuge-' + states[0].id + '.jpg',
          quality: 92,
        })
    }
    console.log('OK · visite du refuge à deux, préparation du casier')
    await Promise.all(players.map(({ page }) => page.evaluate(() => (window.march = true))))
  }
  await Promise.all(
    players.map(async ({ page, states }, slot) => {
      await page.waitForFunction(() => window.seen.includes('VOL CONTAMINÉ'), null, { timeout: 90000 })
      assert.equal(states[0].id, slot)
      assert.equal(states[0].mates, 1)
      assert.equal(states[0].gate, 1)
    }),
  )
  console.log('OK · salon privé et deux vues de la soute')
  const { page, states } = players[0]
  await page.keyboard.down('w')
  await page.keyboard.down('Shift')
  // Attendre la rampe dans la simulation. Une attente fixe est trop courte
  // quand deux vues WebGL partagent un rendu logiciel saturé.
  const limit = Date.now() + 18000
  while (states.at(-1)?.phase === 'plane' && states.at(-1).z > -4.3 && Date.now() < limit) {
    await page.waitForTimeout(70)
  }
  assert.ok(states.at(-1)?.z <= -4.3, JSON.stringify({ last: states.at(-1), errors }))
  await page.keyboard.press('Space')
  await page.keyboard.up('Shift')
  await page.keyboard.up('w')
  await Promise.all(
    players.map(async ({ page, states }, i) => {
      try {
        await page.waitForFunction(() => window.seen.includes('Rejoignez une balise'), null, {
          timeout: 110000,
        })
      } catch (error) {
        console.error('État du client', i, states.at(-1), errors)
        throw error
      }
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
  if (server.exitCode === null && !server.signalCode) {
    const ended = once(server, 'exit')
    server.kill()
    await ended
  }
  rmSync(temp, { recursive: true, force: true })
}
