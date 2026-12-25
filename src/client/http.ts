import { createRequestId } from '@replica/ui/runtime'
import { combineSignal } from './httpAbort'
import { fetchOrTranslate, isCrossOriginBase, isIdempotentRequest, normalizeApiBase } from './httpSignals'
import { ensureSession } from './sessionBootstrap'
import { getSessionEpoch, handleUnauthorizedResponse, isTeamMode, readSessionToken } from './sessionState'
import type { ApiFetchOptions } from './types'

export { ensureSession, normalizeApiBase }

export const newRequestId = () => createRequestId()

const PUBLIC_AUTH_PATHS = new Set(['/auth/login', '/auth/register', '/auth/me'])
const isPublicAuthPath = (path: string) =>
  PUBLIC_AUTH_PATHS.has(path) || path.startsWith('/auth/reset-password/') || path.startsWith('/invites/')

export async function apiFetch(
  path: string,
  body?: object,
  options?: ApiFetchOptions,
): Promise<Response> {
  const base = normalizeApiBase(options?.apiBaseUrl)
  const crossOrigin = isCrossOriginBase(base)
  const publicAuthRequest = isPublicAuthPath(path)
  const defaultTimeout =
    path.startsWith('/auth/') || path.startsWith('/invites/') || path === '/team' || path.startsWith('/team/') || path === '/teams' || path.startsWith('/teams/')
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
  if (response.status === 401 && !publicAuthRequest) {
    let wrongCurrentPassword = false
    if (path === '/auth/password') {
      const cloned = await response.clone().json().catch(() => null)
      wrongCurrentPassword = cloned?.code === 'bad_credentials'
    }
    if (!wrongCurrentPassword) {
      if (isTeamMode()) {
        handleUnauthorizedResponse(sentToken, epoch)
      } else if (epoch === getSessionEpoch()) {
        await response.text().catch(() => '')
        if (!isTeamMode() && handleUnauthorizedResponse(sentToken, epoch)) {
          ;({ response } = await perform())
        }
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
