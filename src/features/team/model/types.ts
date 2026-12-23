import type { InviteStatus, Role, TeamInvite, User } from '../../../apiClient'

export type AccountDialogKind = 'profile' | 'create-team' | null

export const ROLE_LABELS: Record<Role, string> = {
  owner: 'Владелец',
  lead: 'Ведущий',
  member: 'Участник',
  viewer: 'Наблюдатель',
}

export const ROLE_OPTIONS = (Object.keys(ROLE_LABELS) as Role[]).map(value => ({
  value,
  label: ROLE_LABELS[value],
}))

export const INVITE_STATUS_LABELS: Record<InviteStatus, string> = {
  active: 'Активно',
  used: 'Использовано',
  expired: 'Истекло',
  revoked: 'Отозвано',
}

export const HEX_TOKEN_RE = /^[a-f0-9]{64}$/i

export type Member = User & { role: Role; joinedAt?: string; openTaskCount?: number }
export type MembersResponse = { members: Member[]; reassignedTasks?: number }
export type InvitesResponse = { invites: TeamInvite[] }

export type TeamCache = {
  members?: Member[]
  invites?: TeamInvite[]
  loadedAt?: number
  pending?: Promise<Member[]>
}

export type ResetDialogInfo = {
  userName: string
  email: string
  url: string
  expiresAt: string
}
