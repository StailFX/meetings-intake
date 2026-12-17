import type { ParsedTranscript } from './transcriptImport'

const databaseName = 'replica-meetings-preview'
const tables = ['meetings', 'revisions', 'receipts']

export type LatestRunInfo = {
  runId: string
  phase: string
  actionCount: number
  publishedCount: number
  sourceRevisionId?: string | null
}

export type MeetingInput = {
  title: string
  meetingDate: string
  timeZone: string
  participants: string[]
  agendaId?: string | null
  transcript: ParsedTranscript
}

export type SavedMeeting = MeetingInput & {
  id: string
  sourceRevisionId: string
  revision: number
  createdAt: string
  updatedAt: string
  archived?: boolean
  latestRun?: LatestRunInfo
}

type MeetingPointer = Pick<SavedMeeting, 'id' | 'sourceRevisionId' | 'revision' | 'createdAt'>
type Receipt = { requestId: string; fingerprint: string; sourceRevisionId: string }

type StoredSegment = ParsedTranscript['segments'][number] & {
  meetingId: string
  sourceRevisionId: string
}

export class MeetingImportConflict extends Error {}

function result<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function openDatabase() {
  const request = indexedDB.open(databaseName, 1)
  request.onupgradeneeded = () => {
    const db = request.result
    db.createObjectStore('meetings', { keyPath: 'id' })
    db.createObjectStore('revisions', { keyPath: 'sourceRevisionId' })
    db.createObjectStore('receipts', { keyPath: 'requestId' })
  }
  const db = await result(request)
  db.onversionchange = () => db.close()
  return db
}

async function transact<T>(mode: IDBTransactionMode, work: (tx: IDBTransaction) => Promise<T>) {
  const db = await openDatabase()
  try {
    const tx = db.transaction(tables, mode)
    const completion = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error ?? new Error('Импорт не сохранён.'))
    })
    try {
      const [value] = await Promise.all([work(tx), completion])
      return value
    } catch (error) {
      try { tx.abort() } catch { /* The browser may already have rolled back. */ }
      await completion.catch(() => {})
      throw error
    }
  } finally {
    db.close()
  }
}

async function fingerprint(input: MeetingInput, meetingId?: string, expectedRevision?: number) {
  const fields: unknown[] = [meetingId ?? null, input]
  if (expectedRevision !== undefined) fields.push(expectedRevision)
  const json = JSON.stringify(fields, (_key, value: unknown) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return value
    const record = value as Record<string, unknown>
    return Object.fromEntries(Object.keys(record).sort().map((key) => [key, record[key]]))
  })
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(json))),
    byte => byte.toString(16).padStart(2, '0')).join('')
}

export async function saveMeeting(input: MeetingInput, requestId: string, meetingId?: string, expectedRevision?: number): Promise<SavedMeeting> {
  const snapshot = structuredClone(input)
  const hash = await fingerprint(snapshot, meetingId, expectedRevision)
  return transact('readwrite', async (tx) => {
    const meetings = tx.objectStore('meetings')
    const revisions = tx.objectStore('revisions')
    const receipts = tx.objectStore('receipts')
    const receipt: Receipt | undefined = await result(receipts.get(requestId))
    if (receipt) {
      if (receipt.fingerprint !== hash) {
        throw new MeetingImportConflict('Этот идентификатор импорта уже использован для другой записи.')
      }
      return result(revisions.get(receipt.sourceRevisionId))
    }

    const previous: MeetingPointer | undefined = meetingId ? await result(meetings.get(meetingId)) : undefined
    if (meetingId && !previous) throw new MeetingImportConflict('Встреча для обновления не найдена.')

    if (expectedRevision !== undefined && previous?.revision !== expectedRevision) {
      throw new MeetingImportConflict('Встреча уже обновлена. Откройте свежую редакцию.')
    }

    const id = previous?.id ?? crypto.randomUUID()
    const sourceRevisionId = crypto.randomUUID()
    const updatedAt = new Date().toISOString()
    const pointer: MeetingPointer = {
      id, sourceRevisionId, revision: (previous?.revision ?? 0) + 1,
      createdAt: previous?.createdAt ?? updatedAt,
    }
    const saved: SavedMeeting = {
      ...snapshot, ...pointer, updatedAt,
      transcript: {
        ...snapshot.transcript,
        segments: snapshot.transcript.segments.map((segment, index) => ({
          ...segment, id: `${sourceRevisionId}:s${index + 1}`,
        })),
      },
    }
    const writes = [
      meetings.put(pointer),
      revisions.add(saved),
      receipts.add({ requestId, fingerprint: hash, sourceRevisionId } satisfies Receipt),
    ]
    await Promise.all(writes.map(result))
    return saved
  })
}

export function listMeetings(): Promise<SavedMeeting[]> {
  return transact('readonly', async (tx) => {
    const meetings: MeetingPointer[] = await result(tx.objectStore('meetings').getAll())
    const revisions = tx.objectStore('revisions')
    const current: SavedMeeting[] = await Promise.all(meetings.map((meeting) =>
      result(revisions.get(meeting.sourceRevisionId)),
    ))
    return current.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || a.id.localeCompare(b.id))
  })
}

export function getMeeting(meetingId: string, sourceRevisionId?: string): Promise<SavedMeeting | undefined> {
  return transact('readonly', async (tx) => {
    const current: MeetingPointer | undefined = sourceRevisionId ? undefined : await result(tx.objectStore('meetings').get(meetingId))
    const revisionId = sourceRevisionId ?? current?.sourceRevisionId
    if (!revisionId) return undefined
    const saved: SavedMeeting | undefined = await result(tx.objectStore('revisions').get(revisionId))
    return saved?.id === meetingId ? saved : undefined
  })
}

export async function getSegment(meetingId: string, segmentId: string): Promise<StoredSegment | undefined> {
  const separator = segmentId.indexOf(':')
  if (separator <= 0) return undefined
  const sourceRevisionId = segmentId.slice(0, separator)
  const saved = await getMeeting(meetingId, sourceRevisionId)
  const segment = saved?.transcript.segments.find(({ id }) => id === segmentId)
  return segment ? { ...segment, meetingId, sourceRevisionId } : undefined
}
