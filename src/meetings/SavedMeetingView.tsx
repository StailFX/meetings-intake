import { Button, ConfirmDialog } from '@replica/ui'
import { useMemo, useState } from 'react'
import { sharedMeetings, type MeetingAccess } from '../meetingApi'
import type { SavedMeeting } from '../meetingStorage'
import { routeHref, sandbox } from '../releaseRuntime'
import { MeetingForm } from './MeetingForm'
import { formatMeetingDate, formatTimeZone, spaClick } from './meetingFormat'
import { MeetingMetadataEditor } from './MeetingMetadataEditor'
import { MeetingParticipantsEditor } from './MeetingParticipantsEditor'
import { ImportCard } from './meetingsPrimitives'
import { SegmentPreview } from './SegmentPreview'
import { useSavedMeetingActions } from './useSavedMeetingActions'
import { loadMeetingZoneOptions, meetingZoneCache, quickMeetingZoneOption } from './zoneOptions'

export function SavedMeetingView({
  meeting: initial,
  access,
  navigate,
  aiParse,
  teamMode,
  teamMembers,
  initialError,
  onUpdated,
  onDeleted,
  onRunCreated,
}: {
  aiParse: boolean
  teamMode?: boolean
  meeting: SavedMeeting
  access: MeetingAccess
  navigate?: (path: string) => void
  teamMembers: readonly string[]
  initialError?: { text: string; planLimit?: boolean }
  onUpdated?: (meeting: SavedMeeting) => void
  onDeleted?: (meetingId: string) => void
  onRunCreated?: () => void
}) {
  const [editing, setEditing] = useState(false)
  const state = useSavedMeetingActions({ initial, access, aiParse, initialError, navigate, onUpdated, onDeleted, onRunCreated })

  const metaZones = useMemo(() => {
    if (!state.editingMeta) return []
    const opts = meetingZoneCache.get(state.metaDate) ?? loadMeetingZoneOptions(state.metaDate)
    return opts.some((option) => option.value === state.metaZone)
      ? opts
      : [quickMeetingZoneOption(state.metaZone, state.metaDate), ...opts]
  }, [state.editingMeta, state.metaDate, state.metaZone])

  if (editing) {
    return <>
      <header className="ri-pagehead">
        <p className="ri-eyebrow">Реплика / Импорт</p>
        <h1>Новая редакция расшифровки</h1>
        <p className="ri-muted">Прежние ссылки на реплики сохранятся.</p>
      </header>
      <MeetingForm
        access={access}
        aiParse={aiParse}
        teamMembers={teamMembers}
        previous={state.meeting}
        onCancel={() => setEditing(false)}
        onSaved={(saved) => {
          state.setMeeting(saved)
          state.setMetaTitle(saved.title)
          state.setMetaDate(saved.meetingDate)
          state.setMetaZone(saved.timeZone)
          onUpdated?.(saved)
          state.setParticipantInput(saved.participants.join(', '))
          state.setProtocol(saved.latestRun && access === sharedMeetings ? '/protocols/' + encodeURIComponent(saved.latestRun.runId) : undefined)
          state.setError('')
          setEditing(false)
        }}
      />
    </>
  }

  const linkedAgendaId = state.meeting.agendaId
  const canDeleteDraft = Boolean(access.remove && (!state.meeting.latestRun || state.meeting.latestRun.publishedCount === 0))

  return <>
    <p className="ri-back"><a href={routeHref('/meetings')} onClick={spaClick('/meetings', navigate)}>← Все встречи</a></p>
    <header className="ri-pagehead">
      <div className="ri-head-actions">
        <div>
          <h1>{state.meeting.title}</h1>
          <p className="ri-muted">
            {formatMeetingDate(state.meeting.meetingDate)} · {formatTimeZone(state.meeting.timeZone)}
            {state.meeting.participants.length > 0 && ` · ${state.meeting.participants.join(', ')}`}
            {state.meeting.archived && ' · В архиве'}
          </p>
        </div>
        {(linkedAgendaId && navigate) || (!sandbox && access.patchMetadata) ? (
          <div className="ri-inline-actions">
            {linkedAgendaId && navigate && (
              <Button type="button" variant="secondary" size="sm" disabled={state.busy} onClick={() => navigate('/agendas/' + encodeURIComponent(linkedAgendaId))}>
                Открыть повестку ↗
              </Button>
            )}
            {!sandbox && access.patchMetadata && (
              <>
                <Button type="button" variant="secondary" size="sm" disabled={state.busy} onClick={() => {
                  state.setMetaTitle(state.meeting.title); state.setMetaDate(state.meeting.meetingDate)
                  state.setMetaZone(state.meeting.timeZone); state.setParticipantInput(state.meeting.participants.join(', '))
                  state.setError(''); state.setPlanLimitError(false); state.setEditingMeta((v) => !v)
                }}>
                  {state.editingMeta ? 'Скрыть метаданные' : 'Редактировать метаданные'}
                </Button>
                <Button type="button" variant="secondary" size="sm" disabled={state.busy} onClick={() => void state.toggleArchive()}>
                  {state.meeting.archived ? 'Восстановить из архива' : 'В архив'}
                </Button>
                {canDeleteDraft && (
                  <Button type="button" variant="danger" size="sm" disabled={state.busy} onClick={() => state.setConfirmDelete(true)}>
                    Удалить черновик
                  </Button>
                )}
              </>
            )}
          </div>
        ) : null}
      </div>
    </header>
    {state.editingMeta && access.patchMetadata && (
      <MeetingMetadataEditor busy={state.busy} metaTitle={state.metaTitle} setMetaTitle={state.setMetaTitle}
        metaDate={state.metaDate} setMetaDate={state.setMetaDate} metaZone={state.metaZone} setMetaZone={state.setMetaZone}
        metaZones={metaZones} participantInput={state.participantInput} setParticipantInput={state.setParticipantInput}
        teamMembers={teamMembers} onSubmit={(e) => void state.saveMetadata(e)} onCancel={() => state.setEditingMeta(false)} />
    )}
    <MeetingParticipantsEditor meeting={state.meeting} aiParse={aiParse} teamMode={teamMode} teamMembers={teamMembers}
      mode={state.mode} setMode={state.setMode} limit={state.limit} busy={state.busy} progress={state.progress}
      error={state.error} planLimitError={state.planLimitError} protocol={state.protocol}
      participantInput={state.participantInput} setParticipantInput={state.setParticipantInput} navigate={navigate}
      onClearError={() => { state.setError(''); state.setProgress(null) }} onSend={() => void state.send()}
      onSaveParticipants={(e) => void state.saveParticipants(e)} />
    <ImportCard className="ri-card">
      <div className="ri-card-head">
        <h2>Расшифровка</h2>
        <Button variant="secondary" type="button" disabled={state.busy} onClick={() => setEditing(true)}>Новая редакция расшифровки</Button>
      </div>
      <SegmentPreview key={state.meeting.sourceRevisionId} transcript={state.meeting.transcript} meetingId={state.meeting.id} navigate={navigate} />
    </ImportCard>
    {state.confirmDelete && (
      <ConfirmDialog open onClose={() => { if (!state.busy) state.setConfirmDelete(false) }}
        title={`Удалить черновик «${state.meeting.title}»?`}
        description="Расшифровка и неопубликованные черновики протокола будут удалены без возможности восстановления."
        confirmLabel="Удалить" disabled={state.busy} onConfirm={() => void state.removeMeeting()} />
    )}
  </>
}
