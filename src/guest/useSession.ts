import { useCallback, useEffect, useState } from 'react'
import { expireTeamSession, getIdentity, subscribeUnauthorized, type Identity } from '../apiClient'
import { sandbox } from '../releaseRuntime'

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

export function useSession(enabled: boolean, apiBaseUrl: string): SessionControl {
  const [session, setSession] = useState<Session>(sandbox || typeof document === 'undefined' ? 'legacy' : 'loading')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (sandbox) return
    let active = true
    setSession('loading')
    getIdentity(enabled, apiBaseUrl)
      .then(account => { if (active) setSession(account ?? 'legacy') })
      .catch((error: unknown) => {
        if (!active) return
        const status = typeof error === 'object' && error !== null && 'status' in error
          ? (error as { status?: unknown }).status
          : undefined
        if (status === 401) {
          expireTeamSession()
          setSession('login')
        } else setSession('error')
      })
    return () => { active = false }
  }, [enabled, apiBaseUrl, attempt])

  const account = typeof session === 'object' ? session : null
  const hasAccount = Boolean(account)

  useEffect(() => {
    if (!hasAccount) return
    function expire() {
      expireTeamSession()
      setSession('login')
    }
    const unsubscribe = subscribeUnauthorized(expire)
    window.addEventListener('replica:unauthorized', expire)
    return () => {
      unsubscribe()
      window.removeEventListener('replica:unauthorized', expire)
    }
  }, [hasAccount])

  const retry = useCallback(() => setAttempt(n => n + 1), [])
  return { session, account, setSession, retry }
}
