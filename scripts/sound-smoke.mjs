import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import assert from 'node:assert/strict'

// Utiliser le véritable graphe audio avec une destination reproductible hors ligne.
const server = await createServer({ configFile: false, server: { host: '127.0.0.1', port: 0, hmr: false } })
let browser
try {
  await server.listen()
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium' })
  const page = await browser.newPage()
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port)
  const result = await page.evaluate(async () => {
    const { Sound } = await import('/src/sound.mjs')
    const { profile } = await import('/src/profile.mjs')
    const { createGame } = await import('/src/simulation.mjs')
    const g = createGame()
    Object.assign(g.player, { x: 7, z: 1 })
    g.phase = 'ground'
    const hz = 44100
    globalThis.AudioContext = class extends OfflineAudioContext {
      constructor() {
        super(2, hz * 2, hz)
      }
      async resume() {}
    }
    async function render(x, muted = false, weapon, code) {
      let seed = 217
      Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
      const sound = new Sound({ ...profile().settings, muted })
      sound.unlock()
      if (weapon) {
        g.weapon = weapon
        g.player.mods = { [weapon]: code }
        sound.fx('shot', {}, g)
      } else sound.fx('enemyShot', { x, z: 1 }, g)
      const out = await sound.ctx.startRendering()
      function power(c, t = 0) {
        return out
          .getChannelData(c)
          .subarray(Math.round(t * hz))
          .reduce((acc, v) => acc + v * v, 0)
      }
      return { left: power(0), right: power(1), tail: power(1, 0.7) }
    }
    const blocked = await render(10)
    g.destructibles.find((c) => c.x === 9 && c.z === 1).hp = 0
    ++g.coverVersion
    return {
      blocked,
      clear: await render(10),
      left: await render(4),
      muted: await render(4, true),
      rifle: await render(7, false, 'narval'),
      suppressed: await render(7, false, 'narval', '01000'),
      pistol: await render(7, false, 'silex'),
    }
  })
  const { blocked, clear, left, muted } = result
  assert.ok(clear.right > clear.left && left.left > left.right, 'Latéralisation gauche / droite')
  assert.ok(clear.right > blocked.right && blocked.right > 0, 'Occlusion par vitre intacte')
  assert.ok(clear.tail > 0, 'Réverbération')
  assert.equal(muted.left + muted.right, 0)
  const { rifle, suppressed, pistol } = result
  assert.ok(suppressed.left > 0 && suppressed.left < rifle.left, 'Silencieux sur fusil à verrou')
  assert.ok(pistol.left > 0 && pistol.tail < rifle.tail, 'Résonance du pistolet plus brève')
  console.log('OK · audio Web 3D, vitre, réverbération, silence, verrou et pistolet', result)
} finally {
  await browser?.close()
  await server.close()
}
