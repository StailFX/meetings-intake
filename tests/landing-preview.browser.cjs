const assert = require('node:assert/strict')
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const base = 'http://127.0.0.1:18865/les'

async function exercise(browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.setDefaultTimeout(5000)
  const errors = []
  const unexpected = []
  page.on('pageerror', err => errors.push(err.message))
  page.on('request', request => {
    const url = new URL(request.url())
    if (url.protocol === 'data:' || url.protocol === 'blob:') return
    if (url.origin !== new URL(base).origin || request.method() !== 'GET' ||
        (url.pathname.startsWith('/api/') && !['/api/auth/me', '/api/session'].includes(url.pathname))) {
      unexpected.push(url.pathname)
    }
  })
  const button = name => page.getByRole('button', { name, exact: true })
  const text = value => page.getByText(value, { exact: true }).first().waitFor()
  const step = async (label, next) => {
    await button(label).click()
    await text(next)
  }
  await page.goto(base)
  const title = page.getByRole('heading', { name: 'Встреча прошла. Что дальше?' })
  await title.waitFor()
  assert.equal(await page.locator('h1').count(), 1)
  await button('Разобрать пример').click()
  await page.waitForSelector('[data-highlight="name"]')
  await button('Прослушать реплику').click()
  await page.waitForFunction(() => document.querySelector('audio')?.currentTime > 0)
  await button('Пауза').click()
  assert.ok(await page.locator('audio').evaluate(audio => audio.paused))
  await button('Прослушать реплику').click()
  await button('Афиша').click()
  await text('Отправить макет афиши')
  assert.ok(await page.locator('audio').evaluate(audio => audio.paused && audio.currentTime === 0))
  await button('Афиша').press('ArrowRight')
  await text('Опубликовать анонс')
  await page.keyboard.press('End')
  await text('Требует уточнения')
  assert.equal(await page.locator('audio').count(), 0)
  assert.ok(await button('Опубликовать в примере').isDisabled())
  await page.keyboard.press('Home')
  await text('Подготовить смету на запуск')
  await page.getByRole('button', { name: /Срок.*16 декабря/ }).click()
  await page.getByRole('gridcell', { name: /^17 декабря 2026/ }).click()
  await button('К цитате').click()
  await text('Как это прозвучало на встрече')
  assert.match(await page.locator('[data-source]').innerText(), /к среде/)
  assert.match(await page.locator('[data-source]').innerText(), /17 декабря/)
  await page.keyboard.press('Escape')
  assert.ok(await button('К цитате').evaluate(el => el === document.activeElement))
  await step('Опубликовать в примере', 'Ожидает принятия')
  await step('Принять поручение', 'К работе')
  await step('Начать', 'В работе')
  await step('Завершить', 'Готово')
  await button('К цитате').click()
  await button('Вернуться к поручению').click()
  await step('Вернуть в работу', 'В работе')
  await step('Назад в примере', 'Готово')
  await step('Сначала', 'Черновик')
  await page.getByRole('button', { name: /Срок.*16 декабря/ }).waitFor()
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
  assert.ok(grid.x >= 0 && grid.x + grid.width <= 320)
  await page.getByRole('gridcell', { name: /^18 декабря 2026/ }).click()
  await step('Опубликовать в примере', 'Ожидает принятия')
  await button('Назад в примере').click()
  await page.getByRole('button', { name: /Срок.*18 декабря/ }).waitFor()
  assert.equal(page.url(), base)
  await button('Создать команду').click()
  await page.locator('input[name=teamName]').waitFor()
  assert.equal(new URL(page.url()).hash, '#/register')
  await page.goBack()
  await title.waitFor()
  await button('Войти').click()
  await page.locator('input[name=email]').waitFor()
  assert.equal(new URL(page.url()).hash, '#/login')
  assert.deepEqual(unexpected, [])
  assert.deepEqual(errors, [])
  console.log('Hero, dates, source, statuses, audio, keyboard, reduced motion, isolation and guest routes passed')
}

chromium.launch({ channel: 'chrome' }).then(async browser => {
  try { await exercise(browser) } finally { await browser.close() }
}).catch(error => { console.error(error); process.exitCode = 1 })
