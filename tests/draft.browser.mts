import type { Browser } from 'playwright'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const { chromium }: typeof import('playwright') = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const base = process.env.F4_TEST_URL || 'http://localhost:18664'

async function run(browser: Browser) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  page.setDefaultTimeout(7000)
  const field = (name: string) => page.getByLabel(name, { exact: true })
  const link = (name: string) => page.getByRole('link', {name, exact:true}).click()
  const button = (name: string) => page.getByRole('button', {name, exact:true}).click()
  await page.goto(base + '/meetings')
  const title = field('Название'), text = field('Расшифровка')
  for (const width of [961, 1024, 1190, 1366, 1920]) {
    await page.setViewportSize({width,height:900})
    await title.waitFor()
    const { gap, overflow } = await page.locator('.ri-grid-2 input[role=combobox]').evaluate(zone => {
      const right = (selector: string) => document.querySelector(selector)!.getBoundingClientRect().right
      return {
        gap: Math.abs(right('.replica-import') - right('.rs-top-controls')),
        overflow: zone.scrollWidth - zone.clientWidth,
      }
    })
    const [preview, save] = await page.locator('.ri-form-footer button').evaluateAll(nodes =>
      nodes.map(node => node.getBoundingClientRect().toJSON()))
    if (save.top > preview.bottom) assert.ok(Math.abs(preview.width - save.width) <= 1, 'Uneven stacked buttons at ' + width)
    assert.ok(gap <= 1 && overflow <= 1, JSON.stringify({ width, gap, overflow }))
  }
  await page.setViewportSize({width:390,height:844})
  await title.fill('Планёрка')
  await text.fill('Анна: Сверить смету')
  await field('Участники для протокола').fill('Анна')
  await link('Сводка')
  await page.getByRole('heading', {name:'Сводка команды'}).waitFor()
  await link('Встречи')
  assert.equal(await title.inputValue(), 'Планёрка')
  assert.equal(await text.inputValue(), 'Анна: Сверить смету')
  assert.equal(await field('Участники для протокола').inputValue(), 'Анна')
  await text.fill(Array.from({length:501}, (_, i) => 'Анна: Пункт ' + i).join('\n'))
  await button('Предпросмотр')
  await page.getByText(/501.*500/).first().waitFor()
  await button('Сохранить встречу')
  await page.waitForURL(/meetings\/[^/]+$/)
  assert.ok(await page.getByRole('button',{name:'Подготовить черновик протокола'}).isDisabled())
  await link('Встречи')
  assert.equal(await title.inputValue(), '')
  assert.equal(await text.inputValue(), '')
  await title.fill('Проверка конкурирующих сохранений')
  await text.fill('Первая версия')
  let release!: () => void, started!: () => void
  const pause = new Promise<void>(resolve => { release = resolve })
  const saving = new Promise<void>(resolve => { started = resolve })
  await page.route('**/api/meetings', async route => {
    if (route.request().method() === 'POST') { started(); await pause }
    await route.continue()
  })
  const response = page.waitForResponse(r => r.url().endsWith('/api/meetings') && r.request().method() === 'POST')
  await button('Сохранить встречу')
  await saving
  await link('Сводка')
  await page.getByRole('heading', {name:'Сводка команды'}).waitFor()
  await link('Встречи')
  await text.fill('Новая версия')
  release()
  assert.equal((await response).status(), 200)
  await link('Сводка')
  await page.getByRole('heading', {name:'Сводка команды'}).waitFor()
  await link('Встречи')
  assert.equal(await text.inputValue(), 'Новая версия')
  await page.getByRole('combobox', {name:'Участник (мобильный)'}).click()
  await page.getByRole('option', {name:'Олег',exact:true}).click()
  assert.equal(await text.inputValue(), '')
  assert.equal(await title.inputValue(), '')
  await title.fill('Отмена смены участника')
  await text.fill('Черновик Олега')
  const actor = page.getByRole('combobox', {name:'Участник (мобильный)'})
  const switchActor = async () => {
    await actor.click()
    await page.getByRole('option', {name:'Анна',exact:true}).click()
  }
  await page.route('**/api/transcriptions', route => route.fulfill({ status: 500, json: {} }))
  await page.getByRole('tab', {name:'Аудио'}).click()
  await page.locator('input[type=file]').setInputFiles({
    name: 'draft.wav', mimeType: 'audio/wav', buffer: Buffer.from('mock'),
  })
  await page.getByText('draft.wav', {exact:true}).waitFor()
  await switchActor()
  const dialog = page.getByRole('alertdialog', {name:'Сменить участника?'})
  await dialog.waitFor()
  await page.keyboard.press('Escape')
  await dialog.waitFor({state:'hidden'})
  assert.ok(await actor.evaluate(node => node === document.activeElement))
  assert.ok(await page.getByText('draft.wav', {exact:true}).isVisible())
  assert.equal(await page.getByLabel('Название').inputValue(), 'Отмена смены участника')
  await switchActor()
  await dialog.getByRole('button', {name:'Сменить участника'}).click()
  assert.equal(await text.inputValue(), '')
  assert.equal(await title.inputValue(), '')
  console.log('Draft, limits, delayed response and identity isolation passed')
}
;(async()=>{const browser=await chromium.launch({channel:'chrome'})
  try { await run(browser) } finally { await browser.close() }
})().catch(err=>{console.error(err);process.exitCode=1})
