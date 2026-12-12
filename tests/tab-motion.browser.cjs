// PLAYWRIGHT_MODULE=/absolute/path/to/playwright node tests/tab-motion.browser.cjs
const assert = require('node:assert/strict')
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')

async function test(page, base, width, reduced) {
  await page.setViewportSize({ width, height: 820 })
  await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' })
  await page.goto(base + 'meetings?sandbox=1#/meetings')
  const text = page.getByRole('tab', { name: 'Текст' })
  const file = page.getByRole('tab', { name: 'Файл' })
  const transcript = page.locator('.ri-sources textarea').first()
  await transcript.fill('Анна: Обсудим запуск')
  await page.evaluate(() => {
    window.motion = []
    for (const type of ['transitionrun', 'animationstart']) {
      document.addEventListener(type, e => {
        if (e.target.matches('.rs-stage, .rs-nav-marker, [role=tabpanel], [role=tablist]')) {
          const target = e.target.getAttribute('role') || (e.target.matches('.rs-stage') ? 'rs-stage' : 'rs-nav-marker')
          window.motion.push([target, e.propertyName || 'entry'])
        }
      })
    }
  })
  await text.press('ArrowRight')
  assert.equal(await file.getAttribute('aria-selected'), 'true')
  assert.ok(await file.evaluate(e => e === document.activeElement))
  const settle = () => page.evaluate(async () => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    await Promise.allSettled(document.getAnimations().filter(a => a.effect.getTiming().iterations !== Infinity).map(a => a.finished))
  })
  await settle()
  const check = async (target, property) => assert.equal(
    await page.evaluate(([t, p]) => window.motion.some(([name, prop]) => name === t && prop === p), [target, property]),
    !reduced, target + ' ' + property)
  await check('tabpanel', 'entry')
  await check('tablist', 'transform')
  await file.press('Home')
  assert.equal(await transcript.inputValue(), 'Анна: Обсудим запуск')
  await page.evaluate(() => { window.motion = [] })
  await page.getByRole('link', { name: 'Повестка', exact: true }).click()
  await page.locator('.ra-heading').waitFor()
  await settle()
  await check('rs-stage', 'entry')
  await check('rs-nav-marker', 'transform')
  await page.getByRole('link', { name: 'Реплики', exact: true }).click()
  await page.goBack()
  await page.locator('.ra-heading').waitFor()
  await settle()
  await page.waitForFunction(() => {
    const active = document.querySelector('.rs-nav-on').getBoundingClientRect()
    const marker = document.querySelector('.rs-nav-marker').getBoundingClientRect()
    return active.left >= 0 && active.right <= innerWidth &&
      ['left','width','top','height'].every(k => Math.abs(active[k] - marker[k]) < 1)
  })
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
}
;(async () => {
  const server = await (await import('vite')).createServer({ server: { host: '127.0.0.1', port: 18595 } })
  await server.listen()
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage()
    const base = server.resolvedUrls.local[0]
    page.setDefaultTimeout(30000)
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    for (const width of [1440, 320]) {
      for (const reduced of [false, true]) await test(page, base, width, reduced)
    }
    assert.deepEqual(errors, [])
    console.log('Navigation, import, keyboard, back and reduced motion passed')
  } finally {
    await browser.close()
    await server.close()
  }
})()
