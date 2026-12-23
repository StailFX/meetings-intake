import { shellRoute } from '../../../shellRouting'
import type { NavItem, ParsedRoute, SectionKey } from './types'

export const NAV_ITEMS: NavItem[] = [
  { key: 'team', label: 'Команда', shortLabel: 'Команда', href: '/team', icon: 'M8 12a4 4 0 1 0 0-8 4 4 0 1 0 0 8 M1 21a7 7 0 0 1 14 0 M16 6h6m-3-3v6' },
  { key: 'meetings', label: 'Встречи', shortLabel: 'Встречи', href: '/meetings', icon: 'M3 5h18v15H3z M7 3v4m10-4v4M3 10h18' },
  { key: 'protocol', label: 'Протокол', shortLabel: 'Протокол', href: '/protocols', icon: 'M6 3h9l4 4v14H6z M14 3v5h5 M9 12h7m-7 4h5' },
  { key: 'board', label: 'Доска поручений', shortLabel: 'Доска', href: '/board', icon: 'M3 5h18v14H3z M9 5v14m6-14v14' },
  { key: 'followup', label: 'Сводка', shortLabel: 'Сводка', href: '/followup', icon: 'M4 4v16h17 M8 16v-5m5 5V7m5 9v-8' },
  { key: 'agenda', label: 'Повестка', shortLabel: 'Повестка', href: '/agendas', icon: 'M4 5h16v15H4z M8 3v4m8-4v4M7 11h10m-10 4h7' },
  { key: 'sources', label: 'Реплики', shortLabel: 'Реплики', href: '/sources', icon: 'M3 12h2m2-4v8m4-13v19m4-17v14m4-11v8m2-4h1' },
]

export const SECTION_TITLES = Object.fromEntries(NAV_ITEMS.map(item => [item.key, item.label])) as Record<SectionKey, string>

export const SUBTITLES: Record<SectionKey, string> = {
  team: 'Участники',
  meetings: 'Импорт встреч',
  protocol: 'Разбор встречи',
  board: 'Командная доска',
  followup: 'Сроки и вопросы',
  agenda: 'Повестка следующей встречи',
  sources: 'Исходные реплики',
}

function decodePart(value: string) {
  try { return decodeURIComponent(value) } catch { return value }
}

export function parseRoute(pathname: string): ParsedRoute {
  const clean = pathname.replace(/\/+$/, '') || '/'
  if (clean === '/team') return { section: 'team', route: clean }
  const meeting = /^\/meetings(?:\/([^/]+))?$/.exec(clean)
  if (meeting) return { section: 'meetings', meetingId: meeting[1] && decodePart(meeting[1]), route: clean }
  if (clean === '/' || clean === '/protocols' || clean.startsWith('/protocols/')) {
    return { section: 'protocol', route: clean === '/' ? '/protocols' : clean }
  }
  if (clean === '/board' || clean.startsWith('/board/')) return { section: 'board', route: clean }
  if (clean === '/followup' || clean.startsWith('/followup/')) return { section: 'followup', route: clean }
  const agendaMatch = /^\/agendas(?:\/([^/]+))?$/.exec(clean)
  if (agendaMatch) return { section: 'agenda', id: agendaMatch[1] ? decodePart(agendaMatch[1]) : undefined, route: clean }
  const sourceSegMatch = /^\/sources\/([^/]+)\/segments\/([^/]+)$/.exec(clean)
  if (sourceSegMatch) {
    return { section: 'sources', meetingId: decodePart(sourceSegMatch[1]), segmentId: decodePart(sourceSegMatch[2]), route: clean }
  }
  const sourceMeetingMatch = /^\/sources\/([^/]+)$/.exec(clean)
  if (sourceMeetingMatch) return { section: 'sources', meetingId: decodePart(sourceMeetingMatch[1]), route: clean }
  if (clean === '/sources') return { section: 'sources', route: clean }
  return { section: 'protocol', route: '/protocols' }
}

export function viewTransitionKey(route: ParsedRoute): string {
  switch (route.section) {
    case 'meetings': return route.meetingId ? 'meetings:detail' : 'meetings:list'
    case 'agenda': return route.id ? 'agenda:detail' : 'agenda:list'
    case 'sources': return route.meetingId ? 'sources:detail' : 'sources:list'
    case 'board': return route.route.startsWith('/board/tasks/') ? 'board:detail' : 'board:list'
    default: return route.section
  }
}

export function sourceRouteWithReturn(nextPath: string) {
  const url = new URL(nextPath, window.location.origin)
  if (!url.pathname.startsWith('/sources/') || url.searchParams.has('returnTo')) return url
  const current = new URL(shellRoute(), window.location.origin)
  const currentPath = current.pathname + current.search
  if (/^\/(?:followup|board|protocols|meetings|agendas)(?:\/|$)/.test(current.pathname)) {
    url.searchParams.set('returnTo', currentPath)
  }
  return url
}

export function filterVisibleNavItems(opts: {
  canViewTeam: boolean
  agendaEnabled: boolean
  followupEnabled: boolean
  writable: boolean
}): NavItem[] {
  return NAV_ITEMS.filter((item) => {
    if (item.key === 'team') return opts.canViewTeam
    if (item.key === 'agenda' && (!opts.agendaEnabled || !opts.writable)) return false
    if (item.key === 'followup' && !opts.followupEnabled) return false
    return true
  })
}

export function resolveShellRouteContext(locationPath: string, hasAccount: boolean, canViewTeam: boolean) {
  const currentUrl = new URL(locationPath, location.origin)
  const home = currentUrl.pathname === '/'
  const accessRoute = currentUrl.pathname === '/login' || currentUrl.pathname === '/register'
  const requested = parseRoute(hasAccount && (home || accessRoute) ? '/meetings' : currentUrl.pathname)
  const parsed = requested.section === 'team' && !canViewTeam ? parseRoute('/meetings') : requested
  const invite = /^\/invite\/([^/]+)\/?$/.exec(currentUrl.pathname)?.[1]
  const resetToken = /^\/reset-password\/([^/]+)\/?$/.exec(currentUrl.pathname)?.[1]
  return { currentUrl, home, accessRoute, parsed, invite, resetToken }
}
