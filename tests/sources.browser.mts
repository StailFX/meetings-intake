import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const { chromium }: typeof import('playwright') = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const base = process.env.F4_TEST_URL || 'http://127.0.0.1:18592'
const id = 'rev:s1'
const href = '/sources/m/segments/rev%3As1'
const meeting = { id: 'm', title: 'Проверка источника', meetingDate: '2026-12-09', timeZone: 'Europe/Moscow',
  participants: [], sourceRevisionId: 'rev', runId: null, mode: null, segmentCount: 2 }
const task = { id: 't', meetingId: 'm', title: 'Сверить срок', status: 'todo', sourceRevisionId: 'rev', source: { meetingId: 'm', segmentId: id } }
const source = { meeting, segmentId: id, segments: [
  { id, text: '🙂 срок и срок', startMs: 0, endMs: 1040 },
  { id: 'rev:s2', text: 'Соседняя фраза.' },
], linkedTasks: [task], linkedQuestions: [{ id: 'q1', status: 'closed', text: 'Кто согласует?' }] }

async function main() {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage()
    page.setDefaultTimeout(30000)
    // Vite serves intake alone. Supply the remote contract to exercise the shell's navigation.
    // A configured preview can also serve SystemJS. Keep it from replacing this test double.
    await page.route('**/vendor/system.min.js', route => route.fulfill({ contentType: 'text/javascript', body: '' }))
    await page.addInitScript(() => {
      const system = {
        async import(url: string) {
          if (!url.includes('followup')) return {}
          return {
            contractVersion: 1,
            mount(node: HTMLElement, { navigate }: { navigate: (path: string) => void }) {
              const heading = document.createElement('h1')
              heading.textContent = 'Сводка команды'
              const link = document.createElement('a')
              link.href = '/sources/m/segments/rev%3As1'
              link.textContent = 'К цитате ↗'
              link.onclick = event => {
                event.preventDefault()
                navigate(link.pathname)
              }
              node.append(heading, link)
              return { unmount: () => node.replaceChildren() }
            },
          }
        },
      }
      Object.assign(window, { System: system })
    })
    let fail = true
    await page.route(url => url.pathname.startsWith('/api/'), (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname)
      if (path === '/api/tasks' && fail) {
        fail = false
        return route.fulfill({ status: 500, json: { detail: 'Ошибка загрузки' } })
      }
      const payloads: Record<string, unknown> = { '/api/session': { ok: true }, '/api/runs': { meetings: [] },
        '/api/tasks': { tasks: [task] }, '/api/questions': { questions: [] },
        '/api/meetings': { meetings: [meeting, { ...meeting, id: 'm2', title: 'Встреча с протоколом', runId: 'r' }] }, '/api/sources/m/segments/rev:s1': source,
        '/api/sources/m/segments/rev:s2': { ...source, segmentId: 'rev:s2' } }
      if (!payloads[path]) throw new Error('Unexpected mocked endpoint: ' + path)
      return route.fulfill({ json: payloads[path] })
    })
    await page.goto(base + href + '?revisionId=rev&quote=срок&start=10&end=14')
    assert.equal(await page.locator('mark').textContent(), 'срок')
    assert.equal(await page.locator('mark').evaluate((node) => node.previousSibling!.textContent), '🙂 срок и ')
    await page.getByText('Говорящий неизвестен', { exact: true }).first().waitFor()
    await page.getByText('0:00.000–0:01.040').waitFor()
    await page.getByText('Соседняя фраза.').waitFor()
    const taskLink = page.getByRole('link', { name: /Сверить срок/ })
    assert.equal(await taskLink.count(), 1)
    assert.equal(await taskLink.getAttribute('href'), '/board/tasks/t')
    assert.ok(await taskLink.evaluate(el => {
      const row = el.closest('li')!.getBoundingClientRect()
      return el.contains(document.elementFromPoint(row.right - 8, row.bottom - 8))
    }))
    await page.getByRole('heading', { name: 'Вопросы', exact: true }).waitFor()
    assert.equal(await page.getByRole('link', { name: /Кто согласует/ }).getAttribute('href'), '/followup')
    assert.equal(await page.locator('.rs-seg-focus').getAttribute('href'), '/sources/m/segments/rev%3As2')

    await page.goto(base + '/followup')
    const summarySource = page.getByRole('link', { name: 'К цитате ↗' }).first()
    await summarySource.waitFor()
    await summarySource.click()
    await page.waitForURL(/\/sources\/m\/segments\/rev%3As1\?returnTo=%2Ffollowup$/)
    const returnToSummary = page.getByRole('link', { name: '← Вернуться к сводке' })
    assert.equal(await returnToSummary.getAttribute('href'), '/followup')
    await returnToSummary.click()
    await page.getByRole('heading', { name: 'Сводка команды' }).waitFor()

    await page.goto(base + '/followup?scope=team')
    await summarySource.click()
    await page.locator('.rs-seg-focus').click()
    await page.reload()
    await page.locator('.rs-segment-active[data-segment-id="rev:s2"]').waitFor()
    assert.equal(await returnToSummary.getAttribute('href'), '/followup?scope=team')
    await returnToSummary.click()
    assert.equal(page.url(), base + '/followup?scope=team')

    await page.goto(base + href + '?returnTo=%2Fboard%2Ftasks%2Ft')
    const returnToBoard = page.getByRole('link', { name: '← Вернуться к доске' })
    assert.equal(await returnToBoard.getAttribute('href'), '/board/tasks/t')
    assert.equal(await page.locator('.rs-seg-focus').getAttribute('href'), '/sources/m/segments/rev%3As2?returnTo=%2Fboard%2Ftasks%2Ft')
    await page.goto(base + href + '?returnTo=https%3A%2F%2Fevil.example%2F')
    await page.locator('.rs-segment-active').waitFor()
    assert.equal(await page.getByRole('link', { name: /Вернуться к/ }).count(), 0)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(base + href + '?ff_followup=0')
    await page.locator('.rs-segment-active').waitFor()
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))))
    assert.equal(await page.evaluate(() => scrollY), 0, 'already visible source should not move the page')
    await page.getByText('Кто согласует?', { exact: true }).waitFor()
    assert.equal(await page.getByRole('link', { name: /Кто согласует/ }).count(), 0)
    const original = source.segments
    source.segments = [...Array.from({ length: 20 }, (_, i) => ({ id: 'before-' + i, text: 'Реплика перед цитатой.' })), ...original]
    await page.goto(base + href + '?quote=срок&start=10&end=14')
    await page.waitForFunction(() => {
      const mark = document.querySelector('.rs-segment-active mark')?.getBoundingClientRect()
      return mark && scrollY > 0 && mark.top >= document.querySelector('.rs-side')!.getBoundingClientRect().bottom && mark.bottom <= innerHeight
    })
    source.segments = original
    await page.goto(base + href + '?revisionId=other')
    await page.getByRole('alert').waitFor()
    assert.equal(await page.getByText(source.segments[0].text).count(), 0)
    await page.goto(base + '/sources')
    await page.getByRole('heading', { name: meeting.title }).waitFor()
    for (const width of [1440, 1280, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 844 })
      const buttons = await page.locator('.rs-meeting-card .rs-row-actions button').evaluateAll(elements => elements.map(el => {
        const text = document.createRange()
        const label = el.querySelector(':scope > span')
        if (!label || !label.textContent.trim() || label.textContent !== el.textContent) return false
        text.selectNodeContents(label)
        const box = el.getBoundingClientRect()
        return text.getClientRects().length === 1 && box.width >= text.getBoundingClientRect().width &&
          text.getBoundingClientRect().left >= box.left && text.getBoundingClientRect().right <= box.right &&
          box.left >= 0 && box.right <= innerWidth && box.height >= 44
      }))
      assert.deepEqual(buttons, [true, true, true, true], 'meeting actions at ' + width)
    }
    await page.goto(base + '/agendas/new')
    await page.getByRole('button', { name: 'Выбрать из прошлых встреч' }).click()
    await page.getByRole('alert').getByRole('button', { name: 'Повторить' }).click()
    await page.getByRole('button', { name: 'Добавить: ' + task.title, exact: true }).click()
    assert.equal(await page.getByRole('link', { name: 'Открыть исходную реплику' }).getAttribute('href'), href + '?revisionId=rev')
    console.log('Chrome passed: evidence range, timing, neighboring segment, wrong revision, import-only list, agenda retry and source link.')
  } finally { await browser.close() }
}
main().catch((error) => { console.error(error); process.exitCode = 1 })
