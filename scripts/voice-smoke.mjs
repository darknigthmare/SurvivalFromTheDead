import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { attachSquads } from './squad-server.mjs'
import { newBase } from '../src/outpost.mjs'
const server = await createServer({ configFile: false, server: { host: '127.0.0.1', port: 0, hmr: false } })
const host = { code: 'VOICE1', key: 'test', size: 2, files: { base: newBase, checkpoint() {}, settle() {} } }
const lobby = attachSquads(server.httpServer, null, host)
let browser
try {
  await server.listen()
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: [
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
      '--autoplay-policy=no-user-gesture-required',
    ],
  })
  const errors = []
  const pages = await Promise.all(
    [0, 1].map(async () => {
      const page = await browser.newPage()
      page.on('pageerror', (err) => errors.push(err.message))
      await page.goto('http://127.0.0.1:' + server.httpServer.address().port)
      await page.evaluate(async () => {
        const { joinSquad } = await import('/src/online.mjs')
        const { Sound } = await import('/src/sound.mjs')
        const { profile } = await import('/src/profile.mjs')
        const sound = new Sound(profile().settings)
        sound.unlock()
        const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
        window.microphones = []
        navigator.mediaDevices.getUserMedia = async (o) => {
          const stream = await original(o)
          window.microphones.push(...stream.getTracks())
          return stream
        }
        window.squad = joinSquad(
          { code: 'VOICE1', key: 'test', size: 2, weapon: 'rifle', voice: true, visit: true },
          () => {},
          (g) => (window.g = g),
          () => {
            throw Error('Fermeture de la voix')
          },
          () => {},
          sound,
        )
      })
      return page
    }),
  )
  const [a, b] = pages
  for (const p of pages) {
    await p.waitForFunction(() => window.g?.phase === 'refuge')
    assert.equal(await p.evaluate(() => window.microphones.length), 0)
  }
  for (const [key, radio] of [
    ['y', false],
    ['u', true],
  ]) {
    await b.evaluate(() => (window.g.rx = null))
    await a.keyboard.down(key)
    await b.waitForFunction((r) => window.g.rx?.text?.includes('Radio') === r, radio, { timeout: 8500 })
    await a.keyboard.up(key)
    assert.ok(
      await a.evaluate(
        () => window.microphones.length && window.microphones.every((t) => t.readyState === 'ended'),
      ),
    )
    console.log(
      'OK · micro synthétique vers second navigateur · ' + (await b.evaluate(() => window.g.rx.text)),
    )
    await a.waitForTimeout(400)
  }
  assert.deepEqual(errors, [])
  for (const p of pages) await p.evaluate(() => window.squad.close())
} finally {
  await browser?.close()
  lobby.close()
  await server.close()
}
