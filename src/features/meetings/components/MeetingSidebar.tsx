import { Button, ButtonBase, SearchField } from '@replica/ui'
import { useState } from 'react'
import type * as audioApi from '../../../audioApi'
import type { MeetingSummary } from '../../../meetingApi'
import type { MeetingStatusFilter } from '../model/types'
import { ImportCard } from '../styles/primitives'
import { MeetingList } from './MeetingList'

type Props = {
  meetings: MeetingSummary[] | null; audioJobs: audioApi.JobSummary[]; cancellingJobIds: readonly string[]
  audioError: string; error: string; canInvite?: boolean; navigate?: (path: string) => void
  onRetry: () => void; onOpenAudioJob: (jobId: string) => void; onCancelAudioJob: (jobId: string) => void
}

export function MeetingSidebar({
  meetings, audioJobs, cancellingJobIds, audioError, error, canInvite, navigate, onRetry, onOpenAudioJob, onCancelAudioJob,
}: Props) {
  const [filter, setFilter] = useState<MeetingStatusFilter>('all')
  const [query, setQuery] = useState('')
  const activeCount = meetings ? meetings.filter((m) => !m.archived).length : 0
  const archivedCount = meetings ? meetings.filter((m) => m.archived).length : 0

  return (
    <aside className="ri-list-col" aria-label="Сохранённые встречи">
      <ImportCard className="ri-card ri-saved-card">
        <div className="ri-card-head">
          <h2>Сохранённые встречи</h2>
          {meetings && activeCount > 0 && <span className="ri-count">{activeCount}</span>}
        </div>
        {meetings && (meetings.length > 0 || archivedCount > 0) && (
          <div className="ri-filter-bar">
            <SearchField label="Поиск встреч" hideLabel placeholder="Поиск по названию…" value={query} onValueChange={setQuery} />
            <div className="ri-filter-pills" role="group" aria-label="Фильтр по статусу">
              {([
                ['all', 'Все'],
                ['ready', 'К разбору'],
                ['draft', 'Черновик'],
                ['published', 'Опубликовано'],
                ...(archivedCount > 0 ? [['archived', `Архив (${archivedCount})`] as const] : []),
              ] as const).map(([key, label]) => (
                <ButtonBase key={key} type="button" className="ri-filter-pill" aria-pressed={filter === key} onClick={() => setFilter(key)}>
                  {label}
                </ButtonBase>
              ))}
            </div>
          </div>
        )}
        {audioError && <p role="alert">{audioError}</p>}
        {error ? (
          <div className="ri-stack">
            <p role="alert">{error}</p>
            <Button type="button" variant="secondary" onClick={onRetry}>Повторить</Button>
          </div>
        ) : (
          <MeetingList
            meetings={meetings} audioJobs={audioJobs} cancellingJobIds={cancellingJobIds}
            filter={filter} query={query} canInvite={canInvite} navigate={navigate}
            onOpenAudioJob={onOpenAudioJob} onCancelAudioJob={onCancelAudioJob}
          />
        )}
      </ImportCard>
    </aside>
  )
}
