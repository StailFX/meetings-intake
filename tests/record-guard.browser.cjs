const assert = require('node:assert/strict')
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const { segments } = require('./fixtures/audio_sample.json')

async function main() {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] })
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    page.setDefaultTimeout(8000)
    const prompts = []
    let accept = false, uploads = 0, logouts = 0
    page.on('dialog', async dialog => {
      prompts.push(dialog.type())
      await (accept ? dialog.accept() : dialog.dismiss())
    })
    await page.route('**/src/dev.tsx*', route => route.fulfill({
      contentType: 'text/javascript',
      body: `import { mountHosted } from '/src/entry.tsx'
        window.System = undefined
        history.pushState(null, '', '#/meetings?source=audio')
        mountHosted(document.getElementById('app'))`,
    }))
    await page.route('**/api/**', route => {
      const path = new URL(route.request().url()).pathname.slice(4)
      const reply = (json, status = 200) => route.fulfill({ json, status })
      if (path === '/session') return reply({ mode: 'team' })
      if (path === '/auth/me') return reply({ mode: 'team', role: 'owner', permissions: ['read'],
        user: { id: '1', name: 'Ольга', email: 'owner@example.org' }, team: { id: 't', name: 'Лес' } })
      if (path === '/auth/logout') { logouts++; return reply({}) }
      if (path === '/meetings') return reply({ meetings: [] })
      if (path === '/transcriptions') return ++uploads === 1 ? reply({}, 500)
        : reply({ jobId: 'mic', status: 'done', progress: 100, result: { segments } })
      if (path === '/transcriptions/mic/import') return reply({ meetingId: 'm1' })
      return reply({}, 404)
    })
    await page.addInitScript(() => {
      window.MediaRecorder = class extends MediaRecorder {
        start(interval) {
          window.mic = this
          super.start(interval)
        }
      }
    })
    await page.goto((process.env.F4_TEST_URL || 'http://localhost:18660') + '/les#/team')
    const click = name => page.getByRole('button', { name, exact: true }).first().click()
    const record = async () => {
      await click('Записать с микрофона')
      await page.getByRole('timer').filter({ hasText: /00:0[1-9]/ }).waitFor()
    }
    const unloadBlocked = () => page.evaluate(() => !dispatchEvent(new Event('beforeunload', { cancelable: true })))
    const download = async () => {
      const [audio] = await Promise.all([page.waitForEvent('download'), click('Скачать запись')])
      assert.equal(audio.suggestedFilename(), 'meeting.webm')
      assert.ok(require('node:fs').statSync(await audio.path()).size > 0)
    }
    const cancel = async confirmed => {
      const count = prompts.length
      accept = confirmed
      await click('Отменить')
      accept = false
      assert.equal(prompts.length, count + 1)
      assert.equal(prompts.pop(), 'confirm')
    }
    await record()
    await cancel(false)
    assert.equal(await page.evaluate(() => mic.state), 'recording')
    assert.equal(await unloadBlocked(), true)
    await cancel(true)
    await page.getByRole('button', { name: 'Записать с микрофона' }).waitFor()
    assert.ok(await page.evaluate(() => mic.stream.getTracks().every(track => track.readyState === 'ended')))
    assert.equal(await unloadBlocked(), false)
    assert.equal(uploads, 0)
    await record()
    assert.equal(await unloadBlocked(), true)
    const original = page.url()
    await page.getByRole('link', { name: 'Команда' }).first().click()
    assert.equal(page.url(), original)
    await Promise.all([page.waitForEvent('dialog'), page.evaluate(() => history.back())])
    await page.waitForURL(original)
    assert.equal(page.url(), original)
    await Promise.all([page.waitForEvent('dialog'), page.evaluate(() => { location.hash = '/board' })])
    await page.waitForURL(original)
    assert.deepEqual(prompts, ['confirm', 'confirm', 'confirm'])
    accept = true
    await page.evaluate(() => history.back())
    await page.waitForURL(/#\/team$/)
    await page.waitForFunction(() => mic.stream.getTracks().every(track => track.readyState === 'ended'))
    assert.equal(await unloadBlocked(), false)
    assert.equal(prompts.length, 4)
    accept = false
    await page.evaluate(() => history.forward())
    await page.waitForURL(original)
    await record()
    await cancel(false)
    await click('Остановить')
    await page.getByRole('alert').first().waitFor()
    await download()
    assert.equal(await unloadBlocked(), true)
    await click('Повторить')
    await page.getByLabel('Название').fill('Демо')
    await click('Сохранить встречу')
    await page.waitForURL(/#\/meetings\/m1$/)
    assert.equal(await unloadBlocked(), false)
    assert.equal(prompts.length, 4)
    await page.evaluate(() => { location.hash = '/meetings?source=audio' })
    await record()
    await page.evaluate(() => mic.dispatchEvent(new Event('error')))
    await cancel(false)
    await download()
    await cancel(true)
    assert.equal(await unloadBlocked(), false)
    await record()
    await page.evaluate(() => mic.dispatchEvent(new BlobEvent('dataavailable', { data: new Blob([new ArrayBuffer(100 * 1024 * 1024)]) })))
    await page.getByRole('alert').filter({ hasText: /100 МБ/ }).waitFor()
    await download()
    assert.equal(uploads, 2)
    const logout = async () => {
      await page.getByRole('button', { name: /Ольга/ }).click()
      await click('Выйти')
    }
    await logout()
    assert.equal(prompts.length, 5)
    assert.equal(logouts, 0)
    accept = true
    if (!await page.getByRole('button', { name: 'Выйти' }).isVisible()) await logout()
    else await click('Выйти')
    await page.locator('input[name=email]').waitFor()
    assert.equal(prompts.length, 6)
    assert.equal(logouts, 1)
    assert.equal(await unloadBlocked(), false)
    console.log('Recording guard OK')
  } finally { await browser.close() }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
