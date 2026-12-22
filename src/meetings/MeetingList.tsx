import { Button } from '@replica/ui'
import type * as audioApi from '../audioApi'
import type { MeetingSummary } from '../meetingApi'
import { routeHref } from '../releaseRuntime'
import { AudioDraftsBanner } from './AudioDraftsBanner'
import { formatMeetingDate, meetingHref, meetingStatusBadge, pluralizeRu, spaClick } from './meetingFormat'
import { ImportSkeletonBar } from './meetingsPrimitives'
import type { MeetingStatusFilter } from './types'

export function MeetingList({
  meetings,
  audioJobs,
  cancellingJobIds,
  filter,
  query,
  canInvite,
  navigate,
  onOpenAudioJob,
  onCancelAudioJob,
}: {
  meetings: MeetingSummary[] | null
  audioJobs: audioApi.JobSummary[]
  cancellingJobIds?: readonly string[]
  filter: MeetingStatusFilter
  query: string
  canInvite?: boolean
  navigate?: (path: string) => void
  onOpenAudioJob?: (jobId: string) => void
  onCancelAudioJob?: (jobId: string) => void
}) {
  if (!meetings) {
    return (
      <div role="status" className="ri-skeleton-list" aria-busy="true">
        <ImportSkeletonBar className="ri-skeleton ri-skel-row" />
        <ImportSkeletonBar className="ri-skeleton ri-skel-row" />
        <ImportSkeletonBar className="ri-skeleton ri-skel-row" />
        <span className="ri-sr-only">Загрузка встреч…</span>
      </div>
    )
  }
  const normalizedQuery = query.trim().toLocaleLowerCase('ru')
  const visible = meetings.filter((meeting) => {
    const status = meetingStatusBadge(meeting).kind
    if (filter === 'archived') {
      if (!meeting.archived) return false
    } else {
      if (meeting.archived) return false
      if (filter !== 'all' && status !== filter) return false
    }
    if (normalizedQuery && !meeting.title.toLocaleLowerCase('ru').includes(normalizedQuery)) return false
    return true
  })

  const showAudioDrafts = filter !== 'archived' && audioJobs.length > 0
  if (!meetings.length && !audioJobs.length) {
    return (
      <div className="ri-empty-box">
        <strong>Пока нет сохранённых встреч.</strong>
        <p className="ri-muted">
          Добавьте первую встречу: вставьте расшифровку, загрузите TXT/JSON или запишите аудио слева. После сохранения встреча появится здесь.
        </p>
        {canInvite && navigate && (
          <div>
            <Button type="button" variant="secondary" size="sm" onClick={() => navigate('/team')}>
              Пригласить коллег
            </Button>
          </div>
        )}
      </div>
    )
  }

  return (
    <>
      {showAudioDrafts && (
        <AudioDraftsBanner
          audioJobs={audioJobs}
          cancellingJobIds={cancellingJobIds}
          onOpenAudioJob={onOpenAudioJob}
          onCancelAudioJob={onCancelAudioJob}
        />
      )}
      {!visible.length ? (
        <p className="ri-muted">
          {filter === 'archived'
            ? 'В архиве пока нет встреч.'
            : normalizedQuery
              ? 'По вашему запросу встреч не найдено.'
              : 'Нет встреч с выбранным статусом.'}
        </p>
      ) : (
        <ul className="ri-list">{visible.map((meeting) => {
          const path = `/meetings/${encodeURIComponent(meeting.id)}`
          const badge = meetingStatusBadge(meeting)
          const runPath = meeting.latestRun ? `/protocols/${encodeURIComponent(meeting.latestRun.runId)}` : null
          return (
            <li key={meeting.id}>
              <div className="ri-list-body">
                <a href={meetingHref(meeting.id)} onClick={spaClick(path, navigate)}>{meeting.title}</a>
                <div className="ri-list-meta">
                  <span className="ri-date-pill">{formatMeetingDate(meeting.meetingDate)}</span>
                  <span className="ri-seg-pill">{pluralizeRu(meeting.segmentCount, 'реплика', 'реплики', 'реплик')}</span>
                  <span className="ri-status-badge" data-status={badge.kind}>{badge.label}</span>
                  {runPath && !meeting.archived && (
                    <a className="ri-proto-quick" href={routeHref(runPath)} onClick={spaClick(runPath, navigate)}>
                      К протоколу →
                    </a>
                  )}
                </div>
              </div>
              <span className="ri-list-arrow" aria-hidden="true">→</span>
            </li>
          )
        })}</ul>
      )}
    </>
  )
}
