import { apiFetch, apiJson } from '../apiClient'
import { isRecord, type RunProgressEvent } from './meetingValidation'
import { createApiError, processSseFrame, readChunkWithTimeout, splitSseBuffer } from './sseParser'

const STREAM_READ_TIMEOUT_MS = 90_000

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
  const drain = (flush: boolean) => {
    const { blocks, rest } = splitSseBuffer(raw, flush)
    raw = rest
    for (const block of blocks) {
      if (!block.trim()) continue
      const result = processSseFrame(block, onProgress)
      if (result.done) { completed = result.completed; hasComplete = true; return }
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
