import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { join } from 'node:path'

const url = process.argv[2] || 'http://127.0.0.1:3000/'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.addInitScript(() => {
    window.lines = []
    const ctx = CanvasRenderingContext2D.prototype
    const draw = ctx.fillText
    ctx.fillText = function (text, ...args) {
      if (this.canvas.id === 'hud') window.lines.push(text)
      draw.call(this, text, ...args)
    }
  })
  const shot = async (label) => {
    if (process.env.SHOT_DIR)
      await page.screenshot({ path: join(process.env.SHOT_DIR, label + '.jpg'), quality: 92 })
  }
  const action = (id) => page.locator(`button[data-action="${id}"]:visible`).last().click()
  const until = (s) =>
    page.waitForFunction((part) => window.lines.some((s) => String(s).includes(part)), s, { timeout: 60000 })
  const plans = () => page.evaluate(() => JSON.parse(localStorage.getItem('sftd.profile.v1')).plans.rifle)
  await page.goto(url)
  await action('arsenal')
  await action('workshop')
  for (const [i, choice] of ['discretion', 'raid', 'distance'].entries()) {
    await action('mod-' + choice)
    await action('plans')
    await page.fill('#plan-' + i, ['Nocturne', 'Ruelles', 'Belvédère'][i])
    await action('plan-save' + i)
    await action('workshop')
  }
  const data = await plans()
  assert.equal(new Set(data.map((r) => r.code)).size, 3)
  await page.reload()
  await action('arsenal')
  await action('workshop')
  await action('plans')
  assert.deepEqual(await plans(), data)
  await page.fill('#plan-1', 'Port & phares')
  await page.press('#plan-1', 'Enter')
  assert.equal((await plans())[1].name, 'Port & phares')
  assert.equal((await plans())[1].code, data[1].code)
  await action('plan-load1')
  await shot('plans')
  for (const width of [390, 844, 1130]) {
    await page.setViewportSize({ width, height: width === 844 ? 390 : 800 })
    assert.equal(
      await page.evaluate(() => {
        const dialog = document.querySelector('dialog[open]')
        return dialog.scrollWidth <= dialog.clientWidth + 1
      }),
      true,
      'Débordement sur ' + width,
    )
    if (width === 390) await shot('plans-mobile')
  }
  console.log('OK · Armurerie, trois configurations persistantes, renommage et relecture')
  await action('workshop')
  await page.waitForSelector('#bench-view canvas')
  await shot('montage')
  await action('range')
  await until('STAND DE TIR')
  // Keep the initial aim over the central card. Under pointer lock a
  // Playwright mouse.move would push it away from the aperture.
  await page.mouse.down()
  await page.waitForFunction(() => window.lines.some((s) => /IMP\.  \/  ([3-9]|10) TIRS/.test(s)), null, {
    timeout: 60000,
  })
  await page.mouse.up()
  assert.ok(await page.evaluate(() => window.lines.some((s) => /^[1-9]\d* IMP\./.test(s))))
  await shot('stand')
  await page.keyboard.press('p')
  await action('workshop')
  await action('mod-familypistol')
  await action('arsenal')
  await action('close')
  await until(' / ∞')
  const pistol = await page.evaluate(() => JSON.parse(localStorage.getItem('sftd.profile.v1')).weapon)
  assert.notEqual(pistol, 'rifle')
  await page.waitForFunction(() => window.lines.some((s) => /^((?!FA-47).)* \/ ∞$/.test(String(s))))
  console.log('OK · Tirs groupés, ouverture de l’atelier en pause et retour au stand avec un pistolet')
  assert.deepEqual(errors, [])
} catch (error) {
  const page = browser.contexts()[0]?.pages()[0]
  if (page)
    console.error(
      await page.evaluate(() => [
        window.lines?.slice(-10),
        document.querySelector('dialog[open] h2')?.textContent,
      ]),
    )
  console.error(error)
  throw error
} finally {
  await browser.close()
}
