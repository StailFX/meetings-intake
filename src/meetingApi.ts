import { apiJson } from './apiClient'
import * as local from './meetingStorage'
import type { MeetingInput, SavedMeeting } from './meetingStorage'

export type MeetingSummary = Pick<SavedMeeting, 'id' | 'title' | 'meetingDate' | 'updatedAt'> & { segmentCount: number }
export interface MeetingAccess {
  list(): Promise<MeetingSummary[]>
  get(id: string, revision?: string): Promise<SavedMeeting | undefined>
  save(input: MeetingInput, requestId: string, id?: string, expectedRevision?: number): Promise<SavedMeeting>
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isSummary(value: unknown): value is MeetingSummary {
  return isRecord(value) && typeof value.id === 'string' && typeof value.title === 'string'
    && typeof value.meetingDate === 'string' && typeof value.updatedAt === 'string'
    && typeof value.segmentCount === 'number' && Number.isInteger(value.segmentCount) && value.segmentCount >= 0
}

function checkedMeeting(data: unknown, id?: string, revision?: string): SavedMeeting {
  if (!isRecord(data) || typeof data.id !== 'string' || (id && data.id !== id)
    || typeof data.sourceRevisionId !== 'string' || (revision && data.sourceRevisionId !== revision)
    || !Number.isInteger(data.revision) || typeof data.title !== 'string'
    || typeof data.meetingDate !== 'string' || typeof data.timeZone !== 'string'
    || !Array.isArray(data.participants) || !data.participants.every((p) => typeof p === 'string')
    || !isRecord(data.transcript) || typeof data.transcript.original !== 'string'
    || !Array.isArray(data.transcript.words) || !Array.isArray(data.transcript.segments)
    || !data.transcript.segments.every((s: unknown) => isRecord(s) && typeof s.id === 'string' && typeof s.rawText === 'string')) {
    throw new Error('Сервер вернул некорректную редакцию встречи.')
  }
  return data as SavedMeeting
}

export const sharedMeetings: MeetingAccess = {
  async list() {
    const data = await apiJson<unknown>('/meetings')
    if (!isRecord(data) || !Array.isArray(data.meetings) || !data.meetings.every(isSummary)) {
      throw new Error('Сервер вернул некорректный список встреч.')
    }
    return data.meetings
  },
  async get(id, revision) {
    const query = revision ? '?' + new URLSearchParams({ sourceRevisionId: revision }) : ''
    return checkedMeeting(await apiJson('/meetings/' + encodeURIComponent(id) + query), id, revision)
  },
  async save(input, requestId, meetingId, expectedRevision) {
    return checkedMeeting(await apiJson('/meetings', { ...input, requestId, meetingId, expectedRevision }), meetingId)
  },
}

export const localMeetings: MeetingAccess = {
  async list() {
    return (await local.listMeetings()).map(({ id, title, meetingDate, updatedAt, transcript }) =>
      ({ id, title, meetingDate, updatedAt, segmentCount: transcript.segments.length }))
  },
  get: local.getMeeting,
  save: local.saveMeeting,
}

export async function protocolHref(meeting: SavedMeeting, mode: 'manual' | 'live', shared: boolean, standaloneUrl?: string) {
  const segments = meeting.transcript.segments
  const transcript = segments.map((segment) => segment.rawText).join('\n')
  if (segments.length > 500 || segments.some((segment) => Array.from(segment.rawText).length > 3000)
    || Array.from(transcript).length > 60000) {
    throw new Error('Для черновика протокола нужно не более 500 реплик, 3000 символов в реплике и 60 000 символов всего.')
  }
  if (meeting.participants.length > 100 || meeting.participants.some((name) => Array.from(name).length > 150)) {
    throw new Error('Протокол принимает до 100 участников с именами длиной до 150 символов.')
  }
  const body = await apiJson<unknown>('/runs', {
    requestId: `import:${meeting.sourceRevisionId}:${mode}`, mode, transcript,
    meetingTitle: meeting.title, meetingDate: meeting.meetingDate,
    timeZone: meeting.timeZone, participants: meeting.participants,
    ...(shared ? { meetingId: meeting.id, sourceRevisionId: meeting.sourceRevisionId } : {}),
  })
  if (!isRecord(body) || typeof body.runId !== 'string' || !body.runId) throw new Error('Сервер не вернул идентификатор протокола.')
  if (shared) return '/protocols/' + encodeURIComponent(body.runId)
  const url = new URL(standaloneUrl || '/', location.origin)
  url.searchParams.set('runId', body.runId)
  return url.href
}
