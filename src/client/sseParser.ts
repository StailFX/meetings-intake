import { isRecord, isRunProgressEvent, type RunProgressEvent } from './meetingValidation'

export function readChunkWithTimeout(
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

export function parseSseFrame(block: string): { eventName: string; rawData: string } | null {
  let eventName = 'message'
  const dataLines: string[] = []
  for (const line of block.split('\n')) {
    if (!line || line.startsWith(':')) continue
    if (line.startsWith('event:')) eventName = line.slice(6).trim()
    else if (line.startsWith('data:')) dataLines.push(line.slice(5).replace(/^ /, ''))
  }
  return dataLines.length ? { eventName, rawData: dataLines.join('\n') } : null
}

export function createApiError(detail: string, status?: number, code?: string) {
  const error = new Error(detail) as Error & { status?: number; code?: string }
  if (status !== undefined) error.status = status
  if (code !== undefined) error.code = code
  return error
}

export function splitSseBuffer(raw: string, flush: boolean): { blocks: string[]; rest: string } {
  const trailingCr = !flush && raw.endsWith('\r')
  const ready = trailingCr ? raw.slice(0, -1) : raw
  const parts = ready.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n\n')
  const rest = (flush ? '' : (parts.pop() ?? '')) + (trailingCr ? '\r' : '')
  return { blocks: parts, rest }
}

export function processSseFrame(
  block: string,
  onProgress: (event: RunProgressEvent) => void,
): { completed?: unknown; done: boolean } {
  const frame = parseSseFrame(block)
  if (!frame) return { done: false }
  if (frame.eventName === 'progress') {
    try {
      const parsed: unknown = JSON.parse(frame.rawData)
      if (isRunProgressEvent(parsed)) onProgress(parsed)
    } catch { /* ignore malformed progress frame */ }
    return { done: false }
  }
  if (frame.eventName === 'complete') {
    try { return { completed: JSON.parse(frame.rawData), done: true } }
    catch { throw new Error('Сервер вернул некорректный ответ.') }
  }
  if (frame.eventName === 'error') {
    let parsed: unknown = null
    try { parsed = JSON.parse(frame.rawData) } catch { parsed = null }
    const detail = isRecord(parsed) && typeof parsed.detail === 'string' ? parsed.detail : 'Не удалось подготовить протокол.'
    const status = isRecord(parsed) && typeof parsed.status === 'number' ? parsed.status : undefined
    const code = isRecord(parsed) && typeof parsed.code === 'string' ? parsed.code : undefined
    throw createApiError(detail, status, code)
  }
  return { done: false }
}
