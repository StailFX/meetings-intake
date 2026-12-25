import { SESSION_TOKEN_KEY } from '@replica/ui/runtime'

export { SESSION_TOKEN_KEY }

let teamMode = false
let signedOut = false
let sessionEpoch = 0
let syncTeamScope: string | null = null
let explicitSyncScope: string | null = null
let sessionPromise: Promise<void> | null = null
let sessionBase: string | null = null
let memorySessionToken: string | null = null
const unauthorized = new Set<() => void>()

export function isTeamMode(): boolean { return teamMode }
export function setTeamMode(value: boolean) { teamMode = value }

export function isSignedOut(): boolean { return signedOut }
export function setSignedOut(value: boolean) { signedOut = value }

export function getSessionEpoch(): number { return sessionEpoch }
export function bumpSessionEpoch(): number { return ++sessionEpoch }

export function getSyncTeamScope(): string | null { return syncTeamScope }
export function setSyncTeamScope(scope: string | null) { syncTeamScope = scope }

export function getExplicitSyncScope(): string | null { return explicitSyncScope }
export function setExplicitSyncScope(scope: string | null) { explicitSyncScope = scope }

export function getSessionPromise(): Promise<void> | null { return sessionPromise }
export function setSessionPromise(promise: Promise<void> | null) { sessionPromise = promise }

export function getSessionBase(): string | null { return sessionBase }
export function setSessionBase(base: string | null) { sessionBase = base }

export function subscribeUnauthorized(listener: () => void) {
  unauthorized.add(listener)
  return () => { unauthorized.delete(listener) }
}

export function readSessionToken(): string | null {
  if (memorySessionToken) return memorySessionToken
  try {
    if (typeof sessionStorage !== 'undefined') {
      const stored = sessionStorage.getItem(SESSION_TOKEN_KEY)
      if (stored) {
        memorySessionToken = stored
        return stored
      }
    }
  } catch {
    /* ignore storage restrictions */
  }
  return null
}

export function writeSessionToken(token: string | null) {
  memorySessionToken = token
  try {
    if (typeof sessionStorage !== 'undefined') {
      if (token) sessionStorage.setItem(SESSION_TOKEN_KEY, token)
      else sessionStorage.removeItem(SESSION_TOKEN_KEY)
    }
  } catch {
    /* ignore storage restrictions */
  }
}

// Keep team mode while the login form is visible. Concurrent 401s must never
// fall back to the legacy anonymous retry after the first request expires.
export function expireTeamSession() {
  sessionEpoch++
  signedOut = true
  syncTeamScope = null
  writeSessionToken(null)
  teamMode = true
}

export function clearSession() {
  sessionEpoch++
  signedOut = false
  sessionPromise = null
  teamMode = false
  sessionBase = null
  syncTeamScope = null
  writeSessionToken(null)
}

export function handleUnauthorizedResponse(sentToken?: string | null, epoch?: number): boolean {
  if (epoch !== undefined && epoch !== sessionEpoch) return false
  if (teamMode) {
    if (sentToken !== undefined && sentToken !== readSessionToken()) return false
    expireTeamSession()
    unauthorized.forEach(listener => listener())
    return true
  }
  clearSession()
  return true
}
