import { apiJson, type InviteStatus, type Role, type TeamInvite, type User } from '../apiClient'
import { routeHref } from '../releaseRuntime'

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

export function formatShortDate(iso?: string | null) {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date)
}

export function pluralTasks(count: number) {
  const abs = Math.abs(count) % 100
  const mod10 = abs % 10
  if (abs > 10 && abs < 20) return `${count} открытых поручений`
  if (mod10 === 1) return `${count} открытое поручение`
  if (mod10 >= 2 && mod10 <= 4) return `${count} открытых поручения`
  return `${count} открытых поручений`
}

export function pluralRuns(count: number) {
  const abs = Math.abs(count) % 100
  const mod10 = abs % 10
  if (abs > 10 && abs < 20) return `${count} авторазборов`
  if (mod10 === 1) return `${count} авторазбор`
  if (mod10 >= 2 && mod10 <= 4) return `${count} авторазбора`
  return `${count} авторазборов`
}

export function formatPriceRub(amount: number) {
  return `${String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ₽ / мес`
}

export function buildPublicLink(
  kind: 'invite' | 'reset-password',
  token: string,
  loc: { pathname: string; origin: string } = window.location,
) {
  const suffix = `/${kind}/${encodeURIComponent(token)}`
  const cleanPathname = loc.pathname.replace(/\/+$/, '')
  const path = /\/les$/i.test(cleanPathname)
    ? `${cleanPathname}#${suffix}`
    : routeHref(suffix, { pathname: loc.pathname, search: '' })
  return new URL(path, loc.origin).href
}

export async function copyText(target: string, onDone: (msg: string) => void) {
  try {
    await navigator.clipboard.writeText(target)
    onDone('Ссылка скопирована')
  } catch {
    onDone('Выделите ссылку и скопируйте вручную.')
  }
}

export function prewarmTeamMembers(cache: TeamCache, apiBaseUrl?: string): Promise<Member[]> {
  if (cache.pending) return cache.pending
  const promise = apiJson<MembersResponse>('/team/members', undefined, apiBaseUrl ? { apiBaseUrl } : undefined)
    .then(data => {
      cache.members = data.members
      cache.loadedAt = Date.now()
      return data.members
    })
    .finally(() => {
      if (cache.pending === promise) cache.pending = undefined
    })
  cache.pending = promise
  void promise.catch(() => {})
  return promise
}
