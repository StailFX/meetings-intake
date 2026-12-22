import { createRequestId } from '@replica/ui/runtime'
import type { ApiFetchOptions } from './types'
import {
  combineSignal,
  createTimeoutSignal,
  fetchOrTranslate,
  isCrossOriginBase,
  isIdempotentRequest,
  normalizeApiBase,
} from './httpSignals'
import {
  getSessionBase,
  getSessionEpoch,
  getSessionPromise,
  handleUnauthorizedResponse,
  isTeamMode,
  readSessionToken,
  setSessionBase,
  setSessionPromise,
  setSignedOut,
  setTeamMode,
  writeSessionToken,
} from './sessionState'

export { normalizeApiBase }

export const newRequestId = () => createRequestId()

export function ensureSession(apiBaseUrl?: string): Promise<void> {
  const base = normalizeApiBase(apiBaseUrl)
  if (getSessionPromise() && getSessionBase() !== base) {
    setSessionPromise(null)
  }
  let current = getSessionPromise()
  if (!current) {
    setSessionBase(base)
    const epoch = getSessionEpoch()
    const crossOrigin = isCrossOriginBase(base)
    const token = readSessionToken()
    const timeout = createTimeoutSignal(20000)
    const init: RequestInit = {
      credentials: crossOrigin ? 'include' : 'same-origin',
      cache: 'no-store',
      ...(timeout.signal ? { signal: timeout.signal } : {}),
    }
    if (token) init.headers = { 'X-Replica-Session': token }
    const pending = fetchOrTranslate(`${base}/session`, init, true)
      .then(async (res) => {
        const data = (await res.json().catch(() => null)) as {
          sessionToken?: unknown
          mode?: string
          authenticated?: boolean
        } | null
        if (!res.ok) throw new Error('Не удалось открыть сессию.')
        if (epoch !== getSessionEpoch()) return
        const team = data?.mode === 'team'
        setTeamMode(team)
        setSignedOut(team && data?.authenticated === false)
        if (typeof data?.sessionToken === 'string' && data.sessionToken.trim()) {
          writeSessionToken(data.sessionToken.trim())
        }
      })
      .catch((err) => {
        if (getSessionPromise() === pending) setSessionPromise(null)
        throw err
      })
      .finally(timeout.cleanup)
    setSessionPromise(pending)
    current = pending
  }
  return current
}

export async function apiFetch(
  path: string,
  body?: object,
  options?: ApiFetchOptions,
): Promise<Response> {
  const base = normalizeApiBase(options?.apiBaseUrl)
  const crossOrigin = isCrossOriginBase(base)
  const credentialsRequest = path.startsWith('/auth/') || path.startsWith('/invites/')
  const defaultTimeout =
    credentialsRequest || path === '/team' || path.startsWith('/team/') || path === '/teams' || path.startsWith('/teams/')
      ? 20000
      : undefined
  const timeoutMs = options?.timeoutMs ?? defaultTimeout

  const perform = async (): Promise<{ response: Response; sentToken: string | null; epoch: number }> => {
    if (options?.signal?.aborted) throw options.signal.reason ?? new DOMException('Aborted', 'AbortError')
    await ensureSession(base)
    if (options?.signal?.aborted) throw options.signal.reason ?? new DOMException('Aborted', 'AbortError')
    const epoch = getSessionEpoch()
    const headers: Record<string, string> = { ...(options?.headers ?? {}) }
    const token = readSessionToken()
    if (token) headers['X-Replica-Session'] = token
    const composed = combineSignal(options?.signal, timeoutMs)
    const init: RequestInit = {
      credentials: crossOrigin ? 'include' : 'same-origin',
      cache: 'no-store',
      ...(composed.signal ? { signal: composed.signal } : {}),
    }
    if (options?.method) init.method = options.method
    if (body !== undefined) {
      init.method ??= 'POST'
      headers['Content-Type'] = 'application/json'
      init.body = JSON.stringify(body)
    }
    if (Object.keys(headers).length) init.headers = headers
    try {
      const response = await fetchOrTranslate(base + path, init, isIdempotentRequest(body, options?.method))
      return { response, sentToken: token, epoch }
    } finally {
      composed.cleanup()
    }
  }

  let { response, sentToken, epoch } = await perform()
  if (response.status === 401 && !credentialsRequest) {
    if (isTeamMode()) {
      handleUnauthorizedResponse(sentToken, epoch)
    } else if (epoch === getSessionEpoch()) {
      await response.text().catch(() => '')
      if (!isTeamMode() && handleUnauthorizedResponse(sentToken, epoch)) {
        ;({ response } = await perform())
      }
    }
  }
  return response
}

export async function apiJson<T>(
  path: string,
  body?: object,
  options?: { apiBaseUrl?: string; method?: 'PATCH' | 'DELETE'; signal?: AbortSignal; timeoutMs?: number },
): Promise<T> {
  const response = await apiFetch(path, body, options)
  const payload = await response.json().catch(() => null)
  if (!response.ok || payload === null) {
    const detail = typeof payload?.detail === 'string' ? payload.detail : `Ошибка запроса (${response.status}).`
    const error = new Error(detail) as Error & { status?: number; code?: string }
    error.status = response.status
    if (typeof payload?.code === 'string') error.code = payload.code
    throw error
  }
  return payload as T
}
