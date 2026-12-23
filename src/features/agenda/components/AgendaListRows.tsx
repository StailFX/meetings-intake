import { formatDate, totalMinutes, type Agenda } from '../../../agendaModel'
import { agendaLink, MONTHS } from '../model/format'
import { SpaLink } from './AgendaLayout'

export function AgendaListRows({
  rows,
  today,
  animate,
  navigate,
}: {
  rows: Agenda[]
  today: string
  animate?: boolean
  navigate?: (p: string) => void
}) {
  return (
    <ul className="ra-list" data-animate={animate ? '' : undefined}>
      {rows.map((agenda) => (
        <li key={agenda.id}>
          <SpaLink className="ra-agenda-link" href={agendaLink(agenda.id)} navigate={navigate}>
            <time className="ra-date ra-num" dateTime={agenda.date} aria-label={formatDate(agenda.date)}>
              <b>{Number(agenda.date.slice(8, 10))}</b>
              {MONTHS[Number(agenda.date.slice(5, 7)) - 1]}
              {agenda.date.slice(0, 4) !== today.slice(0, 4) && <span>{agenda.date.slice(0, 4)}</span>}
            </time>
            <strong>
              {agenda.title}
              {agenda.archived && <span className="ra-archived-badge">Архив</span>}
            </strong>
            <span className="ra-duration ra-num">
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" />
              </svg>
              {totalMinutes(agenda.items)} мин
            </span>
            <svg className="ra-chevron" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m9 6 6 6-6 6" />
            </svg>
          </SpaLink>
        </li>
      ))}
    </ul>
  )
}
