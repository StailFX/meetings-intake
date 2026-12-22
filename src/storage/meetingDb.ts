import type { ParsedTranscript } from './transcriptTypes'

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

export type MeetingPointer = Pick<SavedMeeting, 'id' | 'sourceRevisionId' | 'revision' | 'createdAt'>
export type Receipt = { requestId: string; fingerprint: string; sourceRevisionId: string }

export type StoredSegment = ParsedTranscript['segments'][number] & {
  meetingId: string
  sourceRevisionId: string
}

export class MeetingImportConflict extends Error {}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains('meetings')) db.createObjectStore('meetings', { keyPath: 'id' })
      if (!db.objectStoreNames.contains('revisions')) db.createObjectStore('revisions', { keyPath: 'sourceRevisionId' })
      if (!db.objectStoreNames.contains('receipts')) db.createObjectStore('receipts', { keyPath: 'requestId' })
    }
    request.onblocked = () => reject(new Error('Хранилище встреч заблокировано другой вкладкой.'))
    request.onerror = () => reject(request.error ?? new Error('Не удалось открыть хранилище встреч.'))
    request.onsuccess = () => {
      const db = request.result
      db.onversionchange = () => db.close()
      resolve(db)
    }
  })
}

export async function transactMeeting<T>(mode: IDBTransactionMode, work: (tx: IDBTransaction) => Promise<T>) {
  const db = await openDatabase()
  try {
    const tx = db.transaction(tables, mode)
    const completion = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error ?? new Error('Импорт не сохранён.'))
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

export async function meetingFingerprint(input: MeetingInput, meetingId?: string, expectedRevision?: number) {
  const fields: unknown[] = [meetingId ?? null, input]
  if (expectedRevision !== undefined) fields.push(expectedRevision)
  const json = JSON.stringify(fields, (_key, value: unknown) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return value
    const record = value as Record<string, unknown>
    return Object.fromEntries(Object.keys(record).sort().map((key) => [key, record[key]]))
  })
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(json))),
    (byte) => byte.toString(16).padStart(2, '0')).join('')
}
