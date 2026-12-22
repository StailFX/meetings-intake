import audioSample from './fixtures/audio_sample.json' with { type: 'json' }
// PLAYWRIGHT_MODULE=/absolute/path/to/playwright node tests/audio-import.browser.mts
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const { chromium }: typeof import('playwright') = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')

async function main() {
  const server = await (await import('vite')).createServer({ optimizeDeps: { include: ['@replica/ui', 'react', 'react-dom/client'] }, server: { host: '127.0.0.1', port: 18589 } })
  await server.listen()
  const browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] })
  try {
    const page = await browser.newPage()
    page.setDefaultTimeout(7500)
    const pageErrors: string[] = []
    page.on('pageerror', error => pageErrors.push(error.message))
    let uploads = 0, polls = 0, deleted = false, recorded = false
    const { segments } = audioSample
    let saved: { speakerMap: Record<string, string>, textMap: Record<string, string>, participants: string[] } | undefined
    let releaseUpload!: () => void
    const uploadReady = new Promise<void>(resolve => { releaseUpload = resolve })
    let releaseList!: () => void
    const listReady = new Promise<void>(resolve => { releaseList = resolve })
    await page.route('**/demo-api/**', async route => {
      const req = route.request()
      const path = new URL(req.url()).pathname.slice('/demo-api'.length)
      const reply = (json: unknown, status = 200) => route.fulfill({ json, status })
      if (path === '/session') return reply({ sessionToken: 'test-token' })
      assert.equal(req.headers()['x-replica-session'], 'test-token')
      if (path === '/meetings') { await listReady; return reply({ meetings: [] }) }
      if (path === '/transcriptions') {
        if (saved) {
          assert.match(req.postDataBuffer()?.toString() ?? '', /name="file"; filename="meeting.webm"/)
          recorded = true
          return reply({ jobId: 'mic', status: 'queued', progress: 0 }, 202)
        }
        assert.match(req.postDataBuffer()?.toString() ?? '', /name="file"; filename="demo.wav"/)
        if (++uploads === 1) return reply({ detail: 'internal failure' }, 500)
        if (uploads === 2) await uploadReady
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
        shared:true, initialSource:location.hash ? 'audio' : undefined, navigate:path => location.hash = path
      }))
      </script>`) }))
    await page.goto(server.resolvedUrls!.local[0] + 'fixture')
    const nativeDialogs: string[] = []
    page.on('dialog', dialog => { nativeDialogs.push(dialog.type()); return dialog.dismiss() })
    const cancelImport = async (confirmed: boolean, whileOpen?: () => Promise<void>) => {
      const trigger = page.getByRole('button', { name: 'Отменить', exact: true })
      await trigger.click()
      const dialog = page.getByRole('alertdialog', { name: 'Отменить импорт?' })
      await dialog.waitFor()
      assert.ok(await dialog.evaluate(node => node.scrollWidth <= node.clientWidth && node.getBoundingClientRect().right <= innerWidth))
      await whileOpen?.()
      await dialog.getByRole('button', { name: confirmed ? 'Отменить импорт' : 'Остаться', exact: true }).click()
      await dialog.waitFor({ state: 'hidden' })
      if (!confirmed) assert.ok(await trigger.evaluate(node => node === document.activeElement))
      assert.deepEqual(nativeDialogs, [])
    }
    const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
    await page.getByText('Загрузка встреч…').waitFor()
    assert.equal(await page.getByText('Пока нет сохранённых встреч.').count(), 0)
    releaseList()
    await page.getByText('Пока нет сохранённых встреч.').waitFor()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const checkWidth = async (width: number) => {
      await page.setViewportSize({ width, height: 800 })
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'overflow at ' + width)
    }
    await checkWidth(320)
    await click('Сохранить встречу')
    await page.getByText('Укажите название встречи.').waitFor()
    assert.ok(await page.locator('form').evaluate((form: HTMLFormElement) => form.noValidate))
    await page.getByRole('tab', { name: 'Текст' }).press('End')
    const audio = page.getByRole('tab', { name: 'Аудио' })
    assert.equal(await audio.getAttribute('aria-selected'), 'true')
    assert.ok((await audio.boundingBox())!.y < (await page.getByLabel('Название').boundingBox())!.y)
    for (const width of [320, 768, 1440, 320]) await checkWidth(width)
    await page.getByLabel('Название').fill('Демо')
    await page.getByLabel('Участники для протокола').fill('Анна, Олег')
    const upload = () => page.locator('input[type=file]').setInputFiles({
      name: 'demo.wav', mimeType: 'audio/wav', buffer: Buffer.from('mock'),
    })
    await upload()
    await page.getByRole('alert').first().waitFor()
    assert.doesNotMatch(await page.locator('body').innerText(), /internal failure/)
    await click('Повторить')
    const bar = page.getByRole('progressbar')
    await cancelImport(true, async () => {
      releaseUpload()
      await page.getByText(/В очереди/).waitFor()
      assert.equal(await bar.getAttribute('aria-busy'), 'true')
      assert.equal((await bar.boundingBox())!.height, 14)
      assert.equal(await page.getByRole('tab', { name: 'Текст' }).isDisabled(), true)
    })
    await page.locator('input[type=file]').waitFor({ state: 'attached' })
    assert.ok(deleted)
    assert.equal(await page.getByLabel('Название').inputValue(), 'Демо')
    assert.ok(await page.getByRole('tab', { name: 'Текст' }).isEnabled())
    await upload()
    await page.getByRole('progressbar', { name: 'Распознавание речи' }).waitFor()
    assert.equal(await bar.getAttribute('aria-valuenow'), '45')
    assert.equal((await page.locator('body').innerText()).match(/45%/g)?.length, 1)
    await page.getByText(/00:05/).waitFor()
    const fileName = page.getByText('demo.wav', { exact: true })
    assert.ok(await fileName.isVisible())
    assert.equal(await fileName.getAttribute('title'), null)
    const saveButtons = page.getByRole('button', { name: 'Сохранить встречу' })
    const saveButton = saveButtons.first()
    const firstLine = page.getByLabel('Текст реплики 1', { exact: true })
    for (const width of [1366, 320]) {
      await page.setViewportSize({ width, height: 768 })
      await page.evaluate(() => window.scrollTo(0, 0))
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      const box = await saveButton.boundingBox()
      assert.ok(box)
      assert.ok(box.y >= 0 && box.y + box.height <= 768)
      assert.ok(await page.getByText('Говорящий', { exact: true }).first().isVisible())
      if (width === 1366) {
        const title = await page.getByLabel('Название').boundingBox()
        const participants = await page.getByLabel('Участники для протокола').boundingBox()
        assert.ok(title && participants)
        assert.equal(title.y, participants.y)
        assert.ok((await firstLine.boundingBox())!.y < 768)
      }
      await click('Проверить реплики')
      assert.ok(await firstLine.evaluate(el => el === document.activeElement))
      await firstLine.click({ trial: true })
    }
    assert.equal(await saveButton.evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(16, 63, 54)')
    await page.getByLabel('Название').fill('')
    await saveButton.click()
    const missingTitle = page.getByRole('alert').filter({ hasText: 'Укажите название встречи.' })
    await missingTitle.waitFor()
    assert.ok((await missingTitle.boundingBox())!.y < (await page.getByLabel('Название').boundingBox())!.y)
    await page.getByLabel('Название').fill('Демо')
    await page.getByLabel('Текст реплики 1').fill('Анна проверит договор.')
    await page.getByRole('combobox', { name: 'Говорящий 1' }).click()
    await page.getByRole('option', { name: 'Анна' }).click()
    await saveButtons.last().click()
    await click('Повторить')
    await page.waitForURL(/#\/meetings\/m1$/)
    assert.ok(saved)
    assert.deepEqual(saved.speakerMap, { a1: 'Анна' })
    assert.deepEqual(saved.textMap, { a1: 'Анна проверит договор.' })
    assert.deepEqual(saved.participants, ['Анна', 'Олег'])
    await page.reload()
    await page.getByRole('button', { name: 'Записать с микрофона' }).waitFor()
    assert.equal(await audio.getAttribute('aria-selected'), 'true')
    await click('Записать с микрофона')
    await page.getByRole('timer').filter({ hasText: '00:01' }).waitFor()
    await click('Остановить')
    await page.getByText('В очереди').waitFor()
    assert.ok(recorded)
    deleted = false
    await cancelImport(false)
    assert.equal(deleted, false)
    assert.ok(await page.getByText('В очереди').isVisible())
    await cancelImport(true)
    await page.locator('input[type=file]').waitFor({ state: 'attached' })
    assert.ok(deleted)
    assert.deepEqual(pageErrors, [])
    console.log('Audio import OK')
  } finally {
    await browser.close()
    await server.close()
  }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
