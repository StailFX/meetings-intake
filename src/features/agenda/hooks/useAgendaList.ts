import { useCallback, useEffect, useRef, useState } from 'react'
import type { Agenda } from '../../../agendaModel'
import { listAgendas as listLocalAgendas } from '../../../agendaStorage'
import { dateToday, DEFAULT_TEAM_ID } from '../model/format'
import type { AgendaHostContext } from '../model/types'

export function useAgendaList(host?: AgendaHostContext) {
  const hadInitialAgendas = useRef(Boolean(host?.cache?.agendas)).current
  const [agendas, setAgendas] = useState<Agenda[] | null>(() => host?.cache?.agendas ?? null)
  const [error, setError] = useState('')
  const [showArchived, setShowArchived] = useState(false)
  const services = host?.services
  const cache = host?.cache
  const teamId = host?.teamId ?? DEFAULT_TEAM_ID
  const request = useRef(0)

  const load = useCallback((usePrewarmed = false) => {
    setError('')
    if (usePrewarmed && cache?.agendas && !cache.pending && cache.loadedAt && Date.now() - cache.loadedAt < 2000) {
      setAgendas(cache.agendas); return
    }
    const current = ++request.current
    const promise = usePrewarmed && cache?.pending
      ? cache.pending
      : (services ? services.listAgendas() : listLocalAgendas(teamId)).then((rows) => {
          if (cache) { cache.agendas = rows; cache.loadedAt = Date.now() }
          return rows
        })
    promise.then((rows) => { if (current === request.current) setAgendas(rows) })
      .catch(() => { if (current === request.current) setError('Не удалось загрузить повестки.') })
  }, [cache, services, teamId])

  useEffect(() => {
    load(true)
    const unsub = services?.subscribe?.('agenda', () => { if (cache) cache.loadedAt = undefined; load(false) })
    return () => { request.current++; unsub?.() }
  }, [cache, load, services])

  const today = dateToday()
  const activeAgendas = (agendas ?? []).filter((item) => !item.archived)
  const upcomingAgendas = activeAgendas.filter((item) => item.date >= today).sort((a, b) => a.date.localeCompare(b.date))
  const pastAgendas = activeAgendas.filter((item) => item.date < today).sort((a, b) => b.date.localeCompare(a.date))
  const archivedAgendas = (agendas ?? []).filter((item) => Boolean(item.archived)).sort((a, b) => b.date.localeCompare(a.date))

  return {
    hadInitialAgendas, agendas, error, showArchived, setShowArchived, load, today,
    activeAgendas, upcomingAgendas, pastAgendas, archivedAgendas,
    hasSplit: upcomingAgendas.length > 0 && pastAgendas.length > 0,
  }
}
