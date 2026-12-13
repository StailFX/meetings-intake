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
    const preview = await page.locator('main').innerText()
    await button('Следующая реплика').press('Enter')
    assert.notEqual(await page.locator('main').innerText(), preview)
    await button('Предыдущая реплика').click()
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
