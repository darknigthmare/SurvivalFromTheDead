import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomBytes } from 'node:crypto'
import assert from 'node:assert/strict'
import { accountsAt } from './accounts.mjs'

const dir = mkdtempSync(join(tmpdir(), 'marche-test-'))
const server = spawn(process.execPath, ['scripts/serve.mjs', '--listen', '--no-browser'], {
  cwd: process.env.COOP_PACKAGE || process.cwd(),
  env: {
    ...process.env,
    MASSILIA_LEDGER: '',
    MASSILIA_DATA: dir,
    MASSILIA_RELAY: join(dir, 'test.massilia'),
    HOST: '127.0.0.1',
    PORT: '0',
  },
  stdio: ['ignore', 'pipe', 'inherit'],
})
let browser
try {
  const [chunk] = await once(server.stdout, 'data')
  const [, port, link] = String(chunk).match(/port (\d+) (\?salon=[0-9A-F]{6}2#cle=[a-f0-9]{48})/)
  const accounts = accountsAt(dir)
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--enable-unsafe-swiftshader'],
  })
  const errors = []
  async function connect(items, width) {
    const page = await browser.newPage({ viewport: { width, height: 800 } })
    page.on('pageerror', (err) => errors.push(err.message))
    const token = randomBytes(32).toString('hex')
    const summary = accounts
      .open(token)
      .settle(
        'essai',
        { outcome: 'extracted' },
        { locker: true, infectedKills: 12, loot: 200, raid: { bag: { items } } },
      )
    await page.addInitScript(
      (token) => localStorage.setItem('sftd.escouade.ws://' + location.host + '/escouade', token),
      token,
    )
    await page.goto('http://127.0.0.1:' + port + '/' + link)
    await page.selectOption('#teamFormat', 'duel')
    assert.ok(await page.isHidden('#voteFlight'))
    await page.selectOption('#teamFormat', 'coop')
    await page.click('[data-action=market]')
    await page.locator('#market .post-summary').filter({ hasText: summary.id }).waitFor()
    return { page, summary }
  }
  const { page: a, summary } = await connect({ parts: 5, water: 1 }, 1100)
  await a.selectOption('#lotType', 'parts')
  await a.fill('#lotQty', '2')
  assert.equal(await a.inputValue('#lotPrice'), '60')
  await a.fill('#lotPrice', '55')
  await a.click('#sellLot')
  await a.locator('[data-lot]').waitFor()
  const { page: b } = await connect({}, 390)
  assert.ok(
    await b.evaluate(
      () =>
        document.querySelector('#market').scrollWidth <= document.querySelector('#market').clientWidth + 2,
    ),
  )
  if (process.env.SHOT_DIR)
    await b.screenshot({ path: join(process.env.SHOT_DIR, 'marche.jpg'), quality: 92 })
  await b.click('[data-lot]')
  await b.locator('.post-summary').filter({ hasText: '195 CR' }).waitFor()
  assert.ok((await b.textContent('.post-info')).includes('Pièces ×2'))
  await b.getByText('Mes derniers reçus', { exact: false }).click()
  await b
    .locator('#market details p')
    .filter({ hasText: /^Achat · Pièces × 2 · −55 CR/ })
    .waitFor()
  await a.click('#refreshMarket')
  await a.locator('.post-summary').filter({ hasText: '305 CR' }).waitFor()
  await a.getByText('Mes derniers reçus', { exact: false }).click()
  await a
    .locator('#market details p')
    .filter({ hasText: /^Vente · Pièces × 2 · \+55 CR/ })
    .waitFor()
  await a.click('#newPair')
  const privateCode = await a.locator('#market p strong').innerText()
  await b.fill('#linkCode', privateCode)
  await b.click('#usePair')
  await b.locator('.post-summary').filter({ hasText: summary.id }).waitFor()
  await b.getByText('Revenir à mon compte local').click()
  await b.locator('.post-summary').filter({ hasText: '195 CR' }).waitFor()
  await b.click('[data-action=squad]')
  await b.locator('#locker').waitFor()
  assert.deepEqual(errors, [])
  console.log('Marché · liste, achat à deux, liaison temporaire et retour au casier local, 390 et 1100 px')
} finally {
  await browser?.close()
  if (server.exitCode === null) {
    server.kill()
    await once(server, 'exit')
  }
  rmSync(dir, { recursive: true, force: true })
}
