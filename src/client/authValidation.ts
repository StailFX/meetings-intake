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
