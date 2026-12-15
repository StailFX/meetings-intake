const assert = require('node:assert/strict')
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')

async function exercise(browser, viewport) {
  const page = await browser.newPage({ viewport, reducedMotion: 'reduce' })
  page.setDefaultTimeout(4500)
  const mobile = viewport.width < 900
  const demo = page.getByRole('region', { name: 'Как из реплики получается поручение' })
  const overview = page.locator('[data-showcase]')
  const action = name => demo.getByRole('button', { name, exact: true })
  async function open(name) {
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
    assert.ok(publish.y >= 0 && publish.y + publish.height <= viewport.height)
  }
  const digest = await open('Сводка')
  for (const detail of ['Илья', 'Собрать список гостей', 'Вера', 'Проверить страницу запуска', '17 декабря']) {
    assert.ok(digest.includes(detail), 'Missing team context in summary: ' + detail)
  }
  const tabTop = () => overview.getByRole('tablist').evaluate(node => node.offsetTop)
  const anchor = mobile ? null : await tabTop()
  const before = await open('Протокол')
  if (!mobile) assert.equal(await tabTop(), anchor, 'tabs must stay in place')
  assert.match(before, estimate)
  assert.match(before, /16 декабря/)
  await demo.getByRole('button', { name: /Срок.*16 декабря/ }).click()
  await page.getByRole('gridcell', { name: /^17 декабря 2026/ }).click()
  const edited = await open('Протокол')
  assert.match(edited, estimate)
  assert.match(edited, /17 декабря/)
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
