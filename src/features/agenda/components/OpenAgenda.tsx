import { useState } from 'react'
import { useOpenAgenda } from '../hooks/useOpenAgenda'
import { newAgenda } from '../model/format'
import type { AgendaHostContext } from '../model/types'
import { AgendaSkeletonBar } from '../styles/primitives'
import { AgendaEditor } from './AgendaEditor'
import { SpaLink } from './AgendaLayout'

export function OpenAgenda({ id, host }: { id: string; host?: AgendaHostContext }) {
  const { agenda, error, editorEpoch } = useOpenAgenda(id, host)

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
