const assert = require('node:assert/strict')
const { chromium, webkit } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const url = 'http://127.0.0.1:18865/les'

async function exercise(browser, viewport) {
  const page = await browser.newPage({ viewport, reducedMotion: 'reduce' })
  page.setDefaultTimeout(4500)
  const mobile = viewport.width < 900
  const demo = page.getByRole('region', { name: 'Как из реплики получается поручение' })
  const overview = page.locator('[data-showcase]')
  const button = (root, name) => root.getByRole('button', { name, exact: true })
  const control = name => overview.getByRole(mobile ? 'button' : 'tab', { name, exact: true })
  const panel = name => overview.getByRole(mobile ? 'region' : 'tabpanel', { name, exact: true })
  const summary = button(demo, 'Открыть сводку')

  async function checkDestination(name) {
    await panel(name).waitFor()
    assert.equal(await control(name).getAttribute(mobile ? 'aria-expanded' : 'aria-selected'), 'true')
    assert.ok(await control(name).evaluate(el => el === document.activeElement), 'Focus on ' + name)
    assert.equal(page.url(), url)
  }

  await page.goto(url)
  await demo.waitFor()
  const requests = []
  page.on('request', req => {
    if (/^https?:/.test(req.url())) requests.push(req.url())
  })
  // Leave the overview on a different panel before completing the task.
  await control('Доска').click()
  await panel('Доска').waitFor()
  await button(demo, 'Смета').click()
  for (const step of ['Опубликовать в примере', 'Принять поручение', 'Начать', 'Завершить']) {
    assert.equal(await summary.count(), 0, 'Summary shortcut should appear only after completion')
    await button(demo, step).click()
  }
  assert.equal(await demo.getByRole('status').innerText(), 'Готово')
  await summary.press('Enter')
  await checkDestination('Сводка')
  const digest = panel('Сводка')
  assert.match(await digest.innerText(), /Подготовить смету на запуск/)
  assert.match(await digest.innerText(), /Готово/)
  await button(digest, 'В повестку').click()
  await checkDestination('Повестка')
  const agenda = panel('Повестка')
  assert.match(await agenda.innerText(), /Кто согласует бюджет\?/)
  assert.match(await agenda.innerText(), /Осталось 15 минут/)
  const add = button(agenda, 'Добавить 5 минут')
  const subtract = button(agenda, 'Убрать 5 минут')
  assert.ok(await subtract.isDisabled())
  const buttonY = () => add.evaluate(node => node.offsetTop)
  const initialY = await buttonY()
  for (const value of [10, 15, 20]) {
    await add.press('Enter')
    assert.match(await agenda.innerText(), new RegExp(value + ' из 20 минут'))
    assert.match(await page.locator('.timeline').innerText(), new RegExp(value + ' минут в повестке'))
  }
  assert.ok(await add.isDisabled())
  assert.equal(await buttonY(), initialY)
  await add.press('Enter')
  assert.match(await agenda.innerText(), /20 из 20 минут/)
  assert.match(await agenda.innerText(), /Всё время занято/)
  await subtract.press('Space')
  await button(agenda, 'К сводке').press('Enter')
  await checkDestination('Сводка')
  await button(digest, 'В повестку').click()
  assert.match(await agenda.innerText(), /Осталось 5 минут/)
  await button(agenda, 'К сводке').press('Enter')
  await checkDestination('Сводка')
  await button(digest, 'К поручению').click()
  assert.ok(await demo.evaluate(el => el === document.activeElement))
  assert.equal(await demo.getByRole('status').innerText(), 'Готово')
  assert.equal(await button(demo, 'Смета').getAttribute('aria-pressed'), 'true')
  assert.equal(page.url(), url)
  assert.deepEqual(requests, [])
  await page.close()
}

const launch = process.env.BROWSER === 'webkit' ? webkit.launch() : chromium.launch({ channel: 'chrome' })
launch.then(async browser => {
  try {
    await exercise(browser, { width: 1440, height: 900 })
    await exercise(browser, { width: 375, height: 812 })
    console.log('Completion, summary, agenda and return preserve status, focus and URL')
  } finally { await browser.close() }
}).catch(error => { console.error(error); process.exitCode = 1 })
