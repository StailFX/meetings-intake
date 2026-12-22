import { Button, ButtonBase, SearchField } from '@replica/ui'
import { useState } from 'react'
import { sharedMeetings, type MeetingAccess } from '../meetingApi'
import { routeHref, sandbox } from '../releaseRuntime'
import { MeetingForm } from './MeetingForm'
import { meetingHref } from './meetingFormat'
import { MeetingList } from './MeetingList'
import { ImportCard } from './meetingsPrimitives'
import type { ImportRoute, MeetingDraft, MeetingPrefill, MeetingStatusFilter } from './types'
import { useMeetingDraft } from './useMeetingDraft'
import { useTeamMemberNames } from './useTeamMembers'

export function MeetingIndex({
  access,
  navigate,
  initialSource,
  draft,
  aiParse,
  embedded,
  teamMode,
  canInvite,
  prefill,
}: {
  draft?: MeetingDraft
  aiParse: boolean
  embedded?: boolean
  teamMode?: boolean
  canInvite?: boolean
  prefill?: MeetingPrefill
  initialSource?: ImportRoute['initialSource']
  access: MeetingAccess
  navigate?: (path: string) => void
}) {
  function openMeeting(id: string) {
    if (navigate) navigate(`/meetings/${encodeURIComponent(id)}`)
    else location.assign(meetingHref(id))
  }

  const sharedMode = access === sharedMeetings && !sandbox
  const teamMembers = useTeamMemberNames(Boolean(teamMode && sharedMode))
  const data = useMeetingDraft({ access, draft, embedded })
  const [filter, setFilter] = useState<MeetingStatusFilter>('all')
  const [query, setQuery] = useState('')

  const activeCount = data.meetings ? data.meetings.filter((m) => !m.archived).length : 0
  const archivedCount = data.meetings ? data.meetings.filter((m) => m.archived).length : 0

  return <>
    <header className="ri-pagehead">
      <p className="ri-eyebrow">Реплика / Встречи</p>
      <h1>Встречи</h1>
      <p className="ri-muted">{access === sharedMeetings ? 'Вставьте текст, загрузите файл расшифровки или выберите «Аудио» для записи и распознавания речи.' : 'Вставьте текст или загрузите файл расшифровки.'}</p>
    </header>
    <div className="ri-workspace-grid">
      <div className="ri-form-col">
        <MeetingForm
          draft={draft}
          aiParse={aiParse}
          teamMembers={teamMembers}
          prefill={prefill}
          navigate={navigate}
          resumeJobId={data.resumeJobId}
          onResumeCleared={() => data.setResumeJobId(undefined)}
          onAudioJobChange={data.refreshAudioJobs}
          initialSource={initialSource}
          access={access}
          onImported={access === sharedMeetings ? (id) => {
            if (draft) {
              draft.current = undefined
              draft.meetings = undefined
              draft.loadedAt = undefined
              draft.pendingError = undefined
            }
            data.refreshMeetings()
            data.refreshAudioJobs()
            openMeeting(id)
          } : undefined}
          onSaved={(meeting, analyzeError) => {
            if (draft) {
              draft.meetings = undefined
              draft.loadedAt = undefined
              draft.byId ??= new Map()
              draft.byId.set(meeting.id, meeting)
              draft.pendingError = analyzeError
                ? { meetingId: meeting.id, text: analyzeError.text, planLimit: analyzeError.planLimit }
                : undefined
            }
            data.refreshMeetings()
            openMeeting(meeting.id)
          }}
          onAnalyzed={(meeting, protocolPath) => {
            if (draft) {
              draft.meetings = undefined
              draft.loadedAt = undefined
              draft.byId?.delete(meeting.id)
              draft.pendingError = undefined
            }
            data.refreshMeetings()
            if (navigate && protocolPath.startsWith('/')) navigate(protocolPath)
            else location.assign(protocolPath.startsWith('/') ? routeHref(protocolPath) : protocolPath)
          }}
        />
      </div>
      <aside className="ri-list-col" aria-label="Сохранённые встречи">
        <ImportCard className="ri-card ri-saved-card">
          <div className="ri-card-head">
            <h2>Сохранённые встречи</h2>
            {data.meetings && activeCount > 0 && <span className="ri-count">{activeCount}</span>}
          </div>
          {data.meetings && (data.meetings.length > 0 || archivedCount > 0) && (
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
          {data.audioError && <p role="alert">{data.audioError}</p>}
          {data.error ? <div className="ri-stack">
            <p role="alert">{data.error}</p>
            <Button type="button" variant="secondary" onClick={() => { data.setError(''); data.refreshMeetings() }}>Повторить</Button>
          </div> : (
            <MeetingList
              meetings={data.meetings}
              audioJobs={data.audioJobs}
              cancellingJobIds={data.cancellingJobIds}
              filter={filter}
              query={query}
              canInvite={canInvite}
              navigate={navigate}
              onOpenAudioJob={(jobId) => data.setResumeJobId(jobId)}
              onCancelAudioJob={(jobId) => void data.cancelAudioDraft(jobId)}
            />
          )}
        </ImportCard>
      </aside>
    </div>
  </>
}
