import type { Browser } from 'playwright'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const { chromium }: typeof import('playwright') = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const base = 'http://127.0.0.1:18865/les'

async function exercise(browser: Browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.setDefaultTimeout(5000)
  const errors: string[] = []
  const unexpected: string[] = []
  page.on('pageerror', err => errors.push(err.message))
  page.on('request', request => {
    const url = new URL(request.url())
    if (url.protocol === 'data:' || url.protocol === 'blob:') return
    if (url.origin !== new URL(base).origin || request.method() !== 'GET' ||
        (url.pathname.startsWith('/api/') && !['/api/auth/me', '/api/session'].includes(url.pathname))) {
      unexpected.push(url.pathname)
    }
  })
  const example = page.getByRole('region', { name: 'Как из реплики получается поручение' })
  const status = example.getByRole('status')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const text = (value: string) => example.getByText(value, { exact: true }).waitFor()
  const step = async (label: string, next: string) => {
    await button(label).click()
    assert.equal(await status.innerText(), next)
  }
  await page.goto(base)
  const title = page.getByRole('heading', { name: 'Встреча прошла. Что дальше?' })
  await title.waitFor()
  assert.equal(await page.locator('h1').count(), 1)
  await button('Разобрать пример').click()
  await page.waitForSelector('[data-highlight="name"]')
  assert.ok(await page.locator('audio').evaluate((audio: HTMLAudioElement) => !audio.paused && audio.currentTime > 0),
    'Разобрать пример should play the recording')
  await button('Пауза').click()
  const pausedAt = await page.locator('audio').evaluate((audio: HTMLAudioElement) => audio.currentTime)
  await button('Прослушать реплику').click()
  await page.waitForFunction(time => document.querySelector('audio')!.currentTime > time, pausedAt)
  await button('Пауза').click()
  assert.ok(await page.locator('audio').evaluate((audio: HTMLAudioElement) => audio.paused))
  await button('Прослушать реплику').click()
  await button('Афиша').click()
  await text('Отправить макет афиши')
  assert.ok(await page.locator('audio').evaluate((audio: HTMLAudioElement) => audio.paused && audio.currentTime === 0))
  await button('Афиша').press('ArrowRight')
  await text('Опубликовать анонс')
  await page.keyboard.press('End')
  await text('Требует уточнения')
  assert.equal(await page.locator('audio').count(), 0)
  assert.ok(await button('Опубликовать в примере').isDisabled())
  await page.keyboard.press('Home')
  await text('Подготовить смету на запуск')
  const todayIso = (() => {
    const now = new Date()
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
  })()
  const wedIso = (() => {
    const now = new Date()
    const d = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    const delta = (3 - d.getUTCDay() + 7) % 7 || 7
    d.setUTCDate(d.getUTCDate() + delta)
    return d.toISOString().slice(0, 10)
  })()
  const thuIso = (() => {
    const d = new Date(`${wedIso}T00:00:00Z`)
    d.setUTCDate(d.getUTCDate() + 1)
    return d.toISOString().slice(0, 10)
  })()
  const ruDayMonth = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', timeZone: 'UTC' })
  await page.getByRole('button', { name: new RegExp(`Срок.*${ruDayMonth(wedIso)}`) }).click()
  await page.locator(`[role="gridcell"][data-date="${thuIso}"]`).click()
  await button('К цитате').click()
  await text('Как это прозвучало на встрече')
  assert.match(await page.locator('[data-source]').innerText(), /к среде/)
  assert.match(await page.locator('[data-source]').innerText(), new RegExp(ruDayMonth(thuIso)))
  await page.keyboard.press('Escape')
  assert.ok(await button('К цитате').evaluate(el => el === document.activeElement))
  await step('Опубликовать в примере', 'Ожидает принятия')
  await page.keyboard.press('Tab')
  assert.ok(await button('Принять поручение').evaluate(el => el === document.activeElement))
  await step('Принять поручение', 'К работе')
  await step('Начать', 'В работе')
  await button('Завершить').dblclick()
  assert.equal(page.url(), base, 'Double click must not trigger registration')
  assert.equal(await status.innerText(), 'Готово')
  await button('К цитате').click()
  await button('Вернуться к поручению').click()
  await step('Вернуть в работу', 'В работе')
  await step('Назад в примере', 'Готово')
  await step('Сначала', 'Черновик')
  await page.getByRole('button', { name: new RegExp(`Срок.*${ruDayMonth(wedIso)}`) }).waitFor()
  await button('Разобрать пример').click()
  await page.waitForSelector('[data-highlight="name"]')
  await button('Без срока').click()
  assert.equal(await page.locator('[data-highlight]').count(), 0)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const width of [320, 375, 390, 430, 768, 900, 1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 844 })
    for (const name of ['Без срока', 'Смета']) {
      await button(name).click()
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'overflow at ' + width)
    }
    await button('Разобрать пример').click()
    assert.equal(await page.locator('[data-highlight]').count(), 0)
    await button('Сначала').click()
  }
  await page.setViewportSize({ width: 320, height: 568 })
  await button('Без срока').click()
  await page.getByRole('button', { name: /^Срок/ }).click()
  const grid = await page.getByRole('grid').boundingBox()
  assert.ok(grid)
  assert.ok(grid.x >= 0 && grid.x + grid.width <= 320)
  await page.locator(`[role="gridcell"][data-date="${todayIso}"]`).click()
  await step('Опубликовать в примере', 'Ожидает принятия')
  await step('Принять поручение', 'К работе')
  await step('Начать', 'В работе')
  await button('Завершить').dblclick()
  assert.equal(page.url(), base)
  assert.equal(await status.innerText(), 'Готово')
  await step('Назад в примере', 'В работе')
  await step('Назад в примере', 'К работе')
  await step('Назад в примере', 'Ожидает принятия')
  await button('Назад в примере').click()
  await page.getByRole('button', { name: new RegExp(`Срок.*${ruDayMonth(todayIso)}`) }).waitFor()
  assert.equal(page.url(), base)
  await page.locator('footer').getByRole('button', { name: 'Создать команду', exact: true }).click()
  await page.locator('input[name=teamName]').waitFor()
  assert.equal(new URL(page.url()).hash, '#/register')
  await page.goBack()
  await title.waitFor()
  await page.locator('header').getByRole('button', { name: 'Войти', exact: true }).click()
  await page.locator('input[name=email]').waitFor()
  assert.equal(new URL(page.url()).hash, '#/login')
  assert.deepEqual(unexpected, [])
  assert.deepEqual(errors, [])
  console.log('Hero, dates, source, statuses, audio, keyboard, reduced motion, isolation and guest routes passed')
}

chromium.launch({ channel: 'chrome' }).then(async browser => {
  try { await exercise(browser) } finally { await browser.close() }
}).catch(error => { console.error(error); process.exitCode = 1 })
