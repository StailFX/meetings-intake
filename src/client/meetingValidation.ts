import type { LatestRunInfo, MeetingInput, SavedMeeting } from '../meetingStorage'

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

export type MeetingSummary = Pick<
  SavedMeeting,
  'id' | 'title' | 'meetingDate' | 'updatedAt' | 'sourceRevisionId' | 'archived' | 'agendaId' | 'latestRun'
> & { segmentCount: number }

export interface MeetingAccess {
  list(): Promise<MeetingSummary[]>
  get(id: string, revision?: string): Promise<SavedMeeting | undefined>
  save(input: MeetingInput, requestId: string, id?: string, expectedRevision?: number): Promise<SavedMeeting>
  patchMetadata?(id: string, patch: MeetingMetadataPatch): Promise<SavedMeeting>
  remove?(id: string): Promise<void>
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isLatestRunInfo(value: unknown): value is LatestRunInfo {
  return isRecord(value)
    && typeof value.runId === 'string'
    && typeof value.phase === 'string'
    && typeof value.actionCount === 'number' && Number.isFinite(value.actionCount)
    && typeof value.publishedCount === 'number' && Number.isFinite(value.publishedCount)
    && (value.sourceRevisionId === undefined || value.sourceRevisionId === null || typeof value.sourceRevisionId === 'string')
}

export function isSummary(value: unknown): value is MeetingSummary {
  return isRecord(value) && typeof value.id === 'string' && typeof value.title === 'string'
    && typeof value.meetingDate === 'string' && typeof value.updatedAt === 'string'
    && typeof value.sourceRevisionId === 'string' && typeof value.segmentCount === 'number'
    && Number.isInteger(value.segmentCount) && value.segmentCount >= 0
}

export function checkedMeeting(data: unknown, id?: string, revision?: string): SavedMeeting {
  if (
    !isRecord(data) || typeof data.id !== 'string' || !data.id || (id && data.id !== id)
    || typeof data.sourceRevisionId !== 'string' || !data.sourceRevisionId || (revision && data.sourceRevisionId !== revision)
    || typeof data.revision !== 'number' || !Number.isInteger(data.revision) || data.revision < 0
    || typeof data.title !== 'string' || typeof data.meetingDate !== 'string' || typeof data.timeZone !== 'string'
    || typeof data.createdAt !== 'string' || typeof data.updatedAt !== 'string'
    || (data.archived !== undefined && typeof data.archived !== 'boolean')
    || (data.agendaId !== undefined && data.agendaId !== null && typeof data.agendaId !== 'string')
    || (data.latestRun !== undefined && !isLatestRunInfo(data.latestRun))
    || !Array.isArray(data.participants) || !data.participants.every((p) => typeof p === 'string')
    || !isRecord(data.transcript) || typeof data.transcript.original !== 'string'
    || !Array.isArray(data.transcript.words) || !Array.isArray(data.transcript.segments)
    || !data.transcript.segments.every((s: unknown) =>
      isRecord(s) && typeof s.id === 'string' && Boolean(s.id) && typeof s.rawText === 'string')
  ) {
    throw new Error('Сервер вернул некорректную редакцию встречи.')
  }
  return data as SavedMeeting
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

function isFiniteNonNeg(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

export function isRunProgressEvent(value: unknown): value is RunProgressEvent {
  if (!isRecord(value) || typeof value.stage !== 'string') return false
  switch (value.stage) {
    case 'plan':
    case 'finalize':
      return isFiniteNonNeg(value.chunks)
    case 'chunk_start':
    case 'chunk_repair':
      return isFiniteNonNeg(value.chunk) && isFiniteNonNeg(value.total)
    case 'chunk_done':
      return isFiniteNonNeg(value.chunk) && isFiniteNonNeg(value.total) && isFiniteNonNeg(value.completed)
    case 'manual':
      return true
    default:
      return false
  }
}
