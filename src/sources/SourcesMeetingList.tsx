import { Button } from '@replica/ui'
import type { ApiServices, SourceListItem } from '../apiClient'
import { GlobalSearchBar } from './GlobalSearchBar'
import { formatSourceDate, pluralizeRu } from './sourceFormat'
import { SourcesSkeletonBar, SourcesSkeletonCard } from './sourcesDialogs.styles'
import { SourcesMeetingCard } from './sourcesLayout.styles'
import { SourcesSurface } from './sourcesSegments.styles'
import type { SourceLinkBuilder } from './types'

type Props = {
  listPath: '/meetings' | '/sources'
  writable: boolean
  meetings: SourceListItem[] | null
  error: string
  hadInitialMeetings: boolean
  services: ApiServices
  navigate: (path: string) => void
  onRetry: () => void
  link: SourceLinkBuilder
}

export function SourcesMeetingList({
  listPath,
  writable,
  meetings,
  error,
  hadInitialMeetings,
  services,
  navigate,
  onRetry,
  link,
}: Props) {
  return (
    <SourcesSurface className="rs-sources" aria-label="Источники и реплики встреч">
      <header className="rs-pagehead">
        <div>
          <p className="rs-eyebrow">Реплика / Источники</p>
          <h1>Реплики встреч</h1>
          <p className="rs-muted">
            Каждое поручение и вопрос связаны с точной репликой из расшифровки.
          </p>
        </div>
        {writable && (
          <Button type="button" onClick={() => navigate('/protocols')}>
            Новый разбор
          </Button>
        )}
      </header>

      {error && (
        <div className="rs-card rs-error" role="alert">
          <p>{error}</p>
          <Button type="button" variant="secondary" onClick={onRetry}>
            Повторить
          </Button>
        </div>
      )}

      {!meetings && !error && (
        <div role="status" className="rs-meeting-grid" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <SourcesSkeletonCard key={i} className="rs-card rs-skel-card">
              <SourcesSkeletonBar className="rs-skeleton rs-skel-eyebrow" />
              <SourcesSkeletonBar className="rs-skeleton rs-skel-title" />
              <SourcesSkeletonBar className="rs-skeleton rs-skel-line" />
              <SourcesSkeletonBar className="rs-skeleton rs-skel-line rs-skel-short" />
            </SourcesSkeletonCard>
          ))}
          <span className="rs-sr-only">Загружаем встречи…</span>
        </div>
      )}

      {meetings && meetings.length === 0 && (
        <div className="rs-card rs-empty-box">
          <h2>Пока нет сохранённых расшифровок</h2>
          <p className="rs-muted">
            Здесь появятся реплики из встреч после разбора расшифровки.
          </p>
          {writable && (
            <div className="rs-row-actions">
              <Button type="button" onClick={() => navigate('/protocols')}>
                Перейти к протоколу
              </Button>
            </div>
          )}
        </div>
      )}

      <GlobalSearchBar services={services} hasMeetings={Boolean(meetings && meetings.length > 0)} link={link}>
        {meetings && meetings.length > 0 && (
          <ul className="rs-meeting-grid" data-animate={!hadInitialMeetings ? '' : undefined}>
            {meetings.map((meeting) => (
              <SourcesMeetingCard key={meeting.id} className="rs-card rs-meeting-card">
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
            ))}
          </ul>
        )}
      </GlobalSearchBar>
    </SourcesSurface>
  )
}
