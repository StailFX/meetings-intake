import { apiJson } from '../../../apiClient'
import { routeHref } from '../../../releaseRuntime'
import type { Member, MembersResponse, TeamCache } from './types'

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
