import { validateIdentity } from './authValidation'
import { apiJson } from './http'
import { ensureSession } from './sessionBootstrap'
import {
  bumpSessionEpoch,
  isSignedOut,
  isTeamMode,
  setSignedOut,
  setSyncTeamScope,
  setTeamMode,
  writeSessionToken,
} from './sessionState'
import { notifyEntity } from './syncChannel'
import type { Identity } from './types'

export async function getIdentity(enabled: boolean, apiBaseUrl?: string): Promise<Identity | null> {
  await ensureSession(apiBaseUrl)
  if (isTeamMode() && isSignedOut()) {
    throw Object.assign(new Error('Войдите в Реплику.'), { status: 401 })
  }
  if (!isTeamMode() && !enabled) return null
  const data = await apiJson<Identity | { mode: 'legacy' }>('/auth/me', undefined, { apiBaseUrl })
  setTeamMode(data.mode === 'team')
  if (data.mode === 'legacy') {
    setSyncTeamScope('legacy')
    return null
  }
  const account = validateIdentity(data)
  setSyncTeamScope(account.team.id)
  return account
}

export async function signIn(
  path: '/auth/login' | '/auth/register' | `/invites/${string}/accept` | `/auth/reset-password/${string}`,
  body: object,
  apiBaseUrl?: string,
) {
  const data = await apiJson<Identity & { sessionToken?: string }>(path, body, { apiBaseUrl })
  const account = validateIdentity(data)
  bumpSessionEpoch()
  setSignedOut(false)
  setTeamMode(true)
  setSyncTeamScope(account.team.id)
  writeSessionToken(typeof data.sessionToken === 'string' ? data.sessionToken : null)
  return account
}

export async function updateProfile(
  name: string,
  apiBaseUrl?: string,
): Promise<{ account: Identity; syncedTasks: number }> {
  const data = await apiJson<Identity & { syncedTasks?: number }>('/auth/profile', { name }, { apiBaseUrl, method: 'PATCH' })
  const account = validateIdentity(data)
  setSyncTeamScope(account.team.id)
  const syncedTasks = typeof data.syncedTasks === 'number' ? data.syncedTasks : 0
  if (syncedTasks > 0) notifyEntity('task')
  return { account, syncedTasks }
}

export async function changePassword(
  currentPassword: string,
  newPassword: string,
  apiBaseUrl?: string,
): Promise<Identity> {
  const data = await apiJson<Identity & { sessionToken?: string }>(
    '/auth/password',
    { currentPassword, newPassword },
    { apiBaseUrl },
  )
  const account = validateIdentity(data)
  setSyncTeamScope(account.team.id)
  if (typeof data.sessionToken === 'string') {
    bumpSessionEpoch()
    writeSessionToken(data.sessionToken)
  }
  return account
}
