import { parseTranscript, type Segment, type SourceKind, type Word } from './transcript'

const DB_NAME = 'replica-meetings-preview'
const STORES = ['meetings', 'sourceRevisions', 'segments', 'receipts']

export type Meeting = {
  teamId: string
  id: string
  title: string
  date: string
  timeZone: string
  sourceRevisionId: string
  segmentCount: number
}

export type SourceRevision = {
  teamId: string
  meetingId: string
  id: string
  sourceKind: SourceKind
  version: 1
  normalizerVersion: 1
  timingOrigin: string | null
  original: string
  words: Word[]
}

export type StoredSegment = Segment & {
  teamId: string
  meetingId: string
  revisionId: string
}

export type MeetingCursor = Pick<Meeting, 'date' | 'id'>
export type ImportRequest = {
  teamId: string
  requestId: string
  title: string
  date: string
  timeZone: string
  sourceKind: SourceKind
  original: string
  previous?: { meetingId: string; expectedRevisionId: string }
}

type Receipt = { teamId: string; id: string; fingerprint: string; result: ImportResult }
export type ImportResult = { meetingId: string; revisionId: string }

export class ImportConflict extends Error {}

export function meetingFormError(title: string, date: string, timeZone: string) {
  if (!title.trim()) return { field: 'title', message: 'Укажи название встречи.' } as const
  const parsed = new Date(`${date}T00:00:00Z`)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(parsed.getTime()) || !parsed.toISOString().startsWith(`${date}T`)) {
    return { field: 'date', message: 'Проверь календарную дату.' } as const
  }
  try {
    if (!/^(?:UTC|[A-Za-z_]+\/[A-Za-z_+\d\/-]+)$/.test(timeZone.trim())) throw Error()
    new Intl.DateTimeFormat('ru', { timeZone: timeZone.trim() })
  } catch {
    return { field: 'timeZone', message: 'Укажи часовую зону IANA, например Europe/Moscow.' } as const
  }
  return null
}

function openDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onerror = () => reject(request.error)
    request.onupgradeneeded = () => {
      const db = request.result
      db.createObjectStore('meetings', { keyPath: ['teamId', 'id'] })
        .createIndex('byDate', ['teamId', 'date', 'id'])
      db.createObjectStore('sourceRevisions', { keyPath: ['teamId', 'meetingId', 'id'] })
      db.createObjectStore('segments', { keyPath: ['teamId', 'meetingId', 'id'] })
        .createIndex('byRevision', ['teamId', 'meetingId', 'revisionId', 'ordinal'], { unique: true })
      db.createObjectStore('receipts', { keyPath: ['teamId', 'id'] })
    }
    request.onsuccess = () => {
      request.result.onversionchange = () => request.result.close()
      resolve(request.result)
    }
  })
}

async function transaction<T>(
  stores: string[],
  mode: IDBTransactionMode,
  run: (tx: IDBTransaction, done: (value: T) => void, abort: (error: Error) => void) => void,
): Promise<T> {
  const db = await openDatabase()
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(stores, mode)
      let output: T
      let failure: Error | undefined
      const abort = (error: Error) => { failure = error; tx.abort() }
      tx.oncomplete = () => resolve(output)
      tx.onabort = () => reject(failure ?? tx.error ?? new Error('Операция отменена'))
      try {
        run(tx, (value) => { output = value }, abort)
      } catch (error) {
        abort(error instanceof Error ? error : Error(String(error)))
      }
    })
  } finally {
    db.close()
  }
}

async function fingerprint(request: ImportRequest) {
  const payload = JSON.stringify([
    request.title.trim(), request.date, request.timeZone.trim(), request.sourceKind, request.original,
    request.previous?.meetingId ?? null, request.previous?.expectedRevisionId ?? null,
  ])
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(payload))
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export async function importMeeting(request: ImportRequest, createId = () => crypto.randomUUID()) {
  const invalid = meetingFormError(request.title, request.date, request.timeZone)
  if (invalid) throw new Error(invalid.message)
  if (!request.teamId || !request.requestId || (request.previous && (!request.previous.meetingId || !request.previous.expectedRevisionId))) {
    throw new Error('Не хватает идентификатора команды, операции или редакции.')
  }
  const id = request.previous?.meetingId ?? createId()
  const sourceRevisionId = createId()
  const transcript = parseTranscript(request.original, request.sourceKind, sourceRevisionId)
  const digest = await fingerprint(request)
  const { teamId } = request
  const meeting: Meeting = {
    teamId, id, title: request.title.trim(), date: request.date, timeZone: request.timeZone.trim(),
    sourceRevisionId, segmentCount: transcript.segments.length,
  }
  const revision: SourceRevision = {
    teamId, meetingId: id, id: sourceRevisionId, sourceKind: transcript.sourceKind, timingOrigin: transcript.timingOrigin,
    version: 1, normalizerVersion: 1, original: transcript.original, words: transcript.words,
  }

  return transaction<ImportResult>(STORES, 'readwrite', (tx, done, abort) => {
    const receipts = tx.objectStore('receipts')
    const meetings = tx.objectStore('meetings')
    const stored = receipts.get([teamId, request.requestId])
    stored.onsuccess = () => {
      const existing = stored.result as Receipt | undefined
      if (existing) {
        if (existing.fingerprint !== digest) {
          abort(new ImportConflict('Эта операция уже использована для другой расшифровки.'))
        } else {
          done(existing.result)
        }
        return
      }

      const write = () => {
        try {
          if (request.previous) meetings.put(meeting)
          else meetings.add(meeting)
          tx.objectStore('sourceRevisions').add(revision)
          const segments = tx.objectStore('segments')
          for (const segment of transcript.segments) {
            segments.add({ ...segment, teamId, meetingId: id, revisionId: sourceRevisionId } satisfies StoredSegment)
          }
          const result = { meetingId: id, revisionId: sourceRevisionId }
          receipts.add({ teamId, id: request.requestId, fingerprint: digest, result } satisfies Receipt)
          done(result)
        } catch (error) {
          abort(error instanceof Error ? error : Error(String(error)))
        }
      }

      if (!request.previous) {
        write()
        return
      }
      const previous = meetings.get([teamId, id])
      previous.onsuccess = () => {
        if (previous.result?.sourceRevisionId !== request.previous?.expectedRevisionId) {
          abort(new ImportConflict('У встречи уже другая редакция. Открой актуальную версию и повтори импорт.'))
        } else write()
      }
    }
  })
}

export function listMeetings(teamId: string, after?: MeetingCursor) {
  return transaction<{ items: Meeting[]; next: MeetingCursor | null }>(['meetings'], 'readonly', (tx, done) => {
    const limit = 30
    const range = IDBKeyRange.bound([teamId], after ? [teamId, after.date, after.id] : [teamId, []], false, Boolean(after))
    const request = tx.objectStore('meetings').index('byDate').openCursor(range, 'prev')
    const items: Meeting[] = []
    request.onsuccess = () => {
      const cursor = request.result
      if (!cursor || items.length === limit) {
        const last = items[items.length - 1]
        done({ items, next: cursor && last ? { date: last.date, id: last.id } : null })
      } else {
        items.push(cursor.value)
        cursor.continue()
      }
    }
  })
}

export type MeetingDetails = { meeting: Meeting; segments: StoredSegment[] }

export function getMeeting(teamId: string, meetingId: string) {
  return transaction<MeetingDetails | undefined>(['meetings', 'segments'], 'readonly', (tx, done) => {
    const request = tx.objectStore('meetings').get([teamId, meetingId])
    request.onsuccess = () => {
      const meeting = request.result as Meeting | undefined
      if (!meeting) return done(undefined)
      const prefix = [teamId, meetingId, meeting.sourceRevisionId]
      const range = IDBKeyRange.bound(prefix, [...prefix, []])
      const segments = tx.objectStore('segments').index('byRevision').getAll(range)
      segments.onsuccess = () => done({ meeting, segments: segments.result })
    }
  })
}

export type SegmentContext = {
  segment: StoredSegment
  previous: StoredSegment | null
  next: StoredSegment | null
}

export function getSegment(teamId: string, meetingId: string, segmentId: string) {
  return transaction<SegmentContext | undefined>(['segments'], 'readonly', (tx, done) => {
    const store = tx.objectStore('segments')
    const request = store.get([teamId, meetingId, segmentId])
    request.onsuccess = () => {
      const segment = request.result as StoredSegment | undefined
      if (!segment) return done(undefined)
      const index = store.index('byRevision')
      const prefix = [teamId, meetingId, segment.revisionId]
      const previous = index.get([...prefix, segment.ordinal - 1])
      const next = index.get([...prefix, segment.ordinal + 1])
      next.onsuccess = () => done({ segment, previous: previous.result ?? null, next: next.result ?? null })
    }
  })
}
