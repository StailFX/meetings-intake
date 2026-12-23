import { validateIdentity } from './authValidation'
import { apiJson } from './http'
import {
  bumpSessionEpoch,
  setSignedOut,
  setSyncTeamScope,
  setTeamMode,
  writeSessionToken,
} from './sessionState'
import type { Identity, TeamBilling, TeamPlan } from './types'

export async function switchTeam(teamId: string, apiBaseUrl?: string): Promise<Identity> {
  const data = await apiJson<Identity & { sessionToken?: string }>('/auth/switch-team', { teamId }, { apiBaseUrl })
  const account = validateIdentity(data)
  bumpSessionEpoch()
  setSignedOut(false)
  setTeamMode(true)
  setSyncTeamScope(account.team.id)
  if (typeof data.sessionToken === 'string') writeSessionToken(data.sessionToken)
  return account
}

export async function createTeam(name: string, apiBaseUrl?: string): Promise<Identity> {
  const data = await apiJson<Identity & { sessionToken?: string }>('/teams', { name }, { apiBaseUrl })
  const account = validateIdentity(data)
  bumpSessionEpoch()
  setSignedOut(false)
  setTeamMode(true)
  setSyncTeamScope(account.team.id)
  if (typeof data.sessionToken === 'string') writeSessionToken(data.sessionToken)
  return account
}

export async function renameTeam(name: string, apiBaseUrl?: string): Promise<Identity> {
  const data = await apiJson<Identity>('/team', { name }, { apiBaseUrl, method: 'PATCH' })
  const account = validateIdentity(data)
  setSyncTeamScope(account.team.id)
  return account
}

export async function getTeamBilling(apiBaseUrl?: string): Promise<TeamBilling | null> {
  try {
    const data = await apiJson<Partial<TeamBilling>>('/team/billing', undefined, { apiBaseUrl })
    if (
      (data?.plan === 'free' || data?.plan === 'team') &&
      typeof data.monthlyRunsUsed === 'number' &&
      typeof data.monthlyRunsLimit === 'number'
    ) {
      return {
        plan: data.plan,
        monthlyRunsUsed: data.monthlyRunsUsed,
        monthlyRunsLimit: data.monthlyRunsLimit,
      }
    }
    return null
  } catch {
    return null
  }
}

export async function updateTeamPlan(plan: TeamPlan, apiBaseUrl?: string): Promise<Identity> {
  const data = await apiJson<Identity>('/team/plan', { plan }, { apiBaseUrl, method: 'PATCH' })
  const account = validateIdentity(data)
  setSyncTeamScope(account.team.id)
  return account
}
