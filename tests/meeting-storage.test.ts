import { webcrypto } from 'node:crypto'
import { IDBFactory } from 'fake-indexeddb'
import {
  getMeeting,
  getSegment,
  listMeetings,
  MeetingImportConflict,
  saveMeeting,
  type MeetingInput,
} from '../src/meetingStorage'
import { parseText } from '../src/transcriptImport'

function draft(title = 'Планёрка'): MeetingInput {
  const participants = ['Анна', 'Олег']
  return {
    title,
    meetingDate: '2026-03-10',
    timeZone: 'Europe/Moscow',
    participants,
    transcript: parseText('Анна: Проверю смету.\nОлег: Подготовлю договор.', { participants }),
  }
}

beforeEach(() => {
  Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: new IDBFactory() })
  Object.defineProperty(globalThis, 'crypto', { configurable: true, value: webcrypto })
})

afterEach(() => {
  jest.useRealTimers()
})

test('the list shows only the latest revision, with recently edited meetings first', async () => {
  // IndexedDB must still be able to schedule its asynchronous work.
  jest.useFakeTimers({ now: new Date('2026-03-10T09:00:00Z'), doNotFake: ['setImmediate', 'setTimeout', 'nextTick', 'queueMicrotask'] })
  expect(await listMeetings()).toEqual([])
  const first = await saveMeeting(draft(), 'create')
  jest.setSystemTime(new Date('2026-03-10T10:00:00Z'))
  const second = await saveMeeting(draft('Ретроспектива'), 'another')
  expect(await listMeetings()).toEqual([second, first])

  jest.setSystemTime(new Date('2026-03-10T11:00:00Z'))
  const revised = await saveMeeting(draft('Итоги'), 'edit', first.id, first.revision)
  expect(revised).toMatchObject({ id: first.id, revision: 2, createdAt: first.createdAt, title: 'Итоги' })
  expect(revised.sourceRevisionId).not.toBe(first.sourceRevisionId)
  expect(await getMeeting(first.id)).toEqual(revised)
  expect(await getMeeting(first.id, first.sourceRevisionId)).toEqual(first)
  expect(await listMeetings()).toEqual([revised, second])
})

test('a citation still resolves to its original transcript after a correction', async () => {
  const original = await saveMeeting(draft(), 'create')
  const segment = original.transcript.segments[1]
  const correction = { ...draft(), transcript: parseText('Олег: Согласую оплату.') }
  const revised = await saveMeeting(correction, 'edit', original.id, original.revision)

  expect(await getSegment(original.id, segment.id)).toMatchObject({
    meetingId: original.id,
    sourceRevisionId: original.sourceRevisionId,
    rawText: 'Олег: Подготовлю договор.',
    speakerId: 'Олег',
  })
  expect(await getSegment(original.id, revised.transcript.segments[0].id)).toMatchObject({
    sourceRevisionId: revised.sourceRevisionId,
    rawText: 'Олег: Согласую оплату.',
  })
})

test('missing and unrelated revisions and citations do not expose another meeting', async () => {
  const first = await saveMeeting(draft(), 'create')
  const other = await saveMeeting(draft('Другая встреча'), 'another')
  const segment = first.transcript.segments[0]
  expect(await getMeeting('missing')).toBeUndefined()
  expect(await getMeeting(first.id, 'missing')).toBeUndefined()
  expect(await getMeeting(other.id, first.sourceRevisionId)).toBeUndefined()
  expect(await getSegment(other.id, segment.id)).toBeUndefined()
  expect(await getSegment(first.id, 'invalid')).toBeUndefined()
  expect(await getSegment(first.id, segment.id + '-missing')).toBeUndefined()
})

test('replaying an import returns its original revision without rolling back later edits', async () => {
  const first = await saveMeeting(draft(), 'create')
  const revised = await saveMeeting(draft('Изменения'), 'edit', first.id, first.revision)
  expect(await saveMeeting(draft(), 'create')).toEqual(first)
  expect(await saveMeeting(draft('Изменения'), 'edit', first.id, first.revision)).toEqual(revised)
  await expect(saveMeeting(draft('Чужие данные'), 'create')).rejects.toBeInstanceOf(MeetingImportConflict)
  expect(await listMeetings()).toEqual([revised])
})

test('a stale edit cannot overwrite a newer revision and can be retried after refreshing', async () => {
  const first = await saveMeeting(draft(), 'create')
  const current = await saveMeeting(draft('Уточнение'), 'edit', first.id, first.revision)
  const pending = draft('Мои правки')
  await expect(saveMeeting(pending, 'retry', first.id, first.revision)).rejects.toBeInstanceOf(MeetingImportConflict)
  expect(await getMeeting(first.id)).toEqual(current)
  const saved = await saveMeeting(pending, 'retry', first.id, current.revision)
  expect(saved).toMatchObject({ title: 'Мои правки', revision: 3 })
})

test('updating a nonexistent meeting never creates a new entry', async () => {
  await expect(saveMeeting(draft(), 'edit', 'missing', 1)).rejects.toBeInstanceOf(MeetingImportConflict)
  expect(await listMeetings()).toEqual([])
})

test('edits made during or after a save cannot change the submitted snapshot', async () => {
  const input = draft()
  const pending = saveMeeting(input, 'create')
  input.participants.push('Борис')
  input.transcript.segments[0].rawText = 'Ещё не сохранено'
  const saved = await pending
  saved.title = 'Новая правка'
  const stored = await getMeeting(saved.id)
  expect(stored?.title).toBe('Планёрка')
  expect(stored?.participants).toEqual(['Анна', 'Олег'])
  expect(stored?.transcript.segments[0].rawText).toBe('Анна: Проверю смету.')
})
