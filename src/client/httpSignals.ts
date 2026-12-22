import { getEffectiveApiBaseUrl, resolveApiBaseUrl } from '../releaseRuntime'

export function normalizeApiBase(apiBaseUrl?: string): string {
  const base = (
    apiBaseUrl ??
    (typeof getEffectiveApiBaseUrl === 'function' ? getEffectiveApiBaseUrl() : resolveApiBaseUrl())
  ).trim()
  return base.replace(/\/+$/, '') || '/api'
}

export function isCrossOriginBase(baseUrl: string): boolean {
  if (!/^https?:\/\//i.test(baseUrl)) return false
  if (typeof window === 'undefined' || !window.location?.origin) return true
  try {
    return new URL(baseUrl).origin !== window.location.origin
  } catch {
    return true
  }
}

export function isIdempotentRequest(body?: object, method?: string): boolean {
  if (!body && (!method || method === 'GET')) return true
  if ((!method || method === 'POST') && body && typeof (body as { requestId?: unknown }).requestId === 'string') {
    return (body as { requestId: string }).requestId.trim().length > 0
  }
  return false
}

export function createTimeoutSignal(timeoutMs: number): { signal?: AbortSignal; cleanup: () => void } {
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    return { signal: AbortSignal.timeout(timeoutMs), cleanup: () => {} }
  }
  if (typeof AbortController === 'undefined') {
    return { signal: undefined, cleanup: () => {} }
  }
  const controller = new AbortController()
  const timer = setTimeout(() => {
    controller.abort(new DOMException('The operation timed out.', 'TimeoutError'))
  }, timeoutMs)
  return { signal: controller.signal, cleanup: () => clearTimeout(timer) }
}

export function combineSignal(external?: AbortSignal, timeoutMs?: number): { signal?: AbortSignal; cleanup: () => void } {
  if (!external && timeoutMs === undefined) return { signal: undefined, cleanup: () => {} }
  if (external && timeoutMs === undefined) return { signal: external, cleanup: () => {} }
  if (!external && timeoutMs !== undefined) return createTimeoutSignal(timeoutMs)
  const target = external as AbortSignal
  const ms = timeoutMs as number
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.any === 'function' && typeof AbortSignal.timeout === 'function') {
    return { signal: AbortSignal.any([target, AbortSignal.timeout(ms)]), cleanup: () => {} }
  }
  const controller = new AbortController()
  const onAbort = () => controller.abort(target.reason)
  if (target.aborted) {
    controller.abort(target.reason)
    return { signal: controller.signal, cleanup: () => {} }
  }
  target.addEventListener('abort', onAbort, { once: true })
  const timer = setTimeout(() => {
    controller.abort(new DOMException('The operation timed out.', 'TimeoutError'))
  }, ms)
  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timer)
      target.removeEventListener('abort', onAbort)
    },
  }
}

export async function fetchOrTranslate(url: string, init: RequestInit, retryOnce = false): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fetch(url, init)
    } catch (error) {
      if (error instanceof TypeError) {
        if (retryOnce && attempt === 0 && !init.signal?.aborted) {
          await new Promise((resolve) => setTimeout(resolve, 250))
          if (init.signal?.aborted) {
            throw init.signal.reason ?? new DOMException('Aborted', 'AbortError')
          }
          continue
        }
        throw new Error('Нет связи с сервером. Проверьте подключение и повторите.', { cause: error })
      }
      if (
        (error instanceof Error || (typeof DOMException !== 'undefined' && error instanceof DOMException)) &&
        error.name === 'TimeoutError'
      ) {
        throw new Error('Сервер не ответил вовремя. Повторите попытку.', { cause: error })
      }
      throw error
    }
  }
}

export function requireArray<T>(value: unknown, endpoint: string): T[] {
  if (!Array.isArray(value)) {
    throw new Error(`Сервер вернул некорректный ответ (${endpoint}).`)
  }
  return value as T[]
}
