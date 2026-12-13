// Run the F1 preview with a local API proxy and VITE_PROTOCOL_URL pointing to F2.
const assert = require('node:assert/strict')
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const chooseMeetingDate = require('./meeting-date.cjs')
const fixture = require('../fixtures/transcript_v1_sample.json')

const base = process.env.F1_IMPORT_URL || 'http://127.0.0.1:18564'
const meetingList = `${base}/meetings`

async function checkSegmentLinks(page) {
  const initial = page.viewportSize()
  const first = page.getByRole('link', { name: 'Открыть реплику 1', exact: true })
  const href = await first.getAttribute('href')
  assert.match(href, /\/sources\/[^/]+\/segments\/[^/]+%3As1$/)
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await first.focus()
    const layout = await first.evaluate(link => {
      const box = link.getBoundingClientRect()
      const row = link.closest('li').getBoundingClientRect()
      const style = getComputedStyle(link)
      return {
        height: box.height,
        fits: box.left >= row.left && box.right <= row.right && document.documentElement.scrollWidth <= innerWidth,
        decoration: style.textDecorationLine,
        focus: link === document.activeElement && style.outlineStyle !== 'none',
        icon: Boolean(link.querySelector('svg')),
      }
    })
    assert.ok(layout.height >= 44 && layout.fits && layout.focus && layout.icon, JSON.stringify({ width, layout }))
    assert.equal(layout.decoration, 'none')
    assert.equal(await first.getAttribute('href'), href)
    assert.equal(await page.locator('.ri-segments li').first().locator('p').textContent(), 'Смету к пятнице.')
  }
  await page.setViewportSize(initial)
}

async function selectFile(page, name, mimeType, source) {
  await page.getByRole('tab', { name: 'Файл' }).click()
  await page.getByRole('tabpanel').locator('input[type="file"]').setInputFiles({ name, mimeType, buffer: Buffer.from(source) })
}

async function main() {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage()
    await page.goto(meetingList)
    await page.getByText('Пока нет сохранённых встреч.').waitFor()
    await page.getByLabel('Название').fill('Контрольный импорт Glossa')
    await chooseMeetingDate(page, '2026-12-09')
    await page.getByLabel('Участники для протокола').fill('Анна, Олег')
    await selectFile(page, 'broken.json', 'application/json', '{"words":[')
    await page.getByRole('button', { name: 'Сохранить встречу' }).click()
    await page.getByRole('alert').waitFor()
    assert.equal(await page.getByLabel('Название').inputValue(), 'Контрольный импорт Glossa')
    await page.getByText('Пока нет сохранённых встреч.').waitFor()

    await selectFile(page, 'glossa.json', 'application/json', JSON.stringify(fixture.input.glossa))
    await page.getByRole('button', { name: 'Предпросмотр' }).click()
    await page.getByText('Смету к пятнице.', { exact: true }).waitFor()
    await page.getByText('0–1.04 с', { exact: true }).waitFor()
    await page.getByRole('button', { name: 'Сохранить встречу' }).click()
    await page.waitForURL(/\/meetings\/[\w-]+$/)
    const savedUrl = page.url()
    await page.reload()
    await page.getByRole('heading', { name: 'Контрольный импорт Glossa' }).waitFor()
    await checkSegmentLinks(page)
    await page.getByRole('link', { name: 'Открыть реплику 1' }).click()
    await page.getByRole('heading', { name: 'Исходная реплика' }).waitFor()
    const evidenceUrl = page.url()
    await page.reload()
    assert.equal(await page.locator('blockquote').textContent(), 'Смету к пятнице.')
    await page.getByText('После реплики: Договор?', { exact: true }).waitFor()
    await page.getByRole('link', { name: 'К встрече' }).click()
    await page.waitForURL(savedUrl)

    const openProtocol = page.getByRole('link', { name: 'Открыть протокол' })
    await page.getByRole('button', { name: 'Подготовить черновик протокола' }).click()
    await openProtocol.waitFor()
    const firstProtocolUrl = await openProtocol.getAttribute('href')
    await page.reload()
    await page.getByRole('button', { name: 'Подготовить черновик протокола' }).click()
    await openProtocol.waitFor()
    assert.equal(await openProtocol.getAttribute('href'), firstProtocolUrl)
    await openProtocol.click()
    await page.getByRole('article', { name: 'Смету к пятнице.' }).waitFor()
    const runId = new URL(page.url()).searchParams.get('runId')
    assert.ok(runId)
    const run = await (await page.request.get(new URL(`/api/runs/${runId}`, page.url()).href)).json()
    assert.deepEqual(run.participants, ['Анна', 'Олег'])
    assert.equal(run.meetingDate, '2026-12-09')
    assert.equal(run.timeZone, 'Europe/Moscow')
    assert.deepEqual(run.segments.map((segment) => segment.text), ['Смету к пятнице.', 'Договор?'])

    await page.goto(meetingList)
    await page.getByRole('link', { name: 'Контрольный импорт Glossa' }).waitFor()
    await page.getByLabel('Название').fill('Контрольный TXT')
    await selectFile(page, 'draft.txt', 'text/plain', '\uFEFFПервая строка\r\nВторая строка')
    await page.getByRole('button', { name: 'Сохранить встречу' }).click()
    await page.waitForURL(/\/meetings\/[\w-]+$/)
    await page.getByText('Вторая строка', { exact: true }).waitFor()

    await page.goto(meetingList)
    await page.getByLabel('Название').fill('Контрольная вставка')
    await page.getByLabel('Расшифровка', { exact: true }).fill('Анна: Согласовать макет.')
    await page.getByRole('button', { name: 'Сохранить встречу' }).click()
    await page.waitForURL(/\/meetings\/[\w-]+$/)
    await page.getByText('Анна: Согласовать макет.', { exact: true }).waitFor()
    const revisionOne = await page.getByRole('link', { name: 'Открыть реплику 1' }).getAttribute('href')
    await page.getByLabel('Участники для протокола').fill('Анна')
    await page.getByRole('button', { name: 'Сохранить участников' }).click()
    await page.getByText(/Редакция 2/).waitFor()
    const revisionTwo = await page.getByRole('link', { name: 'Открыть реплику 1' }).getAttribute('href')
    assert.notEqual(revisionOne, revisionTwo)
    const [oldSpeaker, newSpeaker] = await page.evaluate(async (links) => {
      const { getSegment } = await import('/src/meetingStorage.ts')
      return Promise.all(links.map(async (link) => {
        const [, , id, , segmentId] = new URL(link, location.origin).pathname.split('/')
        return (await getSegment(id, decodeURIComponent(segmentId))).speakerId
      }))
    }, [revisionOne, revisionTwo])
    assert.equal(oldSpeaker, null)
    assert.equal(newSpeaker, 'Анна')
    assert.equal(new URL(revisionTwo, base).pathname.match(/%3A/gi)?.length, 1)
    await page.goto(new URL(revisionOne, base).href)
    assert.equal(await page.locator('blockquote').textContent(), 'Анна: Согласовать макет.')
    await page.goto(meetingList)
    await page.getByRole('link', { name: 'Контрольная вставка' }).waitFor()
    assert.equal(await page.locator('.ri-list li').count(), 3)
    console.log(JSON.stringify({ inputs: ['text', 'txt', 'glossa-json'], invalidJsonRejected: true, evidenceUrl, runId, protocolReplay: true }))
  } finally { await browser.close() }
}

module.exports = { checkSegmentLinks }
if (require.main === module) main().catch((error) => { console.error(error); process.exitCode = 1 })
