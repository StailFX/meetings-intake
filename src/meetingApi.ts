import { apiFetch, apiJson } from './apiClient'
import * as local from './meetingStorage'
import type { LatestRunInfo, MeetingInput, SavedMeeting } from './meetingStorage'

export type { LatestRunInfo }

export type MeetingMetadataPatch = {
  title?: string
  meetingDate?: string
  timeZone?: string
  participants?: string[]
  agendaId?: string | null
  archived?: boolean
}

export type RunProgressEvent =
  | { stage: 'plan'; chunks: number }
  | { stage: 'chunk_start'; chunk: number; total: number }
  | { stage: 'chunk_repair'; chunk: number; total: number }
  | { stage: 'chunk_done'; chunk: number; total: number; completed: number }
  | { stage: 'finalize'; chunks: number }
  | { stage: 'manual' }

export type MeetingSummary = Pick<SavedMeeting, 'id' | 'title' | 'meetingDate' | 'updatedAt' | 'sourceRevisionId' | 'archived' | 'agendaId' | 'latestRun'> & { segmentCount: number }
export interface MeetingAccess {
  list(): Promise<MeetingSummary[]>
  get(id: string, revision?: string): Promise<SavedMeeting | undefined>
  save(input: MeetingInput, requestId: string, id?: string, expectedRevision?: number): Promise<SavedMeeting>
  patchMetadata?(id: string, patch: MeetingMetadataPatch): Promise<SavedMeeting>
  remove?(id: string): Promise<void>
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

async function streamProtocolRun(
  payload: object,
  onProgress: (event: RunProgressEvent) => void,
  apiBaseUrl?: string,
): Promise<unknown> {
  const fallback = () => apiJson<unknown>('/runs', payload, apiBaseUrl ? { apiBaseUrl } : undefined)
  const response = await apiFetch('/runs/stream', payload, {
    apiBaseUrl,
    headers: { Accept: 'text/event-stream' },
  })
  if (response.status === 404 || response.status === 405) {
    await response.body?.cancel?.().catch(() => {})
    return fallback()
  }
  if (!response.ok) {
    const errPayload = await response.json().catch(() => null)
    const detail = isRecord(errPayload) && typeof errPayload.detail === 'string'
      ? errPayload.detail
      : `Ошибка запроса (${response.status}).`
    const error = new Error(detail) as Error & { status?: number; code?: string }
    error.status = response.status
    if (isRecord(errPayload) && typeof errPayload.code === 'string') error.code = errPayload.code
    throw error
  }
  const contentType = response.headers?.get?.('content-type')?.toLowerCase() ?? ''
  if (!contentType.includes('text/event-stream') || typeof response.body?.getReader !== 'function') {
    await response.body?.cancel?.().catch(() => {})
    return fallback()
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let raw = ''
  let completed: unknown
  let hasComplete = false

  const handleFrame = (block: string) => {
    let eventName = 'message'
    const dataLines: string[] = []
    for (const line of block.split('\n')) {
      if (!line || line.startsWith(':')) continue
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim()
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).replace(/^ /, ''))
      }
    }
    if (!dataLines.length) return
    const rawData = dataLines.join('\n')
    if (eventName === 'progress') {
      try {
        const parsed: unknown = JSON.parse(rawData)
        if (isRecord(parsed) && typeof parsed.stage === 'string') {
          onProgress(parsed as RunProgressEvent)
        }
      } catch {
        /* ignore malformed progress frame */
      }
      return
    }
    if (eventName === 'complete') {
      try {
        completed = JSON.parse(rawData)
      } catch {
        throw new Error('Сервер вернул некорректный ответ.')
      }
      hasComplete = true
      return
    }
    if (eventName === 'error') {
      let parsed: unknown = null
      try {
        parsed = JSON.parse(rawData)
      } catch {
        parsed = null
      }
      const detail = isRecord(parsed) && typeof parsed.detail === 'string'
        ? parsed.detail
        : 'Не удалось подготовить протокол.'
      const error = new Error(detail) as Error & { status?: number; code?: string }
      if (isRecord(parsed) && typeof parsed.status === 'number') error.status = parsed.status
      if (isRecord(parsed) && typeof parsed.code === 'string') error.code = parsed.code
      throw error
    }
  }

  const drain = (flush: boolean) => {
    const trailingCr = !flush && raw.endsWith('\r')
    const ready = trailingCr ? raw.slice(0, -1) : raw
    const normalized = ready.replace(/\r\n/g, '\n').replace(/\r/g, '\n')
    const parts = normalized.split('\n\n')
    const rest = flush ? '' : (parts.pop() ?? '')
    raw = rest + (trailingCr ? '\r' : '')
    for (const block of parts) {
      if (block.trim()) handleFrame(block)
      if (hasComplete) return
    }
  }

  try {
    while (!hasComplete) {
      const { done, value } = await reader.read()
      if (done) {
        raw += decoder.decode()
        drain(true)
        break
      }
      if (value) {
        raw += decoder.decode(value, { stream: true })
        drain(false)
      }
    }
    if (hasComplete) {
      await reader.cancel?.().catch(() => {})
      return completed
    }
  } finally {
    reader.releaseLock?.()
  }
  throw new Error('Поток подготовки протокола прервался до завершения.')
}

export async function protocolHref(
  meeting: SavedMeeting,
  mode: 'manual' | 'live',
  shared: boolean,
  standaloneUrl?: string,
  apiBaseUrl?: string,
  onProgress?: (event: RunProgressEvent) => void,
) {
  const segments = meeting.transcript.segments
  const limit = protocolLimit(segments)
  if (limit) throw new Error(limit)
  const transcript = segments.map(segment => segment.rawText).join('\n')
  if (meeting.participants.length > 100 || meeting.participants.some((name) => Array.from(name).length > 150)) {
    throw new Error('Протокол принимает до 100 участников с именами длиной до 150 символов.')
  }
  const payload = {
    requestId: `import:${meeting.sourceRevisionId}:${mode}`, mode, transcript,
    meetingTitle: meeting.title, meetingDate: meeting.meetingDate,
    timeZone: meeting.timeZone, participants: meeting.participants,
    ...(shared ? { meetingId: meeting.id, sourceRevisionId: meeting.sourceRevisionId } : {}),
  }
  const body = mode === 'live' && onProgress
    ? await streamProtocolRun(payload, onProgress, apiBaseUrl)
    : await apiJson<unknown>(
      '/runs',
      payload,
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
