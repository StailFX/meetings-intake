import type { Browser, Locator } from 'playwright'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const engines: typeof import('playwright') = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const engine = process.env.BROWSER || 'chromium'
if (engine !== 'chromium' && engine !== 'webkit' && engine !== 'firefox') throw new Error('Unsupported browser ' + engine)

async function checkPosition(browser: Browser) {
  const page = await browser.newPage({ viewport: { width: 667, height: 320 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(5000)
  await page.goto('http://127.0.0.1:18865/les')
  const launch = page.getByRole('button', { name: 'Разобрать пример', exact: true })
  const pause = page.getByRole('button', { name: 'Пауза', exact: true })
  await launch.click()
  await pause.waitFor()
  assert.ok(await pause.evaluate(button => {
    const rect = button.getBoundingClientRect()
    return rect.top >= 0 && rect.bottom <= innerHeight
  }), 'the full pause control must be visible in landscape')
  await pause.click()

  await page.setViewportSize({ width: 1440, height: 960 })
  await page.evaluate(async () => { await document.fonts.ready; window.scrollTo(0, 0) })
  const repeat = page.getByRole('button', { name: 'Повторить разбор', exact: true })
  await repeat.click()
  await pause.waitFor()
  assert.equal(await page.evaluate(() => window.scrollY), 0, 'keep a fully visible demo in place')
  await page.setViewportSize({ width: 667, height: 320 })
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  const visible = (locator: Locator) => locator.evaluate(n => {
    const rect = n.getBoundingClientRect()
    return rect.top >= 0 && rect.bottom <= innerHeight
  })
  await click('Опубликовать в примере')
  await click('Продолжить пример')
  assert.ok(await visible(page.getByRole('status')), 'show status on return')
  assert.ok(await visible(page.getByRole('button', { name: 'Принять поручение' })))
  for (const label of ['Принять поручение', 'Начать', 'Завершить', 'К цитате', 'К результату']) await click(label)
  assert.equal(await page.locator('[data-source]').count(), 0)
  assert.equal(await page.getByRole('status').innerText(), 'Готово')
  assert.ok(await visible(page.getByRole('status')))
  assert.ok(await visible(page.locator('.paper .primary-step')))
  await page.close()
}

async function exercise(browser: Browser, reduced: boolean) {
  const page = await browser.newPage({
    viewport: reduced ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    reducedMotion: reduced ? 'reduce' : 'no-preference',
  })
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.setDefaultTimeout(6500)
  await page.goto('http://127.0.0.1:18865/les')
  const demo = page.getByRole('region', { name: 'Как из реплики получается поручение' })
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const audio = demo.locator('audio')
  const first = 'Разобрать пример'
  const repeat = 'Повторить разбор'
  const idle = async () => assert.ok(await audio.evaluate((a: HTMLAudioElement) => a.paused && a.currentTime === 0))
  const play = async (name: string) => {
    await button(name).click()
    await button('Пауза').waitFor()
    await page.waitForFunction(() => {
      const a = document.querySelector('audio')
      return !!a && !a.paused && a.currentTime > 0 && a.currentTime < 0.8
    })
    if (reduced) {
      await page.waitForFunction(() => document.querySelector('audio')!.currentTime > 0.65)
      assert.equal(await demo.getAttribute('data-highlight'), null)
    } else {
      await page.waitForSelector('[data-highlight="name"]')
    }
  }

  await idle()
  const clock = demo.locator('.duration')
  assert.equal(await clock.innerText(), '0:03')
  await play(first)
  if (!reduced) {
    await button('Пауза').click()
    await button('Прослушать реплику').waitFor()
    assert.ok(await audio.evaluate((a: HTMLAudioElement) => a.paused && a.currentTime > 0 && a.currentTime < 1))
    assert.equal(await clock.innerText(), '0:00', 'early pause keeps elapsed time')
    await button('Прослушать реплику').click()
    await page.waitForFunction(() => document.querySelector('audio')!.ended)
    assert.equal(await clock.innerText(), '0:03')
    await play(repeat)
    await page.waitForSelector('[data-highlight="action"]')
    await play(repeat)
    await page.waitForSelector('[data-highlight="action"]')
    await button('Пауза').click()
    assert.ok(await audio.evaluate((a: HTMLAudioElement) => a.paused && a.currentTime > 1))
  }
  await play(repeat)

  for (const label of ['Афиша', 'Анонс']) {
    const previous = await audio.elementHandle()
    await button(label).click()
    assert.ok(await previous.evaluate((a: HTMLAudioElement) => a.paused))
    await idle()
    await play(first)
  }
  await button('Без срока').click()
  for (const label of [first, repeat]) {
    await button(label).click()
    assert.equal(await audio.count(), 0)
    if (!reduced) await page.waitForSelector('[data-highlight="date"]')
    else assert.equal(await demo.getAttribute('data-highlight'), null)
  }
  assert.deepEqual(errors, [])
  await page.close()
}

engines[engine].launch(engine === 'chromium' ? { channel: 'chrome' } : {}).then(async browser => {
  try {
    await checkPosition(browser)
    await exercise(browser, false)
    await exercise(browser, true)
    console.log('Hero playback, restart after end, during playback and from pause, silent example and reduced motion passed in', engine)
  } finally { await browser.close() }
}).catch(error => { console.error(error); process.exitCode = 1 })
