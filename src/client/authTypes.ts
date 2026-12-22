export const roles = ['owner', 'lead', 'member', 'viewer'] as const
export type Role = typeof roles[number]
export type TeamPlan = 'free' | 'team'

export type TeamBilling = {
  plan: TeamPlan
  monthlyRunsUsed: number
  monthlyRunsLimit: number
}

export type User = { id: string; name: string; email: string }
export type TeamMembership = { id: string; name: string; role: Role }

export type Identity = {
  mode: 'team'
  user: User
  team: {
    id: string
    name: string
    plan?: TeamPlan
    monthlyRunsUsed?: number
    monthlyRunsLimit?: number
  }
  role: Role
  permissions: string[]
  teams?: TeamMembership[]
}

export type InviteStatus = 'active' | 'used' | 'expired' | 'revoked'

export type TeamInvite = {
  id: string
  role: Role
  email: string | null
  status: InviteStatus
  createdAt: string
  expiresAt: string
  usedAt: string | null
  revokedAt: string | null
  createdByName?: string | null
}

export type CreatedInvite = {
  id?: string
  token: string
  inviteUrl?: string
  role?: Role
  email?: string | null
  status?: InviteStatus
  createdAt?: string
  expiresAt?: string
  invites?: TeamInvite[]
}

export type PasswordResetLink = {
  id: string
  token: string
  resetUrl: string
  email: string
  userName: string
  expiresAt: string
}

export type ApiFetchOptions = {
  apiBaseUrl?: string
  method?: 'PATCH' | 'DELETE'
  headers?: Record<string, string>
  signal?: AbortSignal
  timeoutMs?: number
}
