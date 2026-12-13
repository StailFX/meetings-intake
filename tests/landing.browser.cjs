const assert = require('node:assert/strict')
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const base = process.env.F4_TEST_URL || 'http://localhost:5173'

async function exercise(browser) {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', err => errors.push(err.message))
  page.setDefaultTimeout(7500)
  await page.route('**/src/dev.tsx*', r => r.fulfill({
    contentType: 'text/javascript',
    body: "import { mountHosted } from '/src/entry.tsx'; window.System = undefined; mountHosted(document.getElementById('app'))",
  }))
  const calls = []
  await page.route('**/api/**', r => {
    const path = new URL(r.request().url()).pathname.slice(4)
    calls.push(path)
    if (path === '/session') return r.fulfill({ json: { mode: 'team' } })
    if (path === '/auth/me') return r.fulfill({ status: 401, json: { detail: 'Войдите' } })
    if (path === '/auth/login') return r.fulfill({ json: {
      mode: 'team', role: 'owner', team: { id: 'team', name: 'Лес' }, permissions: ['read'],
      user: { id: '1', name: 'Анна', email: 'user@example.org' }, sessionToken: 'b'.repeat(64),
    } })
    return r.fulfill({ json: { meetings: [] } })
  })
  const button = name => page.getByRole('button', { name, exact: true }).first()
  const title = page.getByRole('heading', { name: 'От разговора до поручения' })
  for (const [width, path] of [[320, '/les'], [390, '/Les/'], [768, '/meetings-intake'], [1440, '/les?from=course']]) {
    await page.setViewportSize({width, height: 850})
    await page.goto(base + path)
    await title.waitFor()
    await page.evaluate(() => document.fonts.ready)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
    const login = button('Войти')
    const iconOffset = await login.evaluate(el => {
      const center = node => {
        const rect = node.getBoundingClientRect()
        return rect.top + rect.height / 2
      }
      return Math.abs(center(el.querySelector('span')) - center(el.querySelector('svg')))
    })
    assert.ok(iconOffset < 1, 'login arrow must align with its label')
    const player = page.locator('audio')
    const example = page.getByRole('region', {name:'Как из реплики получается поручение'})
    const startHeight = await example.evaluate(el => el.offsetHeight)
    await button('Прослушать реплику').click()
    await page.waitForFunction(() => document.querySelector('audio')?.currentTime > 0)
    await button('Пауза').click()
    assert.ok(await player.evaluate(el => el.paused))
    if (width === 390) {
      await button('Прослушать реплику').click()
      await page.waitForFunction(() => document.querySelector('audio').ended)
      await button('Прослушать реплику').click()
      await page.waitForFunction(() => document.querySelector('audio').currentTime > 0)
      assert.ok(await player.evaluate(el => !el.paused && el.currentTime < el.duration / 2))
      await button('Пауза').click()
    }
    const preview = await page.locator('main').innerText()
    await button('Следующая реплика').press('Enter')
    assert.notEqual(await page.locator('main').innerText(), preview)
    assert.ok(await player.evaluate(el => el.paused && el.currentTime === 0))
    assert.equal(await example.evaluate(el => el.offsetHeight),startHeight)
    await button('Прослушать реплику').click()
    await page.waitForFunction(() => document.querySelector('audio')?.currentTime > 0)
    await button('Предыдущая реплика').click()
    assert.ok(await player.evaluate(el => el.paused && el.currentTime === 0))
    await button('Вопросы').click()
    const faq = button('Можно ли загрузить готовую расшифровку?')
    await faq.press('Enter')
    assert.equal(await faq.getAttribute('aria-expanded'), 'true')
    await faq.press('Space')
    assert.equal(await faq.getAttribute('aria-expanded'), 'false')
    assert.equal(page.url(),base+path)
    await button('Создать команду').click()
    await page.locator('input[name=teamName]').waitFor()
    await button('У меня есть аккаунт').click()
    assert.equal(new URL(page.url()).hash, '#/login')
    await button('Регистрация команды').click()
    assert.equal(new URL(page.url()).hash, '#/register')
    await button('На главную').click()
    await title.waitFor()
    await button('Войти').press('Enter')
    await page.locator('input[name=email]').waitFor()
    assert.equal(await page.locator('input[name=teamName]').count(), 0)
    await page.goBack()
    await title.waitFor()
  }
  assert.ok(calls.every(path => ['/session','/auth/me'].includes(path)))
  await button('Войти').click()
  await page.locator('input[name=email]').fill('user@example.org')
  await page.locator('input[name=password]').fill('test-access-123')
  await button('Войти').click()
  await page.locator('.replica-import').waitFor()
  assert.equal(page.url(), base + '/les?from=course#/meetings')
  await page.goto(base + '/les#/meetings?source=audio')
  await page.reload()
  await page.locator('input[name=email]').waitFor()
  await page.locator('input[name=email]').fill('user@example.org')
  await page.locator('input[name=password]').fill('test-access-123')
  await button('Войти').click()
  await page.getByRole('tab', {name:'Аудио', selected:true}).waitFor()
  assert.equal(page.url(), base + '/les#/meetings?source=audio')
  assert.deepEqual(errors, [])
  console.log('Guest home, keyboard, registration, login and audio deep link passed')
}

;(async () => {
  const browser = await chromium.launch({channel: 'chrome'})
  try { await exercise(browser) } finally { await browser.close() }
})().catch(err => { console.error(err); process.exitCode = 1 })
