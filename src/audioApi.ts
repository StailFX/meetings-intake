import { clearSession, ensureSession, readSessionToken } from './apiClient'
import { getEffectiveApiBaseUrl } from './releaseRuntime'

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
type ImportCommand = MeetingFields & { speakerMap: Record<string, string>; textMap: Record<string, string> }

const invalid = 'Сервис вернул некорректную расшифровку.'
const network = 'Нет связи с сервисом распознавания. Проверьте подключение.'
const errors: Record<number, string> = {
  400: 'Не удалось прочитать файл. Проверьте запись.',
  401: 'Сессия истекла. Войдите снова.',
  403: 'Нет прав на загрузку аудио.',
  404: 'Запись больше недоступна. Загрузите файл заново.',
  413: 'Размер файла превышает 100 МБ.',
  415: 'Формат записи не поддерживается.',
  422: 'Проверьте формат и длительность записи (до 3 часов).',
  429: 'Слишком много записей в очереди. Повторите позже.',
}

async function request(method: 'POST' | 'GET' | 'DELETE', path: string, signal: AbortSignal,
  body?: ImportCommand | FormData, progress?: (percent: number) => void): Promise<unknown> {
  const base = getEffectiveApiBaseUrl().trim().replace(/\/+$/, '') || '/api'
  await ensureSession(base).catch(() => { throw new Error(network) })
  signal.throwIfAborted()
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open(method, base + '/transcriptions' + path)
    xhr.withCredentials = true
    xhr.responseType = 'json'
    xhr.timeout = body instanceof FormData ? 300_000 : 30_000
    const token = readSessionToken()
    if (token) xhr.setRequestHeader('X-Replica-Session', token)
    if (progress) xhr.upload.onprogress = e => {
      if (e.lengthComputable && e.total) progress(Math.round(e.loaded * 100 / e.total))
    }
    const abort = () => xhr.abort()
    signal.addEventListener('abort', abort, { once: true })
    xhr.onloadend = () => signal.removeEventListener('abort', abort)
    xhr.onabort = () => reject(signal.reason)
    xhr.onerror = () => reject(new Error(network))
    xhr.ontimeout = () => reject(new Error('Сервис долго не отвечает. Повторите попытку.'))
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve(xhr.response)
      if (xhr.status === 404 && method === 'DELETE') return resolve(null)
      if (xhr.status === 401) clearSession()
      const message = xhr.status === 422 && path.endsWith('/import')
        ? 'Проверьте данные встречи, участников и текст реплик.'
        : errors[xhr.status] ?? 'Сервис распознавания временно недоступен.'
      reject(new Error(message))
    }
    if (body && !(body instanceof FormData)) {
      xhr.setRequestHeader('Content-Type', 'application/json')
      xhr.send(JSON.stringify(body))
    } else xhr.send(body)
  })
}

function readJob(value: unknown): Job {
  const job = value as Job
  if (!job || typeof job.jobId !== 'string' || !job.jobId || !Number.isFinite(job.progress)
    || !['queued', 'processing', 'done', 'failed'].includes(job.status)) throw new Error(invalid)
  if (job.status === 'done') {
    const segments = job.result?.segments
    if (!Array.isArray(segments) || !segments.length || !segments.every(s => s && typeof s.id === 'string'
      && s.id && typeof s.text === 'string' && Number.isFinite(s.startMs) && Number.isFinite(s.endMs)
      && s.startMs >= 0 && s.endMs >= s.startMs)
      || new Set(segments.map(s => s.id)).size !== segments.length) throw new Error(invalid)
  }
  return job
}

export async function upload(file: File, signal: AbortSignal, progress: (percent: number) => void) {
  const data = new FormData()
  data.append('file', file)
  return readJob(await request('POST', '', signal, data, progress))
}

export async function list(signal: AbortSignal): Promise<JobSummary[]> {
  const data = await request('GET', '/jobs', signal)
  if (!data || typeof data !== 'object' || !Array.isArray((data as { jobs?: unknown }).jobs)) return []
  return ((data as { jobs: unknown[] }).jobs).filter(
    (item): item is JobSummary =>
      Boolean(item) &&
      typeof item === 'object' &&
      typeof (item as JobSummary).jobId === 'string' &&
      ['queued', 'processing', 'done', 'failed'].includes((item as JobSummary).status),
  )
}

export async function status(id: string, signal: AbortSignal) {
  const job = readJob(await request('GET', '/' + encodeURIComponent(id), signal))
  if (job.jobId !== id) throw new Error(invalid)
  return job
}

export function cancel(id: string, signal: AbortSignal) {
  return request('DELETE', '/' + encodeURIComponent(id), signal)
}

export async function save(id: string, command: ImportCommand, signal: AbortSignal) {
  const result = await request('POST', '/' + encodeURIComponent(id) + '/import', signal, command)
  if (!result || typeof result !== 'object' || !('meetingId' in result)
    || typeof result.meetingId !== 'string' || !result.meetingId) throw new Error(invalid)
  return result.meetingId
}
