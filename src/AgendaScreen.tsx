import { AgendaLayout } from './features/agenda/components/AgendaLayout'
import { AgendaList } from './features/agenda/components/AgendaList'
import { NewAgenda, OpenAgenda } from './features/agenda/components/OpenAgenda'
import { agendaLocation, prewarmAgendas } from './features/agenda/model/format'
import type { AgendaCache, AgendaHostContext, AgendaHostServices } from './features/agenda/model/types'

export { agendaLocation, prewarmAgendas }
export type { AgendaCache, AgendaHostContext, AgendaHostServices }

export default function AgendaScreen({ id, host }: { id?: string; host?: AgendaHostContext }) {
  return (
    <AgendaLayout embedded={host?.embedded}>
      {id === 'new' ? (
        <NewAgenda key={`${host?.questionId ?? ''}:${host?.taskId ?? ''}`} host={host} />
      ) : id ? (
        <OpenAgenda key={id} id={id} host={host} />
      ) : (
        <AgendaList host={host} />
      )}
    </AgendaLayout>
  )
}
