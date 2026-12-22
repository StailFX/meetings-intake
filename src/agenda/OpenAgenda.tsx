import { useEffect, useRef, useState } from 'react'
import type { Agenda } from '../agendaModel'
import { getAgenda as getLocalAgenda } from '../agendaStorage'
import { AgendaEditor } from './AgendaEditor'
import { DEFAULT_TEAM_ID, newAgenda, upsertAgendaCache } from './agendaFormat'
import { AgendaSkeletonBar, SpaLink } from './agendaPrimitives'
import type { AgendaHostContext } from './types'

export function OpenAgenda({ id, host }: { id: string; host?: AgendaHostContext }) {
  const services = host?.services
  const cache = host?.cache
  const teamId = host?.teamId ?? DEFAULT_TEAM_ID
  const cachedRef = useRef<Agenda | null>(cache?.agendas?.find((item) => item.id === id) ?? null)
  const depsRef = useRef({ id, cache, services, teamId })
  const [agenda, setAgenda] = useState<Agenda | null>(() => cachedRef.current)
  const [error, setError] = useState('')
  const [editorEpoch, setEditorEpoch] = useState(0)

  useEffect(() => {
    let active = true
    const depsChanged =
      depsRef.current.id !== id ||
      depsRef.current.cache !== cache ||
      depsRef.current.services !== services ||
      depsRef.current.teamId !== teamId
    if (depsChanged) {
      depsRef.current = { id, cache, services, teamId }
      const nextCached = cache?.agendas?.find((item) => item.id === id) ?? null
      cachedRef.current = nextCached
      setAgenda(nextCached)
      setError('')
      setEditorEpoch((n) => n + 1)
    }
    const promise = services ? services.getAgenda(id) : getLocalAgenda(teamId, id)
    promise
      .then((saved) => {
        if (!active) return
        if (saved) {
          upsertAgendaCache(cache, saved, false)
          if (!cachedRef.current || saved.revision > cachedRef.current.revision) {
            cachedRef.current = saved
            setAgenda(saved)
          }
        } else {
          if (cache?.agendas) cache.agendas = cache.agendas.filter((item) => item.id !== id)
          cachedRef.current = null
          setAgenda(null)
          setError('Эта повестка не найдена.')
        }
      })
      .catch((err: unknown) => {
        if (!active) return
        const status = typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: unknown }).status)
          : Number.NaN
        const revoked = status === 401 || status === 403 || status === 404 || status === 410
        if (!cachedRef.current || revoked) {
          if (cache) {
            if (status === 401 || status === 403) {
              cache.agendas = undefined
              cache.loadedAt = undefined
            } else if (cache.agendas) {
              cache.agendas = cache.agendas.filter((item) => item.id !== id)
            }
          }
          cachedRef.current = null
          setAgenda(null)
          setError(err instanceof Error && err.message ? err.message : 'Не удалось открыть повестку.')
        }
      })
    return () => { active = false }
  }, [cache, id, services, teamId])

  if (agenda) return <AgendaEditor key={editorEpoch} initial={agenda} host={host} />
  if (error) {
    return (
      <>
        <h1>Повестка встречи</h1>
        <p role="alert">{error}</p>
        <SpaLink className="ra-back" href="/agendas" navigate={host?.navigate}>← Все повестки</SpaLink>
      </>
    )
  }
  return (
    <>
      <SpaLink className="ra-back" href="/agendas" navigate={host?.navigate}>← Все повестки</SpaLink>
      <div role="status" className="ra-box ra-skeleton-stack" aria-busy="true">
        <AgendaSkeletonBar className="ra-skeleton ra-skel-title" />
        <AgendaSkeletonBar className="ra-skeleton ra-skel-row" />
        <AgendaSkeletonBar className="ra-skeleton ra-skel-row" />
        <span className="ra-sr-only">Загружаем повестку…</span>
      </div>
    </>
  )
}

export function NewAgenda({ host }: { host?: AgendaHostContext }) {
  const [initial] = useState(() => newAgenda(host?.teamId))
  return <AgendaEditor initial={initial} host={host} />
}
