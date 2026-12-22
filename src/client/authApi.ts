import { apiJson, ensureSession } from './http'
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
import { roles, type Identity, type TeamMembership } from './types'

export function validateIdentity(data: Identity): Identity {
  const { mode, user, team, role, permissions, teams } = data
  if (
    mode !== 'team' ||
    !roles.includes(role) ||
    ![user?.id, user?.name, user?.email, team?.id, team?.name].every(v => typeof v === 'string' && v) ||
    !Array.isArray(permissions) ||
    !permissions.every(p => typeof p === 'string')
  ) {
    throw new Error('Не удалось определить права пользователя.')
  }
  const normalizedTeams: TeamMembership[] | undefined = Array.isArray(teams)
    ? teams.filter(
        (item): item is TeamMembership =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          Boolean(item.id) &&
          typeof item.name === 'string' &&
          Boolean(item.name) &&
          roles.includes(item.role),
      )
    : undefined
  const normalizedTeam: Identity['team'] = {
    id: team.id,
    name: team.name,
    ...(team.plan === 'free' || team.plan === 'team' ? { plan: team.plan } : {}),
    ...(typeof team.monthlyRunsUsed === 'number' ? { monthlyRunsUsed: team.monthlyRunsUsed } : {}),
    ...(typeof team.monthlyRunsLimit === 'number' ? { monthlyRunsLimit: team.monthlyRunsLimit } : {}),
  }
  return {
    mode,
    user,
    team: normalizedTeam,
    role,
    permissions,
    ...(normalizedTeams && normalizedTeams.length ? { teams: normalizedTeams } : {}),
  }
}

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
