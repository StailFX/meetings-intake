import {
  ensureSession,
  getSessionEpoch,
  handleUnauthorizedResponse,
  normalizeApiBase,
  readSessionToken,
} from '../../../apiClient'
import {
  AUDIO_HTTP_ERRORS,
  AUDIO_NETWORK_ERROR,
  type ImportCommand,
} from './apiTypes'

export async function audioRequest(
  method: 'POST' | 'GET' | 'DELETE',
  path: string,
  signal: AbortSignal,
  body?: ImportCommand | FormData,
  progress?: (percent: number) => void,
): Promise<unknown> {
  const base = normalizeApiBase()
  try {
    await ensureSession(base)
  } catch (error) {
    if (error instanceof Error && error.message) throw error
    throw new Error(AUDIO_NETWORK_ERROR)
  }
  if (signal.aborted) {
    throw signal.reason ?? new DOMException('Aborted', 'AbortError')
  }
  const epoch = getSessionEpoch()
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open(method, base + '/transcriptions' + path)
    xhr.withCredentials = true
    xhr.responseType = 'json'
    xhr.timeout = body instanceof FormData ? 300_000 : 30_000
    const token = readSessionToken()
    if (token) xhr.setRequestHeader('X-Replica-Session', token)
    if (progress) xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && e.total) progress(Math.round(e.loaded * 100 / e.total))
    }
    const abort = () => xhr.abort()
    signal.addEventListener('abort', abort, { once: true })
    xhr.onloadend = () => signal.removeEventListener('abort', abort)
    xhr.onabort = () => reject(signal.reason ?? new DOMException('Aborted', 'AbortError'))
    xhr.onerror = () => reject(new Error(AUDIO_NETWORK_ERROR))
    xhr.ontimeout = () => reject(new Error('Сервис долго не отвечает. Повторите попытку.'))
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve(xhr.response)
      if (xhr.status === 404 && method === 'DELETE') return resolve(null)
      if (xhr.status === 401) handleUnauthorizedResponse(token, epoch)
      const message = xhr.status === 422 && path.endsWith('/import')
        ? 'Проверьте данные встречи, участников и текст реплик.'
        : AUDIO_HTTP_ERRORS[xhr.status] ?? 'Сервис распознавания временно недоступен.'
      reject(new Error(message))
    }
    if (body && !(body instanceof FormData)) {
      xhr.setRequestHeader('Content-Type', 'application/json')
      xhr.send(JSON.stringify(body))
    } else xhr.send(body)
  })
}
