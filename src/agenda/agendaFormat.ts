import { newRequestId } from '../apiClient'
import { routeHref, type RouteLocation } from '../releaseRuntime'
import type { Agenda, AgendaSource } from '../agendaModel'
import { listAgendas as listLocalAgendas } from '../agendaStorage'
import type { AgendaCache, AgendaHostServices } from './types'

export const DEFAULT_TEAM_ID = 'demo'
export const emptySources: AgendaSource[] = []
export const emptyMeetingNames = new Map<string, string>()
export const MONTHS = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']

export function agendaLink(id: string) {
  return `/agendas/${encodeURIComponent(id)}`
}

/**
 * Browser URL for an agenda. Keeps the host prefix in hash mode
 * (`/meetings-intake#/agendas/…`, `/les#/agendas/…`) so a reload after
 * history.replaceState or location.assign still lands in the app.
 */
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
