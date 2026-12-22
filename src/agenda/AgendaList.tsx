import { Button, ButtonBase } from '@replica/ui'
import { useCallback, useEffect, useRef, useState } from 'react'
import { formatDate, totalMinutes, type Agenda } from '../agendaModel'
import { listAgendas as listLocalAgendas } from '../agendaStorage'
import { agendaLink, dateToday, DEFAULT_TEAM_ID, MONTHS } from './agendaFormat'
import { AgendaBox, AgendaSkeletonBar, SpaLink } from './agendaPrimitives'
import type { AgendaHostContext } from './types'

function AgendaListRows({ rows, today, animate, navigate }: { rows: Agenda[]; today: string; animate?: boolean; navigate?: (p: string) => void }) {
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

export function AgendaList({ host }: { host?: AgendaHostContext }) {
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
  const hasSplit = upcomingAgendas.length > 0 && pastAgendas.length > 0

  return (
    <>
      <div className="ra-heading">
        <div>
          <p className="ra-eyebrow">Реплика / Подготовка</p>
          <h1>Повестки встреч</h1>
          <p className="ra-intro">Соберите вопросы и поручения с прошлых встреч и распределите время на обсуждение.</p>
        </div>
        <SpaLink className="ra-button" href="/agendas/new" navigate={host?.navigate}>Создать повестку</SpaLink>
      </div>
      <AgendaBox className="ra-box ra-saved">
        <div className="ra-saved-head">
          <h2>Сохранённые повестки</h2>
          {(archivedAgendas.length > 0 || showArchived) && (
            <div className="ra-filter-pills" role="group" aria-label="Фильтр повесток">
              <ButtonBase type="button" className="ra-filter-pill" aria-pressed={!showArchived} onClick={() => setShowArchived(false)}>
                Активные ({activeAgendas.length})
              </ButtonBase>
              <ButtonBase type="button" className="ra-filter-pill" aria-pressed={showArchived} onClick={() => setShowArchived(true)}>
                Архив ({archivedAgendas.length})
              </ButtonBase>
            </div>
          )}
        </div>
        {error && (
          <p role="alert">{error}{' '}<Button type="button" variant="secondary" className="ra-alt" onClick={() => load(false)}>Повторить</Button></p>
        )}
        {!agendas && !error && (
          <div role="status" className="ra-skeleton-stack" aria-busy="true">
            <AgendaSkeletonBar className="ra-skeleton ra-skel-row" />
            <AgendaSkeletonBar className="ra-skeleton ra-skel-row" />
            <span className="ra-sr-only">Загружаем повестки…</span>
          </div>
        )}
        {!error && agendas?.length === 0 && <div>
          <strong>Пока нет сохранённых повесток.</strong>
          <p>Создайте первую повестку, добавьте темы и укажите время для каждой.</p>
        </div>}
        {!error && agendas && agendas.length > 0 && showArchived && (
          archivedAgendas.length > 0
            ? <AgendaListRows rows={archivedAgendas} today={today} navigate={host?.navigate} />
            : <p>В архиве пока нет повесток.</p>
        )}
        {!error && agendas && agendas.length > 0 && !showArchived && (
          activeAgendas.length === 0 ? <p>Активных повесток нет — посмотрите архив или создайте новую.</p> :
            hasSplit ? (
              <>
                <h3 className="ra-group-title">Предстоящие</h3>
                <AgendaListRows rows={upcomingAgendas} today={today} animate={!hadInitialAgendas} navigate={host?.navigate} />
                <h3 className="ra-group-title">Прошедшие</h3>
                <AgendaListRows rows={pastAgendas} today={today} navigate={host?.navigate} />
              </>
            ) : upcomingAgendas.length > 0 ? (
              <AgendaListRows rows={upcomingAgendas} today={today} animate={!hadInitialAgendas} navigate={host?.navigate} />
            ) : (
              <>
                <h3 className="ra-group-title">Прошедшие</h3>
                <AgendaListRows rows={pastAgendas} today={today} animate={!hadInitialAgendas} navigate={host?.navigate} />
              </>
            )
        )}
      </AgendaBox>
    </>
  )
}
