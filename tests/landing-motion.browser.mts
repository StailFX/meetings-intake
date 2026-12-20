import type { Browser } from 'playwright'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const engines: typeof import('playwright') = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const engine = process.env.BROWSER || 'chromium'
if (engine !== 'chromium' && engine !== 'webkit' && engine !== 'firefox') throw new Error('Unsupported browser ' + engine)

async function exercise(browser: Browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' })
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.setDefaultTimeout(5000)
  await page.goto('http://127.0.0.1:18865/les')
  const showcase = page.locator('[data-showcase]')
  const tab = (name: string) => showcase.getByRole('tab', { name, exact: true })
  const mobile = (name: string) => showcase.getByRole('button', { name, exact: true })
  const settled = () => showcase.evaluate(async element => {
    await Promise.allSettled(element.getAnimations({ subtree: true }).map(animation => animation.finished))
  })
  await page.locator('h1').waitFor()
  await page.evaluate(async () => {
    await document.fonts.ready
    window.positions = new Set()
    window.entrances = []
    window.addEventListener('scroll', () => {
      window.positions.add(scrollY)
      const box = document.querySelector('[data-showcase]')
      if (box?.getAnimations().length) window.entrances.push(scrollY)
    })
  })
  await page.locator('header').getByText('Возможности').click()
  await page.waitForFunction(() => document.querySelector('#features-heading')!.getBoundingClientRect().top < 115)
  await settled()
  assert.ok(await page.evaluate(() => window.positions.size > 2), 'navigation moves through intermediate frames')
  assert.ok(await page.evaluate(() => window.entrances.length > 0), 'showcase enters on scroll')
  assert.ok(await page.locator('#features-heading').evaluate(n => n === document.activeElement))
  const height = await showcase.evaluate((n: HTMLElement) => n.offsetHeight)
  await tab('Повестка').click()
  assert.equal(await showcase.getByRole('tabpanel').count(), 1)
  assert.ok(await showcase.locator('[data-leaving]').evaluate((el: HTMLElement) => el.inert))
  assert.ok(await showcase.locator('.tab-marker').evaluate(n =>
    n.getAnimations().some(a => Number(a.effect?.getTiming().duration) >= 500)))
  await settled()
  assert.equal(await showcase.evaluate((n: HTMLElement) => n.offsetHeight), height)
  assert.ok(await showcase.evaluate(n => {
    const marker = n.querySelector('.tab-marker')!.getBoundingClientRect()
    const active = n.querySelector('[aria-selected=true]')!.parentElement!.getBoundingClientRect()
    return Math.abs(marker.top - active.top) < 1 && Math.abs(marker.height - active.height) < 1
  }), 'marker covers only the selected tab')
  await tab('Повестка').press('Home')
  await page.keyboard.press('Enter')
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
  }
  await settled()
  assert.equal(await showcase.locator('[data-leaving]').count(), 0)
  assert.equal(await tab('Реплики').getAttribute('aria-selected'), 'true')

  await page.setViewportSize({ width: 390, height: 844 })
  await mobile('Сводка').click()
  await settled()
  await mobile('Доска').click()
  assert.equal(await showcase.getByRole('region').count(), 1)
  assert.ok(await showcase.getByRole('region').evaluate(n =>
    n.getAnimations().some(a => Number(a.effect?.getTiming().duration) >= 500)))
  await settled()
  await page.waitForFunction(() => {
    const y = document.querySelector('[data-showcase] [aria-expanded=true]')!.getBoundingClientRect().top
    return y >= 0 && y < 50
  })
  assert.equal(await showcase.locator('[data-leaving]').count(), 0)
  await mobile('Доска').click()
  await settled()
  assert.equal(await showcase.getByRole('region').count(), 0)
  await mobile('Протокол').click()
  await mobile('Сводка').click()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForFunction(() => !document.querySelector('[data-leaving]'))
  await mobile('Доска').click()
  assert.equal(await showcase.evaluate(n => n.getAnimations({ subtree: true }).length), 0)
  assert.equal(await showcase.locator('.workspace').count(), 1)
  assert.deepEqual(errors, [])
  await page.close()
  console.log('Smooth navigation, section entrance, stable tabs, accordion and reduced motion passed in', engine)
}

engines[engine].launch(engine === 'chromium' ? { channel: 'chrome' } : {}).then(async browser => {
  try { await exercise(browser) } finally { await browser.close() }
}).catch(error => { console.error(error); process.exitCode = 1 })
