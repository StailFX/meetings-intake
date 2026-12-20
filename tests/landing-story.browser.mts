import type { Browser, ViewportSize } from 'playwright'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const { chromium }: typeof import('playwright') = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')

async function exercise(browser: Browser, viewport: ViewportSize) {
  const page = await browser.newPage({ viewport, reducedMotion: 'reduce' })
  page.setDefaultTimeout(4500)
  const mobile = viewport.width < 900
  const demo = page.getByRole('region', { name: 'Как из реплики получается поручение' })
  const overview = page.locator('[data-showcase]')
  const action = (name: string) => demo.getByRole('button', { name, exact: true })
  async function open(name: string) {
    const control = overview.getByRole(mobile ? 'button' : 'tab', { name, exact: true })
    const attr = mobile ? 'aria-expanded' : 'aria-selected'
    if (await control.getAttribute(attr) !== 'true') await control.click()
    const panel = overview.getByRole(mobile ? 'region' : 'tabpanel', { name, exact: true })
    await panel.waitFor()
    return panel.innerText()
  }

  await page.goto('http://127.0.0.1:18865/les')
  await action('Смета').click()
  const estimate = /Подготовить смету на запуск/
  if (mobile) {
    const publish = await action('Опубликовать в примере').boundingBox()
    assert.ok(publish)
  assert.ok(publish.y >= 0 && publish.y + publish.height <= viewport.height)
  }
  const now = new Date()
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
  const addDaysIso = (n: number) => {
    const d = new Date(local.getTime())
    d.setUTCDate(d.getUTCDate() + n)
    return d.toISOString().slice(0, 10)
  }
  const wedDelta = (3 - local.getUTCDay() + 7) % 7 || 7
  const wedIso = addDaysIso(wedDelta)
  const thuIso = addDaysIso(wedDelta + 1)
  const ruDayMonth = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', timeZone: 'UTC' })
  const digest = await open('Сводка')
  for (const detail of ['Илья', 'Собрать список гостей', 'Вера', 'Проверить страницу запуска', ruDayMonth(addDaysIso(2))]) {
    assert.ok(digest.includes(detail), 'Missing team context in summary: ' + detail)
  }
  const tabTop = () => overview.getByRole('tablist').evaluate((node: HTMLElement) => node.offsetTop)
  const anchor = mobile ? null : await tabTop()
  const before = await open('Протокол')
  if (!mobile) assert.equal(await tabTop(), anchor, 'tabs must stay in place')
  assert.match(before, estimate)
  assert.match(before, new RegExp(ruDayMonth(wedIso)))
  await demo.getByRole('button', { name: new RegExp(`Срок.*${ruDayMonth(wedIso)}`) }).click()
  await page.locator(`[role="gridcell"][data-date="${thuIso}"]`).click()
  const edited = await open('Протокол')
  assert.match(edited, estimate)
  assert.match(edited, new RegExp(ruDayMonth(thuIso)))
  assert.match(await open('Реплики'), /Анна, к среде подготовь смету на запуск/)

  for (const step of ['Опубликовать в примере', 'Принять поручение', 'Начать', 'Завершить']) {
    await action(step).click()
  }
  for (const view of ['Сводка', 'Доска']) {
    const text = await open(view)
    assert.match(text, estimate)
    assert.match(text, /Готово/)
  }
  await overview.getByRole('button', { name: 'К поручению', exact: true }).click()
  assert.ok(await demo.evaluate(el => document.activeElement === el))
  assert.equal(await demo.getByRole('status').innerText(), 'Готово')
  await action('Без срока').click()
  const untimed = await open('Протокол')
  assert.match(untimed, /Запросить у клиента исходники баннеров/)
  assert.match(untimed, /Без срока/)
  assert.doesNotMatch(untimed, estimate)
  await page.close()
}

chromium.launch({ channel: 'chrome' }).then(async browser => {
  try {
    await exercise(browser, { width: 1440, height: 900 })
    await exercise(browser, { width: 390, height: 844 })
    console.log('Meeting story, corrected date, source, completion and return focus passed')
  } finally { await browser.close() }
}).catch(error => { console.error(error); process.exitCode = 1 })
