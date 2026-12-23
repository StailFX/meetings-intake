import { newRequestId } from '../../../apiClient'
import { listAgendas as listLocalAgendas } from '../../../agendaStorage'
import { routeHref, type RouteLocation } from '../../../releaseRuntime'
import { sourceKey } from './domain'
import type { Agenda, AgendaSource } from './domainTypes'
import type { AgendaCache, AgendaHostServices, MeetingItemSource } from './types'

export const DEFAULT_TEAM_ID = 'demo'
export const emptySources: AgendaSource[] = []
export const emptyMeetingNames = new Map<string, string>()
export const MONTHS = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']

export function agendaLink(id: string) {
  return `/agendas/${encodeURIComponent(id)}`
}

export function agendaLocation(id: string, current?: RouteLocation, hashMode?: boolean) {
  return routeHref(agendaLink(id), current, hashMode)
}

export function dateToday() {
  const date = new Date()
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
}

export function newAgenda(teamId = DEFAULT_TEAM_ID): Agenda {
  return {
    id: newRequestId(),
    teamId,
    revision: 0,
    title: '',
    date: dateToday(),
    budgetMinutes: '20',
    items: [],
  }
}

export function prewarmAgendas(cache: AgendaCache, services?: AgendaHostServices, teamId = DEFAULT_TEAM_ID): Promise<Agenda[]> {
  if (cache.pending) return cache.pending
  const promise = (services ? services.listAgendas() : listLocalAgendas(teamId))
    .then((rows) => {
      cache.agendas = rows
      cache.loadedAt = Date.now()
      return rows
    })
    .finally(() => {
      if (cache.pending === promise) cache.pending = undefined
    })
  cache.pending = promise
  void promise.catch(() => {})
  return promise
}

export function upsertAgendaCache(cache: AgendaCache | undefined, saved: Agenda, invalidateLoadedAt = true) {
  if (!cache) return
  if (cache.agendas) {
    const existing = cache.agendas.some((item) => item.id === saved.id)
    cache.agendas = existing
      ? cache.agendas.map((item) => (item.id === saved.id ? saved : item))
      : [saved, ...cache.agendas]
  }
  if (invalidateLoadedAt) cache.loadedAt = undefined
}

export function removeAgendaFromCache(cache: AgendaCache | undefined, id: string) {
  if (!cache) return
  if (cache.agendas) cache.agendas = cache.agendas.filter((item) => item.id !== id)
  cache.loadedAt = undefined
}

export function buildSourceLinksMap(
  tasks: ({ id: string; meetingId: string } & MeetingItemSource)[],
  questions: ({ id: string; meetingId: string } & MeetingItemSource)[],
) {
  const links = new Map<string, string>()
  for (const [kind, items] of [['task', tasks], ['question', questions]] as const) {
    for (const item of items) {
      if (item.source?.meetingId !== item.meetingId || !item.source.segmentId) continue
      const path = `/sources/${encodeURIComponent(item.meetingId)}/segments/${encodeURIComponent(item.source.segmentId)}`
      const revision = item.sourceRevisionId ? `?revisionId=${encodeURIComponent(item.sourceRevisionId)}` : ''
      links.set(sourceKey({ kind, meetingId: item.meetingId, id: item.id }), path + revision)
    }
  }
  return links
}

export function buildMeetingPrefillPath(agenda: Agenda) {
  const params = new URLSearchParams()
  params.set('agendaId', agenda.id)
  if (agenda.title.trim()) params.set('title', agenda.title.trim())
  if (/^\d{4}-\d{2}-\d{2}$/.test(agenda.date)) params.set('date', agenda.date)
  const leads = [...new Set(agenda.items.map((item) => item.lead.trim()).filter(Boolean))]
  if (leads.length) params.set('participants', leads.join(', '))
  return `/meetings?${params.toString()}`
}
