import { Button, ButtonBase } from '@replica/ui'
import { useAgendaList } from '../hooks/useAgendaList'
import type { AgendaHostContext } from '../model/types'
import { AgendaBox, AgendaSkeletonBar } from '../styles/primitives'
import { SpaLink } from './AgendaLayout'
import { AgendaListRows } from './AgendaListRows'

export function AgendaList({ host }: { host?: AgendaHostContext }) {
  const s = useAgendaList(host)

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
          {(s.archivedAgendas.length > 0 || s.showArchived) && (
            <div className="ra-filter-pills" role="group" aria-label="Фильтр повесток">
              <ButtonBase type="button" className="ra-filter-pill" aria-pressed={!s.showArchived} onClick={() => s.setShowArchived(false)}>
                Активные ({s.activeAgendas.length})
              </ButtonBase>
              <ButtonBase type="button" className="ra-filter-pill" aria-pressed={s.showArchived} onClick={() => s.setShowArchived(true)}>
                Архив ({s.archivedAgendas.length})
              </ButtonBase>
            </div>
          )}
        </div>
        {s.error && (
          <p role="alert">{s.error}{' '}<Button type="button" variant="secondary" className="ra-alt" onClick={() => s.load(false)}>Повторить</Button></p>
        )}
        {!s.agendas && !s.error && (
          <div role="status" className="ra-skeleton-stack" aria-busy="true">
            <AgendaSkeletonBar className="ra-skeleton ra-skel-row" />
            <AgendaSkeletonBar className="ra-skeleton ra-skel-row" />
            <span className="ra-sr-only">Загружаем повестки…</span>
          </div>
        )}
        {!s.error && s.agendas?.length === 0 && (
          <div>
            <strong>Пока нет сохранённых повесток.</strong>
            <p>Создайте первую повестку, добавьте темы и укажите время для каждой.</p>
          </div>
        )}
        {!s.error && s.agendas && s.agendas.length > 0 && s.showArchived && (
          s.archivedAgendas.length > 0
            ? <AgendaListRows rows={s.archivedAgendas} today={s.today} navigate={host?.navigate} />
            : <p>В архиве пока нет повесток.</p>
        )}
        {!s.error && s.agendas && s.agendas.length > 0 && !s.showArchived && (
          s.activeAgendas.length === 0 ? <p>Активных повесток нет — посмотрите архив или создайте новую.</p> :
            s.hasSplit ? (
              <>
                <h3 className="ra-group-title">Предстоящие</h3>
                <AgendaListRows rows={s.upcomingAgendas} today={s.today} animate={!s.hadInitialAgendas} navigate={host?.navigate} />
                <h3 className="ra-group-title">Прошедшие</h3>
                <AgendaListRows rows={s.pastAgendas} today={s.today} navigate={host?.navigate} />
              </>
            ) : s.upcomingAgendas.length > 0 ? (
              <AgendaListRows rows={s.upcomingAgendas} today={s.today} animate={!s.hadInitialAgendas} navigate={host?.navigate} />
            ) : (
              <>
                <h3 className="ra-group-title">Прошедшие</h3>
                <AgendaListRows rows={s.pastAgendas} today={s.today} animate={!s.hadInitialAgendas} navigate={host?.navigate} />
              </>
            )
        )}
      </AgendaBox>
    </>
  )
}
