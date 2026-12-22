import { generateId, idbResult } from './idbHelpers'
import {
  meetingFingerprint,
  MeetingImportConflict,
  transactMeeting,
  type MeetingInput,
  type MeetingPointer,
  type Receipt,
  type SavedMeeting,
  type StoredSegment,
} from './meetingDb'

export async function saveMeeting(
  input: MeetingInput,
  requestId: string,
  meetingId?: string,
  expectedRevision?: number,
): Promise<SavedMeeting> {
  const snapshot = structuredClone(input)
  const hash = await meetingFingerprint(snapshot, meetingId, expectedRevision)
  return transactMeeting('readwrite', async (tx) => {
    const meetings = tx.objectStore('meetings')
    const revisions = tx.objectStore('revisions')
    const receipts = tx.objectStore('receipts')
    const receipt: Receipt | undefined = await idbResult(receipts.get(requestId))
    if (receipt) {
      if (receipt.fingerprint !== hash) {
        throw new MeetingImportConflict('Этот идентификатор импорта уже использован для другой записи.')
      }
      const existing: SavedMeeting | undefined = await idbResult(revisions.get(receipt.sourceRevisionId))
      if (!existing) {
        throw new MeetingImportConflict('Сохранённая редакция для этого импорта больше недоступна.')
      }
      return existing
    }

    const previous: MeetingPointer | undefined = meetingId ? await idbResult(meetings.get(meetingId)) : undefined
    if (meetingId && !previous) throw new MeetingImportConflict('Встреча для обновления не найдена.')

    if (expectedRevision !== undefined && previous?.revision !== expectedRevision) {
      throw new MeetingImportConflict('Встреча уже обновлена. Откройте свежую редакцию.')
    }

    const id = previous?.id ?? generateId()
    const sourceRevisionId = generateId()
    const updatedAt = new Date().toISOString()
    const pointer: MeetingPointer = {
      id,
      sourceRevisionId,
      revision: (previous?.revision ?? 0) + 1,
      createdAt: previous?.createdAt ?? updatedAt,
    }
    const saved: SavedMeeting = {
      ...snapshot,
      ...pointer,
      updatedAt,
      transcript: {
        ...snapshot.transcript,
        segments: snapshot.transcript.segments.map((segment, index) => ({
          ...segment,
          id: `${sourceRevisionId}:s${index + 1}`,
        })),
      },
    }
    const writes = [
      meetings.put(pointer),
      revisions.add(saved),
      receipts.add({ requestId, fingerprint: hash, sourceRevisionId } satisfies Receipt),
    ]
    await Promise.all(writes.map(idbResult))
    return saved
  })
}

export function listMeetings(): Promise<SavedMeeting[]> {
  return transactMeeting('readonly', async (tx) => {
    const meetings: MeetingPointer[] = await idbResult(tx.objectStore('meetings').getAll())
    const revisions = tx.objectStore('revisions')
    const loaded: Array<SavedMeeting | undefined> = await Promise.all(meetings.map((meeting) =>
      idbResult<SavedMeeting | undefined>(revisions.get(meeting.sourceRevisionId)),
    ))
    const current = loaded.filter((item): item is SavedMeeting => Boolean(item))
    return current.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || a.id.localeCompare(b.id))
  })
}

export function getMeeting(meetingId: string, sourceRevisionId?: string): Promise<SavedMeeting | undefined> {
  return transactMeeting('readonly', async (tx) => {
    const current: MeetingPointer | undefined = sourceRevisionId ? undefined : await idbResult(tx.objectStore('meetings').get(meetingId))
    const revisionId = sourceRevisionId ?? current?.sourceRevisionId
    if (!revisionId) return undefined
    const saved: SavedMeeting | undefined = await idbResult(tx.objectStore('revisions').get(revisionId))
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
