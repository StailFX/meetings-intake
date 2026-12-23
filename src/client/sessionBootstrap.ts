import { createTimeoutSignal } from './httpAbort'
import { fetchOrTranslate, isCrossOriginBase, normalizeApiBase } from './httpSignals'
import {
  getSessionBase,
  getSessionEpoch,
  getSessionPromise,
  readSessionToken,
  setSessionBase,
  setSessionPromise,
  setSignedOut,
  setTeamMode,
  writeSessionToken,
} from './sessionState'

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
