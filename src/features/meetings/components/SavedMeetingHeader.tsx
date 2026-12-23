import { Button } from '@replica/ui'
import type { SavedMeeting } from '../../../meetingStorage'
import { routeHref, sandbox } from '../../../releaseRuntime'
import { formatMeetingDate, formatTimeZone } from '../model/format'
import { spaClick } from '../model/navigation'

type Props = {
  meeting: SavedMeeting
  busy: boolean
  editingMeta: boolean
  canPatchMeta: boolean
  canDeleteDraft: boolean
  navigate?: (path: string) => void
  onToggleMeta: () => void
  onToggleArchive: () => void
  onRequestDelete: () => void
}

export function SavedMeetingHeader({
  meeting, busy, editingMeta, canPatchMeta, canDeleteDraft, navigate, onToggleMeta, onToggleArchive, onRequestDelete,
}: Props) {
  const linkedAgendaId = meeting.agendaId
  const showActions = Boolean((linkedAgendaId && navigate) || (!sandbox && canPatchMeta))

  return (
    <>
      <p className="ri-back"><a href={routeHref('/meetings')} onClick={spaClick('/meetings', navigate)}>← Все встречи</a></p>
      <header className="ri-pagehead">
        <div className="ri-head-actions">
          <div>
            <h1>{meeting.title}</h1>
            <p className="ri-muted">
              {formatMeetingDate(meeting.meetingDate)} · {formatTimeZone(meeting.timeZone)}
              {meeting.participants.length > 0 && ` · ${meeting.participants.join(', ')}`}
              {meeting.archived && ' · В архиве'}
            </p>
          </div>
          {showActions && (
            <div className="ri-inline-actions">
              {linkedAgendaId && navigate && (
                <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={() => navigate('/agendas/' + encodeURIComponent(linkedAgendaId))}>
                  Открыть повестку ↗
                </Button>
              )}
              {!sandbox && canPatchMeta && (
                <>
                  <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={onToggleMeta}>
                    {editingMeta ? 'Скрыть метаданные' : 'Редактировать метаданные'}
                  </Button>
                  <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={onToggleArchive}>
                    {meeting.archived ? 'Восстановить из архива' : 'В архив'}
                  </Button>
                  {canDeleteDraft && (
                    <Button type="button" variant="danger" size="sm" disabled={busy} onClick={onRequestDelete}>
                      Удалить черновик
                    </Button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </header>
    </>
  )
}
