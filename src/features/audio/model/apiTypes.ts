export type Segment = { id: string; text: string; startMs: number; endMs: number }
export type Job = { jobId: string; progress: number; fileName?: string | null } & (
  | { status: 'queued' | 'processing' | 'failed' }
  | { status: 'done'; result: { segments: Segment[] } }
)
export type JobSummary = {
  jobId: string
  status: 'queued' | 'processing' | 'done' | 'failed'
  progress: number
  stage?: string
  fileName?: string | null
  durationMs?: number | null
  createdAt?: string
  updatedAt?: string
  segmentCount?: number
  error?: string
}
export type MeetingFields = { title: string; meetingDate: string; timeZone: string; participants: string[] }
export type ImportCommand = MeetingFields & { speakerMap: Record<string, string>; textMap: Record<string, string> }

export const AUDIO_INVALID_ERROR = 'Сервис вернул некорректную расшифровку.'
export const AUDIO_NETWORK_ERROR = 'Нет связи с сервисом распознавания. Проверьте подключение.'
export const AUDIO_HTTP_ERRORS: Record<number, string> = {
  400: 'Не удалось прочитать файл. Проверьте запись.',
  401: 'Сессия истекла. Войдите снова.',
  403: 'Нет прав на загрузку аудио.',
  404: 'Запись больше недоступна. Загрузите файл заново.',
  413: 'Размер файла превышает 100 МБ.',
  415: 'Формат записи не поддерживается.',
  422: 'Проверьте формат и длительность записи (до 3 часов).',
  429: 'Слишком много записей в очереди. Повторите позже.',
}

const JOB_STATUSES = ['queued', 'processing', 'done', 'failed'] as const
type JobStatus = typeof JOB_STATUSES[number]

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isJobStatus(value: unknown): value is JobStatus {
  return typeof value === 'string' && (JOB_STATUSES as readonly string[]).includes(value)
}

function isSegment(value: unknown): value is Segment {
  return isRecord(value)
    && typeof value.id === 'string' && Boolean(value.id)
    && typeof value.text === 'string'
    && typeof value.startMs === 'number' && Number.isFinite(value.startMs) && value.startMs >= 0
    && typeof value.endMs === 'number' && Number.isFinite(value.endMs) && value.endMs >= value.startMs
}

export function isJobSummary(item: unknown): item is JobSummary {
  return isRecord(item)
    && typeof item.jobId === 'string' && Boolean(item.jobId)
    && isJobStatus(item.status)
    && typeof item.progress === 'number' && Number.isFinite(item.progress)
}

export function readJob(value: unknown): Job {
  if (!isRecord(value)
    || typeof value.jobId !== 'string' || !value.jobId
    || typeof value.progress !== 'number' || !Number.isFinite(value.progress)
    || !isJobStatus(value.status)) {
    throw new Error(AUDIO_INVALID_ERROR)
  }
  const fileName = value.fileName === undefined || value.fileName === null || typeof value.fileName === 'string'
    ? value.fileName
    : undefined
  if (value.status === 'done') {
    const segments = isRecord(value.result) ? value.result.segments : undefined
    if (!Array.isArray(segments) || !segments.length || !segments.every(isSegment)
      || new Set(segments.map((s) => s.id)).size !== segments.length) {
      throw new Error(AUDIO_INVALID_ERROR)
    }
    return {
      jobId: value.jobId,
      progress: value.progress,
      ...(fileName !== undefined ? { fileName } : {}),
      status: 'done',
      result: { segments },
    }
  }
  return {
    jobId: value.jobId,
    progress: value.progress,
    ...(fileName !== undefined ? { fileName } : {}),
    status: value.status,
  }
}
