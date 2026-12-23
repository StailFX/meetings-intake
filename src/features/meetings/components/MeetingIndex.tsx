import { sharedMeetings, type MeetingAccess } from '../../../meetingApi'
import { routeHref, sandbox } from '../../../releaseRuntime'
import { useMeetingDraft } from '../hooks/useMeetingDraft'
import { useTeamMemberNames } from '../hooks/useTeamMembers'
import { invalidateDraftList, meetingHref } from '../model/navigation'
import type { ImportRoute, MeetingDraft, MeetingPrefill } from '../model/types'
import { MeetingForm } from './MeetingForm'
import { MeetingSidebar } from './MeetingSidebar'

type Props = {
  draft?: MeetingDraft; aiParse: boolean; embedded?: boolean; teamMode?: boolean; canInvite?: boolean
  prefill?: MeetingPrefill; initialSource?: ImportRoute['initialSource']
  access: MeetingAccess; navigate?: (path: string) => void
}

export function MeetingIndex({
  access, navigate, initialSource, draft, aiParse, embedded, teamMode, canInvite, prefill,
}: Props) {
  function openMeeting(id: string) {
    if (navigate) navigate(`/meetings/${encodeURIComponent(id)}`)
    else location.assign(meetingHref(id))
  }

  const sharedMode = access === sharedMeetings && !sandbox
  const teamMembers = useTeamMemberNames(Boolean(teamMode && sharedMode))
  const data = useMeetingDraft({ access, draft, embedded })

  return <>
    <header className="ri-pagehead">
      <p className="ri-eyebrow">Реплика / Встречи</p>
      <h1>Встречи</h1>
      <p className="ri-muted">{access === sharedMeetings ? 'Вставьте текст, загрузите файл расшифровки или выберите «Аудио» для записи и распознавания речи.' : 'Вставьте текст или загрузите файл расшифровки.'}</p>
    </header>
    <div className="ri-workspace-grid">
      <div className="ri-form-col">
        <MeetingForm
          draft={draft} aiParse={aiParse} teamMembers={teamMembers} prefill={prefill} navigate={navigate}
          resumeJobId={data.resumeJobId} onResumeCleared={() => data.setResumeJobId(undefined)}
          onAudioJobChange={data.refreshAudioJobs} initialSource={initialSource} access={access}
          onImported={access === sharedMeetings ? (id) => {
            if (draft) { draft.current = undefined; draft.pendingError = undefined }
            invalidateDraftList(draft)
            data.refreshMeetings(); data.refreshAudioJobs(); openMeeting(id)
          } : undefined}
          onSaved={(meeting, analyzeError) => {
            invalidateDraftList(draft)
            if (draft) {
              draft.byId ??= new Map()
              draft.byId.set(meeting.id, meeting)
              draft.pendingError = analyzeError ? { meetingId: meeting.id, text: analyzeError.text, planLimit: analyzeError.planLimit } : undefined
            }
            data.refreshMeetings(); openMeeting(meeting.id)
          }}
          onAnalyzed={(meeting, protocolPath) => {
            invalidateDraftList(draft, meeting.id)
            if (draft) draft.pendingError = undefined
            data.refreshMeetings()
            if (navigate && protocolPath.startsWith('/')) navigate(protocolPath)
            else location.assign(protocolPath.startsWith('/') ? routeHref(protocolPath) : protocolPath)
          }}
        />
      </div>
      <MeetingSidebar
        meetings={data.meetings} audioJobs={data.audioJobs} cancellingJobIds={data.cancellingJobIds}
        audioError={data.audioError} error={data.error} canInvite={canInvite} navigate={navigate}
        onRetry={() => { data.setError(''); data.refreshMeetings() }}
        onOpenAudioJob={(jobId) => data.setResumeJobId(jobId)}
        onCancelAudioJob={(jobId) => void data.cancelAudioDraft(jobId)}
      />
    </div>
  </>
}
