import type { Browser, Locator, Page } from 'playwright'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const { chromium }: typeof import('playwright') = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const base = process.env.F4_TEST_URL || 'http://localhost:5173'

async function exercise(browser: Browser) {
  const page = await browser.newPage()
  const errors: string[] = []
  page.on('pageerror', err => errors.push(err.message))
  page.setDefaultTimeout(7500)
  await page.route('**/src/dev.tsx*', r => r.fulfill({
    contentType: 'text/javascript',
    body: "import { mountHosted } from '/src/entry.tsx'; window.System = undefined; mountHosted(document.getElementById('app'))",
  }))
  const calls: string[] = []
  await page.route(url => url.pathname.startsWith('/api/'), r => {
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
  const button = (name: string, scope: Page | Locator = page) => scope.getByRole('button', { name, exact: true })
  const header = page.locator('header')
  const footer = page.locator('footer')
  const example = page.getByRole('region', { name: 'Как из реплики получается поручение' })
  const scenarios = ['Смета', 'Афиша', 'Анонс', 'Без срока']
  const choice = (name: string) => button(name, example)
  const focused = (locator: Locator) => locator.evaluate(el => document.activeElement === el)
  const checkChoice = async (active: string, direction?: string) => {
    for (const name of scenarios) {
      assert.equal(await choice(name).getAttribute('aria-pressed'), String(active === name), `selected: ${active}, checking: ${name}`)
    }
    if (direction) assert.equal(await example.getAttribute('data-dir'), direction)
  }
  const title = page.getByRole('heading', { name: 'Встреча прошла. Что дальше?' })
  const checkIconAlign = async (locator: Locator) => {
    const iconOffset = await locator.evaluate(el => {
      const center = (node: Element) => {
        const rect = node.getBoundingClientRect()
        return rect.top + rect.height / 2
      }
      return Math.abs(center(el.querySelector('span')!) - center(el.querySelector('svg')!))
    })
    assert.ok(iconOffset < 1, 'arrow must align with its label')
  }
  const readStageAnims = () => example.evaluate(el => {
    const quote = el.querySelector('.recording blockquote')
    const task = el.querySelector('.paper')
    return {
      quoteAnim: getComputedStyle(quote!).animationName,
      taskAnim: getComputedStyle(task!).animationName,
    }
  })

  for (const [width, path] of [[320, '/les'], [390, '/Les/'], [768, '/meetings-intake'], [1440, '/les?from=course']] as const) {
    await page.setViewportSize({width, height: 850})
    await page.goto(base + path)
    await title.waitFor()
    await page.evaluate(() => document.fonts.ready)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
    const login = button('Войти', header)
    await checkIconAlign(login)
    const footerLogin = button('Войти', footer)
    const footerRegister = button('Создать команду', footer)
    await footerLogin.waitFor()
    await checkIconAlign(footerLogin)
    await checkIconAlign(footerRegister)
    assert.ok((await footerLogin.boundingBox())!.height >= 44, 'footer login button must meet tap target height')
    const player = example.locator('audio')
    const startHeight = await example.evaluate((el: HTMLElement) => el.offsetHeight)
    for (const name of scenarios) {
      const box = await choice(name).boundingBox()
      assert.ok(box && box.width >= 44 && box.height >= 44, `${name} must have >=44px hit target at ${width}px`)
    }
    await checkChoice('Смета')
    await button('Прослушать реплику').click()
    await page.waitForFunction(() => document.querySelector('audio')!.currentTime > 0)
    await button('Пауза').click()
    assert.ok(await player.evaluate((el: HTMLAudioElement) => el.paused))
    if (width === 390) {
      await button('Прослушать реплику').click()
      await page.waitForFunction(() => document.querySelector('audio')!.ended)
      await button('Прослушать реплику').click()
      await page.waitForFunction(() => document.querySelector('audio')!.currentTime > 0)
      assert.ok(await player.evaluate((el: HTMLAudioElement) => !el.paused && el.currentTime < el.duration / 2))
      await button('Пауза').click()
    }
    const quote = example.locator('.recording blockquote')
    const preview = await quote.innerText()
    await choice('Смета').press('ArrowRight')
    assert.notEqual(await quote.innerText(), preview)
    await checkChoice('Афиша', 'next')
    const nextAnims = await readStageAnims()
    assert.notEqual(nextAnims.quoteAnim, 'none')
    assert.notEqual(nextAnims.taskAnim, 'none')
    assert.ok(await player.evaluate((el: HTMLAudioElement) => el.paused && el.currentTime === 0))
    assert.equal(await example.evaluate((el: HTMLElement) => el.offsetHeight),startHeight)
    await button('Прослушать реплику').click()
    await page.waitForFunction(() => document.querySelector('audio')!.currentTime > 0)
    await choice('Афиша').press('ArrowLeft')
    await checkChoice('Смета', 'prev')
    const prevAnims = await readStageAnims()
    assert.notEqual(prevAnims.quoteAnim, 'none')
    assert.notEqual(prevAnims.taskAnim, 'none')
    assert.notEqual(prevAnims.quoteAnim, nextAnims.quoteAnim, 'prev and next quote animations must differ in direction')
    assert.notEqual(prevAnims.taskAnim, nextAnims.taskAnim, 'prev and next task animations must differ in direction')
    assert.ok(await player.evaluate((el: HTMLAudioElement) => el.paused && el.currentTime === 0))
    assert.equal(await example.evaluate((el: HTMLElement) => el.offsetHeight), startHeight)
    await choice('Анонс').click()
    await checkChoice('Анонс', 'next')
    assert.equal(await example.evaluate((el: HTMLElement) => el.offsetHeight), startHeight)
    await choice('Смета').click()
    await checkChoice('Смета', 'prev')
    await choice('Смета').focus()
    for (const [key, active, direction] of [
      ['ArrowRight', 'Афиша', 'next'],
      ['End', 'Без срока', 'next'],
      ['ArrowLeft', 'Анонс', 'prev'],
      ['ArrowLeft', 'Афиша', 'prev'],
      ['Home', 'Смета', 'prev'],
    ]) {
      await page.keyboard.press(key)
      await checkChoice(active, direction)
      assert.ok(await focused(choice(active)), `${key} should focus ${active}`)
      if (active === 'Без срока') {
        assert.equal(await player.count(), 0)
        assert.equal(await button('Прослушать реплику', example).count(), 0)
      }
    }
    const play = button('Прослушать реплику', example)
    await play.press('ArrowRight')
    await checkChoice('Афиша', 'next')
    assert.ok(await focused(play))
    await page.keyboard.press('ArrowLeft')
    await checkChoice('Смета', 'prev')
    assert.ok(await focused(play))
    await button('Вопросы', footer).waitFor()
    await button('Вопросы', width >= 1024 ? header : footer).click()
    const heading = page.getByRole('heading', { name: 'Перед первой встречей', level: 2 })
    assert.ok(await focused(heading))
    const faq = button('Можно вернуться к словам участника?')
    await faq.press('Enter')
    assert.equal(await faq.getAttribute('aria-expanded'), 'true')
    await faq.press('Space')
    assert.equal(await faq.getAttribute('aria-expanded'), 'false')
    assert.equal(page.url(),base+path)
    await footerLogin.click()
    await page.locator('input[name=email]').waitFor()
    assert.equal(await page.locator('input[name=teamName]').count(), 0)
    await page.goBack()
    await title.waitFor()
    await button('Создать команду').first().click()
    await page.locator('input[name=teamName]').waitFor()
    await button('У меня есть аккаунт').click()
    assert.equal(new URL(page.url()).hash, '#/login')
    await button('Регистрация команды').click()
    assert.equal(new URL(page.url()).hash, '#/register')
    await button('На главную').click()
    await title.waitFor()
    await login.press('Enter')
    await page.locator('input[name=email]').waitFor()
    assert.equal(await page.locator('input[name=teamName]').count(), 0)
    await page.goBack()
    await title.waitFor()
  }
  for (const width of [360, 900, 1024, 1366]) {
    await page.setViewportSize({ width, height: 850 })
    await page.goto(base + '/les')
    await title.waitFor()
    await page.evaluate(() => document.fonts.ready)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `no horizontal overflow at ${width}px`)
    const startHeight = await example.evaluate((el: HTMLElement) => el.offsetHeight)
    for (const name of ['Афиша', 'Анонс']) {
      await choice(name).click()
      await checkChoice(name, 'next')
      assert.equal(await example.evaluate((el: HTMLElement) => el.offsetHeight), startHeight, `stable stage height on ${name} at ${width}px`)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `no overflow during ${name} at ${width}px`)
    }
  }
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 850 })
  await page.goto(base + '/les')
  await title.waitFor()
  await choice('Смета').press('ArrowRight')
  await choice('Афиша').press('ArrowLeft')
  await choice('Анонс').click()
  await checkChoice('Анонс', 'next')
  assert.equal(await page.evaluate(() => document.querySelector('main')!.getAnimations({ subtree: true }).length), 0, 'no running animations under reduced-motion')
  const reducedAnims = await readStageAnims()
  assert.equal(reducedAnims.quoteAnim, 'none')
  assert.equal(reducedAnims.taskAnim, 'none')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 1440, height: 850 })
  await page.goto(base + '/les?from=course')
  await title.waitFor()
  assert.ok(calls.every(path => ['/session','/auth/me'].includes(path)))
  await button('Войти', header).click()
  await page.locator('input[name=email]').fill('user@example.org')
  await page.locator('input[name=password]').fill('test-access-123')
  await button('Войти').click()
  await page.locator('.replica-import').waitFor()
  assert.equal(page.url(), base + '/les?from=course#/meetings')
  await page.goto(base + '/les#/meetings?source=audio')
  await page.reload()
  await page.locator('input[name=email]').waitFor()
  await page.setViewportSize({ width: 667, height: 320 })
  await button('Регистрация команды').click()
  const teamName = page.locator('input[name=teamName]')
  await teamName.waitFor()
  assert.ok(await teamName.evaluate(n => n.getBoundingClientRect().top >= 0))
  assert.ok(await page.locator('h1').evaluate(n => n === document.activeElement && n.getBoundingClientRect().top >= 0))
  const password = page.locator('input[name=password]')
  const satisfied = page.locator('[data-password-rule=met]')
  await password.fill('пример1234 ')
  assert.equal(await satisfied.count(), 3)
  await password.fill('Пример123!')
  assert.equal(await satisfied.count(), 5)
  await button('У меня есть аккаунт').press('Enter')
  assert.equal(await page.locator('[data-password-rule]').count(), 0)
  assert.equal(page.url(), base + '/les#/meetings?source=audio')
  await page.setViewportSize({ width: 1440, height: 850 })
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
