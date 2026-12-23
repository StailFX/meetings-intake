import { readSessionToken, type Identity } from '../../../apiClient'
import { sandbox } from '../../../releaseRuntime'
import { shellRoute } from '../../../shellRouting'

export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function message(error: unknown) {
  if (error instanceof Error && 'status' in error && Number(error.status) < 500) return error.message
  return 'Не удалось выполнить запрос. Проверьте соединение и повторите попытку.'
}

export type Session = 'loading' | 'error' | 'login' | 'legacy' | Identity

export type SessionControl = {
  session: Session
  account: Identity | null
  setSession: (next: Session) => void
  retry: () => void
}

export type LoadingTone = 'dark' | 'light'

export function resolveLoadingTone(): LoadingTone {
  if (sandbox) return 'light'
  try {
    if (readSessionToken()) return 'light'
  } catch {
    /* ignore storage errors */
  }
  try {
    const raw = typeof window !== 'undefined' ? shellRoute() : '/'
    const path = raw.split('?')[0].replace(/\/+$/, '') || '/'
    if (
      path === '/' ||
      path === '/login' ||
      path === '/register' ||
      /^\/invite\/[^/]+$/.test(path) ||
      /^\/reset-password\/[^/]+$/.test(path)
    ) {
      return 'dark'
    }
  } catch {
    return 'dark'
  }
  return 'light'
}
