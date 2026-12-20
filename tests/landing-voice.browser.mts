import type { Browser } from 'playwright'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const engines: typeof import('playwright') = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const engine = process.env.BROWSER || 'chromium'
if (engine !== 'chromium' && engine !== 'webkit' && engine !== 'firefox') throw new Error('Unsupported browser ' + engine)

async function metadata(browser: Browser) {
  const page = await browser.newPage()
  page.setDefaultTimeout(5000)
  const url = 'http://127.0.0.1:18865/les'
  const description = page.locator('head meta[name=description]')
  for (const hostDescription of [null, 'Описание хоста']) {
    await page.route(url, async route => {
      const response = await route.fetch()
      const meta = hostDescription ? '<meta name="description" content="' + hostDescription + '">' : ''
      const body = (await response.text()).replace('lang="ru"', 'lang="en"').replace('</head>', meta + '</head>')
      await route.fulfill({ response, body })
    })
    await page.goto(url)
    await page.locator('h1').waitFor()
    assert.equal(await description.count(), 1)
    assert.match(await description.getAttribute('content') ?? '', /Реплика/)
    assert.equal(await page.locator('html').getAttribute('lang'), 'ru')
    await page.locator('header').getByRole('button', { name: 'Войти' }).click()
    await page.locator('input[name=email]').waitFor()
    assert.equal(await page.locator('html').getAttribute('lang'), 'en')
    assert.equal(await page.locator('h1').evaluate(n => n.closest('[lang]')?.getAttribute('lang')), 'ru', 'Russian access form inside English host')
    if (hostDescription) assert.equal(await description.getAttribute('content') ?? '', hostDescription)
    else assert.equal(await description.count(), 0)
    await page.unroute(url)
  }
  await page.close()
}

async function verify(browser: Browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' })
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.setDefaultTimeout(5500)
  await page.goto('http://127.0.0.1:18865/les')
  const demo = page.getByRole('region', { name: 'Как из реплики получается поручение' })
  const button = (name: string) => demo.getByRole('button', { name, exact: true })
  const play = () => button('Прослушать реплику').click()
  const cue = (part: string) => page.waitForFunction(value =>
    document.querySelector('[data-highlight]')?.getAttribute('data-highlight') === value, part)
  const clear = async () => assert.equal(await demo.getAttribute('data-highlight'), null)
  for (const [label, order] of [
    ['Смета', ['name', 'date', 'action']],
    ['Афиша', ['name', 'action', 'date']],
    ['Анонс', ['name', 'date', 'action']],
  ] as const) {
    await button(label).click()
    await play()
    for (const part of order) {
      await cue(part)
      assert.ok(await demo.locator('[data-part=' + part + ']').isVisible())
      assert.ok(await demo.locator('[data-field=' + part + ']').isVisible())
    }
    await page.waitForFunction(() => document.querySelector('audio')!.ended)
    await clear()
    assert.equal(await demo.getByRole('status').innerText(), 'Черновик')
  }
  await play()
  await cue('name')
  await button('Пауза').click()
  await clear()
  await play()
  await cue('date')
  await button('К цитате').click()
  await clear()
  assert.ok(await demo.locator('audio').evaluate((audio: HTMLAudioElement) => audio.paused))
  await button('Вернуться к поручению').click()
  await button('Сначала').click()
  await play()
  await cue('name')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForFunction(() => document.querySelector('audio')!.currentTime > 1.6)
  await clear()
  await button('Без срока').click()
  await clear()
  assert.equal(await demo.locator('audio').count(), 0)
  assert.deepEqual(errors, [])
  console.log('Three synchronized tracks, pause, replay, source, reduced motion and silent example passed in', engine)
}
engines[engine].launch(engine === 'chromium' ? { channel: 'chrome' } : {}).then(async browser => {
  try { await metadata(browser); await verify(browser) } finally { await browser.close() }
}).catch(error => { console.error(error); process.exitCode = 1 })
