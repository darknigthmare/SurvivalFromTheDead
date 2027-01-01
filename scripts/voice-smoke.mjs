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
    [0, 1].map(async (i) => {
      const page = await browser.newPage()
      page.on('pageerror', (err) => errors.push(err.message))
      if (i) await page.setViewportSize({ width: 360, height: 720 })
      await page.goto(
        'http://127.0.0.1:' + server.httpServer.address().port + '/?salon=ABCDEF2#cle=' + 'b'.repeat(48),
      )
      await page.waitForSelector('#teamVoice', { timeout: 10000 })
      assert.equal(await page.isVisible('#voiceModeRow'), false)
      await page.check('#teamVoice')
      assert.equal(await page.inputValue('#teamVoiceMode'), 'listen')
      if (!i) await page.selectOption('#teamVoiceMode', 'talk')
      await page.evaluate(async () => {
        const listenOnly = document.querySelector('#teamVoiceMode').value === 'listen'
        document.querySelector('dialog[open]').close()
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
          { code: 'VOICE1', key: 'test', size: 2, weapon: 'rifle', voice: true, listenOnly, visit: true },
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
  const actor = await a.evaluate(() => window.g.player.slot + 1)
  const receiver = [...lobby.rooms][0].seats.find((s) => s.listenOnly)
  assert.ok(receiver)
  await b.keyboard.down('u')
  await b.waitForTimeout(100)
  assert.equal(await b.evaluate(() => window.microphones.length), 0)
  await b.keyboard.up('u')
  await b.evaluate(() => {
    const node = document.createElement('section')
    node.id = 'voiceMembers'
    const modal = document.querySelector('dialog')
    modal.replaceChildren(node)
    modal.showModal()
    window.squad.voiceControls(node)
  })
  assert.ok(
    await b.evaluate(() => {
      const panel = document.querySelector('dialog')
      return panel.scrollWidth <= panel.clientWidth + 1
    }),
  )
  const toggle = b.getByRole('button', { name: 'Couper · J' + actor + ' · Radio', exact: true })
  await toggle.focus({ timeout: 2000 })
  await b.keyboard.press('Enter')
  assert.equal(await toggle.getAttribute('aria-pressed'), 'true')
  await b.evaluate(() => (window.g.rx = null))
  await a.keyboard.down('u')
  await a.waitForFunction(() => window.g.tx?.includes('RADIO'), undefined, { timeout: 3000 })
  await b.waitForTimeout(450)
  assert.equal(receiver.voiceRules[actor], 2)
  assert.equal(await b.evaluate(() => window.g.rx), null)
  await a.keyboard.up('u')
  await a.keyboard.down('y')
  await b.waitForFunction(() => window.g.rx?.radio === 0, undefined, { timeout: 3000 })
  await a.keyboard.up('y')
  const old = receiver.peer
  old.terminate()
  for (let n = 0; n < 40 && (!receiver.peer || receiver.peer === old); n++) await b.waitForTimeout(100)
  assert.ok(receiver.peer && receiver.peer !== old)
  await b.evaluate(() => window.squad.voiceControls(document.querySelector('#voiceMembers')))
  assert.equal(await toggle.getAttribute('aria-pressed'), 'true')
  await toggle.focus()
  await b.keyboard.press('Space')
  assert.equal(await toggle.getAttribute('aria-pressed'), 'false')
  await a.keyboard.down('u')
  await b.waitForFunction(() => window.g.rx?.radio === 1, undefined, { timeout: 3000 })
  await a.keyboard.up('u')
  assert.equal(receiver.voiceRules[actor], 0)
  console.log(
    'OK · écoute seule, radio de J' +
      actor +
      ' coupée au clavier, proximité conservée, reconnexion et réactivation',
  )
  await b.evaluate(async () => {
    const { voiceControls } = await import('/src/voice-controls.mjs')
    const game = { mates: Array.from({ length: 49 }, (_, i) => ({ slot: 2 * i + 3 })), rx: { slot: 87 } }
    const controls = voiceControls(game, true, () => {})
    controls.restore('grand-salon')
    controls.render(document.querySelector('#voiceMembers'))
  })
  assert.equal(await b.inputValue('#voiceMembers select'), '88')
  assert.equal(await b.locator('#voiceMembers button:visible').count(), 6)
  await b.selectOption('#voiceMembers select', '100', { timeout: 5000 })
  await b.getByRole('button', { name: 'Couper · J100 · Les deux' }).click({ timeout: 3000 })
  assert.equal(
    await b.getByRole('button', { name: 'Couper · J100 · Radio' }).getAttribute('aria-pressed'),
    'true',
  )
  assert.equal(
    await b.evaluate(async () => {
      const { voiceControls } = await import('/src/voice-controls.mjs')
      const fresh = voiceControls({}, true, () => {})
      fresh.restore('grand-salon')
      if (!fresh.silenced(99, true) || !fresh.silenced(99, false)) return false
      fresh.restore('autre-partie')
      return !fresh.silenced(99, true) && !fresh.silenced(99, false)
    }),
    true,
  )
  console.log('OK · sélection mobile J100, filtre des deux canaux et isolation des parties')
  assert.deepEqual(errors, [])
  for (const p of pages) await p.evaluate(() => window.squad.close())
} finally {
  await browser?.close()
  lobby.close()
  await server.close()
}
