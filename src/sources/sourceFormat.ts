import type { MouseEvent } from 'react'
import type { ApiServices, SourceListItem, SourcePayload } from '../apiClient'
import { routeHref } from '../releaseRuntime'
import type { SegmentLinkCountsMap, SourceLinkBuilder, SourcesCache } from './types'

const RU_MONTHS = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
]

export function formatSourceDate(date?: string | null) {
  if (!date) return 'Дата не указана'
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date.trim())
  if (!match) return date.split('-').reverse().join('.')
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return date
  return `${day} ${RU_MONTHS[month - 1]} ${year}`
}

export function pluralizeRu(count: number, one: string, few: string, many: string) {
  const abs = Math.abs(count) % 100
  const mod10 = abs % 10
  if (abs > 10 && abs < 20) return `${count} ${many}`
  if (mod10 === 1) return `${count} ${one}`
  if (mod10 >= 2 && mod10 <= 4) return `${count} ${few}`
  return `${count} ${many}`
}

export function matchSpeakerParticipant(speaker: string | null | undefined, participants: readonly string[]): string {
  const trimmed = speaker?.trim() ?? ''
  if (!trimmed) return ''
  const needle = trimmed.toLocaleLowerCase('ru')
  return participants.find((p) => p.trim().toLocaleLowerCase('ru') === needle) ?? trimmed
}

const returnLabels = {
  followup: 'сводке',
  board: 'доске',
  protocols: 'протоколу',
  meetings: 'встречам',
  agendas: 'повестке',
}

export function readReturnRoute(search: string) {
  const value = new URLSearchParams(search).get('returnTo')
  if (!value || !/^\/[a-z]+(?:[/?]|$)/.test(value)) return
  const url = new URL(value, window.location.origin)
  const section = url.pathname.split('/')[1]
  if (url.origin !== window.location.origin || !Object.hasOwn(returnLabels, section)) return
  return { path: url.pathname + url.search, label: returnLabels[section as keyof typeof returnLabels] }
}

export function createSourceLinkBuilder(
  returnTo: ReturnType<typeof readReturnRoute>,
  navigate: (path: string) => void,
): SourceLinkBuilder {
  return (path: string) => {
    const target = new URL(path, window.location.origin)
    if (returnTo && target.pathname.startsWith('/sources/')) {
      target.searchParams.set('returnTo', returnTo.path)
    }
    const href = target.pathname + target.search
    return {
      href: routeHref(href),
      onClick(event: MouseEvent<HTMLAnchorElement>) {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        navigate(href)
      },
    }
  }
}

export function isRevocationStatus(err: unknown): boolean {
  const status = typeof err === 'object' && err !== null && 'status' in err
    ? Number((err as { status?: unknown }).status)
    : Number.NaN
  return status === 401 || status === 403 || status === 404 || status === 410
}

export function sourcePositionKey(meetingId?: string, segmentId?: string, search?: string): string | undefined {
  return segmentId ? `${meetingId ?? ''}:${segmentId}:${search ?? ''}` : undefined
}

export function prewarmSources(cache: SourcesCache, services: ApiServices): Promise<SourceListItem[]> {
  if (cache.pending) return cache.pending
  const promise = services
    .listSourceMeetings()
    .then((list) => {
      cache.meetings = list
      cache.loadedAt = Date.now()
      return list
    })
    .finally(() => {
      if (cache.pending === promise) cache.pending = undefined
    })
  cache.pending = promise
  void promise.catch(() => {})
  return promise
}

export function deriveSegmentLinks(source: SourcePayload | null): SegmentLinkCountsMap {
  if (!source) return {}
  if (source.segmentLinks) return source.segmentLinks
  const derived: SegmentLinkCountsMap = {}
  for (const t of source.linkedTasks) {
    const sid = t.source?.segmentId
    if (!sid) continue
    derived[sid] ??= { tasks: 0, questions: 0, decisions: 0 }
    derived[sid].tasks += 1
  }
  for (const q of source.linkedQuestions) {
    const sid = q.source?.segmentId
    if (!sid) continue
    derived[sid] ??= { tasks: 0, questions: 0, decisions: 0 }
    derived[sid].questions += 1
  }
  for (const d of source.linkedDecisions ?? []) {
    if (!d.segmentId) continue
    derived[d.segmentId] ??= { tasks: 0, questions: 0, decisions: 0 }
    derived[d.segmentId].decisions += 1
  }
  return derived
}

export function scrollSegmentIntoView(active: HTMLElement) {
  const stickyRaw = getComputedStyle(active).getPropertyValue('--replica-sticky-height').trim()
  const stickyHeight = Number.parseFloat(stickyRaw)
  const inset = (Number.isFinite(stickyHeight) && stickyHeight >= 0 ? stickyHeight : 0) + 12
  const target = active.querySelector('mark') ?? active
  const { top, bottom, height } = target.getBoundingClientRect()
  if (top >= inset && bottom <= window.innerHeight - 12) return
  const freeSpace = window.innerHeight - inset - 12 - height
  window.scrollBy({
    top: top - inset - Math.max(0, freeSpace / 2),
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  })
}
