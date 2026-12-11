const assert = require('node:assert/strict')
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const base = process.env.F4_TEST_URL || 'http://127.0.0.1:18592'
const id = 'rev:s1'
const href = '/sources/m/segments/rev%3As1'
const meeting = { id: 'm', title: 'Проверка источника', meetingDate: '2026-12-09', timeZone: 'Europe/Moscow',
  participants: [], sourceRevisionId: 'rev', runId: null, mode: null, segmentCount: 2 }
const task = { id: 't', meetingId: 'm', title: 'Сверить срок', status: 'todo', sourceRevisionId: 'rev', source: { meetingId: 'm', segmentId: id } }
const source = { meeting, segmentId: id, segments: [
  { id, text: '🙂 срок и срок', startMs: 0, endMs: 1040 },
  { id: 'rev:s2', text: 'Соседняя фраза.' },
], linkedTasks: [], linkedQuestions: [] }

async function main() {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage()
    page.setDefaultTimeout(5000)
    let fail = true
    await page.route('**/api/**', (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname)
      if (path === '/api/tasks' && fail) {
        fail = false
        return route.fulfill({ status: 500, json: { detail: 'Ошибка загрузки' } })
      }
      const payloads = { '/api/session': { ok: true }, '/api/runs': { meetings: [] },
        '/api/tasks': { tasks: [task] }, '/api/questions': { questions: [] },
        '/api/meetings': { meetings: [meeting] }, '/api/sources/m/segments/rev:s1': source }
      if (!payloads[path]) throw new Error('Unexpected mocked endpoint: ' + path)
      return route.fulfill({ json: payloads[path] })
    })
    await page.goto(base + href + '?revisionId=rev&quote=срок&start=10&end=14')
    assert.equal(await page.locator('mark').textContent(), 'срок')
    assert.equal(await page.locator('mark').evaluate((node) => node.previousSibling.textContent), '🙂 срок и ')
    await page.getByText('Говорящий неизвестен', { exact: true }).first().waitFor()
    await page.getByText('0:00.000–0:01.040').waitFor()
    await page.getByText('Соседняя фраза.').waitFor()
    await page.goto(base + href + '?revisionId=other')
    await page.getByRole('alert').waitFor()
    assert.equal(await page.getByText(source.segments[0].text).count(), 0)
    await page.goto(base + '/sources')
    await page.getByRole('heading', { name: meeting.title }).waitFor()
    await page.goto(base + '/agendas/new')
    await page.getByRole('button', { name: 'Выбрать из прошлых встреч' }).click()
    await page.getByRole('alert').getByRole('button', { name: 'Повторить' }).click()
    await page.getByRole('button', { name: 'Добавить: ' + task.title, exact: true }).click()
    assert.equal(await page.getByRole('link', { name: 'Открыть исходную реплику' }).getAttribute('href'), href + '?revisionId=rev')
    console.log('Chrome passed: evidence range, timing, neighboring segment, wrong revision, import-only list, agenda retry and source link.')
  } finally { await browser.close() }
}
main().catch((error) => { console.error(error); process.exitCode = 1 })
