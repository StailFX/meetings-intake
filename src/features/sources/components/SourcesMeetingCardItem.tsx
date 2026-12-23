import { Button } from '@replica/ui'
import type { SourceListItem } from '../../../apiClient'
import { formatSourceDate, pluralizeRu } from '../model/format'
import { SourcesMeetingCard } from '../styles/cards'

type Props = {
  meeting: SourceListItem
  listPath: '/meetings' | '/sources'
  writable: boolean
  navigate: (path: string) => void
}

export function SourcesMeetingCardItem({ meeting, listPath, writable, navigate }: Props) {
  return (
    <SourcesMeetingCard className="rs-card rs-meeting-card">
      <div className="rs-meeting-top">
        <span className="rs-pill">
          {meeting.mode === 'live' ? 'Авторазбор' : meeting.mode === 'manual' ? 'По репликам' : 'Импорт'}
        </span>
        <span className="rs-muted rs-num">{formatSourceDate(meeting.meetingDate)}</span>
      </div>
      <h2>{meeting.title}</h2>
      <p className="rs-muted">
        Участники: {meeting.participants.join(', ') || 'не указаны'}
      </p>
      <p className="rs-muted rs-num">
        {pluralizeRu(meeting.segmentCount, 'реплика', 'реплики', 'реплик')} · Поручений: {meeting.publishedCount}/{meeting.actionCount} · Вопросов: {meeting.questionCount}
      </p>
      <div className="rs-row-actions">
        <Button type="button" onClick={() => navigate(`${listPath}/${encodeURIComponent(meeting.id)}`)}>
          Открыть транскрипт
        </Button>
        {(meeting.runId || writable) && (
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate(meeting.runId ? `/protocols/${encodeURIComponent(meeting.runId)}` : `/meetings/${encodeURIComponent(meeting.id)}`)}
          >
            {meeting.runId ? 'К протоколу →' : 'Открыть встречу →'}
          </Button>
        )}
      </div>
    </SourcesMeetingCard>
  )
}
