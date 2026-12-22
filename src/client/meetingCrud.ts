import { apiJson } from '../apiClient'
import * as local from '../meetingStorage'
import type { SavedMeeting } from '../meetingStorage'
import {
  checkedMeeting,
  isRecord,
  isSummary,
  protocolLimit,
  type MeetingAccess,
  type RunProgressEvent,
} from './meetingValidation'
import { streamProtocolRun } from './protocolStream'

const LIST_MEETINGS_CONCURRENCY = 6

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
    async patchMetadata(id, patch) {
      return checkedMeeting(
        await apiJson('/meetings/' + encodeURIComponent(id), patch, { ...options, method: 'PATCH' }),
        id,
      )
    },
    async remove(id) {
      await apiJson('/meetings/' + encodeURIComponent(id), undefined, { ...options, method: 'DELETE' })
    },
  }
}

export const sharedMeetings: MeetingAccess = createSharedMeetings()

export const localMeetings: MeetingAccess = {
  async list() {
    return (await local.listMeetings()).map(({ id, title, meetingDate, updatedAt, sourceRevisionId, transcript }) => ({
      id,
      title,
      meetingDate,
      updatedAt,
      sourceRevisionId,
      segmentCount: transcript.segments.length,
    }))
  },
  get: local.getMeeting,
  save: local.saveMeeting,
}

export async function protocolHref(
  meeting: SavedMeeting,
  mode: 'manual' | 'live',
  shared: boolean,
  standaloneUrl?: string,
  apiBaseUrl?: string,
  onProgress?: (event: RunProgressEvent) => void,
  signal?: AbortSignal,
) {
  const segments = meeting.transcript.segments
  const limit = protocolLimit(segments)
  if (limit) throw new Error(limit)
  const transcript = segments.map(segment => segment.rawText).join('\n')
  if (meeting.participants.length > 100 || meeting.participants.some((name) => Array.from(name).length > 150)) {
    throw new Error('Протокол принимает до 100 участников с именами длиной до 150 символов.')
  }
  const payload = {
    requestId: `import:${meeting.sourceRevisionId}:${mode}`,
    mode,
    transcript,
    meetingTitle: meeting.title,
    meetingDate: meeting.meetingDate,
    timeZone: meeting.timeZone,
    participants: meeting.participants,
    ...(shared ? { meetingId: meeting.id, sourceRevisionId: meeting.sourceRevisionId } : {}),
  }
  const runOptions = apiBaseUrl || signal
    ? { ...(apiBaseUrl ? { apiBaseUrl } : {}), ...(signal ? { signal } : {}) }
    : undefined
  const body = mode === 'live' && onProgress
    ? await streamProtocolRun(payload, onProgress, apiBaseUrl, signal)
    : await apiJson<unknown>('/runs', payload, runOptions)
  if (!isRecord(body) || typeof body.runId !== 'string' || !body.runId) {
    throw new Error('Сервер не вернул идентификатор протокола.')
  }
  if (shared) return '/protocols/' + encodeURIComponent(body.runId)
  const url = new URL(standaloneUrl || '/', location.origin)
  url.searchParams.set('runId', body.runId)
  return url.href
}

// Public readers resolve the same immutable revisions as the shell.
export async function getMeeting(id: string, revision?: string) {
  try { return await sharedMeetings.get(id, revision) }
  catch (issue) { if ((issue as { status?: number }).status === 404) return undefined; throw issue }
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
  const results = new Array<SavedMeeting>(summaries.length)
  let cursor = 0
  const workerCount = Math.min(LIST_MEETINGS_CONCURRENCY, summaries.length)
  await Promise.all(
    Array.from({ length: workerCount }, async () => {
      while (cursor < summaries.length) {
        const index = cursor++
        const { id, sourceRevisionId } = summaries[index]
        results[index] = checkedMeeting(
          await apiJson('/meetings/' + encodeURIComponent(id) + '?' + new URLSearchParams({ sourceRevisionId })),
          id,
          sourceRevisionId,
        )
      }
    }),
  )
  return results
}
