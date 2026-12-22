import { AgendaList } from './agenda/AgendaList'
import { NewAgenda, OpenAgenda } from './agenda/OpenAgenda'
import { agendaLocation, prewarmAgendas } from './agenda/agendaFormat'
import { AgendaLayout } from './agenda/agendaPrimitives'
import type { AgendaCache, AgendaHostContext, AgendaHostServices } from './agenda/types'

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
