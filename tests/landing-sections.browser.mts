import type { Browser, Locator, Page } from 'playwright'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const { chromium }: typeof import('playwright') = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const url = 'http://127.0.0.1:18865/les'
const modules = [
  ['Сводка', 'Ближайшие сроки'],
  ['Доска', 'Ожидают ответа'],
  ['Протокол', 'До публикации'],
  ['Реплики', 'Когда выйдет анонс?'],
  ['Повестка', 'Осталось 15 минут'],
]

async function exercise(browser: Browser) {
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } })
  page.setDefaultTimeout(4500)
  const errors: string[] = []
  page.on('pageerror', err => errors.push(err.message))
  page.on('console', message => {
    if (message.type() === 'error' && !message.location().url.endsWith('/api/auth/me')) errors.push(message.text())
  })
  page.on('request', req => {
    const target = new URL(req.url())
    if (target.protocol === 'data:') return
    if (target.origin !== new URL(url).origin || req.method() !== 'GET' ||
        (target.pathname.startsWith('/api/') && !['/api/auth/me', '/api/session'].includes(target.pathname))) {
      errors.push(req.method() + ' ' + target.pathname)
    }
  })
  const button = (name: string, root: Page | Locator = page) => root.getByRole('button', { name, exact: true })
  const tab = (name: string) => page.getByRole('tab', { name, exact: true })
  const focusIs = async (node: Locator) => assert.ok(await node.evaluate(el => el === document.activeElement))
  const widthIsSafe = async (width: number) => assert.ok(await page.evaluate(() =>
    document.documentElement.scrollWidth <= innerWidth), 'overflow at ' + width)
  await page.goto(url)
  const title = page.getByRole('heading', { name: 'Кому пора напомнить?' })
  await title.waitFor()
  await page.keyboard.press('Tab')
  await focusIs(button('К содержанию'))
  await page.keyboard.press('Enter')
  await focusIs(page.locator('h1'))
  await button('Афиша').click()
  await button('Возможности', page.locator('header')).click()
  await focusIs(title)
  assert.equal(await page.getByRole('tab').count(), 5)
  await tab('Сводка').press('ArrowDown')
  await focusIs(tab('Доска'))
  await page.keyboard.press('End')
  await focusIs(tab('Повестка'))
  await page.keyboard.press('Home')
  await focusIs(tab('Сводка'))
  await page.keyboard.press('ArrowUp')
  await focusIs(tab('Повестка'))
  await page.keyboard.press('Enter')
  assert.equal(await tab('Повестка').getAttribute('aria-selected'), 'true')
  await page.setViewportSize({ width: 390, height: 844 })
  const overview = page.locator('[data-showcase]')
  await button('Повестка', overview).waitFor()
  await focusIs(button('Повестка', overview))
  assert.equal(await button('Повестка', overview).getAttribute('aria-expanded'), 'true')
  const addTime = button('Добавить 5 минут', overview)
  await addTime.press('Enter')
  await page.setViewportSize({ width: 1024, height: 690 })
  await tab('Повестка').waitFor()
  await focusIs(tab('Повестка'))
  await overview.getByText('Осталось 10 минут', { exact: true }).waitFor()
  await button('Убрать 5 минут', overview).press('Enter')
  await page.setViewportSize({ width: 840, height: 690 })
  await button('Повестка', overview).waitFor()
  await focusIs(button('Повестка', overview))
  await overview.getByText('Осталось 15 минут', { exact: true }).waitFor()
  await button('Повестка', overview).click()
  assert.equal(await button('Повестка', overview).getAttribute('aria-expanded'), 'false')
  for (const width of [320, 375, 390, 430, 768, 900, 960, 1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: width < 375 ? 568 : 844 })
    const small = width < 900
    for (const [label, expected] of modules) {
      const control = small ? button(label, overview) : tab(label)
      await control.waitFor()
      const attr = small ? 'aria-expanded' : 'aria-selected'
      if (await control.getAttribute(attr) !== 'true') await control.click()
      assert.equal(await control.getAttribute(attr), 'true')
      const panel = overview.getByRole(small ? 'region' : 'tabpanel', { name: label, exact: true })
      await panel.getByText(expected, { exact: true }).first().waitFor()
      const target = await control.getAttribute('aria-controls')
      assert.ok(target, label + ' needs a controlled panel')
      assert.equal(await panel.getAttribute('id'), target)
      await widthIsSafe(width)
    }
    await (small ? button('Доска', overview) : tab('Доска')).click()
    await button('Показать повестку').click()
    await focusIs(small ? button('Повестка', overview) : tab('Повестка'))
    await overview.getByText('Осталось 15 минут', { exact: true }).waitFor()
    await button('Вопросы', page.locator('footer')).click()
    const faq = page.locator('[data-faq] button')
    assert.equal(await faq.count(), 8)
    for (const question of await faq.all()) {
      await question.press('Enter')
      assert.equal(await question.getAttribute('aria-expanded'), 'true')
      await widthIsSafe(width)
      await question.press('Space')
      assert.equal(await question.getAttribute('aria-expanded'), 'false')
    }
    assert.ok(await page.evaluate(() => {
      const ids = [...document.querySelectorAll('[id]')].map(n => n.id)
      const controls = document.querySelectorAll('[aria-controls]')
      return new Set(ids).size === ids.length && controls.length > 0 &&
        [...controls].every(n => document.getElementById(n.getAttribute('aria-controls') ?? ''))
    }))
  }
  await button('Вернуться к примеру').click()
  await focusIs(page.getByRole('region', {name:'Как из реплики получается поручение'}))
  assert.equal(await button('Афиша').getAttribute('aria-pressed'), 'true')
  assert.equal(page.url(), url)
  await button('Создать команду', page.locator('footer')).click()
  await page.locator('input[name=teamName]').waitFor()
  await page.goBack()
  await title.waitFor()
  await button('Войти', page.locator('footer')).click()
  await page.locator('input[name=email]').waitFor()
  assert.deepEqual(errors, [])
  console.log('Showcase, mobile disclosures, agenda, FAQ, navigation, network and layout passed')
}

chromium.launch({ channel: 'chrome' }).then(async browser => {
  try { await exercise(browser) } finally { await browser.close() }
}).catch(error => { console.error(error); process.exitCode = 1 })
