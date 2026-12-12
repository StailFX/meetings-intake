// PLAYWRIGHT_MODULE=/absolute/path/to/playwright node tests/audio-import.browser.cjs
const assert = require('node:assert/strict')
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')

async function main() {
  const server = await (await import('vite')).createServer({ optimizeDeps: { include: ['@replica/ui', 'react', 'react-dom/client'] }, server: { host: '127.0.0.1', port: 18589 } })
  await server.listen()
  const browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] })
  try {
    const page = await browser.newPage()
    page.setDefaultTimeout(7500)
    page.on('pageerror', console.error)
    let uploads = 0, polls = 0, deleted = false, saved, recorded = false
    const segments = [
      { id: 'a1', startMs: 5000, endMs: 6500, text: 'Олег проверит договор.' },
      { id: 'a2', startMs: 9000, endMs: 9400, text: 'Хорошо.' },
    ]
    await page.route('**/demo-api/**', async route => {
      const req = route.request()
      const path = new URL(req.url()).pathname.slice('/demo-api'.length)
      const reply = (json, status = 200) => route.fulfill({ json, status })
      if (path === '/session') return reply({ sessionToken: 'test-token' })
      assert.equal(req.headers()['x-replica-session'], 'test-token')
      if (path === '/meetings') return reply({ meetings: [] })
      if (path === '/transcriptions') {
        if (saved) {
          assert.match(req.postDataBuffer().toString(), /name="file"; filename="meeting.webm"/)
          recorded = true
          return reply({ jobId: 'mic', status: 'queued', progress: 0 }, 202)
        }
        assert.match(req.postDataBuffer().toString(), /name="file"; filename="demo.wav"/)
        if (++uploads === 1) return reply({ detail: 'internal failure' }, 500)
        return reply({ jobId: 'j' + uploads, status: 'queued', progress: 0 }, 202)
      }
      if (req.method() === 'DELETE') {
        assert.equal(path, recorded ? '/transcriptions/mic' : '/transcriptions/j2')
        deleted = true
        return route.fulfill({ status: 204 })
      }
      if (path === '/transcriptions/j3/import') {
        if (!saved) {
          saved = req.postDataJSON()
          return reply({}, 500)
        }
        assert.deepEqual(req.postDataJSON(), saved)
        return reply({ meetingId: 'm1', revision: 1, sourceRevisionId: 'r1' })
      }
      assert.equal(path, '/transcriptions/j3')
      return reply(++polls === 1 ? { jobId: 'j3', status: 'processing', progress: 45 }
        : { jobId: 'j3', status: 'done', progress: 100, result: { segments } })
    })
    await page.route('**/fixture', async route => route.fulfill({ contentType: 'text/html', body: await server.transformIndexHtml('/fixture.html', `
      <div id="root"></div><script type="module">
      import React from 'react'
      import {createRoot} from 'react-dom/client'
      import {configureRelease} from '/src/releaseRuntime.ts'
      import Screen from '/src/MeetingImportScreen.tsx'
      configureRelease({local:false, apiBaseUrl:'/demo-api'})
      createRoot(document.querySelector('#root')).render(React.createElement(Screen, {
        shared:true, navigate:path => location.hash = path
      }))
      </script>`) }))
    await page.goto(server.resolvedUrls.local[0] + 'fixture')
    const click = name => page.getByRole('button', { name, exact: true }).click()
    await page.getByRole('tab', { name: 'Аудио' }).click()
    await page.getByLabel('Название').fill('Демо')
    await page.getByLabel('Участники для протокола').fill('Анна, Олег')
    const upload = () => page.locator('input[type=file]').setInputFiles({
      name: 'demo.wav', mimeType: 'audio/wav', buffer: Buffer.from('mock'),
    })
    await upload()
    await page.getByRole('alert').first().waitFor()
    assert.doesNotMatch(await page.locator('body').innerText(), /internal failure/)
    await click('Повторить')
    await page.getByText(/В очереди/).waitFor()
    await click('Отменить')
    await page.locator('input[type=file]').waitFor({ state: 'attached' })
    assert.ok(deleted)
    await upload()
    await page.getByText('Распознавание 45%').waitFor()
    await page.getByText(/00:05/).waitFor()
    await page.getByLabel('Текст реплики 1').fill('Анна проверит договор.')
    await page.getByRole('combobox', { name: 'Говорящий 1' }).click()
    await page.getByRole('option', { name: 'Анна' }).click()
    await click('Сохранить встречу')
    await click('Повторить')
    await page.waitForURL(/#\/meetings\/m1$/)
    assert.deepEqual(saved.speakerMap, { a1: 'Анна' })
    assert.deepEqual(saved.textMap, { a1: 'Анна проверит договор.' })
    assert.deepEqual(saved.participants, ['Анна', 'Олег'])
    await page.reload()
    await page.getByRole('tab', { name: 'Аудио' }).click()
    await click('Записать с микрофона')
    await page.getByRole('timer').filter({ hasText: '00:01' }).waitFor()
    await click('Остановить')
    await page.getByText('В очереди').waitFor()
    assert.ok(recorded)
    await click('Отменить')
    await page.locator('input[type=file]').waitFor({ state: 'attached' })
    console.log('Audio import OK')
  } finally {
    await browser.close()
    await server.close()
  }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
