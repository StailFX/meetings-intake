const assert = require('node:assert/strict')
const engines = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const engine = process.env.BROWSER || 'chromium'

async function verify(browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.setDefaultTimeout(5500)
  await page.goto('http://127.0.0.1:18865/les')
  const demo = page.getByRole('region', { name: 'Как из реплики получается поручение' })
  const button = name => demo.getByRole('button', { name, exact: true })
  const play = () => button('Прослушать реплику').click()
  const cue = part => page.waitForFunction(value =>
    document.querySelector('[data-highlight]')?.getAttribute('data-highlight') === value, part)
  const clear = async () => assert.equal(await demo.getAttribute('data-highlight'), null)
  for (const [label, order] of [
    ['Смета', ['name', 'date', 'action']],
    ['Афиша', ['name', 'action', 'date']],
    ['Анонс', ['name', 'date', 'action']],
  ]) {
    await button(label).click()
    await play()
    for (const part of order) {
      await cue(part)
      assert.ok(await demo.locator('[data-part=' + part + ']').isVisible())
      assert.ok(await demo.locator('[data-field=' + part + ']').isVisible())
    }
    await page.waitForFunction(() => document.querySelector('audio').ended)
    await clear()
    assert.equal(await demo.getByRole('status').innerText(), 'Черновик')
  }
  await play()
  await cue('name')
  await button('Пауза').click()
  await clear()
  await play()
  await cue('date')
  await button('К цитате').click()
  await clear()
  assert.ok(await demo.locator('audio').evaluate(audio => audio.paused))
  await button('Вернуться к поручению').click()
  await button('Сначала').click()
  await play()
  await cue('name')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForFunction(() => document.querySelector('audio').currentTime > 1.6)
  await clear()
  await button('Без срока').click()
  await clear()
  assert.equal(await demo.locator('audio').count(), 0)
  assert.deepEqual(errors, [])
  console.log('Three synchronized tracks, pause, replay, source, reduced motion and silent example passed in', engine)
}
engines[engine].launch(engine === 'chromium' ? { channel: 'chrome' } : {}).then(async browser => {
  try { await verify(browser) } finally { await browser.close() }
}).catch(error => { console.error(error); process.exitCode = 1 })
