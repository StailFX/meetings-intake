import { apiFetch, apiJson } from '../apiClient'
import { isRecord, isRunProgressEvent, type RunProgressEvent } from './meetingValidation'

const STREAM_READ_TIMEOUT_MS = 90_000

function readChunkWithTimeout(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  timeoutMs: number,
  signal?: AbortSignal,
): Promise<ReadableStreamReadResult<Uint8Array>> {
  if (signal?.aborted) return Promise.reject(signal.reason ?? new DOMException('Aborted', 'AbortError'))
  return new Promise((resolve, reject) => {
    let settled = false
    const finish = (fn: () => void) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      signal?.removeEventListener('abort', onAbort)
      fn()
    }
    const onAbort = () => finish(() => reject(signal?.reason ?? new DOMException('Aborted', 'AbortError')))
    const timer = setTimeout(() => {
      finish(() => reject(new Error('Сервер долго не отвечает при подготовке протокола. Повторите попытку.')))
    }, timeoutMs)
    signal?.addEventListener('abort', onAbort, { once: true })
    reader.read().then((chunk) => finish(() => resolve(chunk)), (err) => finish(() => reject(err)))
  })
}

function parseSseFrame(block: string): { eventName: string; rawData: string } | null {
  let eventName = 'message'
  const dataLines: string[] = []
  for (const line of block.split('\n')) {
    if (!line || line.startsWith(':')) continue
    if (line.startsWith('event:')) eventName = line.slice(6).trim()
    else if (line.startsWith('data:')) dataLines.push(line.slice(5).replace(/^ /, ''))
  }
  return dataLines.length ? { eventName, rawData: dataLines.join('\n') } : null
}

function createApiError(detail: string, status?: number, code?: string) {
  const error = new Error(detail) as Error & { status?: number; code?: string }
  if (status !== undefined) error.status = status
  if (code !== undefined) error.code = code
  return error
}

export async function streamProtocolRun(
  payload: object,
  onProgress: (event: RunProgressEvent) => void,
  apiBaseUrl?: string,
  signal?: AbortSignal,
): Promise<unknown> {
  const fallbackOptions = apiBaseUrl || signal
    ? { ...(apiBaseUrl ? { apiBaseUrl } : {}), ...(signal ? { signal } : {}) }
    : undefined
  const fallback = () => apiJson<unknown>('/runs', payload, fallbackOptions)
  const response = await apiFetch('/runs/stream', payload, {
    apiBaseUrl,
    headers: { Accept: 'text/event-stream' },
    ...(signal ? { signal } : {}),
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
    const code = isRecord(errPayload) && typeof errPayload.code === 'string' ? errPayload.code : undefined
    throw createApiError(detail, response.status, code)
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
  let cancelled = false

  const cancelReader = () => {
    if (cancelled) return Promise.resolve()
    cancelled = true
    return Promise.resolve(reader.cancel?.()).catch(() => {})
  }

  const handleFrame = (block: string) => {
    const frame = parseSseFrame(block)
    if (!frame) return
    if (frame.eventName === 'progress') {
      try {
        const parsed: unknown = JSON.parse(frame.rawData)
        if (isRunProgressEvent(parsed)) onProgress(parsed)
      } catch { /* ignore malformed progress frame */ }
      return
    }
    if (frame.eventName === 'complete') {
      try { completed = JSON.parse(frame.rawData) } catch { throw new Error('Сервер вернул некорректный ответ.') }
      hasComplete = true
      return
    }
    if (frame.eventName === 'error') {
      let parsed: unknown = null
      try { parsed = JSON.parse(frame.rawData) } catch { parsed = null }
      const detail = isRecord(parsed) && typeof parsed.detail === 'string' ? parsed.detail : 'Не удалось подготовить протокол.'
      const status = isRecord(parsed) && typeof parsed.status === 'number' ? parsed.status : undefined
      const code = isRecord(parsed) && typeof parsed.code === 'string' ? parsed.code : undefined
      throw createApiError(detail, status, code)
    }
  }

  const drain = (flush: boolean) => {
    const trailingCr = !flush && raw.endsWith('\r')
    const ready = trailingCr ? raw.slice(0, -1) : raw
    const parts = ready.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n\n')
    raw = (flush ? '' : (parts.pop() ?? '')) + (trailingCr ? '\r' : '')
    for (const block of parts) {
      if (block.trim()) handleFrame(block)
      if (hasComplete) return
    }
  }

  try {
    while (!hasComplete) {
      const { done, value } = await readChunkWithTimeout(reader, STREAM_READ_TIMEOUT_MS, signal)
      if (done) { raw += decoder.decode(); drain(true); break }
      if (value) { raw += decoder.decode(value, { stream: true }); drain(false) }
    }
    if (hasComplete) { await cancelReader(); return completed }
  } catch (error) {
    if (!hasComplete) await cancelReader()
    throw error
  } finally {
    if (!hasComplete) void cancelReader()
    try { reader.releaseLock?.() } catch { /* ignore lock release error if stream already cancelled */ }
  }
  throw new Error('Поток подготовки протокола прервался до завершения.')
}
