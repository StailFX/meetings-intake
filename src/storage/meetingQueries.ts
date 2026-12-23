import { idbResult } from './idbHelpers'
import { transactMeeting, type MeetingPointer, type SavedMeeting, type StoredSegment } from './meetingDb'

export function listMeetings(): Promise<SavedMeeting[]> {
  return transactMeeting('readonly', async (tx) => {
    const meetings: MeetingPointer[] = await idbResult(tx.objectStore('meetings').getAll())
    const revisions = tx.objectStore('revisions')
    const loaded: Array<SavedMeeting | undefined> = await Promise.all(
      meetings.map((meeting) => idbResult<SavedMeeting | undefined>(revisions.get(meeting.sourceRevisionId))),
    )
    const current = loaded.filter((item): item is SavedMeeting => Boolean(item))
    return current.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || a.id.localeCompare(b.id))
  })
}

export function getMeeting(meetingId: string, sourceRevisionId?: string): Promise<SavedMeeting | undefined> {
  return transactMeeting('readonly', async (tx) => {
    const current: MeetingPointer | undefined = sourceRevisionId
      ? undefined
      : await idbResult(tx.objectStore('meetings').get(meetingId))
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
