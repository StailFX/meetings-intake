import board from '../fixtures/team_board_sample.json' with { type: 'json' }
// Agenda save keeps the hash prefix across reload; a crashing screen shows ErrorState.
// Run against a dev server: F4_TEST_URL=http://localhost:5173 node tests/agenda-hash-boundary.browser.mts
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const { chromium }: typeof import('playwright') = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const base = process.env.F4_TEST_URL || 'http://127.0.0.1:5173'
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome' })
  let page = await browser.newPage({ viewport: { width: 390, height: 800 } })
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message))
  // 1. Agenda save keeps hash prefix and survives reload (sandbox = hash mode).
  await page.goto(base + '/meetings-intake/?sandbox=1#/agendas/new')
  const save = page.getByRole('button', { name: 'Сохранить повестку' })
  await save.click()
  assert.equal(await page.locator('.ra-grid').evaluate((form: HTMLFormElement) => form.noValidate), true)
  await page.getByText(/Укажи название/).waitFor({ timeout: 3000 })
  await page.getByLabel('Название').fill('Планёрка e2e')
  await page.getByRole('button', { name: 'Добавить свою тему' }).click()
  await page.locator('.ra-topics li input').first().fill('Смета')
  assert.equal(await page.locator('.ra-grid input[type=number]').count(), 0)
  const bar = page.getByRole('progressbar', { name: 'Использованное время' })
  assert.equal((await bar.boundingBox())!.height, 14)
  await page.getByText('Осталось 15 мин').waitFor({ timeout: 3000 })
  await page.getByLabel('Минуты').fill('25')
  await page.getByText('Превышение на 5 мин').waitFor({ timeout: 3000 })
  await page.getByRole('button', { name: 'Показать предпросмотр' }).press('Enter')
  assert.equal(await page.locator('#ra-preview textarea').evaluate(el => getComputedStyle(el).resize), 'none')
  async function checkWidths() {
    for (const width of [320, 390, 768, 900, 1024, 1440]) {
      await page.setViewportSize({ width, height: 800 })
      assert.ok(await page.locator('.replica-agenda').evaluate(el => el.scrollWidth <= el.clientWidth), 'overflow at ' + width)
    }
  }
  await checkWidths()
  await save.click()
  await page.getByText('Повестка сохранена.').waitFor()
  const saved = new URL(page.url())
  console.log('after save:', saved.pathname + saved.search + saved.hash)
  assert.equal(saved.pathname, '/meetings-intake/')
  assert.match(saved.hash, /^#\/agendas\/[^/]+$/)
  await page.reload()
  await page.getByRole('heading', { name: 'Планёрка e2e' }).first().waitFor({ timeout: 5000 })
  console.log('reload OK')
  await page.getByText('← Все повестки').click()
  const heading = await page.getByRole('heading', { name: 'Сохранённые повестки' }).boundingBox()
  const row = await page.locator('.ra-list li').first().boundingBox()
  assert.ok(row && heading)
  assert.ok(row.y - heading.y - heading.height >= 16)
  await checkWidths()

  const savedLink = page.locator('.ra-saved .ra-agenda-link').first()
  assert.equal(await savedLink.locator('time').count(), 1)
  assert.ok(await savedLink.evaluate(a => a.clientWidth >= a.parentElement!.clientWidth - 2))
  await savedLink.locator('time').click()
  assert.equal(new URL(page.url()).hash, saved.hash)
  await page.getByRole('heading', { name: 'Планёрка e2e' }).first().waitFor()

  const question = board.questions.find(q => q.status === 'open')
  assert.ok(question)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.route(/\/src\/sandboxServices\.ts/, async route => {
    const res = await route.fetch()
    const body = (await res.text()).replace(/async listQuestions\(\)\s*\{\s*return \[\];?/,
      `async listQuestions() { await new Promise(resolve => globalThis.releaseQuestions = resolve); return [${JSON.stringify(question)}];`)
    await route.fulfill({ response: res, body })
  })
  await page.goto(base + '/meetings-intake/?sandbox=1#/agendas/new?questionId=' + question.id)
  await page.reload()
  await page.getByLabel('Название').fill('Черновик')
  await page.getByRole('button', { name: 'Добавить свою тему' }).click()
  await page.locator('.ra-topics li input').first().fill('Вручную')
  await page.getByRole('button', { name: 'Выбрать из прошлых встреч' }).click()
  assert.equal(await page.getByText('Подходящих вопросов или поручений нет.').count(), 0)
  assert.ok(await save.isDisabled())
  await page.evaluate(() => globalThis.releaseQuestions())
  await page.locator('.ra-topics li').nth(1).waitFor({ timeout: 4000 })
  assert.deepEqual(await page.locator('.ra-topics li').evaluateAll(rows =>
    rows.map(row => row.querySelector('input')!.value)), ['Вручную', question.text])
  assert.equal(await page.getByLabel('Название').inputValue(), 'Черновик')
  assert.ok(await save.isEnabled())
  assert.deepEqual(errors, [])
  // 2. A crashing screen shows ErrorState; nav and meetings stay usable.
  const part2Errors: string[] = []
  page = await browser.newPage({ viewport: { width: 390, height: 800 } })
  page.on('pageerror', e => part2Errors.push(e.message))
  await page.route(/\/src\/SourcesScreen\.tsx/, async route => {
    const res = await route.fetch(); const body = await res.text()
    await route.fulfill({ response: res, body: body.replace(/export function SourcesScreen\(\{[\s\S]*?\}\)\s*\{/, m => m + " if (globalThis.__crash !== false) throw new Error('boom')") })
  })
  await page.goto(base + '/meetings-intake/?sandbox=1#/sources')
  const alert = page.getByRole('alert').filter({ hasText: 'не открылся' })
  await alert.waitFor({ timeout: 5000 })
  if (process.env.OUT) { await page.waitForTimeout(400); await page.screenshot({ path: process.env.OUT + '/intake-390-error-state.png' }) }
  await page.evaluate(() => { globalThis.__crash = false })
  await alert.getByRole('button', { name: 'Повторить' }).click()
  await page.getByRole('heading', { level: 1 }).first().waitFor()
  assert.equal(await alert.count(), 0)
  console.log('retry OK')
  await page.evaluate(() => { globalThis.__crash = true })
  await page.getByRole('link', { name: 'Встречи' }).click()
  await page.getByRole('link', { name: 'Реплики' }).click()
  await alert.waitFor()
  await alert.getByRole('button', { name: 'К списку встреч' }).click()
  await page.getByText('Сохранённые встречи').waitFor()
  assert.deepEqual(part2Errors.filter(msg => !msg.includes('boom')), [])
  console.log('home OK; expected boundary errors:', [...new Set(part2Errors)])
  await browser.close()
})().catch(e => { console.error('FAIL', e.message); process.exit(1) })
