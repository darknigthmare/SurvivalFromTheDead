import { createServer } from 'node:http'
import { readFileSync, writeFileSync } from 'node:fs'
import { once } from 'node:events'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
const content = readFileSync('dist-bench/scripts/bench.html')
const host = createServer((req, res) => {
  if (req.url !== '/') return res.writeHead(404).end()
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
  res.end(content)
}).listen(0, '127.0.0.1')
await once(host, 'listening')
const origin = 'http://127.0.0.1:' + host.address().port + '/'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: [
    '--enable-unsafe-swiftshader',
    '--disable-gpu-rasterization',
    '--disable-accelerated-2d-canvas',
    '--disable-gpu-compositing',
  ],
})
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 840 } })
  const errors = []
  page.setDefaultTimeout(155000)
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(String(e).slice(-200))
  })
  page.on('request', (r) => {
    if (/^https?:/.test(r.url()) && r.url() !== origin) errors.push(r.url())
  })
  await page.goto(origin)
  await page.context().setOffline(true)
  await page.click('#go')
  await page.waitForFunction(
    () => document.querySelector('#progress').value > 0 || document.querySelector('#go').hidden,
  )
  console.log(await page.textContent('#status'))
  await page.waitForFunction(() => document.querySelector('#go').hidden, null, { timeout: 1100000 })
  console.log(await page.textContent('#status'))
  assert.deepEqual(errors, [])
  assert.equal(await page.isVisible('#export'), true)
  const result = await page.evaluate(
    async () => await (await fetch(document.querySelector('#export').href)).json(),
  )
  assert.equal(result.actors, 112)
  assert.deepEqual(result.resolution, [528, 297])
  assert.equal(result.scene, 'port-112-v17')
  if (result.software) assert.equal(result.gpuMs, null)
  assert.ok(result.runs.every((r) => r.fenceMs.n === 15 && r.triangles.mean > 0))
  if (process.env.SHOT_DIR) {
    writeFileSync(join(process.env.SHOT_DIR, 'port-112-v17.json'), JSON.stringify(result))
    await page.screenshot({ path: join(process.env.SHOT_DIR, 'banc.jpg'), quality: 92 })
  }
  console.log('Mesure de 112 infectés, 3 séries de 15 images et rapport hors connexion corrects')
} finally {
  host.close()
  await browser.close()
}
