// Run Vite, then invoke this file with PLAYWRIGHT_MODULE pointing to playwright-core.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const { chromium }: typeof import('playwright') = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')

async function main() {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage()
    const pageErrors: string[] = []
    page.on('pageerror', (error) => pageErrors.push(error.message))
    await page.goto(process.env.F1_STORAGE_URL || 'http://127.0.0.1:18563/')
    const result = await page.evaluate(async () => {
      const { getMeeting, getSegment, listMeetings, saveMeeting, MeetingImportConflict } =
        await import(String('/src/meetingStorage.ts')) as typeof import('../src/meetingStorage')
      const segment = {
        id: 's1', ordinal: 1, rawText: 'Анна подготовит макет.',
        startMs: 125, endMs: 689, speakerId: null,
      }
      const input = {
        title: 'Планёрка', meetingDate: '2026-12-12', timeZone: 'Europe/Moscow',
        participants: ['Анна'],
        transcript: {
          sourceKind: 'glossa-json' as const, timingOrigin: 'audio-start' as const,
          schemaVersion: 1 as const, normalizerVersion: 1 as const, original: '{"words":[{"word":"Анна"}]}',
          words: [{ raw: 'Анна', confidence: null, startMs: 125, endMs: 689 }], segments: [segment],
        },
      }
      const [first, concurrentReplay] = await Promise.all([
        saveMeeting(input, 'import-1'), saveMeeting(input, 'import-1'),
      ])
      const collision = await saveMeeting({ ...input, title: 'Подмена' }, 'import-1')
        .then(() => false, (error: unknown) => error instanceof MeetingImportConflict)
      const second = await saveMeeting({ ...input, title: 'Правка' }, 'import-2', first.id)
      const originalReplay = await saveMeeting(input, 'import-1')
      const oldSegment = await getSegment(first.id, first.transcript.segments[0].id)
      const missing = await getSegment('other-meeting', first.transcript.segments[0].id)
      const oldRevision = await getMeeting(first.id, first.sourceRevisionId)
      const newest = await getMeeting(first.id)
      const list = await listMeetings()
      const originalAdd = IDBObjectStore.prototype.add
      IDBObjectStore.prototype.add = function (...args) {
        if (this.name === 'receipts') throw new DOMException('Forced quota error', 'QuotaExceededError')
        return originalAdd.apply(this, args)
      }
      try {
        await saveMeeting({ ...input, title: 'Повестка после ошибки' }, 'rolled-back')
        throw new Error('Expected forced quota error')
      } catch (error) {
        if (!(error instanceof DOMException) || error.name !== 'QuotaExceededError') throw error
      } finally {
        IDBObjectStore.prototype.add = originalAdd
      }
      const afterFailure = await listMeetings()
      const retried = await saveMeeting({ ...input, title: 'Повестка после ошибки' }, 'rolled-back')
      return { input, list, first, concurrentReplay, originalReplay, newest, oldRevision, second,
        oldSegment, missing, collision, afterFailure, retried }
    })
    assert.deepEqual(result.concurrentReplay, result.first)
    assert.deepEqual(result.originalReplay, result.first)
    assert.deepEqual(result.oldRevision, result.first)
    assert.deepEqual(result.newest, result.second)
    assert.deepEqual(result.list, [result.second])
    assert.deepEqual(result.afterFailure, [result.second])
    assert.equal(result.retried.title, 'Повестка после ошибки')
    assert.notEqual(result.retried.id, result.first.id)
    assert.equal(result.first.transcript.original, result.input.transcript.original)
    assert.deepEqual(result.first.transcript.words, result.input.transcript.words)
    assert.equal(result.first.id, result.second.id)
    assert.equal(result.second.revision, 2)
    assert.notEqual(result.first.transcript.segments[0].id, result.second.transcript.segments[0].id)
    assert.deepEqual(result.oldSegment, {
      ...result.first.transcript.segments[0],
      meetingId: result.first.id, sourceRevisionId: result.first.sourceRevisionId,
    })
    assert.equal(result.missing, undefined)
    assert.equal(result.collision, true)
    await page.reload()
    const afterReload = await page.evaluate(async ([id, segmentId]) => {
      const { getSegment } = await import(String('/src/meetingStorage.ts')) as typeof import('../src/meetingStorage')
      return getSegment(id, segmentId)
    }, [result.first.id, result.oldSegment.id])
    assert.deepEqual(afterReload, result.oldSegment)
    assert.deepEqual(pageErrors, [])
    console.log('IndexedDB browser test: replay, versioned segments, transaction rollback and reload passed')
  } finally { await browser.close() }
}

main().catch((error) => { console.error(error); process.exitCode = 1 })
