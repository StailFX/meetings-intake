import { apiJson } from './apiClient'
import * as local from './meetingStorage'
import type { MeetingInput, SavedMeeting } from './meetingStorage'

export type MeetingSummary = Pick<SavedMeeting, 'id' | 'title' | 'meetingDate' | 'updatedAt' | 'sourceRevisionId'> & { segmentCount: number }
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
    && typeof value.sourceRevisionId === 'string' && typeof value.segmentCount === 'number' && Number.isInteger(value.segmentCount) && value.segmentCount >= 0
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

export function createSharedMeetings(apiBaseUrl?: string): MeetingAccess {
  const options = apiBaseUrl ? { apiBaseUrl } : undefined
  return {
    async list() {
      const data = await apiJson<unknown>('/meetings', undefined, options)
      if (!isRecord(data) || !Array.isArray(data.meetings) || !data.meetings.every(isSummary)) {
        throw new Error('Сервер вернул некорректный список встреч.')
      }
      return data.meetings
    },
    async get(id, revision) {
      const query = revision ? '?' + new URLSearchParams({ sourceRevisionId: revision }) : ''
      return checkedMeeting(await apiJson('/meetings/' + encodeURIComponent(id) + query, undefined, options), id, revision)
    },
    async save(input, requestId, meetingId, expectedRevision) {
      return checkedMeeting(await apiJson('/meetings', { ...input, requestId, meetingId, expectedRevision }, options), meetingId)
    },
  }
}

export const sharedMeetings: MeetingAccess = createSharedMeetings()

export const localMeetings: MeetingAccess = {
  async list() {
    return (await local.listMeetings()).map(({ id, title, meetingDate, updatedAt, sourceRevisionId, transcript }) =>
      ({ id, title, meetingDate, updatedAt, sourceRevisionId, segmentCount: transcript.segments.length }))
  },
  get: local.getMeeting,
  save: local.saveMeeting,
}

// Count Unicode code points and separators exactly as the protocol service does.
export function protocolLimit(segments: readonly { rawText: string }[]) {
  if (segments.length > 500) return `Количество реплик — ${segments.length}. Для разбора доступно до 500.`
  let total = Math.max(0, segments.length - 1)
  for (const [index, segment] of segments.entries()) {
    const length = Array.from(segment.rawText).length
    if (length > 3000) return `В реплике №${index + 1} — ${length} символов. Разделите её на части до 3000 символов.`
    total += length
  }
  if (total > 60000) return `В расшифровке ${total} символов. Для разбора доступно до 60 000.`
}

export async function protocolHref(
  meeting: SavedMeeting,
  mode: 'manual' | 'live',
  shared: boolean,
  standaloneUrl?: string,
  apiBaseUrl?: string,
) {
  const segments = meeting.transcript.segments
  const limit = protocolLimit(segments)
  if (limit) throw new Error(limit)
  const transcript = segments.map(segment => segment.rawText).join('\n')
  if (meeting.participants.length > 100 || meeting.participants.some((name) => Array.from(name).length > 150)) {
    throw new Error('Протокол принимает до 100 участников с именами длиной до 150 символов.')
  }
  const body = await apiJson<unknown>(
    '/runs',
    {
      requestId: `import:${meeting.sourceRevisionId}:${mode}`, mode, transcript,
      meetingTitle: meeting.title, meetingDate: meeting.meetingDate,
      timeZone: meeting.timeZone, participants: meeting.participants,
      ...(shared ? { meetingId: meeting.id, sourceRevisionId: meeting.sourceRevisionId } : {}),
    },
    apiBaseUrl ? { apiBaseUrl } : undefined,
  )
  if (!isRecord(body) || typeof body.runId !== 'string' || !body.runId) throw new Error('Сервер не вернул идентификатор протокола.')
  if (shared) return '/protocols/' + encodeURIComponent(body.runId)
  const url = new URL(standaloneUrl || '/', location.origin)
  url.searchParams.set('runId', body.runId)
  return url.href
}


// Public readers resolve the same immutable revisions as the shell.
export async function getMeeting(id: string, revision?: string) {
  try {
    return await sharedMeetings.get(id, revision)
  } catch (issue) {
    if ((issue as { status?: number }).status === 404) return undefined
    throw issue
  }
}

export async function getSegment(meetingId: string, segmentId: string) {
  const match = /^([^:]+):s[1-9]\d*$/.exec(segmentId)
  if (!match) return undefined
  const meeting = await getMeeting(meetingId, match[1])
  const segment = meeting?.transcript.segments.find(item => item.id === segmentId)
  return segment && { ...segment, meetingId, sourceRevisionId: match[1] }
}

export async function listMeetings(): Promise<SavedMeeting[]> {
  const summaries = await sharedMeetings.list()
  return Promise.all(summaries.map(async ({ id, sourceRevisionId }) =>
    checkedMeeting(await apiJson('/meetings/' + encodeURIComponent(id) + '?' +
      new URLSearchParams({ sourceRevisionId })), id, sourceRevisionId)))
}
